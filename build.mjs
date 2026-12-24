import fs from 'node:fs';
import {spawnSync} from 'node:child_process';
const parts=fs.readdirSync('bundle').sort().filter(f=>f.startsWith('part-'));
const archive=Buffer.concat(parts.map(f=>fs.readFileSync('bundle/'+f)));
const result=spawnSync('tar',['-xzf','-'],{input:archive,stdio:['pipe','inherit','inherit']});
if(result.status!==0)process.exit(result.status||1);
console.log('Épicure client assets ready');
