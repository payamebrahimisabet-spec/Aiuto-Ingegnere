/* Aggiornamento automatico: confronta la versione della pagina con version.json, sempre letto dalla rete. */
(() => {
'use strict';
if(!/^https?:$/.test(location.protocol)||/claude/.test(location.hostname))return;
const mine=document.querySelector('.top small,footer small').textContent.replace('v','').trim();
let last=0;
const target=v=>{const u=new URL(location.href);u.searchParams.set('v',v);return u;};
async function check(first){
 if(Date.now()-last<30000)return;last=Date.now();
 try{
  const r=await fetch('version.json?t='+Date.now(),{cache:'no-store'});if(!r.ok)return;
  const v=String((await r.json()).version||'');
  // Se siamo già all'indirizzo della versione nuova non si riprova: evita ricariche a ripetizione.
  if(!/^\d+(\.\d+)*$/.test(v)||v===mine||new URLSearchParams(location.search).get('v')===v)return;
  // All'apertura si aggiorna subito; se l'app era già aperta si chiede, per non perdere i dati scritti.
  if(first&&!touched){location.replace(target(v));return;}
  if(document.querySelector('.update'))return;
  const b=document.createElement('button');b.type='button';b.className='update';b.textContent=`Nuova versione ${v}: tocca per aggiornare`;b.onclick=()=>location.replace(target(v));document.body.append(b);
 }catch{/* senza rete si continua con la versione presente */}
}
let touched=false;
document.addEventListener('input',()=>{touched=true;},{once:true});
check(true);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)check(false);});
addEventListener('pageshow',e=>{if(e.persisted)check(false);});
})();
