export type Guest = {id:string;first:string;last:string;group:string;table:number;meal:string;source:string;status:'Confirmed'|'Pending'|'Declined';precheck:boolean;arrivedAt:number|null;distance:number};
export type Vendor = {id:string;name:string;service:string;contact:string;status:'Scheduled'|'En route'|'On site'|'Setting up'|'Ready';arrival:number;duration:number;deadline:number;departedAt:number|null;arrivedAt:number|null;startedAt:number|null;readyAt:number|null;note:string};
export type Message = {id:string;author:string;text:string;time:number};
export type Activity={id:string;label:string;detail:string;time:number;kind:'guest'|'vendor'|'staff'|'system'};
export type State={version:number;seededAt:number;offset:number;guests:Guest[];vendors:Vendor[];messages:Message[];activity:Activity[];nextId:number;fbSales:number|null;feedback:number|null};
export const EVENT_DATE='Saturday, 27 February 2027';
export const BASE=Date.parse('2027-02-27T17:20:00Z');
export const tables=[8,8,6,8,6,8,8,8,8,8,8,8,8,8,8,4].map((seats,i)=>({id:i+1,seats,zone:i<6?'Main dining':i<12?'Lounge':'Terrace'}));
export const meals=['Standard','Vegetarian','Vegan','Halal','Gluten-free','Allergy — confirm'];
export const sources=['Épicure reservations','The District ZA','Instagram','Referral','Walk-in'];
export function demoNow(s:State,real=Date.now()){return BASE+(real-s.seededAt)+s.offset*60000}
export function time(t:number|null){return t==null?'—':new Intl.DateTimeFormat('en-ZA',{hour:'2-digit',minute:'2-digit',hour12:false,timeZone:'Africa/Johannesburg'}).format(new Date(t))}
export function ticketId(n:number){return 'EPI-'+String(n).padStart(3,'0')}
export function fullName(g:Guest){return g.first+' '+g.last}
export function vendorHealth(v:Vendor,now:number){
 if(v.status==='Ready')return {label:'Ready',tone:'green',progress:100,remaining:0};
 if(v.startedAt!==null){let elapsed=(now-v.startedAt)/60000;let remain=Math.ceil(Math.min(v.deadline-now,(v.duration-elapsed)*60000)/60000);let progress=Math.max(0,Math.min(100,Math.round(elapsed/v.duration*100)));if(remain<=0)return {label:'Overdue',tone:'red',progress:100,remaining:remain};if(progress>=75)return {label:'At risk',tone:'amber',progress,remaining:remain};return {label:'Setting up',tone:'blue',progress,remaining:remain}}
 if(now>=v.deadline)return {label:'Overdue',tone:'red',progress:0,remaining:Math.ceil((v.deadline-now)/60000)};
 if(now>=v.arrival&&v.status!=='On site')return {label:'Arrival due',tone:'amber',progress:0,remaining:Math.ceil((v.deadline-now)/60000)};
 return {label:v.status,tone:v.status==='On site'?'blue':'neutral',progress:0,remaining:Math.ceil((v.deadline-now)/60000)};
}
export function seed(now=Date.now()):State{
 const first=['Naledi','Lerato','Thabo','Aisha','Sipho','Priya','Kabelo','Zanele','Kiran','Nandi','Sizwe','Amara','Johan','Maya','Neo','Lindiwe','Dylan','Zola','Amina','Siyanda','Mpho','Tariq','Hannah','Mandla','Nia','Daniel','Ayanda','Imani','Luca','Leila'];
 const last=['Mokoena','Nkosi','Pillay','Dlamini','Naidoo','Khumalo','Maseko','Singh','Molefe','Zulu','Patel','Van Wyk','Mahlangu','Ndlovu','Jacobs','Mthembu','Reddy','Mabena','Williams','Moore'];
 const checked=[4,8,5,6,4,6,6,5,6,5,6,5,4,5,5,4]; // 84 confirmed arrivals.
 const guests:Guest[]=[];
 tables.forEach((t,ti)=>{for(let j=0;j<t.seats;j++){let n=guests.length+1;let arrival=j<checked[ti];let group=Math.floor(j/2)+1;let fi=(n*7+ti)%first.length;let li=(ti*3+group)%last.length;
 guests.push({id:ticketId(n),first:first[fi],last:last[li],group:last[li]+' party '+t.id+'-'+group,table:t.id,meal:n%17===0?'Allergy — confirm':n%9===0?'Halal':n%11===0?'Vegetarian':n%23===0?'Vegan':n%19===0?'Gluten-free':'Standard',source:sources[(n+ti)%4],status:'Confirmed',precheck:arrival||n%3!==0,arrivedAt:arrival?BASE-(5+(n*7)%72)*60000:null,distance:15+(n*3)%46})}});
 const at=(mins:number)=>BASE+mins*60000;
 const vendors:Vendor[]=[
 {id:'V-01',name:'District Sound',service:'DJ & sound',contact:'Production team',status:'Ready',arrival:at(-135),duration:45,deadline:at(-65),departedAt:at(-170),arrivedAt:at(-131),startedAt:at(-110),readyAt:at(-80),note:'Soundcheck completed.'},
 {id:'V-02',name:'Épicure Hosts',service:'Guest hosts',contact:'Front of house',status:'Ready',arrival:at(-110),duration:30,deadline:at(-75),departedAt:at(-135),arrivedAt:at(-108),startedAt:at(-104),readyAt:at(-85),note:'Briefing complete.'},
 {id:'V-03',name:'Golden Frame Studio',service:'Photography',contact:'Media lead',status:'Setting up',arrival:at(-55),duration:40,deadline:at(12),departedAt:at(-88),arrivedAt:at(-50),startedAt:at(-33),readyAt:null,note:'Equipment being set up.'},
 {id:'V-04',name:'Rosebank Décor',service:'Décor & lighting',contact:'Décor team',status:'Setting up',arrival:at(-60),duration:50,deadline:at(2),departedAt:at(-95),arrivedAt:at(-58),startedAt:at(-53),readyAt:null,note:'Final lighting adjustments required.'},
 {id:'V-05',name:'District Media',service:'Content & social',contact:'Social producer',status:'En route',arrival:at(15),duration:20,deadline:at(45),departedAt:at(-20),arrivedAt:null,startedAt:null,readyAt:null,note:'Travel status is manually updated in this demo.'}
 ];
 let activity:Activity[]=guests.filter(g=>g.arrivedAt!==null).sort((a,b)=>b.arrivedAt!-a.arrivedAt!).slice(0,10).map((g,i)=>({id:'seed-a'+i,label:fullName(g)+' checked in',detail:'Table '+String(g.table).padStart(2,'0')+' · '+g.id,time:g.arrivedAt!,kind:'guest'}));
 activity.push({id:'seed-v1',label:'Soundcheck completed',detail:'District Sound',time:at(-80),kind:'vendor'});
 return {version:0,seededAt:now,offset:0,guests,vendors,messages:[{id:'m1',author:'Event manager',text:'Welcome team. Please flag any seating changes and vendor delays here.',time:at(-45)},{id:'m2',author:'Front of house',text:'Table 02 has a complete party. Main dining service is ready.',time:at(-5)}],activity,nextId:121,fbSales:null,feedback:null}
}
function clean(val:any,max=100){return typeof val==='string'?val.trim().slice(0,max):''}
function activity(s:State,time:number,label:string,detail:string,kind:Activity['kind']){s.activity.unshift({id:crypto.randomUUID(),label,detail,time,kind});s.activity=s.activity.slice(0,100)}
export type Action={type:string;[k:string]:any}
export function applyAction(current:State,a:Action,real=Date.now()):State{
 let s=JSON.parse(JSON.stringify(current)) as State;
 const now=demoNow(s,real);
 const g=s.guests.find(g=>g.id===a.id);
 const v=s.vendors.find(v=>v.id===a.id);
 switch(a.type){
 case 'checkin':
  if(!g)throw Error('Ticket or guest not found.');
  if(g.status==='Declined')throw Error('Guest has declined — update RSVP first.');
  if(g.arrivedAt!==null)throw Error('This guest is already checked in.');
  g.arrivedAt=now;g.precheck=true;g.status='Confirmed';activity(s,now,fullName(g)+' checked in','Table '+String(g.table).padStart(2,'0')+' · '+g.id,'guest');break;
 case 'undo':
  if(!g||g.arrivedAt===null)throw Error('No check-in to undo.');
  g.arrivedAt=null;activity(s,now,'Check-in reversed',fullName(g),'guest');break;
 case 'precheck':
  if(!g)throw Error('Guest not found.');if(g.status==='Declined')throw Error('The reservation has been declined.');g.precheck=true;g.status='Confirmed';
  if(meals.includes(a.meal))g.meal=a.meal;
  activity(s,now,'Digital ticket issued',fullName(g)+' · '+g.id,'guest');break;
 case 'editGuest':
  if(!g)throw Error('Guest not found.');
  if(a.status==='Declined'&&g.arrivedAt!==null)throw Error('Undo check-in before setting declined.');
  if(['Confirmed','Pending','Declined'].includes(a.status))g.status=a.status;
  if(meals.includes(a.meal))g.meal=a.meal;
  if(Number(a.table)===0)g.table=0;
  else if(tables.some(t=>t.id===Number(a.table))&&Number(a.table)!==g.table){
   const table=tables.find(t=>t.id===Number(a.table))!;if(s.guests.filter(x=>x.table===table.id&&x.status!=='Declined').length>=table.seats)throw Error('This table is fully assigned. Choose another table.');g.table=table.id;
  }
  if(clean(a.group))g.group=clean(a.group);
  activity(s,now,'Reservation updated',fullName(g),'guest');break;
 case 'addGuest':{
  if(s.nextId>300)throw Error('Demo ticket allocation is full. Reset demo to continue.');
  const first=clean(a.first,50),last=clean(a.last,50);if(!first||!last)throw Error('Enter a fictional name and surname.');
  const table=tables.find(t=>t.id===Number(a.table));if(a.table!==0&&!table)throw Error('Choose a valid table or waitlist.');
  if(table&&s.guests.filter(g=>g.table===table.id&&g.status!=='Declined').length>=table.seats)throw Error('This table is fully assigned. Choose the waitlist or another table.');
  let id=ticketId(s.nextId++);s.guests.push({id,first,last,group:clean(a.group)||last+' party',table:table?.id??0,meal:meals.includes(a.meal)?a.meal:'Standard',source:sources.includes(a.source)?a.source:'Walk-in',status:'Confirmed',precheck:false,arrivedAt:null,distance:Math.min(300,Math.max(0,Number(a.distance)||0))});
  activity(s,now,'Reservation added',first+' '+last+' · '+id,'guest');break;}
 case 'vendor':{
  if(!v)throw Error('Vendor not found.');
  const next=a.status as Vendor['status'];
  const allowed={'Scheduled':['En route','On site'],'En route':['On site'],'On site':['Setting up'],'Setting up':['Ready'],'Ready':[]} as const;
  if(!(allowed[v.status] as readonly string[]).includes(next))throw Error('Invalid vendor milestone.');
  v.status=next;
  if(next==='En route')v.departedAt=now;
  if(next==='On site')v.arrivedAt=now;
  if(next==='Setting up')v.startedAt=now;
  if(next==='Ready')v.readyAt=now;
  activity(s,now,v.name+' · '+next,v.service,'vendor');break;}
 case 'vendorNote':
  if(!v)throw Error('Vendor not found.');v.note=clean(a.note,200);activity(s,now,'Vendor update',v.name+': '+v.note,'vendor');break;
 case 'chat':{
  const msg=clean(a.text,500);if(!msg)throw Error('Enter a message.');
  const role=['Event manager','Front of house','Production','Restaurant management'].includes(a.author)?a.author:'Event manager';
  s.messages.push({id:crypto.randomUUID(),author:role,text:msg,time:now});s.messages=s.messages.slice(-100);activity(s,now,role+' sent a staff message',msg,'staff');break;}
 case 'advance':
  if(![5,15,30].includes(Number(a.minutes)))throw Error('Choose a valid demo time interval.');s.offset+=Number(a.minutes);activity(s,now+Number(a.minutes)*60000,'Demo clock advanced','+'+a.minutes+' minutes','system');break;
 case 'commercial':
  s.fbSales=a.fbSales===''||a.fbSales==null?null:Math.max(0,Math.min(1000000,Number(a.fbSales)||0));
  s.feedback=a.feedback===''||a.feedback==null?null:Math.max(0,Math.min(5,Number(a.feedback)||0));
  activity(s,now,'Sample commercial results updated','Manual figures, not POS data','system');break;
 case 'reset':return {...seed(real),version:current.version+1};
 default:throw Error('Unsupported action.');
 }
 s.version=current.version+1;return s;
}
