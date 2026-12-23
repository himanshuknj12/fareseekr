{
const $=i=>document.getElementById(i),f=$('rv'),types=[...f.querySelectorAll('[name=type]')];
const NEED={'Hotel':['Change dates','Cancel my booking','Correct a guest name','Check refund status','Get a copy of my confirmation','Something else'],'Car rental':['Change pick-up or drop-off','Cancel my booking','Correct the driver name','Check refund status','Get a copy of my confirmation','Something else']};
const type=()=>types.find(t=>t.checked)?.value;
const show=()=>{const t=type();if(!t)return;$('rvf').hidden=false;$('need').innerHTML=NEED[t].map(n=>`<option>${n}</option>`).join('')};
types.forEach(t=>t.onchange=show);
const q=new URLSearchParams(location.search).get('type');if(q){const t=types.find(t=>t.value.toLowerCase().startsWith(q.toLowerCase()));if(t)t.checked=true}
show();
f.addEventListener('input',e=>{$('rverr').textContent='';e.target.removeAttribute('aria-invalid')});
const bad=(m,i)=>{$('rverr').textContent=m;$(i).setAttribute('aria-invalid','true');$(i).focus()};
f.onsubmit=e=>{e.preventDefault();$('rverr').textContent='';const v={};
 for(const i of ['ref','fn','ln']){v[i]=$(i).value.trim();$(i).removeAttribute('aria-invalid')}
 if(!v.ref)return bad('Enter your booking number or customer reference number.','ref');
 if(/^\d{13,19}$/.test(v.ref.replace(/[\s-]/g,'')))return bad('That looks like a payment card number. Enter your booking number instead.','ref');
 if(!v.fn)return bad('Enter the first name on the booking.','fn');
 if(!v.ln)return bad('Enter the last name on the booking.','ln');
 const msg=`Booking type: ${type()}\nBooking or reference number: ${v.ref}\nFirst name: ${v.fn}\nLast name: ${v.ln}\nRequest: ${$('need').value}\n\nMore details:\n`;
 $('rvmsg').textContent=msg.trim().replace(/\n\nMore details:$/,'');
 const link=`mailto:support@fareseekr.com?subject=${encodeURIComponent(`${type()} booking ${v.ref}: ${$('need').value}`)}&body=${encodeURIComponent(msg)}`;
 $('rvmail').href=link;f.hidden=true;$('rvdone').hidden=false;$('rvdone').focus();location.href=link;
 if(window.CFG?.gtag&&typeof track=='function')track('reservation_help',{type:type()}); // never sends names or booking numbers
};
$('rvback').onclick=()=>{f.hidden=false;$('rvdone').hidden=true};
$('rvcopy').onclick=async()=>{try{await navigator.clipboard.writeText($('rvmsg').textContent);$('rvcopy').textContent='Copied'}catch{getSelection().selectAllChildren($('rvmsg'))}};
}
