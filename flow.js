/* Linea di processo: ogni calcolo diventa ingresso (blu) → operazione (cerchio) → uscita (arancio).
   Qui si dispongono solo gli elementi già creati dai moduli: nessun calcolo. */
(()=>{
'use strict';
const $=id=>document.getElementById(id),C='<circle class="bg" cx="38" cy="38" r="35"/>',tag=t=>C+`<text x="38" y="47">${t}</text>`;
const SYM={
 hx:C+'<path d="M3 38h15l11 15 18-30 11 15h15"/>',valve:'<path class="bg" d="M17 3h42L17 73h42z"/>',mixer:C+'<path d="M20 12c0 16 18 14 18 28v32M56 12c0 16-18 14-18 28"/>',
 dome:C+'<path d="M12 56c12-4 12-36 26-36s14 32 26 36"/><path d="M6 44h64" stroke-dasharray="5 6"/>',
 pipe:C+'<circle cx="38" cy="38" r="22"/>',flange:'<circle class="bg" cx="38" cy="38" r="35"/><path d="M3 30h22M3 46h22M51 30h22M51 46h22M27 16v44M34 16v44M42 16v44M49 16v44"/>',
 loop:C+'<path d="M6 52h16V24h32v28h16"/>',flow:C+'<path d="M4 28c14 0 20 0 34 0s20 0 34 0M4 48c14 0 20 0 34 0s20 0 34 0"/><path d="M30 38h18m-7-6 7 6-7 6"/>',
 flame:C+'<path d="M38 14c3 13 17 17 17 30a17 17 0 0 1-34 0c0-9 7-13 8-20 5 3 7 7 7 11 3-6 4-13 2-21z"/>',
 vessel:C+'<path d="M22 24h32c11 3 11 25 0 28H22c-11-3-11-25 0-28z"/><path d="M14 40h48"/>',line:C+'<path d="M16 54 60 22"/><circle cx="16" cy="54" r="3"/><circle cx="60" cy="22" r="3"/>',
 dots:C+'<path d="M14 56c14-4 30-16 46-36"/><path d="M20 48h.1M30 54h.1M40 38h.1M50 36h.1M56 22h.1" stroke-width="7"/>'
};
const svg=k=>`<svg viewBox="0 0 76 76" aria-hidden="true">${SYM[k]||tag(k)}</svg>`;
const node=(k,text)=>{const d=document.createElement('div');d.className='node';d.innerHTML=svg(k)+`<p class="muted">${text}</p>`;return d;};
const page=document.body.dataset.page,KIND={
 // sezione: [simbolo, metodo, id del risultato]
 vapore:{prop:['dome','IAPWS-IF97']},ammoniaca:{prop:['dome','Equazione NIST 2023']},co2:{prop:['dome','Span e Wagner 1996']},
 volumi:{},calcoli:{r:['R','P·V = n·R·T','r-out'],gas:['FI','Densità a T e P','g-out'],visc:['VI','μ = ν · ρ','v-out'],re:['flow','Re = ρ·v·D / μ','e-out'],mix:['AI','Massa molare e frazioni','x-out'],int:['line','Interpolazione','i-out'],reg:['dots','Minimi quadrati','rg-out']},
 potere:{gas:['flame','ISO 6976:2016','g-out'],liq:['flame','Channiwala e Parikh','l-out'],comb:['flame','Combustione completa','c-out'],h2o:['MI','Correlazione di Bukacek','w-out']},
 tubi:{tubo:['pipe','ASME B36.10M, B36.19M, EN 10220','p-out'],rating:['flange','ASME B16.5-2020','r-out'],spess:['pipe','ASME B31.3, 304.1.2','b-out'],dil:['loop','ASHRAE Fundamentals','d-out']},
 aria:{aria:['MI','ASHRAE Fundamentals 2017','a-out']}
}[page]||{};
// Segna i titoli di risultato (restano sulla linea) e il testo di attesa; il resto usa tutta la larghezza.
const HEAD='.hv-cards,.state-card,.spec-verdict,.cards';
function mark(out){
 const k=[...out.children],h=k.filter(e=>e.matches(HEAD));
 for(const e of k){e.classList.toggle('head',h.includes(e));e.classList.toggle('last',e===h[h.length-1]);e.classList.toggle('wait',k.length===1&&e.matches('p.muted'));}
}
function watch(out){if(!out)return;out.classList.add('out');mark(out);new MutationObserver(()=>mark(out)).observe(out,{childList:true});}
function wrap(tagName,cls,items){const d=document.createElement(tagName);d.className=cls;d.append(...items);return d;}
const outHead=()=>{const h=document.createElement('h2');h.textContent='Risultato';return h;};
for(const s in KIND){
 const root=$('s-'+s);if(!root)continue;const [sym,text,outId]=KIND[s],panels=[...root.querySelectorAll('.layout>.panel,.layout>.output-stack>.panel')];
 root.classList.add('flow');
 if(panels.length){ // due riquadri: dati e risultato
  const [a,b,...rest]=panels;a.classList.add('flow-in');b.classList.add('flow-out');b.before(node(sym,text));
  for(const o of b.querySelectorAll('#alerts,#results'))watch(o);if(outId)watch($(outId));for(const r of rest)r.classList.add('chart');
 }else{ // un solo riquadro: si divide in corrispondenza del risultato
  const p=root.querySelector('.panel'),out=$(outId),form=p.querySelector('form'),all=[...form.children],i=all.indexOf(out),title=p.querySelector('h2');
  const inp=wrap('div','flow-in',[title,...all.slice(0,i)]),res=wrap('div','flow-out',[outHead(),out]);form.prepend(inp,node(sym,text),res);watch(out);
 }
 for(const c of root.querySelectorAll('.moody-panel'))c.classList.add('chart');
}
if(page==='volumi'){
 const l=document.querySelector('.layout'),a=l.children[0],[sk,res]=l.children[1].children;l.before(sk);a.classList.add('flow-in');res.classList.add('flow-out');res.before(node('vessel','Geometria interna'));
 watch($('results'));watch($('alerts'));
}
// PQ/TQ e Miscela hanno già ingresso e uscita separati: servono simbolo e colori della corrente.
const fl=$('q-node');
if(fl){
 const f=fl.closest('.flow');watch($('q-out'));
 const draw=()=>{const h=f.dataset.heat||'hot';fl.firstElementChild.outerHTML=svg(h==='none'?'valve':'hx');};draw();new MutationObserver(draw).observe(f,{attributes:true,attributeFilter:['data-heat']});
}
if($('mx-node')){$('mx-node').firstElementChild.outerHTML=svg('mixer');watch($('mx-out'));}
if(page==='unita')watch($('u-out'));
const eos=$('eos'),et=()=>{document.querySelector('#s-prop .node p').textContent=eos.value==='95'?'IAPWS-95':'IAPWS-IF97';};if(eos){et();eos.addEventListener('change',et);}
// Scelta a due pulsanti al posto di un menu.
for(const s of document.querySelectorAll('select[data-seg]')){
 const names=s.dataset.seg.split('|'),b=document.createElement('div');b.className='seg';b.setAttribute('role','group');b.setAttribute('aria-label',s.closest('label').firstChild.textContent.trim());
 b.innerHTML=[...s.options].map((o,i)=>`<button type="button" data-v="${o.value}" title="${o.textContent}">${names[i]}</button>`).join('');s.closest('label').hidden=true;s.closest('label').before(b);
 const sync=()=>{for(const x of b.children)x.setAttribute('aria-pressed',x.dataset.v===s.value);};sync();s.addEventListener('change',sync);
 b.addEventListener('click',e=>{const v=e.target.dataset.v;if(!v||v===s.value)return;s.value=v;s.dispatchEvent(new Event('change',{bubbles:true}));});
}
// Un numero lungo non deve mai apparire tagliato: prima si riduce il carattere, poi il campo passa a tutta larghezza.
function fit(){for(const e of document.querySelectorAll('.qty-row>input')){const q=e.closest('.qty');q.classList.remove('long');e.classList.toggle('fit',e.value.length>6);if(e.scrollWidth>e.clientWidth)q.classList.add('long');}}
fit();for(const t of ['input','change'])document.addEventListener(t,()=>setTimeout(fit));
// Ultimi calcoli: solo in questo browser, per l'indice dei moduli. Si salva quando scrivi o scegli qualcosa.
const NAME=document.querySelector('.top h1')?.textContent;let timer;
function remember(){
 const root=[...document.querySelectorAll('.calc,.flow-page')].find(e=>!e.hidden),out=root&&[...root.querySelectorAll('.out')].find(o=>o.querySelector('.head'));if(!out)return;
 const c=out.querySelector('.big')||out.querySelector('.cards dd')||out.querySelector('.head strong,.head b,#result')||null,v=c&&c.textContent.replace(/\s+/g,' ').trim();if(!v||v==='—'||/^[✗—]/.test(v))return;
 const sec=document.querySelector('.sub [aria-current]')?.textContent.replace(/^\s*[\d.]+\s*/,'').trim(),href=location.pathname.split('/').pop()+(sec?location.hash:''),item={href,name:NAME+(sec?': '+sec:''),value:v.slice(0,40)};
 try{const l=(JSON.parse(localStorage.getItem('farnsworth-ultimi'))||[]).filter(x=>x&&x.href!==href);localStorage.setItem('farnsworth-ultimi',JSON.stringify([item,...l].slice(0,3)));}catch{}
}
for(const t of ['input','change'])document.addEventListener(t,e=>{if(!e.isTrusted&&!e.target.dataset?.seg)return;clearTimeout(timer);timer=setTimeout(remember,1200);});
addEventListener('pagehide',()=>{if(timer){clearTimeout(timer);remember();}});
document.addEventListener('submit',()=>setTimeout(remember,50));
})();
