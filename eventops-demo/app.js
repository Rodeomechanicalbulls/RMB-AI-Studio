'use strict';
let model,view='dashboard',query='',filter='All',page=0,modalOpen=false,busy=false,errTimer;
const $=s=>document.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt=n=>new Intl.NumberFormat('en-US',{style:'currency',currency:'USD',maximumFractionDigits:0}).format(n);
const time=s=>s?new Date(s).toLocaleTimeString([],{hour:'numeric',minute:'2-digit'}):'—';
const cls=s=>s.toLowerCase().replaceAll(' ','-');
const pill=s=>'<span class="pill '+cls(s)+'">'+esc(s)+'</span>';
const button=(txt,action,p='secondary',id='')=>'<button class="'+p+'" data-action="'+action+'" '+(id!==''?'data-id="'+esc(id)+'"':'')+'>'+esc(txt)+'</button>';
const statusColors={'Ready':'#329b78','Setting up':'#e6a23c','On site':'#727ed3','Scheduled':'#a7b5c3','Blocked':'#d36178'};
const pass=()=>model.mode==='wedding';
const t=()=>model.theme,s=()=>model.state;
const pct=(a,b)=>b?Math.round(100*a/b):0;
const count=()=>s().guests.filter(g=>g.checked).length;
const ready=()=>s().vendors.filter(v=>v.status==='Ready').length;
const done=()=>s().tasks.filter(v=>v.done).length;
const cost=()=>s().vendors.reduce((a,v)=>a+v.cost,0);
const tile=(label,value,note,icon)=>'<div class="tile"><span class="square">'+icon+'</span><div class="label">'+label+'</div><div class="val">'+value+'</div><small>'+note+'</small></div>';
const title=(h,d,action='')=>'<div class="heading"><div><h1>'+h+'</h1><p>'+d+'</p></div><div class="actions">'+action+'</div></div>';
const panel=(h,d,body,action='')=>'<section class="panel"><div class="paneltop"><div><h2>'+h+'</h2><p>'+d+'</p></div>'+action+'</div>'+body+'</section>';
const bar=(label,val,max,color)=>'<div class="barrow"><span>'+esc(label)+'</span><div class="bartrack"><i style="width:'+pct(val,max)+'%;background:'+color+'"></i></div><b>'+val+'</b></div>';
const table=(heads,rows)=>'<div class="tablewrap"><table><thead><tr>'+heads.map(h=>'<th>'+h+'</th>').join('')+'</tr></thead><tbody>'+rows.join('')+'</tbody></table></div>';
const cell=(...txt)=>'<td>'+txt.join('')+'</td>';
const row=(...cells)=>'<tr>'+cells.join('')+'</tr>';
const empty=msg=>'<div class="empty">'+msg+'</div>';
const navs=()=>[['dashboard','◉','Live dashboard'],['guests','◎',pass()?'Guest list & RSVP':'Guest check-in'],['vendors','▣','Vendor tracking'],['tasks','✓','Tasks & checklist'],['timeline','◷',pass()?'Wedding timeline':'Run of show'],['seating','▦','Seating & meals'],['budget','$','Budget tracker'],['chat','◌','Staff chat'],['reports','▥','Reports & activity']];
function layout(){
 document.body.className=pass()?'wedding':'event';document.title=t().name+' | '+t().event;
 $('#sidebar').innerHTML='<div class="brand"><span class="logo">'+(pass()?'♡':'◈')+'</span><div>'+t().name+'<small>'+t().brand.toUpperCase()+'</small></div></div><div class="eventbox"><strong>'+t().event+'</strong><small>'+t().date+'</small></div><div class="navlabel">Workspace</div><nav class="nav">'+navs().map(n=>'<button class="'+(view===n[0]?'active':'')+'" data-view="'+n[0]+'"><span class="navicon">'+n[1]+'</span>'+n[2]+'</button>').join('')+'</nav><div class="aside-bottom"><div class="demo-tag">Fictional sample workspace. Try any action; changes are shared during the demo.</div><button class="reset" data-action="reset">↻ Reset sample data</button></div>';
 $('#topbar').className='topbar';$('#topbar').innerHTML='<div class="crumb">'+esc(t().name)+' / '+esc(t().event)+'</div><div><span class="live" id="live">Live updates</span><button class="refresh" data-action="refresh" aria-label="Refresh">↻</button></div>';
}
function dashboard(){
 const total=s().guests.length,c=count(),p=pct(c,total),v=ready(),d=done(),blocked=s().vendors.filter(v=>v.status==='Blocked');
 let buckets=Array(6).fill(0);const now=Date.now();s().guests.filter(g=>g.checked&&g.time).forEach(g=>{let i=Math.floor((now-new Date(g.time).getTime())/1800000);if(i>=0&&i<6)buckets[5-i]++});
 const max=Math.max(...buckets,1);const charts='<div class="chart">'+buckets.map((n,i)=>'<div class="column"><b>'+n+'</b><i style="height:'+pct(n,max)*.82+'%"></i><small>'+([150,120,90,60,30,0][i]===0?'Now':([150,120,90,60,30][i]+'m'))+'</small></div>').join('')+'</div>';
 return title(pass()?'Wedding control center':'Live event dashboard',pass()?'One view of your celebration, guests, suppliers and wedding-day details.':'Real-time operational visibility across people, suppliers and delivery.')+
 '<div class="hero"><div><div class="kicker">'+(pass()?'The wedding day':'Event control center')+'</div><h2>'+esc(t().event)+'</h2><p>'+esc(t().subtitle)+'</p><small>'+esc(t().date)+' • Demo event</small></div><div class="hero-right"><b>'+p+'%</b><div>Guest attendance</div><div class="meter"><i style="width:'+p+'%"></i></div><small>'+c+' of '+total+' guests checked in</small></div></div>'+
 '<div class="tiles">'+tile('Guest attendance',c+' / '+total,(total-c)+' yet to arrive','✓')+tile('Vendors ready',v+' / '+s().vendors.length,blocked.length+' requiring attention','▣')+tile('Tasks complete',d+' / '+s().tasks.length,pct(d,s().tasks.length)+'% of checklist','✓')+tile('Committed budget',fmt(cost()),fmt(t().budget-cost())+' remaining','$')+'</div>'+
 '<div class="grid">'+panel('Guest arrivals','Check-ins within the past 3 hours, grouped every 30 minutes',charts,button('Guests','view:guests','ghost tiny'))+panel('Supplier readiness','Live status across all suppliers',Object.entries(statusColors).map(([name,col])=>bar(name,s().vendors.filter(v=>v.status===name).length,s().vendors.length,col)).join(''),button('Vendors','view:vendors','ghost tiny'))+'</div>'+
 '<div class="grid">'+panel('Recent activity','Changes across the event workspace',s().activity.slice(0,4).map(a=>'<div class="activity"><strong>'+esc(a.text)+'</strong><small>'+time(a.time)+'</small></div>').join(''),button('Full report','view:reports','ghost tiny'))+panel('Needs attention','Resolve outstanding supplier blockers',blocked.length?blocked.map(v=>'<div class="blocker"><div><strong>'+esc(v.name)+'</strong><p>'+esc(v.note)+'</p></div>'+button('Update','editvendor','tiny secondary',v.id)+'</div>').join(''):empty('No active vendor blockers.'))+'</div>';
}
function guestList(){
 let total=s().guests.length,c=count(),r=s().guests.filter(g=>g.rsvp==='Accepted').length;
 const matches=s().guests.filter(g=>[g.name,g.group,g.id,'Table '+g.table].join(' ').toLowerCase().includes(query.toLowerCase())&&(filter==='All'||filter==='Checked in'&&g.checked||filter==='Expected'&&!g.checked||filter==='VIP'&&g.vip||filter===g.rsvp));
 const rows=matches.slice(page*10,page*10+10).map(g=>row(cell('<strong>'+esc(g.name)+(g.vip?' <span class="badge">VIP</span>':'')+'</strong><small>'+g.id+'</small>'),cell(esc(g.group)),cell(pill(g.rsvp)),cell(g.table?('Table '+g.table):'Unassigned'),cell(esc(g.meal)),cell(pill(g.checked?'Checked in':'Expected')),cell(time(g.time)),cell(button(g.checked?'Undo':'Check in','check',g.checked?'ghost tiny':'primary tiny',g.id)+' '+button('Edit','guestdetail','ghost tiny',g.id))));
 return title(pass()?'Guest list & RSVP':'Guest check-in','Search guests, manage RSVPs, record attendance and update table or dietary details.',button('Add guest','newguest','primary')+button('Export CSV','exportguests','ghost'))+'<div class="tiles">'+tile('Total guests',total,'Guest register','◎')+tile('Checked in',c,pct(c,total)+'% attendance','✓')+tile('Awaiting arrival',total-c,'No recorded arrival','◷')+tile('Accepted RSVPs',r,'Confirmed invitations','♡')+'</div>'+
 '<section class="panel"><div class="controls"><input id="search" placeholder="Search guest name, household, group, ID or table" value="'+esc(query)+'"><select id="filter" aria-label="Guest filter">'+['All','Checked in','Expected','Accepted','Pending','Declined','VIP'].map(x=>'<option '+(filter===x?'selected':'')+'>'+x+'</option>').join('')+'</select></div>'+
 (rows.length?table(['Guest','Group / family','RSVP','Seating','Meal','Arrival','Check-in time','Action'],rows):empty('No matching guests.'))+'<div class="pagebuttons"><span>'+matches.length+' matching records • Page '+(page+1)+' / '+Math.max(1,Math.ceil(matches.length/10))+'</span><div>'+button('Previous','prev','ghost tiny')+' '+button('Next','next','ghost tiny')+'</div></div></section>';
}
function vendorList(){
 const list=s().vendors.filter(v=>(filter==='All'||v.status===filter)&&[v.name,v.category,v.zone].join(' ').toLowerCase().includes(query.toLowerCase()));
 return title('Vendor tracking','Monitor arrival windows, setup progress and blockers.',button('Export CSV','exportvendors','ghost'))+'<div class="tiles">'+tile('Suppliers',s().vendors.length,'All categories','▣')+tile('Ready',ready(),'Completed setup','✓')+tile('In progress',s().vendors.filter(v=>['On site','Setting up'].includes(v.status)).length,'Arrival or setup','◷')+tile('Blocked',s().vendors.filter(v=>v.status==='Blocked').length,'Requires intervention','!')+'</div>'+
 '<section class="panel"><div class="controls"><input id="search" placeholder="Search supplier, category or zone" value="'+esc(query)+'"><select id="filter">'+['All',...Object.keys(statusColors)].map(x=>'<option '+(filter===x?'selected':'')+'>'+x+'</option>').join('')+'</select></div>'+table(['Supplier','Arrival / zone','Status','Latest progress','Action'],list.map(v=>row(cell('<strong>'+esc(v.name)+'</strong><small>'+esc(v.category)+'</small>'),cell('<strong>'+v.arrival+'</strong><small>'+esc(v.zone)+'</small>'),cell(pill(v.status)),cell(esc(v.note)),cell(button('Update','editvendor','primary tiny',v.id)))))+'</section>';
}
function taskList(){
 return title('Tasks & checklist','Assign responsibility, follow due times and see outstanding work.')+'<div class="tiles">'+tile('Tasks',s().tasks.length,'Assigned work','✓')+tile('Completed',done(),'Confirmed by team','✓')+tile('Outstanding',s().tasks.length-done(),'Still to complete','◷')+tile('Completion',pct(done(),s().tasks.length)+'%','Live progress','▥')+'</div><section class="panel">'+table(['Task','Owner','Due','Status','Action'],s().tasks.map(a=>row(cell('<strong>'+esc(a.title)+'</strong>'),cell(esc(a.owner)),cell(a.due),cell(pill(a.done?'Done':'Pending')),cell(button(a.done?'Reopen':'Complete','task',a.done?'ghost tiny':'primary tiny',a.id)))))+'</section>';
}
function schedule(){
 return title(pass()?'Wedding timeline':'Run of show','Track every milestone and keep the team aligned on timing.')+panel('Today’s schedule',s().timeline.filter(x=>x.done).length+' of '+s().timeline.length+' milestones completed',s().timeline.map(a=>'<div class="timelineitem"><time>'+a.time+'</time><strong>'+esc(a.title)+'</strong><span class="zone">'+esc(a.zone)+'</span>'+button(a.done?'✓ Done':'Mark done','timeline',a.done?'ghost tiny':'primary tiny',a.id)+'</div>').join(''));
}
function seating(){
 let cap=pass()?8:12, tables=[...new Set(s().guests.map(g=>g.table))].sort((a,b)=>a-b),meals=['Standard','Vegetarian','Vegan','Gluten-free'],total=s().guests.length;
 return title('Seating & meals','Track guest table assignments, capacity and dietary choices.',button('Edit guest details','view:guests','primary'))+
 '<div class="grid">'+panel('Meal requirements','All guest records (confirm accepted RSVPs before ordering)',meals.map((m,i)=>bar(m,s().guests.filter(g=>g.meal===m).length,total,['#329b78','#a8506f','#e6a23c','#727ed3'][i])).join(''))+panel('Guest seating','Current allocation',tile('Assigned',s().guests.filter(g=>g.table>0).length,total+' guests in register','▦'))+'</div><section class="panel"><h2>Table overview</h2><p>Designed for '+cap+' guests per table. Edit a guest to reassign seating.</p><div class="tablegrid">'+tables.map(n=>{let list=s().guests.filter(g=>g.table===n);return '<div class="seat"><strong>'+(n?'Table '+n:'Unassigned')+'</strong><small>'+list.length+(n?' / '+cap:'')+' guests</small><div class="bartrack"><i style="width:'+Math.min(100,pct(list.length,cap))+'%;background:'+(list.length>cap?'#d36178':'var(--accent)')+'"></i></div><small>'+esc(list.slice(0,3).map(g=>g.name).join(', '))+(list.length>3?' + '+(list.length-3)+' more':'')+'</small><div style="margin-top:10px">'+button('View guests','tablefilter','ghost tiny',n)+'</div></div>'}).join('')+'</div></section>';
}
function budget(){
 return title('Budget tracker','Track committed supplier costs against the event budget. Sample USD values only.')+'<div class="tiles">'+tile('Budget',fmt(t().budget),'Approved sample budget','$')+tile('Committed',fmt(cost()),'Supplier estimates','$')+tile('Remaining',fmt(t().budget-cost()),cost()>t().budget?'Over budget':'Uncommitted balance','$')+tile('Utilization',pct(cost(),t().budget)+'%','Budget committed','▥')+'</div><div class="grid">'+panel('Cost breakdown','Committed amount by supplier',s().vendors.map(v=>'<div class="activity"><span>'+esc(v.name)+'</span><strong>'+fmt(v.cost)+'</strong></div>').join(''))+panel('Budget position','Committed and remaining','<div class="hero" style="display:block"><b style="font-size:38px">'+pct(cost(),t().budget)+'%</b><div>Budget committed</div><div class="meter"><i style="width:'+Math.min(100,pct(cost(),t().budget))+'%"></i></div><p>'+fmt(cost())+' of '+fmt(t().budget)+'</p></div>')+'</div><section class="panel">'+table(['Supplier','Category','Committed estimate','Action'],s().vendors.map(v=>row(cell(esc(v.name)),cell(esc(v.category)),cell(fmt(v.cost)),cell(button('Edit cost','cost','ghost tiny',v.id)))))+'</section>';
}
function chat(){
 return title('Staff chat','Post one message for the team instead of repeating information across devices.')+panel('Event team','Messages are shared across open demo browsers while the instance runs. Do not enter real or sensitive details.','<div class="chatbox" id="messages">'+s().messages.map(m=>'<div class="message"><strong>'+esc(m.author)+'</strong><small>'+time(m.time)+'</small><p>'+esc(m.text)+'</p></div>').join('')+'</div><form class="chat-form" id="chatForm"><input id="author" required maxlength="40" placeholder="Demo staff name" value="Coordinator"><input id="message" required maxlength="220" placeholder="Type a sample update"><button class="primary">Send update</button></form>');
}
function reports(){
 return title('Reports & activity','Export attendance and operational records for client reporting.',button('Guest CSV','exportguests','primary')+button('Vendor CSV','exportvendors','ghost'))+'<div class="tiles">'+tile('Attendance',pct(count(),s().guests.length)+'%',count()+' recorded check-ins','✓')+tile('Vendor ready',pct(ready(),s().vendors.length)+'%',ready()+' ready','▣')+tile('Task completion',pct(done(),s().tasks.length)+'%',done()+' completed','✓')+tile('Budget remaining',fmt(t().budget-cost()),'Sample USD','$')+'</div><section class="panel"><h2>Activity log</h2><p>Timestamped changes recorded in the demo instance.</p>'+s().activity.map(a=>'<div class="activity"><span>'+esc(a.text)+'</span><small>'+time(a.time)+'</small></div>').join('')+'</section>';
}
const pages={dashboard,guests:guestList,vendors:vendorList,tasks:taskList,timeline:schedule,seating,budget,chat,reports};
function render(preserve=false){
 const active=document.activeElement, activeId=active?.id, pos=active?.selectionStart;const author=$('#author')?.value,message=$('#message')?.value;layout();$('#content').innerHTML='<div class="page">'+pages[view]()+'</div>';if(view==='chat'){if(author!==undefined)$('#author').value=author;if(message!==undefined)$('#message').value=message;$('#messages').scrollTop=$('#messages').scrollHeight}
 if(preserve&&activeId&&$('#'+activeId)){try{$('#'+activeId).focus();if(pos!==null&&pos!==undefined)$('#'+activeId).setSelectionRange(pos,pos)}catch{}}
}
function openView(n){view=n;query='';filter='All';page=0;render();window.scrollTo(0,0)}
function toast(msg){let el=$('#toast');el.textContent=msg;el.style.display='block';clearTimeout(errTimer);errTimer=setTimeout(()=>el.style.display='none',3000)}
async function refresh(force=false){try{let r=await fetch('/api/state');if(!r.ok)throw Error();let m=await r.json();if(!model||force||(!busy&&!modalOpen&&m.state.revision!==model.state.revision)){model=m;render(true)}else if($('#live'))$('#live').textContent='Live updates'}catch{if($('#live'))$('#live').textContent='Reconnecting';else $('#content').innerHTML='<div class="loading">Could not connect; retrying…</div>'}}
async function mutate(data,msg){if(busy)return;busy=true;try{let r=await fetch('/api/action',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)});let m=await r.json();if(!r.ok)throw Error(m.error);model=m;close();render(true);toast(msg||'Saved successfully')}catch(e){toast(e.message||'Could not save changes')}finally{busy=false}}
function dialog(title,content,action,id=''){
 modalOpen=true;$('#modal').innerHTML='<div class="overlay"><form class="dialog" id="dialogForm" role="dialog" aria-modal="true"><h2>'+esc(title)+'</h2>'+content+'<div class="dialog-actions"><button type="button" data-action="close" class="ghost">Cancel</button><button class="primary" type="submit">Save changes</button></div><input type="hidden" id="dialogAction" value="'+action+'"><input type="hidden" id="dialogId" value="'+esc(id)+'"></form></div>';
}
function close(){modalOpen=false;$('#modal').innerHTML=''}
const opts=(list,sel)=>list.map(x=>'<option '+(x===sel?'selected':'')+'>'+esc(x)+'</option>').join('');
function download(name,headers,rows){const csv=[headers,...rows].map(r=>r.map(v=>'"'+String(v??'').replace(/^[=+@-]/,"'$&").replaceAll('"','""')+'"').join(',')).join('\n');const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8;'}));a.download=name;a.click();URL.revokeObjectURL(a.href)}
document.addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b||!model)return;
 const n=b.dataset.view,a=b.dataset.action,id=b.dataset.id;if(n){openView(n);return}if(!a)return;
 if(a.startsWith('view:'))return openView(a.split(':')[1]);
 if(a==='refresh')return refresh(true);if(a==='close')return close();
 if(a==='reset'){if(confirm('Reset this fictional demo for everyone currently using it?'))mutate({action:'reset'},'Sample data reset');return}
 if(a==='prev'){if(page>0){page--;render()}return}if(a==='next'){let len=s().guests.filter(g=>[g.name,g.group,g.id,'Table '+g.table].join(' ').toLowerCase().includes(query.toLowerCase())&&(filter==='All'||filter==='Checked in'&&g.checked||filter==='Expected'&&!g.checked||filter==='VIP'&&g.vip||filter===g.rsvp)).length;if((page+1)*10<len){page++;render()}return}
 if(a==='check'){let g=s().guests.find(g=>g.id===id);return mutate({action:'check',id,checked:!g.checked},g.checked?'Check-in undone':g.name+' checked in')}
 if(a==='task'||a==='timeline'){let v=s()[a==='task'?'tasks':'timeline'].find(t=>t.id===Number(id));return mutate({action:a,id:Number(id),done:!v.done})}
 if(a==='newguest')return dialog('Add demo guest','<label>Name</label><input id="newName" required maxlength="80" placeholder="Fictional guest"><label>Family or group</label><input id="newGroup" required maxlength="80" placeholder="Sample household">','guest');
 if(a==='guestdetail'){let g=s().guests.find(g=>g.id===id);return dialog(g.name,'<label>RSVP</label><select id="rsvp">'+opts(['Accepted','Pending','Declined'],g.rsvp)+'</select><label>Meal preference</label><select id="meal">'+opts(['Standard','Vegetarian','Vegan','Gluten-free'],g.meal)+'</select><label>Table number (0 = unassigned)</label><input id="tableNum" type="number" min="0" max="60" required value="'+g.table+'">','guestdetail',id)}
 if(a==='editvendor'){let v=s().vendors.find(v=>v.id===Number(id));return dialog(v.name,'<label>Current status</label><select id="status">'+opts(Object.keys(statusColors),v.status)+'</select><label>Progress note</label><textarea id="note" maxlength="220" required>'+esc(v.note)+'</textarea>','vendor',id)}
 if(a==='cost'){let v=s().vendors.find(v=>v.id===Number(id));return dialog(v.name,'<label>Committed estimate (USD)</label><input type="number" id="costValue" min="0" max="1000000" required value="'+v.cost+'">','cost',id)}
 if(a==='tablefilter'){openView('guests');query='Table '+id;render();return}
 if(a==='exportguests')return download('guest-attendance.csv',['ID','Guest','Group','RSVP','Table','Meal','VIP','Checked in','Check-in timestamp'],s().guests.map(g=>[g.id,g.name,g.group,g.rsvp,g.table,g.meal,g.vip,g.checked,g.time]));
 if(a==='exportvendors')return download('vendor-tracking.csv',['Supplier','Category','Status','Arrival','Zone','Progress','Committed USD'],s().vendors.map(v=>[v.name,v.category,v.status,v.arrival,v.zone,v.note,v.cost]));
});
document.addEventListener('input',e=>{if(e.target.id==='search'){query=e.target.value;page=0;render(true)}});
document.addEventListener('change',e=>{if(e.target.id==='filter'){filter=e.target.value;page=0;render()}});
document.addEventListener('submit',e=>{e.preventDefault();if(e.target.id==='dialogForm'){let action=$('#dialogAction').value,id=$('#dialogId').value;if(action==='guest')mutate({action,name:$('#newName').value,group:$('#newGroup').value});if(action==='guestdetail')mutate({action,id,rsvp:$('#rsvp').value,meal:$('#meal').value,table:Number($('#tableNum').value)});if(action==='vendor')mutate({action,id:Number(id),status:$('#status').value,note:$('#note').value});if(action==='cost')mutate({action,id:Number(id),cost:Number($('#costValue').value)})}else if(e.target.id==='chatForm'){let text=$('#message').value;$('#message').value='';mutate({action:'chat',author:$('#author').value,text},'Message posted')}});
refresh();setInterval(()=>refresh(),2500);
