/* MORPH – Reserve Your Space. Front-end demonstration only:
   no backend, no real reservations, no payments, no personal information.
   All availability, schedules, capacities and prices are illustrative.
   Demo reservations are remembered only in this browser so "My reservations" can be shown. */
{
const $=id=>document.getElementById(id);
const esc=v=>String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const pad=n=>String(n).padStart(2,'0');
const ymd=d=>`${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
const parse=s=>{const[a,b,c]=s.split('-').map(Number);return new Date(a,b-1,c)};
const nice=s=>parse(s).toLocaleDateString('en-GB',{weekday:'short',day:'numeric',month:'long'});
const short=s=>parse(s).toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'});
const hm=t=>+t.slice(0,2);const hh=h=>pad(h)+':00';
const money=p=>p?`${p.toLocaleString('en')} EGP`:'Free';
const FLOOR={G:'Ground floor',U:'Upper floor',GU:'Ground floor · double-height'};
const HORIZON=60;

/* ---------- illustrative data, based on the MORPH program ---------- */
const HOURS=['09:00','10:00','11:00','12:00','13:00','14:00','15:00','16:00','17:00'];const CLOSE=18;
const ROOMS=[
 {id:'studio',t:'Design Studios',fn:'Design studios, review spaces and idea exchange',g:'sc',floor:'U',zone:'Zone 2 · Digital Transition',cap:24,img:'img/uj2.webp'},
 {id:'class',t:'Classrooms',fn:'Learning spaces and resources for collaboration',g:'sc',floor:'U',zone:'Zone 2 · Digital Transition',cap:30,img:'img/massing.webp'},
 {id:'ailab',t:'AI Labs',fn:'AI research, data resources and experimental environments',g:'af',floor:'U',zone:'Zone 3 · AI Adaptation',cap:16,img:'img/s2.webp'},
 {id:'fab',t:'Fabrication & Prototyping Lab',fn:'Fabrication, prototyping tools and material exploration',g:'af',floor:'U',zone:'Zone 3 · AI Adaptation',cap:12,img:'img/s3.webp'},
 {id:'forum',t:'Innovation Forum',fn:'Double-height forum for talks, presentations and events',g:'fo',floor:'GU',zone:'Zone 4 · Coexistence',cap:120,img:'img/uj4.webp'},
 {id:'cowork',t:'Coworking Space',fn:'Coworking, networking and innovation support',g:null,floor:null,zone:'Zone 4 · Coexistence',cap:20,img:'img/v1.webp'},
].map(x=>({...x,kind:'room',times:HOURS,durs:[1,2,3],where:x.t}));
const EXP=[
 {id:'exh',t:'AI & Interactive Exhibition',fn:'Immersive media art and AI exhibits',img:'img/s4.webp',where:'Gallery / Exhibition',floor:'G',zone:'Zone 1 · Human Order',dur:1,cap:40,price:150,times:['10:00','12:00','14:00','16:00']},
 {id:'wrk',t:'Creative Workshop',fn:'Turn ideas into prototypes through making and testing',img:'img/s3.webp',where:'Fabrication & Prototyping Lab',floor:'U',zone:'Zone 3 · AI Adaptation',dur:2,cap:12,price:350,times:['10:00','15:00']},
 {id:'lab',t:'Innovation Lab Session',fn:'Conceptual design, simulation and collaborative creation',img:'img/s2.webp',where:'AI Labs',floor:'U',zone:'Zone 3 · AI Adaptation',dur:1,cap:16,price:250,times:['11:00','14:00','17:00']},
 {id:'edu',t:'Educational Experience',fn:'Learning sessions in the studios and classrooms',img:'img/uj2.webp',where:'Studios / Classrooms',floor:'U',zone:'Zone 2 · Digital Transition',dur:1,cap:30,price:0,times:['09:00','13:00']},
 {id:'evt',t:'Public Event at the Forum',fn:'Talks and presentations under the rising roof',img:'img/uj4.webp',where:'Innovation Forum',floor:'GU',zone:'Zone 4 · Coexistence',dur:2,cap:120,price:0,times:['16:00']},
 {id:'tour',t:'Guided Architectural Tour',fn:'Walk the twisting street from human order to coexistence',img:'img/r2.webp',where:'Central Street',floor:'G',zone:'Zones 1 to 4',dur:1,cap:20,price:100,times:['10:00','13:00','16:00']},
].map(x=>({...x,kind:'exp',durs:[x.dur]}));
const ALL=[...ROOMS,...EXP];
const byId=id=>ALL.find(x=>x.id==id);
const loc=it=>it.floor?FLOOR[it.floor]:'Zone 4 · not drawn on the plan';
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
const STL={ok:'Available',low:'Limited',full:'Fully booked',na:'Not reservable'};

/* ---------- simulated availability (no server) ---------- */
const KEY='morph-demo-reservations-v2';let mem=[];
const store={all(){try{return JSON.parse(localStorage.getItem(KEY)||'[]')}catch(e){return mem}},save(a){mem=a;try{localStorage.setItem(KEY,JSON.stringify(a))}catch(e){}}};
const hash=s=>{let h=2166136261;for(const c of s){h^=c.charCodeAt(0);h=Math.imul(h,16777619)}return(h>>>0)/4294967295};
const isPast=(date,t)=>{const d=parse(date);d.setHours(hm(t),0);return d<=new Date()};
const covers=(b,h)=>h>=hm(b.time)&&h<hm(b.time)+b.dur;
function left(it,date,t,except){
 if(isPast(date,t))return 0;
 const x=hash(it.id+date+t);
 let used=it.kind=='room'?(x<.22?it.cap:0):Math.floor(x*x*it.cap);
 for(const b of store.all())if(b.status=='confirmed'&&b.item==it.id&&b.date==date&&b.ref!=except&&(it.kind=='room'?covers(b,hm(t)):b.time==t))used+=it.kind=='room'?it.cap:b.n;
 return Math.max(0,it.cap-used);
}
function slots(it,date,dur,except){
 return it.times.map(t=>{
  if(it.kind=='exp')return{t,left:left(it,date,t,except)};
  const h=hm(t);if(h+dur>CLOSE)return{t,left:0,late:1};
  let ok=it.cap;for(let i=0;i<dur;i++)ok=Math.min(ok,left(it,date,hh(h+i),except));return{t,left:ok};
 });
}
function status(items,date){const s=items.flatMap(it=>slots(it,date,it.durs[0]));const free=s.filter(x=>x.left>0).length;return !s.length?'na':free==0?'full':free/s.length<=.5?'low':'ok'}
function sampleRef(){const A='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';const u=new Uint8Array(5);crypto.getRandomValues(u);return 'DEMO-'+[...u].map(v=>A[v%A.length]).join('')}

/* ---------- cards ---------- */
const today=()=>ymd(new Date());
const firstOpen=()=>{const d=new Date();if(d.getHours()>=16)d.setDate(d.getDate()+1);return ymd(d)};
function card(it,d){const st=status([it],d),sl=slots(it,d,it.durs[0]);
 return`<article class="xc"><div class="ph"><img loading="lazy" src="${it.img}" alt="${esc(it.t)}"><span class="st ${st}">${STL[st]}</span>${it.kind=='exp'?`<span class="price">${money(it.price)}</span>`:''}</div>
 <div class="xb"><small>${esc(loc(it))} · ${esc(it.zone)}</small><h3>${esc(it.t)}</h3><p>${esc(it.fn)}</p>
 <ul class="facts"><li><b>${it.cap}</b>${it.kind=='room'?'capacity':'per session'}</li><li><b>${it.kind=='room'?'1–3 h':it.dur+' h'}</b>duration</li></ul>
 <div class="times">${sl.slice(0,6).map(x=>`<span class="${x.left?'':'off'}">${x.t}</span>`).join('')}</div>
 <button class="btn" data-book="${it.id}" data-date="${d}">Reserve now</button></div></article>`}
function drawCards(){const d=$('pdate').value||firstOpen();$('rooms').innerHTML=ROOMS.map(r=>card(r,d)).join('');$('xcards').innerHTML=EXP.map(e=>card(e,d)).join('');$('cdate').textContent=nice(d)}

/* ---------- interactive plan ---------- */
let floor='U',spot=null;
$('pdate').min=today();$('pdate').value=firstOpen();
{const mx=new Date();mx.setDate(mx.getDate()+HORIZON);$('pdate').max=ymd(mx)}
function drawPlan(){
 const d=$('pdate').value||firstOpen();
 document.querySelectorAll('#floors button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.f==floor));
 $('spots').innerHTML=SPOTS.filter(s=>s.f.includes(floor)).map(s=>{const st=s.rooms?status(s.rooms.map(byId),d):'na';
  return`<button class="spot ${st}${spot==s.k?' on':''}" style="left:${s.x}%;top:${s.y}%;width:${s.w}%;height:${s.h}%" data-k="${s.k}" aria-label="${esc(s.l)}: ${STL[st]}"><span>${esc(s.l)}</span></button>`}).join('');
 const s=SPOTS.find(x=>x.k==spot);
 $('rinfo').innerHTML=!s?`<p class="hint">Select a highlighted space on the plan.</p>`:!s.rooms?`<div class="ri fade"><div><span class="st na">Not reservable</span><h3>${esc(s.l)}</h3><p class="hint">Part of the public and service program.</p></div></div>`:
  s.rooms.map(byId).map(r=>`<div class="ri fade"><img src="${r.img}" alt="${esc(r.t)}"><div><span class="st ${status([r],d)}">${STL[status([r],d)]}</span><h3>${esc(r.t)}</h3><p class="hint">${esc(r.fn)}</p><p class="hint">${esc(loc(r))} · ${esc(r.zone)} · up to ${r.cap} people</p><button class="btn" data-book="${r.id}" data-date="${d}">Reserve now</button></div></div>`).join('');
 drawCards();
}
$('floors').addEventListener('click',e=>{const b=e.target.closest('button');if(b){floor=b.dataset.f;spot=null;drawPlan()}});
$('spots').addEventListener('click',e=>{const b=e.target.closest('.spot');if(b){spot=b.dataset.k;drawPlan();$('rinfo').scrollIntoView({behavior:'smooth',block:'nearest'})}});
$('pdate').addEventListener('change',drawPlan);

/* ---------- tabs ---------- */
function tab(n){document.querySelectorAll('#btabs button').forEach(b=>b.setAttribute('aria-selected',b.dataset.tab==n));
 ['space','exp','mine'].forEach(k=>$('p-'+k).hidden=k!=n);if(n=='mine')drawMine()}
document.addEventListener('click',e=>{const a=e.target.closest('[data-tab]');if(a)tab(a.dataset.tab)});

/* ---------- reservation pop-up ---------- */
let st={},cal;const dlg=$('bk');
function open(o){const it=byId(o.item);st={n:1,dur:it.durs[0],...o};if(st.date&&parse(st.date)<parse(today()))st.date=null;
 const d=st.date?parse(st.date):new Date();cal=new Date(d.getFullYear(),d.getMonth(),1);draw();if(!dlg.open)dlg.showModal()}
document.addEventListener('click',e=>{const b=e.target.closest('[data-book]');if(b)open({item:b.dataset.book,date:b.dataset.date})});
$('bkx').onclick=()=>dlg.close();
const maxN=()=>{const it=byId(st.item);if(it.kind=='room'||!st.time)return it.cap;return Math.min(it.cap,left(it,st.date,st.time,st.ref))};
function draw(){
 const it=byId(st.item);
 if(st.time&&st.date&&!slots(it,st.date,st.dur,st.ref).find(x=>x.t==st.time&&x.left))st.time=null;
 st.n=Math.max(1,Math.min(st.n,maxN()||1));
 $('bkk').textContent=st.ref?`Change reservation ${st.ref}`:it.kind=='room'?'Reserve your space':'Book an experience';
 $('bkh').textContent=it.t;
 $('bkb').innerHTML=`<div class="rz">
  <figure class="pv"><img src="${it.img}" alt="${esc(it.t)}"><figcaption><small>${esc(loc(it))} · ${esc(it.zone)}</small><p>${esc(it.fn)}</p><span>Up to ${it.cap} ${it.kind=='room'?'people':'visitors per session'}${it.kind=='exp'?' · '+money(it.price)+' per visitor':''}</span></figcaption></figure>
  <div class="ctl">
   <div class="blk"><h4>Date</h4>${calendar(it)}</div>
   <div class="blk"><h4>Duration</h4><div class="chips">${it.durs.map(d=>`<button class="chip" data-dur="${d}" aria-pressed="${d==st.dur}" ${it.durs.length==1?'disabled':''}>${d} hour${d>1?'s':''}</button>`).join('')}</div></div>
   <div class="blk"><h4>Time</h4>${st.date?`<div class="slots">${slots(it,st.date,st.dur,st.ref).map(x=>`<button class="slot" ${x.left?'':'disabled'} aria-pressed="${x.t==st.time}" data-slot="${x.t}">${x.t}<small>${x.left?(it.kind=='room'?'to '+hh(hm(x.t)+st.dur):x.left+' places'):x.late?'Too late':'Booked'}</small></button>`).join('')}</div>`:'<p class="hint">Choose a date first.</p>'}</div>
   <div class="blk"><h4>Visitors</h4><div class="ctr"><button data-n="-1" aria-label="Fewer visitors">−</button><output id="nv">${st.n}</output><button data-n="1" aria-label="More visitors">+</button><span class="hint">max ${maxN()}</span></div></div>
  </div></div>`;
 const ready=st.date&&st.time;
 $('bksum').innerHTML=ready?`${nice(st.date)} · ${st.time}–${hh(hm(st.time)+st.dur)} · ${st.n} visitor${st.n>1?'s':''}${it.price?' · '+money(it.price*st.n):''}`:'Choose a date and a time';
 $('bkn').disabled=!ready;$('bkn').textContent=st.ref?'Confirm change':'Confirm reservation';$('bkn').hidden=false;$('bksum').hidden=false;
}
function calendar(it){
 const t0=parse(today()),last=new Date(t0);last.setDate(last.getDate()+HORIZON);
 const y=cal.getFullYear(),m=cal.getMonth(),first=(new Date(y,m,1).getDay()+6)%7,days=new Date(y,m+1,0).getDate();
 let h=`<div class="cal"><div class="cm"><button data-cal="-1" aria-label="Previous month" ${new Date(y,m,1)<=t0?'disabled':''}>←</button><b>${cal.toLocaleDateString('en-GB',{month:'long',year:'numeric'})}</b><button data-cal="1" aria-label="Next month" ${new Date(y,m+1,1)>last?'disabled':''}>→</button></div><div class="cg">${['M','T','W','T','F','S','S'].map(d=>`<span>${d}</span>`).join('')}${'<i></i>'.repeat(first)}`;
 for(let d=1;d<=days;d++){const dt=new Date(y,m,d),k=ymd(dt);const out=dt<t0||dt>last;const s=out?'na':status([it],k);
  h+=`<button data-day="${k}" class="${s}" ${out||s=='full'?'disabled':''} aria-pressed="${k==st.date}" aria-label="${nice(k)}: ${out?'unavailable':STL[s]}">${d}</button>`}
 return h+'</div></div>';
}
$('bkb').addEventListener('click',e=>{
 const g=k=>e.target.closest(`[data-${k}]`);let x;
 if(x=g('cal')){cal.setMonth(cal.getMonth()+ +x.dataset.cal)}
 else if(x=g('day')){st.date=x.dataset.day;st.time=null}
 else if(x=g('dur')){st.dur=+x.dataset.dur}
 else if(x=g('slot')){st.time=x.dataset.slot}
 else if(x=g('n')){st.n=Math.max(1,Math.min(maxN(),st.n+ +x.dataset.n))}
 else return;
 draw();
});
$('bkn').onclick=async()=>{
 const it=byId(st.item);
 const ok=slots(it,st.date,st.dur,st.ref).find(x=>x.t==st.time&&x.left>=(it.kind=='room'?1:st.n));
 if(!ok||st.n>it.cap){st.time=null;draw();return}
 const all=store.all();const rec={item:st.item,date:st.date,time:st.time,dur:st.dur,n:st.n,status:'confirmed'};
 let b;const i=all.findIndex(r=>r.ref==st.ref);
 if(i>=0){b=all[i]={...all[i],...rec,changed:true}}else{b={...rec,ref:sampleRef()};all.push(b)}
 store.save(all);badge();
 $('bkn').hidden=true;$('bksum').hidden=true;
 $('bkb').innerHTML=`<div class="conf"><svg viewBox="0 0 240 120" aria-hidden="true">${Array.from({length:9},(_,i)=>`<path class="fr" style="animation-delay:${i*.07}s" d="M${20+i*22} 110 L${20+i*22+i*i*.9} 20" />`).join('')}</svg><h3>Reservation confirmed</h3><p class="hint">Demo reservation — not a real booking</p></div>`;
 await new Promise(r=>setTimeout(r,matchMedia('(prefers-reduced-motion: reduce)').matches?0:1400));
 showTicket(b);
};
async function showTicket(b){
 $('bkk').textContent='Your digital ticket';$('bkh').textContent=byId(b.item).t;$('bkn').hidden=true;$('bksum').hidden=true;
 $('bkb').innerHTML=`<div class="tkw rise">${await ticket(b)}</div><div class="tka"><button class="btn ghost" id="tdl">Download ticket</button><button class="btn ghost" id="tpr">Print ticket</button><button class="btn" id="tdone">Done</button></div><p class="hint" id="tmsg"></p>`;
 $('tdl').onclick=()=>download(b);$('tpr').onclick=()=>print(b);$('tdone').onclick=()=>dlg.close();
 if(!dlg.open)dlg.showModal();
}

/* ---------- digital ticket ---------- */
const imgCache={};
function dataURL(src){return imgCache[src]||(imgCache[src]=new Promise(res=>{const i=new Image();i.onload=()=>{const c=document.createElement('canvas');c.width=720;c.height=Math.round(720*i.naturalHeight/i.naturalWidth);c.getContext('2d').drawImage(i,0,0,c.width,c.height);try{res(c.toDataURL('image/jpeg',.85))}catch(x){res(src)}};i.onerror=()=>res('');i.src=src}))}
function fakeQR(seed){/* decorative pattern only: not a working QR code */
 const n=25;let d='';const fin=(x,y)=>`M${x} ${y}h7v7h-7zM${x+1} ${y+1}v5h5v-5zM${x+2} ${y+2}h3v3h-3z`;
 for(let r=0;r<n;r++)for(let c=0;c<n;c++){if((r<8&&c<8)||(r<8&&c>n-9)||(r>n-9&&c<8))continue;if(hash(seed+r+'.'+c)>.52)d+=`M${c} ${r}h1v1h-1z`}
 return{n,d:d+fin(0,0)+fin(n-7,0)+fin(0,n-7)}}
async function ticket(b){
 const it=byId(b.item),img=await dataURL(it.img),q=fakeQR(b.ref);
 const frames=Array.from({length:11},(_,i)=>{const x=20+i*24,s=i*i*.9;return`<path d="M${x} 392 L${x+s} 300 L${x+s+18} 300" fill="none" stroke="#d8b98f" stroke-width="3" stroke-opacity="${.35+i*.06}"/>`}).join('');
 const big=Array.from({length:14},(_,i)=>{const x=380+i*44,s=i*i*.55;return`<path d="M${x} 420 L${x+s} 250" stroke="#d8b98f" stroke-opacity=".07" stroke-width="10"/>`}).join('');
 const row=(x,y,l,v)=>`<text x="${x}" y="${y}" font-size="13" fill="#a8998a" font-family="Manrope,Arial,sans-serif">${l}</text><text x="${x}" y="${y+24}" font-size="19" font-weight="600" fill="#efe7dc" font-family="Manrope,Arial,sans-serif">${esc(v)}</text>`;
 const F='font-family="Manrope,Arial,sans-serif"';
 return`<svg class="tk" viewBox="0 0 1000 420" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Demo reservation ticket ${b.ref}">
 <defs><clipPath id="cl"><rect width="1000" height="420" rx="22"/></clipPath><clipPath id="ci"><rect width="360" height="420"/></clipPath><linearGradient id="gd" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#12100e" stop-opacity=".7"/><stop offset=".3" stop-color="#12100e" stop-opacity="0"/><stop offset=".55" stop-color="#12100e" stop-opacity="0"/><stop offset="1" stop-color="#12100e" stop-opacity=".92"/></linearGradient></defs>
 <g clip-path="url(#cl)"><rect width="1000" height="420" fill="#1b1815"/>${big}
 <image href="${img}" x="0" y="0" width="360" height="420" preserveAspectRatio="xMidYMid slice"/><rect width="360" height="420" fill="url(#gd)"/>
 <g clip-path="url(#ci)">${frames}</g>
 <text x="28" y="62" font-size="42" font-weight="800" fill="#f4ece1" font-family="Syne,Arial,sans-serif" letter-spacing="2">MORPH</text>
 <text x="30" y="88" font-size="14" fill="#e6d6bf" ${F}>The Twisting Street · New Cairo</text>
 <rect x="360" width="440" height="10" fill="#b8323f"/>
 <text x="392" y="54" font-size="13" fill="#e2707a" font-weight="700" ${F}>DEMO RESERVATION — NOT A REAL BOOKING</text>
 <text x="392" y="92" font-size="${it.t.length>24?24:28}" font-weight="700" fill="#efe7dc" font-family="Syne,Arial,sans-serif">${esc(it.t)}</text>
 ${row(392,140,'Location',`${it.where} · ${it.floor?FLOOR[it.floor].replace(' · double-height',''):'Zone 4'}`)}
 ${row(392,200,'Date',short(b.date))}${row(600,200,'Time',`${b.time} – ${hh(hm(b.time)+b.dur)}`)}
 ${row(392,260,'Visitors',String(b.n))}${row(600,260,'Duration',`${b.dur} hour${b.dur>1?'s':''}`)}
 ${row(392,320,'Sample reservation no.',b.ref)}
 <text x="392" y="394" font-size="12" fill="#a8998a" ${F}>Illustrative demonstration · not valid for entry</text>
 <line x1="800" y1="24" x2="800" y2="396" stroke="#4a4036" stroke-width="2" stroke-dasharray="6 7"/>
 <g transform="translate(830 118) scale(${140/(q.n+2)})"><rect width="${q.n+2}" height="${q.n+2}" rx="1" fill="#efe7dc"/><path transform="translate(1 1)" d="${q.d}" fill="#1b1815" fill-rule="evenodd"/></g>
 <text x="900" y="72" text-anchor="middle" font-size="13" fill="#a8998a" ${F}>Sample reservation</text>
 <text x="900" y="98" text-anchor="middle" font-size="20" font-weight="700" fill="#d8b98f" ${F} letter-spacing="1">${b.ref}</text>
 <text x="900" y="292" text-anchor="middle" font-size="12" fill="#a8998a" ${F}>Decorative code</text>
 <text x="900" y="310" text-anchor="middle" font-size="12" fill="#a8998a" ${F}>(not scannable)</text>
 </g></svg>`;
}
async function toPNG(b){const svg=await ticket(b);const u=URL.createObjectURL(new Blob([svg.replace('class="tk" ','')],{type:'image/svg+xml'}));
 const i=await new Promise((res,rej)=>{const im=new Image();im.onload=()=>res(im);im.onerror=rej;im.src=u});
 const c=document.createElement('canvas');c.width=2000;c.height=840;c.getContext('2d').drawImage(i,0,0,2000,840);URL.revokeObjectURL(u);return c}
const framed=()=>{try{return window.top!==window}catch(e){return true}};
const note=()=>{if(framed()&&$('tmsg'))$('tmsg').textContent='Download and print work on the published website.'};
async function download(b){try{const c=await toPNG(b);c.toBlob(bl=>{const a=document.createElement('a');a.href=URL.createObjectURL(bl);a.download=`MORPH-demo-ticket-${b.ref}.png`;document.body.appendChild(a);a.click();a.remove()},'image/png')}catch(x){}note()}
async function print(b){$('printTicket').innerHTML=await ticket(b);try{window.print()}catch(x){}note()}

/* ---------- my reservations ---------- */
const upcoming=b=>b.status=='confirmed'&&!isPast(b.date,b.time);
function badge(){const n=store.all().filter(upcoming).length;$('bcount').textContent=n?` (${n})`:''}
function drawMine(){
 const all=store.all().sort((a,b)=>(a.date+a.time).localeCompare(b.date+b.time));
 const up=all.filter(upcoming),past=all.filter(b=>!upcoming(b));
 const row=b=>{const it=byId(b.item);return`<article class="mb ${b.status}"><img src="${it.img}" alt=""><div><small>${b.ref}${b.status=='cancelled'?' · Cancelled':b.changed?' · Changed':''}</small><h3>${esc(it.t)}</h3><p>${nice(b.date)} · ${b.time}–${hh(hm(b.time)+b.dur)} · ${b.n} visitor${b.n>1?'s':''}</p></div>
  <div class="mba">${b.status=='confirmed'?`<button class="btn sm ghost" data-view="${b.ref}">Ticket</button>${upcoming(b)?`<button class="btn sm ghost" data-res="${b.ref}">Change</button><button class="btn sm ghost" data-can="${b.ref}">Cancel</button>`:''}`:''}</div></article>`};
 $('p-mine').innerHTML=all.length?`${up.length?up.map(row).join(''):'<p class="hint">No upcoming demo reservations.</p>'}${past.length?`<h3 class="hist">Past and cancelled</h3>${past.map(row).join('')}`:''}<p class="note">Demo reservations are kept only in this browser.</p>`:`<div class="empty"><h3>No reservations yet</h3><p class="hint">Reserve a space and your demo tickets will appear here.</p><button class="btn" data-tab="space">Reserve a space</button></div>`;
}
$('p-mine').addEventListener('click',e=>{
 const g=k=>e.target.closest(`[data-${k}]`);const all=store.all();const find=r=>all.find(b=>b.ref==r);let x;
 if(x=g('view'))showTicket(find(x.dataset.view));
 if(x=g('res')){const b=find(x.dataset.res);open({item:b.item,date:b.date,time:b.time,dur:b.dur,n:b.n,ref:b.ref})}
 if(x=g('can')){if(x.dataset.sure){const b=find(x.dataset.can);b.status='cancelled';store.save(all);badge();drawMine();drawCards()}else{x.dataset.sure=1;x.textContent='Confirm cancel';x.classList.add('warn')}}
});
dlg.addEventListener('close',()=>{if(!$('p-mine').hidden)drawMine();drawPlan()});

drawPlan();badge();
}
