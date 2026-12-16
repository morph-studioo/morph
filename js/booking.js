/* MORPH booking prototype.
   All data below is demonstration data. Bookings are kept in this browser (localStorage).
   To go live, replace the `api` object with calls to a booking service (auth, payments,
   QR validation); the rest of the interface only talks to `api`. */
{
const $=id=>document.getElementById(id);
const esc=v=>String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const pad=n=>String(n).padStart(2,'0');
const ymd=d=>`${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
const parse=s=>{const[a,b,c]=s.split('-').map(Number);return new Date(a,b-1,c)};
const nice=s=>parse(s).toLocaleDateString('en-GB',{weekday:'short',day:'numeric',month:'long',year:'numeric'});
const money=p=>p?`${p.toLocaleString('en')} EGP`:'Free';
const FLOOR={G:'Ground floor',U:'Upper floor',GU:'Ground floor, double-height'};
const HORIZON=60;

/* ---------- demonstration data, based on the MORPH program ---------- */
const EXP=[
 {id:'exh',t:'AI & Interactive Exhibition',d:'Immersive media art and AI exhibits exploring creativity, technology and society.',img:'img/s4.webp',where:'Gallery / Exhibition',floor:'G',zone:'Zone 1 · Human Order',dur:60,cap:40,price:150,times:['10:00','12:00','14:00','16:00','18:00']},
 {id:'wrk',t:'Creative Workshop',d:'Turn ideas into prototypes through making, testing and iteration.',img:'img/s3.webp',where:'Fabrication & Prototyping',floor:'U',zone:'Zone 3 · AI Adaptation',dur:120,cap:12,price:350,times:['10:00','15:00']},
 {id:'lab',t:'Innovation Lab Session',d:'Conceptual design, simulation and collaborative creation in the digital lab.',img:'img/s2.webp',where:'AI Labs',floor:'U',zone:'Zone 3 · AI Adaptation',dur:90,cap:16,price:250,times:['11:00','14:00','17:00']},
 {id:'edu',t:'Educational Experience',d:'Learning sessions in the studios and classrooms of the digital transition zone.',img:'img/uj2.webp',where:'Studios / Classrooms',floor:'U',zone:'Zone 2 · Digital Transition',dur:90,cap:30,price:0,times:['09:30','13:30']},
 {id:'evt',t:'Public Event at the Forum',d:'Talks and presentations under the rising roof of the double-height forum.',img:'img/uj4.webp',where:'Innovation Forum',floor:'GU',zone:'Zone 4 · Coexistence',dur:120,cap:120,price:0,times:['19:00']},
 {id:'tour',t:'Guided Architectural Tour',d:'Walk the twisting street from human order to coexistence.',img:'img/r2.webp',where:'Central Street',floor:'G',zone:'Zones 1 to 4',dur:60,cap:20,price:100,times:['10:30','13:00','16:30']},
].map(x=>({...x,kind:'exp'}));
const RT=['09:00','11:00','14:00','16:00'];
const ROOMS=[
 {id:'studio',t:'Design Studios',g:'sc',floor:'U',zone:'Zone 2 · Digital Transition',cap:24,img:'img/uj2.webp',fac:['Design studio','Review space','Idea exchange']},
 {id:'class',t:'Classrooms',g:'sc',floor:'U',zone:'Zone 2 · Digital Transition',cap:30,img:'img/massing.webp',fac:['Learning space','Learning resources','Collaboration']},
 {id:'ailab',t:'AI Labs',g:'af',floor:'U',zone:'Zone 3 · AI Adaptation (controlled zone)',cap:16,img:'img/s2.webp',fac:['AI research lab','Data resources','Experimental environment']},
 {id:'fab',t:'Fabrication & Prototyping Lab',g:'af',floor:'U',zone:'Zone 3 · AI Adaptation (controlled zone)',cap:12,img:'img/s3.webp',fac:['Fabrication facilities','Prototyping tools','Material exploration']},
 {id:'forum',t:'Innovation Forum',g:'fo',floor:'GU',zone:'Zone 4 · Coexistence',cap:120,img:'img/uj4.webp',fac:['Double-height space','Skylight daylight','Presentations & events']},
 {id:'cowork',t:'Coworking Space',g:null,floor:null,zone:'Zone 4 · Coexistence',cap:20,img:'img/v1.webp',fac:['Coworking','Networking','Innovation support']},
].map(x=>({...x,kind:'room',dur:120,times:RT,price:0,where:x.t}));
const ALL=[...EXP,...ROOMS];
const byId=id=>ALL.find(x=>x.id==id);
const loc=it=>it.kind=='room'?(it.floor?FLOOR[it.floor]:'Location not drawn on the plan'):FLOOR[it.floor];
/* hotspots on the schematic plan, in % of the image */
const SPOTS=[
 {k:'entrance',l:'Entrance',f:'G',x:1,y:20,w:21,h:34},
 {k:'street',l:'Central Street',f:'GU',x:22,y:35,w:58,h:18},
 {k:'gallery',l:'Gallery / Exhibition',f:'G',x:7,y:55,w:16,h:20},
 {k:'library',l:'Library',f:'G',x:23,y:55,w:19,h:20},
 {k:'admin',l:'Administration',f:'G',x:42,y:55,w:20,h:20},
 {k:'services',l:'Services / Storage',f:'G',x:62,y:55,w:18,h:20},
 {k:'sc',l:'Studios / Classrooms',f:'U',x:23,y:5,w:24.5,h:28,rooms:['studio','class']},
 {k:'af',l:'AI Labs / Fabrication',f:'U',x:47.5,y:4,w:23.5,h:29,rooms:['ailab','fab']},
 {k:'fo',l:'Innovation Forum',f:'GU',x:80,y:4,w:11,h:72,rooms:['forum']},
];

/* ---------- storage + api (swap point for a real backend) ---------- */
const KEY='morph-bookings-v1';let mem=[];
const store={all(){try{return JSON.parse(localStorage.getItem(KEY)||'[]')}catch(e){return mem}},save(a){mem=a;try{localStorage.setItem(KEY,JSON.stringify(a))}catch(e){}}};
const hash=s=>{let h=2166136261;for(const c of s){h^=c.charCodeAt(0);h=Math.imul(h,16777619)}return(h>>>0)/4294967295};
const isPast=(date,t)=>{const[a,b]=t.split(':').map(Number);const d=parse(date);d.setHours(a,b);return d<=new Date()};
const api={
 left(it,date,t,except){
  if(isPast(date,t))return 0;
  const h=hash(it.id+date+t);
  let used=it.kind=='room'?(h<.3?it.cap:0):Math.floor(h*h*it.cap);
  for(const b of store.all())if(b.status=='confirmed'&&b.item==it.id&&b.date==date&&b.time==t&&b.ref!=except)used+=it.kind=='room'?it.cap:b.n;
  return Math.max(0,it.cap-used);
 },
 slots(it,date,except){return it.times.map(t=>({t,left:api.left(it,date,t,except)}))},
 status(items,date){const s=items.flatMap(it=>api.slots(it,date));const free=s.filter(x=>x.left>0).length;return !s.length?'na':free==0?'full':free/s.length<=.5?'low':'ok'},
 save(b){
  const it=byId(b.item);if(!it)throw Error('Unknown item');
  if(b.n<1||b.n>it.cap)throw Error(`This space holds up to ${it.cap} visitors.`);
  const left=api.left(it,b.date,b.time,b.ref);
  if(it.kind=='room'?left<1:left<b.n)throw Error('That time slot has just filled up. Please choose another.');
  const all=store.all();const i=all.findIndex(x=>x.ref==b.ref);
  const rec={...b,status:'confirmed',kind:it.kind};
  if(i>=0)all[i]={...all[i],...rec,rescheduled:true};else all.push({...rec,ref:newRef(all),created:Date.now()});
  store.save(all);return i>=0?all[i]:all[all.length-1];
 },
 cancel(ref){const all=store.all();const b=all.find(x=>x.ref==ref);if(b){b.status='cancelled';store.save(all)}},
};
function newRef(all){const A='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';let r;do{const u=new Uint8Array(6);crypto.getRandomValues(u);r='MRP-'+[...u].map(v=>A[v%A.length]).join('')}while(all.some(b=>b.ref==r));return r}

/* ---------- experience + room cards ---------- */
const today=()=>ymd(new Date());
const firstOpen=()=>{const d=new Date();if(d.getHours()>=16)d.setDate(d.getDate()+1);return ymd(d)};
$('xcards').innerHTML=EXP.map(e=>`<article class="xc"><div class="ph"><img loading="lazy" src="${e.img}" alt="${esc(e.t)}"><span class="price">${money(e.price)}</span></div>
 <div class="xb"><small>${esc(e.where)} · ${FLOOR[e.floor]}</small><h3>${esc(e.t)}</h3><p>${esc(e.d)}</p>
 <ul class="facts"><li><b>${e.dur} min</b>duration</li><li><b>${e.cap}</b>max visitors</li><li><b>${e.times.length}</b>sessions daily</li></ul>
 <div class="times">${e.times.map(t=>`<span>${t}</span>`).join('')}</div>
 <button class="btn" data-book="${e.id}">Book now</button></div></article>`).join('');
const roomCards=()=>{const d=$('pdate').value||firstOpen();$('rooms').innerHTML=ROOMS.map(r=>{const st=api.status([r],d);return`<article class="xc"><div class="ph"><img loading="lazy" src="${r.img}" alt="${esc(r.t)}"><span class="st ${st}">${STL[st]}</span></div>
 <div class="xb"><small>${esc(loc(r))} · ${esc(r.zone)}</small><h3>${esc(r.t)}</h3>
 <ul class="facts"><li><b>${r.cap}</b>capacity</li><li><b>2 h</b>per booking</li></ul>
 <div class="times">${r.fac.map(f=>`<span>${esc(f)}</span>`).join('')}</div>
 <button class="btn" data-book="${r.id}" data-date="${d}">Reserve</button></div></article>`}).join('')};
const STL={ok:'Available',low:'Limited',full:'Fully booked',na:'Not reservable'};

/* ---------- interactive plan ---------- */
let floor='U',spot=null;
$('pdate').min=today();$('pdate').value=firstOpen();
const mx=new Date();mx.setDate(mx.getDate()+HORIZON);$('pdate').max=ymd(mx);
function drawPlan(){
 const d=$('pdate').value||today();
 document.querySelectorAll('#floors button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.f==floor));
 $('spots').innerHTML=SPOTS.filter(s=>s.f.includes(floor)).map(s=>{const st=s.rooms?api.status(s.rooms.map(byId),d):'na';
  return`<button class="spot ${st}${spot==s.k?' on':''}" style="left:${s.x}%;top:${s.y}%;width:${s.w}%;height:${s.h}%" data-k="${s.k}" aria-label="${esc(s.l)}: ${STL[st]}"><span>${esc(s.l)}</span></button>`}).join('');
 drawInfo();roomCards();
}
function drawInfo(){
 const s=SPOTS.find(x=>x.k==spot),d=$('pdate').value||today();
 if(!s){$('rinfo').innerHTML=`<p class="hint">Select a space on the plan to see its availability on ${nice(d)}.</p>`;return}
 if(!s.rooms){$('rinfo').innerHTML=`<div class="ri"><div><span class="st na">Not reservable</span><h3>${esc(s.l)}</h3><p class="hint">Part of the public and service program of MORPH; it can't be reserved.</p></div></div>`;return}
 $('rinfo').innerHTML=s.rooms.map(byId).map(r=>{const sl=api.slots(r,d);return`<div class="ri fade"><img src="${r.img}" alt="${esc(r.t)}"><div>
  <span class="st ${api.status([r],d)}">${STL[api.status([r],d)]}</span><h3>${esc(r.t)}</h3>
  <p class="hint">${esc(loc(r))} · ${esc(r.zone)} · up to ${r.cap} people</p>
  <div class="times">${r.fac.map(f=>`<span>${esc(f)}</span>`).join('')}</div>
  <div class="slots">${sl.map(x=>`<button class="slot" ${x.left?'':'disabled'} data-book="${r.id}" data-date="${d}" data-time="${x.t}">${x.t}<small>${x.left?'Available':'Booked'}</small></button>`).join('')}</div>
 </div></div>`}).join('');
}
$('floors').addEventListener('click',e=>{const b=e.target.closest('button');if(b){floor=b.dataset.f;spot=null;drawPlan()}});
$('spots').addEventListener('click',e=>{const b=e.target.closest('.spot');if(b){spot=b.dataset.k;drawPlan()}});
$('pdate').addEventListener('change',drawPlan);

/* ---------- tabs ---------- */
function tab(n){document.querySelectorAll('#btabs button').forEach(b=>b.setAttribute('aria-selected',b.dataset.tab==n));
 ['exp','space','mine'].forEach(k=>$('p-'+k).hidden=k!=n);if(n=='mine')drawMine();if(n=='space')drawPlan()}
document.addEventListener('click',e=>{const a=e.target.closest('[data-tab]');if(a){tab(a.dataset.tab)}});

/* ---------- booking flow ---------- */
const STEPS=['Choose','Date','Time','Visitors','Details','Review','Ticket'];
let st={},step=1,cal;
const dlg=$('bk');
function open(o){st={n:1,...o};step=st.step||1;delete st.step;const d=st.date?parse(st.date):new Date();cal=new Date(d.getFullYear(),d.getMonth(),1);render();if(!dlg.open)dlg.showModal()}
document.addEventListener('click',e=>{const b=e.target.closest('[data-book]');if(!b)return;
 const o={item:b.dataset.book};if(b.dataset.date)o.date=b.dataset.date;
 o.step=b.dataset.time?4:2;if(b.dataset.time)o.time=b.dataset.time;open(o)});
$('bkx').onclick=()=>dlg.close();
$('bkp').onclick=()=>{if(step>1&&step<7){step--;render()}};
$('bkn').onclick=next;
function err(m){$('bkerr').textContent=m||''}
function next(){
 const it=byId(st.item);
 if(step==1&&!it)return err('Choose an experience or a space.');
 if(step==2&&!st.date)return err('Choose a date.');
 if(step==3){if(!st.time)return err('Choose a time slot.');if(!api.left(it,st.date,st.time,st.ref))return err('That slot is no longer available.')}
 if(step==4){const m=maxN();if(st.n<1||st.n>m)return err(`Choose between 1 and ${m} visitors.`)}
 if(step==5){st.name=$('fn').value.trim();st.email=$('fe').value.trim();st.phone=$('fp').value.trim();
  if(!st.name)return err('Enter the visitor name.');if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(st.email))return err('Enter a valid email address.')}
 if(step==6){try{const b=api.save({ref:st.ref,item:st.item,date:st.date,time:st.time,n:st.n,name:st.name,email:st.email,phone:st.phone});st.ref=b.ref;st.done=b;badge()}catch(x){return err(x.message)}}
 if(step==7){dlg.close();return}
 step++;render();
}
const maxN=()=>{const it=byId(st.item);return it.kind=='room'?it.cap:Math.min(it.cap,api.left(it,st.date,st.time,st.ref))};
function render(){
 const it=byId(st.item);
 $('bkk').textContent=st.ref&&step<7?`Rescheduling ${st.ref}`:'Book your experience';
 $('bkh').textContent=it?it.t:'Choose an experience or space';
 $('stp').innerHTML=STEPS.map((s,i)=>`<li class="${i+1<step?'d':i+1==step?'c':''}"><b>${pad(i+1)}</b>${s}</li>`).join('');
 $('bkp').hidden=step==1||step==7||(st.ref&&step==2&&!st.done);
 $('bkn').textContent=step==6?(st.ref?'Confirm new time':'Confirm reservation'):step==7?'Done':'Continue';
 const B=$('bkb');B.className='fade';void B.offsetWidth;
 if(step==1)B.innerHTML=`<div class="pick">${ALL.map(x=>`<button class="pk" aria-pressed="${x.id==st.item}" data-pick="${x.id}"><img src="${x.img}" alt=""><span><b>${esc(x.t)}</b><small>${x.kind=='exp'?'Experience':'Space'} · ${esc(loc(x))}</small></span></button>`).join('')}</div>`;
 if(step==2)B.innerHTML=calendar(it);
 if(step==3)B.innerHTML=`<p class="hint">${nice(st.date)}</p><div class="slots big">${api.slots(it,st.date,st.ref).map(x=>`<button class="slot" ${x.left?'':'disabled'} aria-pressed="${x.t==st.time}" data-slot="${x.t}">${x.t}<small>${!x.left?(isPast(st.date,x.t)?'Passed':'Fully booked'):it.kind=='room'?'Available':`${x.left} places left`}</small></button>`).join('')}</div><p class="hint">${it.dur} minutes per ${it.kind=='room'?'booking':'session'}.</p>`;
 if(step==4){st.n=Math.min(st.n,maxN());B.innerHTML=`<div class="ctr"><button id="nm" aria-label="Fewer visitors">−</button><output id="nv">${st.n}</output><button id="np" aria-label="More visitors">+</button></div><p class="hint" style="text-align:center">Up to ${maxN()} ${it.kind=='room'?`people (room capacity)`:'visitors for this session'}${it.price?` · ${money(it.price)} per visitor · total <b id="nt">${money(it.price*st.n)}</b>`:' · free admission'}</p>`}
 if(step==5)B.innerHTML=`<div class="frm"><label>Full name<input id="fn" autocomplete="name" value="${esc(st.name||'')}"></label><label>Email<input id="fe" type="email" autocomplete="email" value="${esc(st.email||'')}"></label><label>Phone (optional)<input id="fp" type="tel" autocomplete="tel" value="${esc(st.phone||'')}"></label></div>`;
 if(step==6)B.innerHTML=`<dl class="rev">${[['Booking',it.t],['Location',`${it.where} · ${loc(it)}`],['Date',nice(st.date)],['Time',`${st.time} · ${it.dur} min`],['Visitors',st.n],['Name',st.name],['Email',st.email],['Total',it.price?money(it.price*st.n):'Free']].map(r=>`<div><dt>${r[0]}</dt><dd>${esc(r[1])}</dd></div>`).join('')}</dl><p class="hint">Demonstration booking: no payment is taken, and the total would be paid at the center.</p>`;
 if(step==7){B.innerHTML=`<div class="tkw" id="tkw"><p class="hint">Generating your ticket…</p></div><div class="tka"><button class="btn ghost" id="tdl">Download ticket</button><button class="btn ghost" id="tpr">Print ticket</button></div><p class="hint" id="tmsg"></p>`;ticket(st.done).then(svg=>{$('tkw').innerHTML=svg});$('tdl').onclick=()=>download(st.done);$('tpr').onclick=()=>print(st.done)}
 err();
}
function calendar(it){
 const t0=parse(today()),last=new Date(t0);last.setDate(last.getDate()+HORIZON);
 const y=cal.getFullYear(),m=cal.getMonth(),first=(new Date(y,m,1).getDay()+6)%7,days=new Date(y,m+1,0).getDate();
 let h=`<div class="cal"><div class="cm"><button data-cal="-1" aria-label="Previous month" ${new Date(y,m,1)<=t0?'disabled':''}>←</button><b>${cal.toLocaleDateString('en-GB',{month:'long',year:'numeric'})}</b><button data-cal="1" aria-label="Next month" ${new Date(y,m+1,1)>last?'disabled':''}>→</button></div><div class="cg">${['Mo','Tu','We','Th','Fr','Sa','Su'].map(d=>`<span>${d}</span>`).join('')}${'<i></i>'.repeat(first)}`;
 for(let d=1;d<=days;d++){const dt=new Date(y,m,d),k=ymd(dt);const out=dt<t0||dt>last;const s=out?'na':api.status([it],k);
  h+=`<button data-day="${k}" class="${s}" ${out||s=='full'?'disabled':''} aria-pressed="${k==st.date}" aria-label="${nice(k)}: ${out?'unavailable':STL[s]}">${d}</button>`}
 return h+`</div><div class="legend"><span class="ok">Available</span><span class="low">Limited</span><span class="full">Fully booked</span></div></div>`;
}
$('bkb').addEventListener('click',e=>{
 const p=e.target.closest('[data-pick]');if(p){st.item=p.dataset.pick;st.time=null;render()}
 const c=e.target.closest('[data-cal]');if(c){cal.setMonth(cal.getMonth()+ +c.dataset.cal);render()}
 const d=e.target.closest('[data-day]');if(d){st.date=d.dataset.day;st.time=null;render()}
 const s=e.target.closest('[data-slot]');if(s){st.time=s.dataset.slot;render()}
 if(e.target.id=='nm'||e.target.id=='np'){st.n=Math.max(1,Math.min(maxN(),st.n+(e.target.id=='np'?1:-1)));const it=byId(st.item);$('nv').textContent=st.n;if($('nt'))$('nt').textContent=money(it.price*st.n)}
});
dlg.addEventListener('keydown',e=>{if(e.key=='Enter'&&e.target.tagName=='INPUT'){e.preventDefault();next()}});

/* ---------- digital ticket ---------- */
const imgCache={};
function dataURL(src){return imgCache[src]||(imgCache[src]=new Promise(res=>{const i=new Image();i.onload=()=>{const c=document.createElement('canvas');c.width=720;c.height=Math.round(720*i.naturalHeight/i.naturalWidth);c.getContext('2d').drawImage(i,0,0,c.width,c.height);try{res(c.toDataURL('image/jpeg',.85))}catch(x){res(src)}};i.onerror=()=>res('');i.src=src}))}
function qrPath(text){if(typeof qrcode!='function')return'';const q=qrcode(0,'M');q.addData(text);q.make();const n=q.getModuleCount();let d='';for(let r=0;r<n;r++)for(let c=0;c<n;c++)if(q.isDark(r,c))d+=`M${c} ${r}h1v1h-1z`;return{d,n}}
async function ticket(b){
 const it=byId(b.item),img=await dataURL(it.img),q=qrPath('MORPH|'+b.ref);
 const frames=Array.from({length:11},(_,i)=>{const x=20+i*24,s=i*i*.9;return`<path d="M${x} 392 L${x+s} 300 L${x+s+18} 300" fill="none" stroke="#d8b98f" stroke-width="3" stroke-opacity="${.35+i*.06}"/>`}).join('');
 const row=(x,y,l,v)=>`<text x="${x}" y="${y}" font-size="13" fill="#7a6b5c" font-family="Manrope,Arial,sans-serif">${l}</text><text x="${x}" y="${y+24}" font-size="19" font-weight="600" fill="#1a1612" font-family="Manrope,Arial,sans-serif">${esc(v)}</text>`;
 const name=esc(it.t),vis=b.name.length>34?b.name.slice(0,33)+'…':b.name;
 return`<svg class="tk" viewBox="0 0 1000 420" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Ticket ${b.ref}">
 <defs><clipPath id="cl"><rect width="1000" height="420" rx="22"/></clipPath><clipPath id="ci"><rect width="360" height="420"/></clipPath><linearGradient id="gd" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#12100e" stop-opacity=".7"/><stop offset=".3" stop-color="#12100e" stop-opacity="0"/><stop offset=".55" stop-color="#12100e" stop-opacity="0"/><stop offset="1" stop-color="#12100e" stop-opacity=".92"/></linearGradient></defs>
 <g clip-path="url(#cl)"><rect width="1000" height="420" fill="#f3eee7"/>
 <image href="${img}" x="0" y="0" width="360" height="420" preserveAspectRatio="xMidYMid slice"/><rect width="360" height="420" fill="url(#gd)"/>
 <g clip-path="url(#ci)">${frames}</g>
 <text x="28" y="62" font-size="42" font-weight="800" fill="#f4ece1" font-family="Syne,Arial,sans-serif" letter-spacing="2">MORPH</text>
 <text x="30" y="88" font-size="14" fill="#e6d6bf" font-family="Manrope,Arial,sans-serif">The Twisting Street · New Cairo</text>
 <rect x="360" width="440" height="10" fill="#b8323f"/>
 <text x="392" y="56" font-size="13" fill="#b8323f" font-weight="700" font-family="Manrope,Arial,sans-serif">${it.kind=='room'?'SPACE RESERVATION':'EXPERIENCE TICKET'}</text>
 <text x="392" y="92" font-size="${it.t.length>24?24:28}" font-weight="700" fill="#1a1612" font-family="Syne,Arial,sans-serif">${name}</text>
 ${row(392,140,'Visitor',vis)}${row(392,200,'Date',parse(b.date).toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'}))}${row(600,200,'Time',b.time)}
 ${row(392,260,'Location',`${it.where} · ${it.floor?FLOOR[it.floor].replace(', double-height',''):'Zone 4'}`)}${row(392,320,'Visitors',String(b.n))}${row(600,320,'Admission',it.price?money(it.price*b.n):'Free')}
 <text x="392" y="392" font-size="12" fill="#7a6b5c" font-family="Manrope,Arial,sans-serif">Demonstration ticket · not valid for entry</text>
 <line x1="800" y1="24" x2="800" y2="396" stroke="#cfc3b3" stroke-width="2" stroke-dasharray="6 7"/>
 <circle cx="800" cy="0" r="16" fill="#12100e" fill-opacity=".08"/><circle cx="800" cy="420" r="16" fill="#12100e" fill-opacity=".08"/>
 ${q?`<g transform="translate(826 120) scale(${148/(q.n+2)})"><rect width="${q.n+2}" height="${q.n+2}" fill="#fff"/><path transform="translate(1 1)" d="${q.d}" fill="#1a1612"/></g>`:''}
 <text x="900" y="70" text-anchor="middle" font-size="13" fill="#7a6b5c" font-family="Manrope,Arial,sans-serif">Booking reference</text>
 <text x="900" y="98" text-anchor="middle" font-size="21" font-weight="700" fill="#b8323f" font-family="Manrope,Arial,sans-serif" letter-spacing="1">${b.ref}</text>
 <text x="900" y="300" text-anchor="middle" font-size="12" fill="#7a6b5c" font-family="Manrope,Arial,sans-serif">Scan at the entrance</text>
 </g></svg>`;
}
async function toPNG(b){const svg=await ticket(b);const blob=new Blob([svg.replace('class="tk" ','')],{type:'image/svg+xml'});const u=URL.createObjectURL(blob);
 const i=await new Promise((res,rej)=>{const im=new Image();im.onload=()=>res(im);im.onerror=rej;im.src=u});
 const c=document.createElement('canvas');c.width=2000;c.height=840;c.getContext('2d').drawImage(i,0,0,2000,840);URL.revokeObjectURL(u);return c}
const framed=()=>{try{return window.top!==window}catch(e){return true}};
async function download(b){try{const c=await toPNG(b);c.toBlob(bl=>{const a=document.createElement('a');a.href=URL.createObjectURL(bl);a.download=`MORPH-ticket-${b.ref}.png`;document.body.appendChild(a);a.click();a.remove()},'image/png')}catch(x){}
 if(framed()&&$('tmsg'))$('tmsg').textContent='If nothing downloads here, open the published website: downloads and printing work there.'}
async function print(b){$('printTicket').innerHTML=await ticket(b);try{window.print()}catch(x){}
 if(framed()&&$('tmsg'))$('tmsg').textContent='If no print dialog appears here, open the published website: downloads and printing work there.'}

/* ---------- my bookings ---------- */
const upcoming=b=>b.status=='confirmed'&&!isPast(b.date,b.time);
function badge(){const n=store.all().filter(upcoming).length;$('bcount').textContent=n?` (${n})`:''}
function drawMine(){
 const all=store.all().sort((a,b)=>(a.date+a.time).localeCompare(b.date+b.time));
 const up=all.filter(upcoming),past=all.filter(b=>!upcoming(b));
 const card=b=>{const it=byId(b.item);return`<article class="mb ${b.status}"><img src="${it.img}" alt=""><div><small>${b.ref}${b.status=='cancelled'?' · Cancelled':b.rescheduled?' · Rescheduled':''}</small><h3>${esc(it.t)}</h3><p>${nice(b.date)} · ${b.time} · ${b.n} visitor${b.n>1?'s':''}<br>${esc(it.where)} · ${esc(loc(it))}</p></div>
  <div class="mba">${b.status=='confirmed'?`<button class="btn sm ghost" data-view="${b.ref}">View ticket</button><button class="btn sm ghost" data-dl="${b.ref}">Download</button>${upcoming(b)?`<button class="btn sm ghost" data-res="${b.ref}">Reschedule</button><button class="btn sm ghost" data-can="${b.ref}">Cancel</button>`:''}`:''}</div></article>`};
 $('p-mine').innerHTML=all.length?`${up.length?up.map(card).join(''):'<p class="hint">No upcoming bookings.</p>'}${past.length?`<h3 class="hist">Past and cancelled</h3>${past.map(card).join('')}`:''}`:`<div class="empty"><h3>No bookings yet</h3><p class="hint">Book an experience or reserve a space and your tickets will appear here.</p><button class="btn" data-tab="exp">Explore experiences</button></div>`;
}
$('p-mine').addEventListener('click',e=>{
 const g=k=>e.target.closest(`[data-${k}]`)?.dataset[k];const all=store.all();const find=r=>all.find(b=>b.ref==r);
 if(g('view')){const b=find(g('view'));st={...b,done:b};step=7;render();dlg.showModal()}
 if(g('dl'))download(find(g('dl')));
 if(g('res')){const b=find(g('res'));open({item:b.item,date:b.date,n:b.n,name:b.name,email:b.email,phone:b.phone,ref:b.ref,step:2})}
 if(g('can')){const btn=e.target.closest('[data-can]');if(btn.dataset.sure){api.cancel(btn.dataset.can);badge();drawMine();roomCards()}else{btn.dataset.sure=1;btn.textContent='Confirm cancel';btn.classList.add('warn')}}
});
dlg.addEventListener('close',()=>{if(!$('p-mine').hidden)drawMine();if(!$('p-space').hidden)drawPlan();else roomCards()});

roomCards();badge();
}
