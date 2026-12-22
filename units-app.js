(() => {
'use strict';
const U=aiutoUnits,C=U.categories,$=id=>document.getElementById(id),KEY='aiuto-unita';
const cat=$('cat'),from=$('from'),to=$('to'),value=$('value'),search=$('search'),format=$('format'),digits=$('digits'),patm=$('patm');
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
let st={cat:'pressure',pairs:{},recent:[],text:'1',format:'auto',digits:6};
try{const o=JSON.parse(localStorage.getItem(KEY));if(o&&C[o.cat])st={...st,...o,recent:(o.recent||[]).filter(x=>C[x])};}catch{}
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(st));}catch{}};
const names=k=>C[k][1].map(u=>u[0]);
const pair=()=>{const p=st.pairs[st.cat],n=names(st.cat);return p&&n.includes(p[0])&&n.includes(p[1])?p:[C[st.cat][2],C[st.cat][3]];};
const SUP={'-':'⁻',0:'⁰',1:'¹',2:'²',3:'³',4:'⁴',5:'⁵',6:'⁶',7:'⁷',8:'⁸',9:'⁹'};
const power=(m,e)=>`${m.replace('.',',')}·10${[...String(e)].map(c=>SUP[c]).join('')}`;
function show(n,mode=st.format,d=st.digits){
 if(!Number.isFinite(n))return '—';
 let s;
 if(n===0)s='0';
 else if(mode==='fixed'||mode==='grouped')s=new Intl.NumberFormat('it-IT',{minimumFractionDigits:d,maximumFractionDigits:d,useGrouping:mode==='grouped'?'always':false}).format(n);
 else{
  const p=Math.max(1,d),a=Math.abs(n),[m,e]=n.toExponential(mode==='auto'?p-1:p-1).split('e');let x=Number(e);
  if(mode==='sci')s=power(m,x);
  else if(mode==='eng'){const k=((x%3)+3)%3,q=x-k;let r=Number(n.toPrecision(p))/10**q;s=power(r.toFixed(Math.max(0,p-1-k)),q);}
  else if(a<1e-4||a>=1e9)s=power(String(Number(m)),x);
  else s=new Intl.NumberFormat('it-IT',{maximumSignificantDigits:p,useGrouping:false}).format(n);
 }
 return s.replace('-','−');
}
// Accetta 1234,5 · 1234.5 · 1.234,5 · 1,2e3
function parse(t){
 let s=t.trim().replace('−','-').replace(/\s/g,'');
 if(/^[+-]?[1-9]\d{0,2}\.\d{3}$/.test(s))return NaN;
 if(/^[+-]?\d{1,3}(\.\d{3})+,\d+$/.test(s)||/^[+-]?\d{1,3}(\.\d{3}){2,}$/.test(s))s=s.replace(/\./g,'');
 s=s.replace(',','.');
 return /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i.test(s)?Number(s):NaN;
}
function options(el,list,selected){el.innerHTML=list.map(n=>`<option${n===selected?' selected':''}>${esc(n)}</option>`).join('');}
function fillCategories(){
 const all=Object.keys(C).sort((a,b)=>C[a][0].localeCompare(C[b][0],'it')),opt=k=>`<option value="${k}">${C[k][0]}</option>`;
 cat.innerHTML=all.map(opt).join('');cat.value=st.cat;
 const r=st.recent.filter(k=>k!==st.cat).slice(0,5);
 $('recent').innerHTML=r.length?'<span>Recenti</span>'+r.map(k=>`<button type="button" class="chip" data-cat="${k}">${C[k][0]}</button>`).join(''):'';
}
function open(k,unit){
 st.cat=k;st.recent=[k,...st.recent.filter(x=>x!==k)].slice(0,8);
 if(unit){const [a,b]=pair();st.pairs[k]=[unit,b===unit?(a===unit?names(k).find(n=>n!==unit):a):b];}
 render();save();
}
let last=null;
function compute(){
 const [a,b]=pair(),k=st.cat,x=parse(st.text),msg=$('value-msg'),note=$('note');
 let error='';note.textContent='';
 if(!st.text.trim())error=' ';
 else if(!Number.isFinite(x))error='Non è un numero valido. Esempio: 1234,5.';
 else{
  const si=U.toSI(k,a,x);
  if(k==='temperature'&&si<-1e-9)error=`Sotto lo zero assoluto: il minimo è ${show(U.fromSI(k,a,0),'auto',7)} ${a}.`;
  else if(k==='pressure'&&si<-1e-6)error=`Sotto il vuoto assoluto: il minimo è ${show(U.fromSI(k,a,0),'auto',7)} ${a}.`;
  if(/^[+-]?[1-9]\d{0,2}\.\d{3}$/.test(st.text.trim()))note.textContent=`Letto come ${show(x,'auto',9)}. Se intendevi ${st.text.trim().replace('.','')}, scrivilo senza punto.`;
 }
 msg.textContent=error;msg.hidden=!error.trim();value.toggleAttribute('aria-invalid',!!error.trim());if(error.trim())value.setAttribute('aria-invalid','true');
 const ok=!error,y=ok?U.convert(k,a,b,x):NaN;last=ok&&Number.isFinite(y)?[y,b]:null;
 $('result').innerHTML=last?`<strong>${show(y)}</strong> <span>${esc(b)}</span>`:'<span>—</span>';
 $('equation').textContent=last?`${show(x,'auto',10)} ${a} = ${show(y)} ${b}`:ok?'Risultato non definito per questo valore.':'Scrivi un valore.';
 $('copy-n').disabled=$('copy-u').disabled=!last;
 $('all').innerHTML=names(k).map(n=>{const v=ok?U.convert(k,a,n,x):NaN;return `<tr${n===b?' class="target"':n===a?' class="source"':''}><th scope="row"><button type="button" data-to="${esc(n)}" aria-label="Converti in ${esc(n)}">${esc(n)}</button></th><td>${show(v)}</td></tr>`;}).join('');
}
function render(){
 const [a,b]=pair(),n=names(st.cat);
 fillCategories();options(from,n,a);options(to,n,b);
 if(value.value!==st.text)value.value=st.text;
 format.value=st.format;digits.value=st.digits;$('digits-label').textContent=['fixed','grouped'].includes(st.format)?'Decimali':'Cifre significative';
 $('patm-box').hidden=st.cat!=='pressure';$('table-title').textContent=`${C[st.cat][0]} in tutte le unità`;
 compute();
}
const setPair=(a,b)=>{st.pairs[st.cat]=[a,b];render();save();};
cat.addEventListener('change',()=>open(cat.value));
$('recent').addEventListener('click',e=>{const k=e.target.dataset.cat;if(k)open(k);});
from.addEventListener('change',()=>{const [a,b]=pair();setPair(from.value,b===from.value?a:b);});
to.addEventListener('change',()=>{const [a,b]=pair();setPair(a===to.value?b:a,to.value);});
$('swap').addEventListener('click',()=>{const [a,b]=pair();setPair(b,a);});
$('all').addEventListener('click',e=>{const row=e.target.closest('tr'),n=row?.querySelector('button').dataset.to;if(!n)return;const [a,b]=pair();setPair(n===a?b:a,n);});
value.addEventListener('input',()=>{st.text=value.value;compute();save();});
value.addEventListener('focus',()=>value.select());
$('sign').addEventListener('click',()=>{const t=st.text.trim();st.text=/^[-−]/.test(t)?t.slice(1):'-'+t;value.value=st.text;compute();save();});
format.addEventListener('change',()=>{st.format=format.value;st.digits=['fixed','grouped'].includes(st.format)?2:6;render();save();});
digits.innerHTML=Array.from({length:11},(_,i)=>`<option>${i}</option>`).join('');
digits.addEventListener('change',()=>{st.digits=Number(digits.value);compute();save();});
patm.addEventListener('input',()=>{const p=parse(patm.value),ok=p>=.3&&p<=1.2,m=$('patm-msg');m.hidden=ok;if(ok){U.setPatm(p*1e5);compute();}});
// Ricerca per nome della grandezza (anche in inglese) o per unità.
const fold=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/²/g,'2').replace(/³/g,'3').replace(/[·.\s()]/g,'');
function find(q){
 const f=fold(q);if(!f)return [];
 const out=[];
 for(const [k,[name,units,,,words]] of Object.entries(C)){
  const n=fold(name),u=units.map(x=>x[0]),exact=u.find(x=>fold(x)===f||fold(x.replace(/\s*\(.*\)$/,''))===f||k==='pressure'&&fold(x)===f+'a');
  const score=exact?0:n.startsWith(f)?1:(name+' '+words).split(/\s+/).some(w=>fold(w).startsWith(f))||n.includes(f)?2:f.length>1&&u.some(x=>fold(x).startsWith(f))?3:9;
  if(score<9)out.push([score,k,exact||(score===3?u.find(x=>fold(x).startsWith(f)):'')]);
 }
 return out.sort((a,b)=>a[0]-b[0]||(b[1]==='pressure')-(a[1]==='pressure')).slice(0,8);
}
search.addEventListener('input',()=>{
 const r=find(search.value);
 $('found').innerHTML=r.map(([,k,u])=>`<button type="button" class="chip" data-cat="${k}" data-unit="${esc(u)}">${C[k][0]}${u?` · ${esc(u)}`:''}</button>`).join('')||(search.value.trim()?'<span>Nessuna grandezza trovata.</span>':'');
});
const choose=b=>{open(b.dataset.cat,b.dataset.unit||undefined);search.value='';$('found').innerHTML='';};
$('found').addEventListener('click',e=>{if(e.target.dataset.cat)choose(e.target);});
search.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();const b=$('found').querySelector('button');if(b)choose(b);}});
$('conv').addEventListener('submit',e=>e.preventDefault());
const plain=n=>String(Number(n.toPrecision(12))).replace('.',',');
for(const [id,text] of [['copy-n',()=>plain(last[0])],['copy-u',()=>`${show(last[0])} ${last[1]}`]])$(id).addEventListener('click',async e=>{const b=e.currentTarget,t=b.dataset.t||(b.dataset.t=b.textContent);try{await navigator.clipboard.writeText(text());b.textContent='Copiato';}catch{b.textContent='Non riuscito';}setTimeout(()=>b.textContent=t,1500);});
render();
})();
