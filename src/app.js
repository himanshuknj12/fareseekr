{
const C=window.CFG,$=i=>document.getElementById(i),B=document.body;
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const url=u=>/^https:\/\//.test(u||'')?esc(u):'';
const usd=n=>'$'+Math.round(n).toLocaleString('en-US');
const iso=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
const day=s=>{const[y,m,d]=s.split('-').map(Number);return new Date(y,m-1,d)};
const plus=(d,n)=>new Date(d.getFullYear(),d.getMonth(),d.getDate()+n);
const nice=d=>d.toLocaleDateString('en-US',{month:'short',day:'numeric'});
const tel=C.phone.replace(/[^\d+]/g,'');

/* ---------- Search form ---------- */
let tab=B.dataset.tab,place=null,list=[],trip={},max=0,run=0;const cmp=new Set();
const F={sort:'price',stars:new Set(),rate:0,free:false,meal:false};
$('adults').innerHTML=Array.from({length:12},(_,i)=>`<option${i==1?' selected':''}>${i+1}`).join('');
const now=new Date();$('d1').min=iso(now);$('d1').value=iso(plus(now,21));$('d2').value=iso(plus(now,24));
const KEY='fs-search',IDS=['place','d1','d2','rooms','adults','ages','pax','bags'];
try{const s=JSON.parse(sessionStorage.getItem(KEY));if(s&&s.d1>=iso(now)){IDS.forEach(i=>$(i).value=s[i]??$(i).value);place=s.p}}catch{}
const qs=new URLSearchParams(location.search);if(qs.get('t')=='cars')tab='cars';if(qs.get('place')){B.dataset.city=qs.get('place').slice(0,60)}
if(B.dataset.city){$('place').value=B.dataset.city;place=null}
const setTab=t=>{tab=t;$('f').className=t;for(const b of document.querySelectorAll('[data-tabbtn]'))b.setAttribute('aria-selected',b.dataset.tabbtn==t);$('l-place').textContent=t=='cars'?'Pick up at':'Where to';$('l-in').textContent=t=='cars'?'Pick up':'Check in';$('l-out').textContent=t=='cars'?'Drop off':'Check out'};
setTab(tab);
$('d1').onchange=()=>{const a=$('d1').value;if(!a)return;$('d2').min=iso(plus(day(a),1));if($('d2').value<=a)$('d2').value=iso(plus(day(a),3))};
for(const b of document.querySelectorAll('[data-tabbtn],[data-go]'))b.addEventListener('click',()=>{const t=b.dataset.tabbtn||b.dataset.go;if(t!=tab){setTab(t);if(!$('results').hidden)search()}});

/* place suggestions: built-in US list first, live place search after 3 letters */
let sug=[],at=-1,timer;
const showSug=()=>{$('sug').innerHTML=sug.map((s,i)=>`<li role="option" id="s${i}" aria-selected="${i==at}">${esc(s.name)}${s.sub?` <small>${esc(s.sub)}</small>`:''}</li>`).join('');$('sug').hidden=!sug.length;$('place').setAttribute('aria-expanded',!!sug.length);at>=0?$('place').setAttribute('aria-activedescendant','s'+at):$('place').removeAttribute('aria-activedescendant')};
const pick=i=>{place=sug[i];$('place').value=place.name;sug=[];at=-1;showSug()};
$('place').oninput=()=>{place=null;at=-1;const q=$('place').value.trim().toLowerCase();sug=q?PLACES.filter(p=>(p[0]+', '+p[1]).toLowerCase().startsWith(q)||p[2].toLowerCase()==q).slice(0,6).map(p=>({name:p[0]+', '+p[1],sub:p[2],iata:p[2]})):[];showSug();clearTimeout(timer);
 if(!C.demo&&q.length>1&&sug.length<6)timer=setTimeout(async()=>{try{const L=await loadCities();if($('place').value.trim().toLowerCase()!=q)return;const k=plain(q);sug=[...sug,...L.filter(c=>plain(c.name).startsWith(k)&&!sug.some(s=>s.name==c.name)).slice(0,7-sug.length)];showSug()}catch{}},120)};
$('place').onkeydown=e=>{if(!sug.length)return;if(e.key=='ArrowDown'||e.key=='ArrowUp'){e.preventDefault();at=(at+(e.key=='ArrowDown'?1:-1)+sug.length)%sug.length;showSug()}else if(e.key=='Enter'){e.preventDefault();pick(Math.max(at,0))}else if(e.key=='Escape'){sug=[];showSug()}};
$('sug').onpointerdown=e=>{const li=e.target.closest('li');if(li){e.preventDefault();pick(+li.id.slice(1))}};
$('place').onblur=()=>{sug=[];showSug()};
$('f').onsubmit=e=>{e.preventDefault();search(true)};

/* ---------- Sample data, used only when CFG.demo is on ---------- */
const N=['The Juniper House','Marlow Suites','Palm & Post Hotel','Hotel Alder','Copperline Inn','The Wexley','Sunrow Lodge','Harbor Finch Hotel','Tenfold Suites','The Larkspur','Blue Mesa Inn','Orchard Street Hotel','Hotel Calloway','Stillwater Suites','The Quarter Mile','Bayberry Inn','Northlight Hotel','The Penrose'];
function sample(city,nights,rooms){let s=[...city].reduce((a,c)=>(a*31+c.charCodeAt(0))>>>0,7);const r=()=>(s=(s*1664525+1013904223)>>>0)/2**32;
 return N.map((name,i)=>{const stars=2+Math.floor(r()*3.99),rate=(55+stars*stars*11+r()*70)*nights*rooms*1.13,offers=[['Standard Queen',1,0],['Standard King, flexible',1.12,1],['Deluxe King with breakfast',1.3,1]].map(([room,m,f],j)=>({room,board:j==2?'Breakfast included':'Room only',refundable:!!f||i%4==0,cancelBy:null,total:rate*m,later:i%5==2?28*nights*rooms:0,taxUnknown:false})).map(o=>({...o,total:o.total+o.later}));
 return{id:'s'+i,name,addr:['Downtown','Airport area','Convention district','Old town','Uptown'][i%5]+', '+city,photo:'',stars,rating:+(6.6+stars*.45+r()*.9).toFixed(1),reviews:80+Math.floor(r()*2400),offers}})}
const art=i=>{const p=[['#8fd0f5','#ef4a37','#ffd34d'],['#ffd9a0','#1555b8','#fff0b8'],['#b9e6dc','#c93325','#fff6e6'],['#ffc0a8','#0f6e8c','#ffd34d'],['#a9c4f5','#123a7a','#ffe3a6']][i%5],w=5+i%3,h=3+i%4,x=110-w*13;let o='';for(let a=0;a<w;a++)for(let b=0;b<h;b++)o+=`<path fill="${(a*3+b*5+i)%4?p[2]:'#ffffff66'}" d="M${x+6+a*26} ${166-h*30+b*30}h14v17h-14z"/>`;return`<svg viewBox="0 0 220 200" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><path fill="${p[0]}" d="M0 0h220v200H0z"/><circle cx="${40+i*37%140}" cy="42" r="20" fill="#fff0b8"/><path fill="${p[1]}" d="M${x} ${156-h*30}h${w*26}v${h*30+30}h-${w*26}z"/><path fill="#00000022" d="M${x+w*26-22} ${156-h*30}h22v${h*30+30}h-22z"/>${o}<path fill="#39415a" d="M0 184h220v16H0z"/></svg>`};

/* ---------- Search ---------- */
async function search(scroll){
 const q=$('place').value.trim(),a=$('d1').value,b=$('d2').value;$('err').textContent='';
 if(!q||!a||!b||b<=a){$('err').textContent=!q?'Enter a city or airport.':'Choose an end date after the start date.';return}
 if(!place){const m=PLACES.find(p=>(p[0]+', '+p[1]).toLowerCase()==q.toLowerCase()||p[2].toLowerCase()==q.toLowerCase());if(m)place={name:m[0]+', '+m[1],iata:m[2]}}
 const nights=Math.round((day(b)-day(a))/864e5),ages=$('ages').value;
 trip={place:place?.name||q,iata:place?.iata||'',a,b,nights,rooms:+$('rooms').value,adults:+$('adults').value,ages};
 try{sessionStorage.setItem(KEY,JSON.stringify({...Object.fromEntries(IDS.map(i=>[i,$(i).value])),p:place}))}catch{}
 const R=$('results'),me=++run;R.hidden=false;cmp.clear();tray();track('search',{search_term:trip.place,type:tab});
 if(tab=='cars'){cars()}else{
  if(trip.adults<trip.rooms){$('err').textContent='Each room needs at least one adult.';return}
  R.innerHTML='<p class="empty">Checking rates for your dates…</p>';
  try{
   if(C.demo)list=sample(trip.place,nights,trip.rooms);
   else{const at=spot(await loadCities().catch(()=>{throw Error('City list did not load. Please try again.')}),trip.place);if(me!=run)return;if(!at)throw Error('We could not find that US city. Try the city and state, such as Austin, TX.');const p=new URLSearchParams({place:at.name,lat:at.lat,lng:at.lng,r:at.r,checkin:a,checkout:b,rooms:trip.rooms,adults:trip.adults,ages});const r=await fetch('/api/hotels?'+p),j=await r.json();if(me!=run)return;if(!r.ok)throw Error(j.error);list=j.hotels;trip.occ=j.occupancies;trip.at=j.at;
    // saved results can outlive a free cancellation deadline
    const now=new Date().toISOString().slice(0,10);for(const h of list)for(const o of h.offers)if(o.refundable&&o.cancelBy&&o.cancelBy.slice(0,10)<=now){o.refundable=false;o.cancelBy=null}}
   max=Math.ceil(Math.max(0,...list.map(night)));F.stars.clear();F.rate=0;F.free=F.meal=false;hotels()
  }catch(e){if(me!=run)return;R.innerHTML=`<div class="empty"><h3>${esc(e.message||'Rates did not load.')}</h3><a class="btn" href="tel:${tel}" data-call="error">Call ${esc(C.phone)}</a></div>`}
 }
 if(scroll)R.scrollIntoView();
}
const best=h=>h.offers.filter(o=>(!F.free||o.refundable)&&(!F.meal||/breakfast|board|inclusive/i.test(o.board)&&!/room only/i.test(o.board)))[0];
const night=h=>h.offers[0].total/trip.nights/trip.rooms;
const median=()=>{const s=list.map(night).sort((a,b)=>a-b),m=s.length>>1;return s.length%2?s[m]:(s[m-1]+s[m])/2};
const seen=()=>trip.at?new Date(trip.at).toLocaleDateString('en-US',{month:'long',day:'numeric'}):'';
const banner=()=>C.demo?'<p class="note">Sample hotels and prices, to show how the page works. Live rates replace them once the API key is added.</p>':C.test?'<p class="note">Test rates from the supplier. They are not for sale yet, so please do not rely on them.</p>':'';

function hotels(){
 const R=$('results');if(!list.length){R.innerHTML=`<div class="empty"><h3>No rooms came back for those dates</h3><p>Try different dates or a nearby city.</p></div>`;return}
 const top=Math.ceil(Math.max(...list.map(night))),lo=Math.min(...list.map(night)),bins=Array(18).fill(0);list.forEach(h=>bins[Math.min(17,Math.floor((night(h)-lo)/(top-lo||1)*18))]++);const hi=Math.max(...bins);
 R.innerHTML=`${banner()}<div class="rh"><div><h2>${esc(trip.place)}</h2><p>${nice(day(trip.a))} to ${nice(day(trip.b))}, ${trip.nights} night${trip.nights>1?'s':''}, ${trip.rooms} room${trip.rooms>1?'s':''}, ${trip.adults} adult${trip.adults>1?'s':''}</p></div><select class="sort" id="sort" aria-label="Sort hotels"><option value="price">Lowest total<option value="rating">Best guest rating<option value="stars">Most stars<option value="value">Best rating for the price</select></div>
 <div class="stats"><div><b>${usd(lo)}</b><span>lowest per night</span></div><div><b>${usd(median())}</b><span>median per night</span></div><div><div class="hist" id="hist" aria-hidden="true">${bins.map((n,i)=>`<i data-v="${lo+(top-lo)*i/18}" style="height:${n/hi*100}%"></i>`).join('')}</div><input type="range" id="maxp" aria-label="Highest nightly price" min="${Math.ceil(lo)}" max="${top}" value="${max}"><span id="maxl"></span></div></div>
 <div class="grid"><div class="filters"><fieldset><legend>Booking terms</legend><label><input type="checkbox" id="free">Free hotel cancellation</label><label><input type="checkbox" id="meal">Breakfast or meals</label></fieldset><fieldset><legend>Hotel class</legend>${[5,4,3,2].map(n=>`<label><input type="checkbox" id="st${n}" value="${n}">${n} stars</label>`).join('')}</fieldset><fieldset><legend>Guest rating</legend>${[[0,'Any'],[7,'7 or higher'],[8,'8 or higher'],[9,'9 or higher']].map(([v,t])=>`<label><input type="radio" name="gr" id="gr${v}" value="${v}"${v?'':' checked'}>${t}</label>`).join('')}</fieldset></div><div id="cards"></div></div>`;
 $('sort').value=F.sort;$('sort').onchange=e=>{F.sort=e.target.value;cards()};$('maxp').oninput=e=>{max=+e.target.value;cards()};
 R.querySelector('.filters').onchange=()=>{F.free=$('free').checked;F.meal=$('meal').checked;F.stars=new Set([5,4,3,2].filter(n=>$('st'+n).checked));F.rate=+R.querySelector('[name=gr]:checked').value;cards()};
 $('cards').onchange=e=>{const i=e.target.dataset.cmp;if(!i)return;e.target.checked?cmp.add(i):cmp.delete(i);if(cmp.size>3){cmp.delete(i);e.target.checked=false}tray()};
 $('cards').onclick=e=>{const b=e.target.closest('[data-open]');if(b)detail(b.dataset.open);if(e.target.id=='reset'){max=top;hotelsReset()}};cards()}
function hotelsReset(){F.stars.clear();F.rate=0;F.free=F.meal=false;hotels()}
const facts=h=>[h.stars?h.stars+' stars':'',h.addr].filter(Boolean).map(esc).join(', ');
const terms=o=>`${o.refundable?`<span class="good">Free hotel cancellation${o.cancelBy?' until '+esc(cut(o.cancelBy)):''}</span>`:'<span>Non-refundable</span>'}${o.board?`<span>${esc(o.board)}</span>`:''}`;
const cut=s=>{const d=/^\d{4}-\d\d-\d\d/.test(s)&&day(s.slice(0,10));return d?nice(d):''};
const taxes=o=>(o.service?`Includes our ${usd(o.service)} service fee`:'')+(o.later?`${o.service?' and ':'Includes '}${usd(o.later)} due at the property. Tax on that may be extra`:o.taxUnknown?'. Local taxes may be due at the property':o.service?', taxes and hotel fees':'Taxes and fees included');
function cards(){
 $('maxl').textContent=`Up to ${usd(max)} per night`;for(const i of $('hist').children)i.className=+i.dataset.v<=max?'on':'';
 const m=median(),V=list.map(h=>({h,o:best(h)})).filter(({h,o})=>o&&o.total/trip.nights/trip.rooms<=max+1&&(!F.stars.size||F.stars.has(Math.floor(h.stars)))&&h.rating>=F.rate);
 const S={price:(x,y)=>x.o.total-y.o.total,rating:(x,y)=>y.h.rating-x.h.rating,stars:(x,y)=>y.h.stars-x.h.stars||x.o.total-y.o.total,value:(x,y)=>y.h.rating**3/y.o.total-x.h.rating**3/x.o.total};V.sort(S[F.sort]);
 $('cards').innerHTML=`<p style="margin-bottom:10px">Showing ${Math.min(V.length,60)} of ${list.length} hotels. Totals include our <a href="/service-fees">service fee</a>, which is non-refundable.${seen()?` Prices were checked on ${seen()} and may have changed. We confirm today’s total before you pay.`:''}</p>`+(V.slice(0,60).map(({h,o})=>{const n=o.total/trip.nights/trip.rooms,d=Math.round((1-n/m)*100);
 return`<article class="card"><div class="pic">${url(h.photo)?`<img loading="lazy" alt="" src="${url(h.photo)}">`:art(list.indexOf(h))}</div><div class="mid"><h3>${esc(h.name)}</h3><p>${facts(h)}</p>${h.rating?`<p style="margin-top:8px"><span class="score">${h.rating.toFixed(1)}</span> ${h.reviews?h.reviews.toLocaleString('en-US')+' reviews':'guest rating'}</p>`:''}<div class="tags">${terms(o)}${d>=10?`<span class="good">${d}% below the median here</span>`:''}</div></div>
 <div class="price"><b>${usd(o.total)}</b><span>total, ${usd(n)} a night${trip.rooms>1?' per room':''}</span><span>${taxes(o)}</span><button class="btn" data-open="${esc(h.id)}">View rooms</button><label class="cmp"><input type="checkbox" id="c-${esc(h.id)}" data-cmp="${esc(h.id)}"${cmp.has(h.id)?' checked':''}>Compare</label></div></article>`}).join('')||'<div class="empty"><h3>No hotels match those filters</h3><button class="btn" id="reset">Clear filters</button></div>')}

function tray(){const t=$('tray');t.hidden=!cmp.size;t.innerHTML=`<span>${cmp.size} of 3 picked</span><button class="btn" id="cgo"${cmp.size<2?' disabled style="opacity:.5"':''}>Compare</button><button class="x" id="cx">Clear</button>`;$('cgo').onclick=compare;$('cx').onclick=()=>{cmp.clear();tray();cards()}}
const open=h=>{const d=$('dlg');d.innerHTML=`<div class="dp">${h}</div>`;if(!d.open)d.showModal();$('close').onclick=()=>d.close()};
$('dlg').onclick=e=>{if(e.target==$('dlg'))$('dlg').close()};
const head=(t,s='')=>`<div class="dt"><div><h2 id="dh">${t}</h2>${s}</div><button class="btn alt" id="close">Close</button></div>`;
function compare(){const L=[...cmp].map(i=>list.find(h=>h.id==i)),row=(t,f)=>`<tr><th>${t}</th>${L.map(h=>`<td>${f(h,best(h)||h.offers[0])}</td>`).join('')}</tr>`;
 open(head('Compare hotels')+`<div class="scroll"><table>${row('Hotel',h=>`<b>${esc(h.name)}</b>`)}${row('Total',(h,o)=>`<b>${usd(o.total)}</b>`)}${row('Per night',(h,o)=>usd(o.total/trip.nights/trip.rooms))}${row('Rating',h=>h.rating?h.rating.toFixed(1):'Not rated')}${row('Class',h=>h.stars?h.stars+' stars':'Not listed')}${row('Hotel cancellation',(h,o)=>o.refundable?'Free':'Non-refundable')}${row('Meals',(h,o)=>esc(o.board||'Not listed'))}${seen()?row('Price checked',()=>seen()):''}${row('Our service fee',(h,o)=>o.service?usd(o.service):'')}${row('Taxes and fees',(h,o)=>taxes(o))}${row('',h=>`<button class="btn" data-open="${esc(h.id)}">View rooms</button>`)}</table></div>`);
 $('dlg').querySelector('table').onclick=e=>{const b=e.target.closest('[data-open]');if(b)detail(b.dataset.open)}}
const wl=h=>{if(!C.wl||C.demo)return'';const p=new URLSearchParams({checkin:trip.a,checkout:trip.b,occupancies:btoa(JSON.stringify((trip.occ||[]).map(o=>({adults:o.adults,children:o.children||[]}))))});return`${C.wl.replace(/\/$/,'')}/hotels/${encodeURIComponent(h.id)}?${p}`};
async function detail(id){const h=list.find(x=>x.id==id),w=wl(h);track('view_item',{item_id:id,value:h.offers[0].total,currency:'USD'});
 open(head(esc(h.name),`<p>${facts(h)}</p>`)+`<div id="more"></div>${h.offers.map(o=>`<div class="offer"><div><h3>${esc(o.room)}</h3><div class="tags">${terms(o)}</div></div><div><b>${usd(o.total)}</b><p>${trip.nights} night${trip.nights>1?'s':''}, ${trip.rooms} room${trip.rooms>1?'s':''}</p><p>${taxes(o)}</p></div></div>`).join('')}<div class="act">${url(w)?`<a class="btn" href="${esc(w)}" data-book="hotel">Book online</a>`:''}<a class="btn bl" href="tel:${tel}" data-call="hotel">Call to book: ${esc(C.phone)}</a></div><p>${seen()?`Price checked on ${seen()}. `:''}Prices and rooms can change until a booking is confirmed. The agent will confirm the final total before you pay. Our <a href="/service-fees">service fee</a> is not refunded if you cancel, even when the hotel cancellation is free.</p>`);
 if(C.demo)return;try{const r=await fetch('/api/hotel?id='+encodeURIComponent(id));if(!r.ok||!$('more'))return;const d=await r.json();const low=d.fees?.length&&h.offers.some(o=>o.later/trip.nights/trip.rooms<8);$('more').innerHTML=`${low?`<p class="note" style="margin:14px 0 0">This hotel mentions a mandatory fee that our supplier may not have included. Call us to confirm the full total before you book. The hotel says: “${esc(d.fees[0])}”</p>`:''}<div class="ph">${d.photos.filter(url).map(p=>`<img loading="lazy" alt="" src="${url(p)}">`).join('')}</div><p>${esc(d.about)}</p>${d.facilities.length?`<p><b>Facilities:</b> ${d.facilities.map(esc).join(', ')}</p>`:''}${d.notes?`<p><b>Good to know:</b> ${esc(d.notes)}</p>`:''}`}catch{}}

/* ---------- Cars: class finder, then a partner link or phone. No invented prices, even in sample mode. ---------- */
const CARS=[['Economy',4,1,'32 to 40 mpg','City trips and the lowest fuel cost','#ffd34d',0],['Midsize',5,2,'30 to 38 mpg','Two or three people with luggage','#ef4a37',1],['Full-size',5,3,'27 to 34 mpg','Long highway drives','#0f6e8c',1],['Compact SUV',5,3,'26 to 33 mpg','Families and light mountain roads','#1d8a5f',2],['Standard SUV',5,4,'21 to 27 mpg','More bags, or snow country','#1555b8',2],['Minivan',7,4,'20 to 28 mpg','Groups of six or seven','#c93325',3],['Large SUV',8,5,'16 to 21 mpg','Eight seats and full luggage','#39415a',2],['Convertible',4,1,'22 to 30 mpg','Coast roads for two','#ff8a5c',4]];
const ROOF=['M66 62 88 36q4-4 10-4h34q8 0 13 5l22 25z','M60 62 88 36q5-4 12-4h40q8 0 14 5l28 25z','M44 62 58 30q3-6 10-6h84q8 0 13 6l20 32z','M34 62 46 26q3-7 11-7h106q10 0 17 8l28 35z','M118 62 136 38l5 2-12 22z'];
const carArt=(c,r)=>`<svg viewBox="0 0 240 120" aria-hidden="true"><path fill="#39415a" d="M0 98h240v22H0z"/><path fill="${c}" d="M${r==3?24:30} 96V${r==2||r==3?64:70}q0-8 10-9h150q26 3 28 22V96z"/><path fill="${c}" d="${ROOF[r]}"/><path fill="#cfeaf8" transform="translate(${r==4?6:12} 7) scale(.9)" d="${ROOF[r]}"/><path fill="#0002" d="M${r==3?24:30} 84h188v12h-188z"/><g fill="#1b2136"><circle cx="70" cy="97" r="15"/><circle cx="180" cy="97" r="15"/></g><g fill="#d5dbe8"><circle cx="70" cy="97" r="7"/><circle cx="180" cy="97" r="7"/></g></svg>`;
function cars(){const p=+$('pax').value,g=+$('bags').value,fits=c=>c[1]>=p&&c[2]>=g,first=CARS.find(fits),L=[...CARS].sort((a,b)=>fits(b)-fits(a));
 const link=C.car&&!C.demo?C.car.replace('{place}',encodeURIComponent(trip.place)).replace('{iata}',encodeURIComponent(trip.iata)).replace('{pickup}',trip.a).replace('{dropoff}',trip.b):'';
 $('results').innerHTML=`<div class="rh"><div><h2>Rental cars in ${esc(trip.place)}</h2><p>${nice(day(trip.a))} to ${nice(day(trip.b))}, ${trip.nights} day${trip.nights>1?'s':''}, ${p} traveler${p>1?'s':''}, ${g} large bag${g==1?'':'s'}. ${first?`The smallest class that fits is ${first[0].toLowerCase()}.`:'You will probably need two cars.'}</p></div></div>
 <div class="cg">${L.map(c=>`<article class="car${c==first?' fit':''}">${carArt(c[5],c[6])}<div><h3>${c[0]}</h3><p>${c[4]}</p><div class="tags"><span>${c[1]} seats</span><span>${c[2]} large bag${c[2]>1?'s':''}</span><span>${c[3]}</span></div><p class="${fits(c)?'good':''}">${fits(c)?(c==first?'Best fit for your group':'Fits your group'):'Too small for your group'}</p>${url(link)?`<a class="btn" href="${esc(link)}" rel="sponsored" data-book="car">See live prices</a>`:`<a class="btn" href="tel:${tel}" data-call="car">Call for prices</a>`}</div></article>`).join('')}</div><p style="margin-top:14px;color:var(--mut)">Seats, bags and fuel use are typical for each class. The exact model depends on the rental company.</p>`}

/* ---------- City links ---------- */
const slug=s=>s.toLowerCase().replace(/[^a-z]+/g,'-').replace(/^-|-$/g,'');
$('citylist').innerHTML=PLACES.filter(p=>p[3]).map(p=>{const k=['hotels','cars'].map((t,i)=>`<a href="${C.demo?'#search':`/${i?'car-rentals':'hotels'}/${slug(p[0])}`}" data-city="${p[0]}, ${p[1]}" data-t="${t}">${i?'Cars':p[0]}</a>`);return`<div>${k.join('')}</div>`}).join('');
$('citylist').onclick=e=>{const a=e.target.closest('a');if(!a||!C.demo)return;e.preventDefault();setTab(a.dataset.t);place=null;$('place').value=a.dataset.city;search(true)};
if(C.demo&&!$('place').value)$('place').value='Las Vegas, NV';
if(C.demo||B.dataset.city)search();
}
