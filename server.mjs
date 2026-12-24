import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {DatabaseSync} from 'node:sqlite';
import {seed,applyAction} from './model.mjs';
const root=path.join(path.dirname(fileURLToPath(import.meta.url)),'public');
const db=new DatabaseSync(process.env.DEMO_DB_PATH || '/tmp/epicure-eventops-demo.sqlite');
db.exec('CREATE TABLE IF NOT EXISTS demo_state (id INTEGER PRIMARY KEY, payload TEXT NOT NULL)');
const select=db.prepare('SELECT payload FROM demo_state WHERE id=1');
const save=db.prepare('INSERT INTO demo_state (id,payload) VALUES (1,?) ON CONFLICT(id) DO UPDATE SET payload=excluded.payload');
if(!select.get())save.run(JSON.stringify(seed()));
function read(){return JSON.parse(select.get().payload)}
function json(res,status,data){res.writeHead(status,{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'});res.end(JSON.stringify(data))}
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.png':'image/png','.jpg':'image/jpeg','.svg':'image/svg+xml'};
http.createServer(async(req,res)=>{
 try{
  const url=new URL(req.url,'http://localhost');
  if(url.pathname==='/healthz'){return json(res,200,{status:'ok'})}
  if(url.pathname==='/api/demo'){
   if(req.method==='GET')return json(res,200,read());
   if(req.method!=='POST')return json(res,405,{error:'Method not allowed'});
   let body='';
   for await(const chunk of req){body+=chunk;if(body.length>16384)return json(res,413,{error:'Request too large'});}
   let action;try{action=JSON.parse(body)}catch{return json(res,400,{error:'Invalid JSON'})}
   if(!action||typeof action.type!=='string')return json(res,400,{error:'Invalid request'});
   const prev=read();let next;
   try{next=applyAction(prev,action)}catch(e){return json(res,409,{error:e.message||'Action failed',state:prev})}
   save.run(JSON.stringify(next));return json(res,200,next);
  }
  if(req.method!=='GET'&&req.method!=='HEAD')return json(res,405,{error:'Method not allowed'});
  const file=path.resolve(root,'.'+decodeURIComponent(url.pathname==='/'?'/index.html':url.pathname));
  if(!file.startsWith(root+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile())return json(res,404,{error:'Not found'});
  res.writeHead(200,{'Content-Type':mime[path.extname(file)]||'application/octet-stream','Cache-Control':url.pathname==='/'?'no-cache':'public, max-age=3600','X-Content-Type-Options':'nosniff','X-Robots-Tag':'noindex, nofollow','Referrer-Policy':'no-referrer','Permissions-Policy':'camera=(self), geolocation=()'});
  if(req.method==='HEAD')return res.end();
  fs.createReadStream(file).pipe(res);
 }catch(e){console.error(e.message);if(!res.headersSent)json(res,503,{error:'Demo temporarily unavailable'});else res.end()}
}).listen(Number(process.env.PORT||3000),'0.0.0.0',()=>console.log('Epicure demo ready'));
