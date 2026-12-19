'use strict';
const crypto=require('node:crypto');
const token=()=>crypto.randomBytes(16).toString('hex');
const MIN=60000,WAIVER_VERSION='DEMO-2027-01';
const allowedMeals=['Standard','Vegetarian','Vegan','Gluten-free','Other'];
const rsvps=['Accepted','Pending','Declined'];
const nice=(x,max=120)=>typeof x==='string'&&x.trim()&&x.trim().length<=max;
const emailOk=e=>typeof e==='string'&&/^[a-z0-9._%+-]+@(?:example\.(?:com|org|net)|[a-z0-9.-]+\.(?:test|example))$/i.test(e);
const iso=n=>new Date(n).toISOString();
const demoNow=s=>s.clock.anchor+Date.now()-s.clock.started;
const timeLabel=n=>new Date(n).toLocaleTimeString('en-US',{timeZone:'America/Chicago',hour:'2-digit',minute:'2-digit',hour12:false});
const demoEta=m=>Math.max(0,Math.round(m*1.25/35*60)); // illustrative road multiplier/35 mph, not actual routing
const num=(n,min,max)=>Number.isFinite(n)&&n>=min&&n<=max;
const sampleOrigins=['North Austin (sample)','West Austin (sample)','Round Rock (sample)','Cedar Park (sample)','South Austin (sample)','Georgetown (sample)'];
const sampleGuest=(s,g,i)=>{
 let parts=g.name.split(' ');g.firstName=parts.shift();g.lastName=parts.join(' ');g.email='guest'+g.id.slice(1)+'@example.test';g.origin=sampleOrigins[i%6];g.distanceMiles=[12,18,28,35,7,46][i%6];g.travelMinutes=[25,40,50,60,18,70][i%6];g.invited=false;g.invitedAt=null;g.token=token();g.registeredAt=g.checked?g.time:null;g.waiver=g.checked?{version:WAIVER_VERSION,signedName:g.name,signedAt:g.time}:null;g.ticketIssued=!!g.checked;g.arrivalSource=g.checked?'Seeded sample':null;g.arrivalEvidence=null;g.departureReminderAt=null;g.departAt=s.clock.eventStart-g.travelMinutes*MIN;
 return g;
};
function init(s,theme,wedding){
 const eventStart=Date.parse(wedding?'2027-02-14T16:00:00-06:00':'2027-03-18T09:30:00-05:00');
 s.clock={eventStart,anchor:eventStart-100*MIN,started:Date.now(),timezone:'America/Chicago',venueLabel:wedding?'The Garden House (fictional), Austin area':'The Exchange (fictional), downtown Austin',venueLat:30.2672,venueLng:-97.7431,setupBuffer:0};
 s.guests.forEach((g,i)=>{g.time=g.checked?iso(s.clock.anchor-(s.guests.filter(x=>x.checked).length-i)*58*1000):null;sampleGuest(s,g,i)});
 s.vendors.forEach((v,i)=>{
   let duration=[60,60,45,30,60,30,60,45][i],planned=eventStart-duration*MIN;
   if(v.status==='Scheduled'){duration=60;planned=eventStart-60*MIN}
   Object.assign(v,{token:token(),email:'vendor'+v.id+'@example.test',origin:sampleOrigins[i%6],distanceMiles:[14,21,32,8,17,25,30,44][i],travelMinutes:[25,40,55,20,30,45,60,75][i],setupDuration:duration,plannedSetup:planned,plannedDeadline:Math.min(eventStart,planned+duration*MIN),ticketIssued:['Ready','On site','Setting up'].includes(v.status),invited:false,invitedAt:null,departedAt:null,arrivedAt:null,setupStartedAt:null,setupDueAt:null,setupCompletedAt:null,reminded75:false,overdueNotified:false,arrivalSource:null,arrivalEvidence:null,tracking:'Off',remainingMiles:null,remainingMinutes:null,locationUpdatedAt:null,setupLate:false,travelRisk:false,updateResponse:null});
   v.departAt=v.plannedSetup-v.travelMinutes*MIN;v.arrival=timeLabel(v.plannedSetup);
   if(['On site','Setting up','Ready'].includes(v.status)) {v.arrivedAt=iso(s.clock.anchor-20*MIN);v.arrivalSource='Seeded sample'}
   if(['Setting up','Ready'].includes(v.status)){v.setupStartedAt=iso(s.clock.anchor-10*MIN);v.setupDueAt=Math.min(v.plannedDeadline,Date.parse(v.setupStartedAt)+duration*MIN)}
   if(v.status==='Ready')v.setupCompletedAt=iso(s.clock.anchor-2*MIN);
 });
 s.notifications=[];s.version='2027-workflow-v2';s.activity=[{text:'Workflow demo initialized',time:iso(demoNow(s))}];return s;
}
function record(s,text){s.activity.unshift({text,time:iso(demoNow(s))});s.activity=s.activity.slice(0,150);s.revision++}
function outbox(s,{key,kind,to,subject,message,linkToken=null}) {
 if(s.notifications.some(n=>n.key===key))return;
 s.notifications.unshift({id:token(),key,kind,to,subject,message,time:iso(demoNow(s)),linkToken,state:'Simulated • not sent'});
 s.notifications=s.notifications.slice(0,1100);s.revision++;
}
const emailFor=(s,g)=>outbox(s,{key:'guest-invite-'+g.id,kind:'Guest invitation',to:g.email,subject:'Your invitation and digital ticket',message:'Confirm your RSVP, meal and demo waiver to generate an entry ticket. Present the QR at the venue.',linkToken:g.token});
const vendorEmail=(s,v)=>outbox(s,{key:'vendor-invite-'+v.id,kind:'Vendor invitation',to:v.email,subject:'Vendor arrival and setup link',message:'Review your setup window, generate a ticket, and confirm departure. Share location only if you choose to consent.',linkToken:v.token});
function tick(s){
 const n=demoNow(s);
 for(const g of s.guests)if(g.invited&&g.rsvp==='Accepted'&&!g.checked&&n>=g.departAt&&!g.departureReminderAt){g.departureReminderAt=iso(n);outbox(s,{key:'guest-depart-'+g.id,kind:'Travel reminder',to:g.email,subject:'Time to travel to your event',message:'Your event starts at '+timeLabel(s.clock.eventStart)+' CT. Estimated journey: '+g.travelMinutes+' minutes. Please prepare to leave.',linkToken:g.token})}
 for(const v of s.vendors){
   if(v.invited&&!v.departedAt&&!v.arrivedAt&&n>=v.departAt){outbox(s,{key:'vendor-depart-'+v.id,kind:'Vendor departure',to:v.email,subject:'Time to depart for your setup',message:'Please depart now. Estimated travel: '+v.travelMinutes+' minutes; scheduled setup '+timeLabel(v.plannedSetup)+' CT.',linkToken:v.token})}
   if(v.status==='En route'&&v.remainingMinutes!=null){let late=n+v.remainingMinutes*MIN>v.plannedSetup;if(late!==v.travelRisk){v.travelRisk=late;s.revision++}if(late)outbox(s,{key:'vendor-travel-risk-'+v.id,kind:'Travel risk',to:v.email,subject:'Arrival may be late',message:'Your estimated arrival is after the planned setup start. Please update the organizer.',linkToken:v.token})}
   if(v.setupStartedAt&&!v.setupCompletedAt&&v.setupDueAt!=null){
     let start=Date.parse(v.setupStartedAt),due=v.setupDueAt,threshold=start+Math.max(0,due-start)*.75;
     if(n>=threshold&&!v.reminded75&&n<due){v.reminded75=true;outbox(s,{key:'setup75-'+v.id,kind:'75% setup reminder',to:v.email,subject:'75% of your setup window has elapsed',message:'Please confirm whether you expect to finish in the remaining quarter of your setup time.',linkToken:v.token});record(s,v.name+' reached the 75% setup reminder')}
     if(n>=due&&!v.overdueNotified){v.overdueNotified=true;v.setupLate=true;outbox(s,{key:'setupLate-'+v.id,kind:'Setup overdue',to:v.email,subject:'Setup is running behind',message:'Your setup deadline has passed. Please send a progress update to the event organizer.',linkToken:v.token});record(s,'OVERDUE: '+v.name+' setup deadline passed')}
   }
   if(v.arrivedAt&&!v.setupStartedAt&&!v.setupCompletedAt&&n>=v.plannedDeadline&&!v.overdueNotified){v.overdueNotified=true;v.setupLate=true;outbox(s,{key:'setupLate-'+v.id,kind:'Setup overdue',to:v.email,subject:'Setup deadline passed',message:'Your setup deadline has passed without a recorded setup start. Please update the organizer.',linkToken:v.token});record(s,'OVERDUE: '+v.name+' has not started setup')}
   if(!v.arrivedAt&&v.invited&&n>=v.plannedSetup&&v.status!=='Ready'){if(!v.travelRisk){v.travelRisk=true;s.revision++}outbox(s,{key:'vendor-missed-arrival-'+v.id,kind:'Arrival overdue',to:v.email,subject:'Arrival time has passed',message:'Your scheduled setup start has passed. Please update the organizer on your arrival.',linkToken:v.token})}
 }
}
function newGuest(s,a){
 if(!nice(a.firstName,60)||!nice(a.lastName,60)||!nice(a.group,90)||!emailOk(a.email)||!rsvps.includes(a.rsvp)||!allowedMeals.includes(a.meal)||!Number.isInteger(a.table)||a.table<0||a.table>60||!nice(a.origin,100)||!num(a.travelMinutes,0,600)||!num(a.distanceMiles,0,500))throw Error('Check required fields, RSVP/meal values, table, sample email and travel estimates. Use example.test addresses only.');
 let id='G'+String(Math.max(0,...s.guests.map(g=>parseInt(g.id.slice(1))||0))+1).padStart(3,'0');
 return {id,firstName:a.firstName.trim(),lastName:a.lastName.trim(),name:a.firstName.trim()+' '+a.lastName.trim(),group:a.group.trim(),email:a.email.trim(),rsvp:a.rsvp,table:a.table,meal:a.meal,origin:a.origin.trim(),distanceMiles:a.distanceMiles,travelMinutes:a.travelMinutes,departAt:s.clock.eventStart-a.travelMinutes*MIN,vip:false,checked:false,time:null,invited:false,invitedAt:null,token:token(),registeredAt:null,waiver:null,ticketIssued:false,arrivalSource:null,arrivalEvidence:null,departureReminderAt:null};
}
function scan(s,raw,method){
 if(typeof raw!=='string'||!/^EO1:(guest|vendor):[a-f0-9]{32}$/.test(raw.trim()))throw Error('This is not a valid EventOps ticket QR code.');
 let [,kind,id]=raw.trim().split(':');
 let r=(kind==='guest'?s.guests:s.vendors).find(x=>x.token===id);
 if(!r||!r.ticketIssued)throw Error('Ticket not found or has not been generated.');
 let now=iso(demoNow(s)),source=method==='photo'?'QR decoded from photo':'QR ticket code';
 if(kind==='guest'){
   if(r.checked)return {duplicate:true,record:r.name,kind,time:r.time};
   if(!r.waiver||r.rsvp!=='Accepted')throw Error('Ticket not eligible: complete pre-registration and RSVP first.');
   r.checked=true;r.time=now;r.arrivalSource=source;r.arrivalEvidence=method==='photo'?'QR image decoded on device; image not retained':null;record(s,r.name+' arrived • '+source);return {record:r.name,kind,time:now}
 }
 if(r.arrivedAt)return {duplicate:true,record:r.name,kind,time:r.arrivedAt};
 r.arrivedAt=now;r.status='On site';r.arrivalSource=source;r.arrivalEvidence=method==='photo'?'QR image decoded on device; image not retained':null;r.tracking='Stopped at arrival';r.remainingMiles=null;r.remainingMinutes=null;r.travelRisk=false;record(s,r.name+' arrived • '+source);return {record:r.name,kind,time:now};
}
function apply(s,a){
 const findGuest=()=>{let g=s.guests.find(g=>g.token===a.token||g.id===a.id);if(!g)throw Error('Guest not found');return g};
 const findVendor=()=>{let v=s.vendors.find(v=>v.token===a.token||v.id===a.id);if(!v)throw Error('Vendor not found');return v};
 switch(a.action){
 case 'clockAdvance':{if(![5,15,30,45,60].includes(a.minutes))throw Error('Invalid demo interval');s.clock.anchor+=a.minutes*MIN;record(s,'Demo clock advanced '+a.minutes+' minutes');break}
 case 'eventSettings':{if(!num(a.start,1,4102444800000)||!nice(a.venue,100))throw Error('Choose a valid event time and sample venue');let delta=a.start-s.clock.eventStart;s.clock.eventStart=a.start;s.clock.venueLabel=a.venue.trim();s.guests.forEach(g=>{g.departAt=a.start-g.travelMinutes*MIN});s.vendors.forEach(v=>{if(!v.setupStartedAt&&!v.arrivedAt){v.plannedSetup+=delta;v.plannedDeadline=Math.min(a.start,v.plannedSetup+v.setupDuration*MIN);v.departAt=v.plannedSetup-v.travelMinutes*MIN;v.arrival=timeLabel(v.plannedSetup)}});s.clock.anchor+=delta;record(s,'Sample event start and venue updated');break}
 case 'guestImport':{
   if(!Array.isArray(a.rows)||a.rows.length<1||a.rows.length>500)throw Error('Import between 1 and 500 fictional guests.');
   let list=a.replace?[]:[...s.guests];if(list.length+a.rows.length>500)throw Error('Maximum 500 sample guests.');
   let temp={...s,guests:list};let key=g=>[g.name,g.group,g.email].join('|').toLowerCase();let seen=new Set(list.map(key));for(let row of a.rows){let g=newGuest(temp,row);if(seen.has(key(g)))throw Error('Duplicate guest record: '+g.name);seen.add(key(g));temp.guests.push(g)}
   if(a.replace)s.notifications=s.notifications.filter(n=>!n.kind.startsWith('Guest')&&n.kind!=='Travel reminder');
   s.guests=temp.guests;record(s,a.rows.length+' fictional guest records imported');break;
 }
 case 'guestInvite':{let g=findGuest();if(g.rsvp==='Declined')throw Error('Cannot invite a declined RSVP');if(!g.invited){g.invited=true;g.invitedAt=iso(demoNow(s));emailFor(s,g);record(s,'Sample invitation queued for '+g.name)}break}
 case 'inviteAll':{let count=0;for(let g of s.guests)if(!g.invited&&g.rsvp!=='Declined'){g.invited=true;g.invitedAt=iso(demoNow(s));emailFor(s,g);count++}record(s,count+' sample guest invitations queued');break}
 case 'guestRoute':{let g=findGuest();if(!nice(a.origin,100)||!num(a.distanceMiles,0,500)||!num(a.travelMinutes,0,600))throw Error('Invalid sample route');g.origin=a.origin.trim();g.distanceMiles=a.distanceMiles;g.travelMinutes=a.travelMinutes;g.departAt=s.clock.eventStart-g.travelMinutes*MIN;record(s,g.name+' travel estimate updated');break}
 case 'guestRegister':{
   let g=findGuest();if(g.checked)throw Error('Guest already checked in.');if(!nice(a.firstName,60)||!nice(a.lastName,60)||!nice(a.group,90)||!rsvps.includes(a.rsvp)||!allowedMeals.includes(a.meal)||!nice(a.origin,100)||!num(a.travelMinutes,0,600))throw Error('Complete the requested fields');
   if(a.rsvp!=='Accepted'){g.rsvp=a.rsvp;g.ticketIssued=false;record(s,g.name+' RSVP updated');break}
   if(a.accepted!==true||!nice(a.signature,120)||a.signature.trim().toLowerCase()!==(a.firstName.trim()+' '+a.lastName.trim()).toLowerCase())throw Error('Agree to the sample waiver and type the full name as signature.');
   Object.assign(g,{firstName:a.firstName.trim(),lastName:a.lastName.trim(),name:a.firstName.trim()+' '+a.lastName.trim(),group:a.group.trim(),rsvp:a.rsvp,meal:a.meal,origin:a.origin.trim(),travelMinutes:a.travelMinutes,departAt:s.clock.eventStart-a.travelMinutes*MIN,registeredAt:iso(demoNow(s)),waiver:{version:WAIVER_VERSION,signedName:a.signature.trim(),signedAt:iso(demoNow(s))},ticketIssued:true});record(s,g.name+' completed pre-registration; ticket issued');break;
 }
 case 'scanTicket':return {handled:true,result:scan(s,a.code,a.method)};
 case 'vendorInvite':{let v=findVendor();if(!v.invited){v.invited=true;v.invitedAt=iso(demoNow(s));vendorEmail(s,v);record(s,v.name+' invitation queued')}break}
 case 'vendorInviteAll':{let count=0;for(let v of s.vendors)if(!v.invited){v.invited=true;v.invitedAt=iso(demoNow(s));vendorEmail(s,v);count++}record(s,count+' sample vendor invitations queued');break}
 case 'vendorRoute':{let v=findVendor();if(v.arrivedAt||v.setupStartedAt)throw Error('Arrival or setup already started');if(!nice(a.origin,100)||!num(a.distanceMiles,0,500)||!num(a.travelMinutes,0,600)||!num(a.plannedSetup,1,s.clock.eventStart)||!num(a.setupDuration,1,480))throw Error('Invalid vendor setup or route');Object.assign(v,{origin:a.origin.trim(),distanceMiles:a.distanceMiles,travelMinutes:a.travelMinutes,plannedSetup:a.plannedSetup,setupDuration:a.setupDuration,plannedDeadline:Math.min(s.clock.eventStart,a.plannedSetup+a.setupDuration*MIN),departAt:a.plannedSetup-a.travelMinutes*MIN,arrival:timeLabel(a.plannedSetup)});record(s,v.name+' route and setup window updated');break}
 case 'vendorRegister':{let v=findVendor();if(a.ack!==true)throw Error('Acknowledge the demo arrival and setup process.');v.ticketIssued=true;record(s,v.name+' vendor ticket issued');break}
 case 'vendorDepart':{let v=findVendor();if(!v.ticketIssued||v.arrivedAt)throw Error('Generate a ticket before departure; do not depart after arrival.');if(!v.departedAt){v.departedAt=iso(demoNow(s));v.status='En route';v.remainingMiles=v.distanceMiles;v.remainingMinutes=v.travelMinutes;v.tracking='Departure confirmed';v.locationUpdatedAt=iso(demoNow(s));record(s,v.name+' confirmed departure')}break}
 case 'vendorGps':{let v=findVendor();if(!v.departedAt||v.arrivedAt||v.status!=='En route')throw Error('Location updates stop at arrival.');if(!['Simulated','Device estimate'].includes(a.source)||!num(a.miles,0,10000)||!num(a.minutes,0,20000)||a.consent!==true)throw Error('Invalid location estimate or missing consent');v.tracking=a.source;v.remainingMiles=Math.round(a.miles);v.remainingMinutes=Math.round(a.minutes);v.locationUpdatedAt=iso(demoNow(s));s.revision++;break}
 case 'vendorGpsStop':{let v=findVendor();v.tracking='Stopped';v.remainingMiles=null;v.remainingMinutes=null;v.locationUpdatedAt=iso(demoNow(s));record(s,v.name+' stopped sharing location estimates');break}
 case 'vendorStartSetup':{let v=findVendor();if(!v.arrivedAt||!v.ticketIssued)throw Error('The door must verify your arrival before setup starts.');if(v.setupCompletedAt)throw Error('Setup already completed.');if(v.setupStartedAt)break;let n=demoNow(s);v.setupStartedAt=iso(n);v.setupDueAt=Math.min(v.plannedDeadline,n+v.setupDuration*MIN);v.status='Setting up';v.note='Setup started; deadline '+timeLabel(v.setupDueAt)+' CT';record(s,v.name+' started setup');break}
 case 'vendorSetupUpdate':{let v=findVendor();if(!v.setupStartedAt||v.setupCompletedAt||!nice(a.note,220)||!['On track','At risk','Delayed'].includes(a.expectation))throw Error('Enter setup progress and completion forecast.');v.note=a.note.trim();v.updateResponse=a.expectation;record(s,v.name+' setup update: '+a.expectation);break}
 case 'vendorCompleteSetup':{let v=findVendor();if(!v.setupStartedAt)throw Error('Start setup first');if(v.setupCompletedAt)break;v.setupCompletedAt=iso(demoNow(s));v.setupLate=false;v.status='Ready';v.note='Setup completed at '+timeLabel(Date.parse(v.setupCompletedAt))+' CT';record(s,v.name+' completed setup');break}
 default:return {handled:false}
 }
 tick(s);return {handled:true};
}
function snapshot(s){tick(s);return {...s,clock:{...s.clock,now:demoNow(s)}}}
function ticket(s,id){let g=s.guests.find(x=>x.token===id);if(g)return {kind:'guest',record:g};let v=s.vendors.find(x=>x.token===id);if(v)return {kind:'vendor',record:v};return null}
module.exports={init,apply,snapshot,tick,ticket,sampleGuest,record,demoNow,WAIVER_VERSION,allowedMeals};
