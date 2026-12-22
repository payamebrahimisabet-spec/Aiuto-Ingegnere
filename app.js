(() => {
'use strict';
const $=id=>document.getElementById(id), form=$('calc'), kind=$('kind'), unit=$('unit'), fields=$('fields'), error=$('error'), limit=$('limit'), results=$('results'), breakdown=$('breakdown'), alerts=$('alerts');
const fmt=new Intl.NumberFormat('it-IT',{maximumSignificantDigits:8});
const show=n=>n!==0&&(Math.abs(n)<0.0001||Math.abs(n)>=1e9)?n.toExponential(5).replace('.',','):fmt.format(n);
// Risultati: sempre due decimali; un valore piccolo ma non nullo non appare come zero.
const fixed=new Intl.NumberFormat('it-IT',{minimumFractionDigits:2,maximumFractionDigits:2});
const result=n=>n>0&&n<0.005?'&lt; 0,01':fixed.format(n);
const METRES={m:1,mm:0.001,ft:0.3048,in:0.0254};
const saved=new Map();
let previousUnit=unit.value;
// In mm "1.500" è quasi sempre 1500 scritto con il separatore delle migliaia: non va letto come 1,5 mm.
const ambiguous=(s,u)=>u==='mm'&&/^[+-]?[1-9]\d{0,2}\.\d{3}$/.test(s);
function number(el,u=unit.value){
 const raw=el.value.trim(), s=(/^[+-]?\d{1,3}(\.\d{3})+,\d+$/.test(raw)?raw.replace(/\./g,''):raw).replace(',','.');
 if(ambiguous(raw,u))return NaN;
 return /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i.test(s)?Number(s):NaN;
}
const factor=()=>METRES[unit.value];
// Valore in metri. Dopo un cambio di unità usa il valore esatto, non il testo arrotondato.
const metres=(el,u=unit.value)=>el.dataset.si&&el.value===el.dataset.text?Number(el.dataset.si):number(el,u)*METRES[u];
// sym è la sigla riportata anche sullo sketch; opt indica che il campo può restare vuoto.
const field=(id,sym,label,hint='',opt=false)=>`<label class="field"><span class="field-name"><b class="sym">${/^(D|Db|d[ABF])$/.test(sym)?'Ø '+sym:sym}</b><span class="name">${label}${opt?' <i>facoltativo</i>':''}</span></span>${hint?`<small class="hint">${hint}</small>`:''}<input id="${id}" data-k="${sym}" ${opt?'data-optional':''} inputmode="decimal" aria-describedby="${id}-msg"><small class="msg" id="${id}-msg" hidden></small></label>`;
const cap=(id,k,title)=>`<fieldset><legend><b class="sym">${k}</b> ${title}</legend><label>Tipo di fondo<select id="${id}" data-k="${k}">${Object.entries(aiutoHeads.labels).map(([v,t])=>`<option value="${v}"${v==='asme'?' selected':''}>${t}</option>`).join('')}</select></label>
<div id="${id}-cone" hidden>${field(id+'-d',k,'Profondità del cono','Misurata lungo l’asse, dalla giunzione alla punta.')}${field(id+'-tip','d'+k,'Diametro all’estremità','Vuoto = cono a punta.',true)}</div>
<div id="${id}-curved" hidden>${field(id+'-flange','c'+k,'Bordo dritto del fondo (collarino)',`Corto tratto cilindrico tra la parte curva e la saldatura. Lascia vuoto se non c’è o se è già compreso in ${id==='boot-head'?'Lb':'L'}.`,true)}</div>
<div id="${id}-thickness" hidden>${field(id+'-t','s'+k,'Spessore della lamiera','Serve per il diametro esterno di riferimento; non è disegnato. Vuoto = calcolo approssimato con il diametro interno.',true)}</div>
<div id="${id}-custom" hidden>${field(id+'-crown','Rc'+k,'Raggio della parte centrale','Non disegnato. Vuoto = valore nominale Tipo F.',true)}${field(id+'-knuckle','r'+k,'Raggio del raccordo','Non disegnato. Vuoto = valore nominale Tipo F.',true)}</div></fieldset>`;
const bootFields=()=>`<fieldset class="boot-options"><legend>Boot inferiore</legend><label class="boot-toggle"><input id="boot-on" type="checkbox"> Aggiungi boot verticale</label><div id="boot-fields" hidden>${field('boot-diam','Db','Diametro interno del boot')}${field('boot-len','Lb','Altezza dritta del boot','Dal punto più basso del mantello alla giunzione con il fondo del boot.')}${field('boot-pos','X','Posizione del boot lungo il mantello','Distanza orizzontale dalla giunzione del fondo sinistro (dove inizia L) al centro del boot. Vuoto = boot al centro.',true)}${cap('boot-head','F','Fondo del boot')}</div></fieldset>`;
const inputs=()=>[...form.querySelectorAll('input:not([type=checkbox]):not(:disabled)')];
const q=x=>`${new Intl.NumberFormat('it-IT',{maximumFractionDigits:{m:3,mm:1,ft:3,in:2}[unit.value]}).format(x/factor())} ${unit.value}`;
function message(id,text,level){
 const el=$(id), box=$(id+'-msg');if(!el||!box)return;
 if(!box.hidden&&box.dataset.level==='error')return;
 el.setAttribute('aria-invalid','true');el.dataset.level=box.dataset.level=level;box.textContent=text;box.hidden=false;
}
function clearMessages(){
 for(const el of form.querySelectorAll('[aria-invalid]')){el.removeAttribute('aria-invalid');delete el.dataset.level;}
 for(const el of form.querySelectorAll('.msg'))el.hidden=true;
}
const symbolOf=id=>{const el=$(id);return el?el.closest('label').querySelector('.sym').textContent:'';};
// Controlla le quote e segna i campi. Con ask=true segnala anche quelle mancanti.
function check(ask){
 clearMessages();
 const missing=[],bad=[];
 for(const el of inputs()){
  const s=el.value.trim();
  if(!s){if(!('optional' in el.dataset)){missing.push(el);if(ask)message(el.id,'Inserisci un valore.','error');}continue;}
  if(Number.isFinite(number(el)))continue;
  bad.push(el);message(el.id,ambiguous(s,unit.value)?`“${s}” è ambiguo. Scrivi ${s.replace('.','')} oppure ${s.replace('.',',')}.`:`“${s}” non è un numero valido.`,'error');
 }
 const found=aiutoRules(readGeometry(),q);
 for(const r of found)message(r.field,r.text,r.level);
 const list=(level,title)=>{const f=found.filter(r=>r.level===level);return f.length?`<div class="alert alert-${level}"><strong>${title}</strong><ul>${f.map(r=>`<li><b class="sym">${symbolOf(r.field)}</b> ${r.text}</li>`).join('')}</ul></div>`:'';};
 const html=list('error','⛔ Quote impossibili')+list('standard','⚠ Fuori standard');
 if(alerts.innerHTML!==html)alerts.innerHTML=html;
 return {missing,bad,errors:found.filter(r=>r.level==='error')};
}
// Livello in m. Il massimo mostrato a video è arrotondato: se digitato, vale come recipiente pieno.
function readLevel(max){
 const f=factor(), h=metres($('level'));
 if(!Number.isFinite(h)||h<0)return NaN;
 if(Math.abs(h-max)<=1e-12*max||number($('level'))===Number((max/f).toPrecision(8)))return max;
 return h>max?NaN:h;
}
// Conserva le quote quando si cambia geometria. La lunghezza del tank rettangolare è una quota distinta.
const key=(id,k)=>k==='box'&&id==='l'?'box-l':id;
let builtKind=null;
function remember(){
 if(builtKind)for(const el of fields.querySelectorAll('input,select'))saved.set(key(el.id,builtKind),{value:el.type==='checkbox'?el.checked:el.value,unit:unit.value,si:el.dataset.si,shown:el.dataset.text,text:el.matches('input:not([type=checkbox])')});
}
function convert(el,from,to){
 if(from===to)return;
 const si=metres(el,from);if(!Number.isFinite(si))return;
 el.value=String(Number((si/METRES[to]).toPrecision(8))).replace('.',',');
 el.dataset.si=si;el.dataset.text=el.value;
}
function restore(){
 for(const el of fields.querySelectorAll('input,select')){
  const s=saved.get(key(el.id,kind.value));if(!s)continue;
  if(el.type==='checkbox')el.checked=s.value;else el.value=s.value;
  if(s.text){delete el.dataset.si;if(s.si){el.dataset.si=s.si;el.dataset.text=s.shown;}}
  if(s.text)convert(el,s.unit,unit.value);
 }
 builtKind=kind.value;
}
function build(){
 remember();
 const k=kind.value;
 const closure='<label>Tetto<select id="closure"><option value="open">Aperto</option><option value="closed">Chiuso, piano</option></select></label>';
 const D=field('diam','D','Diametro interno'), v=k==='vertical';
 fields.innerHTML=k==='box'?field('l','L','Lunghezza interna')+field('w','B','Larghezza interna','Visibile nella pianta.')+field('z','H','Altezza interna')+closure
  :k==='sphere'?D:k==='tank'?D+field('l','H','Altezza interna')+closure
  :D+field('l','L','Lunghezza del tratto cilindrico','Solo la parte dritta tra le due giunzioni tratteggiate, senza i fondi.')+cap('a','A',v?'Fondo inferiore':'Fondo sinistro')+cap('b','B',v?'Fondo superiore':'Fondo destro')+(v?'':bootFields());
 restore();
}
function toggle(){
 const enabled=$('boot-on')?.checked===true;
 if($('boot-fields')){const div=$('boot-fields');div.hidden=!enabled;for(const el of div.querySelectorAll('input,select'))el.disabled=!enabled;}
 for(const id of ['a','b','boot-head'])if($(id)){
 const type=$(id).value, active=id!=='boot-head'||enabled;
 for(const [suffix,visible] of [['cone',type==='cone'],['curved',aiutoHeads.curved(type)],['thickness',aiutoHeads.usesThickness(type)],['custom',type==='f']]){
  const div=$(id+'-'+suffix);div.hidden=!visible;
  for(const el of div.querySelectorAll('input'))el.disabled=!visible||!active;
 }
}}
function readGeometry(){
 const read=id=>$(id)?metres($(id)):undefined;
 const opt=id=>$(id)?.value.trim()?read(id):undefined;
 const zero=id=>opt(id)??0;
 const hd=id=>$(id)?{type:$(id).value,depth:read(id+'-d'),tipDiameter:zero(id+'-tip'),flange:zero(id+'-flange'),thickness:zero(id+'-t'),crown:opt(id+'-crown'),knuckle:opt(id+'-knuckle')}:undefined;
 return {kind:kind.value,h:0,diameter:read('diam'),length:read('l'),width:read('w'),height:read('z'),closed:$('closure')?.value==='closed',a:hd('a'),b:hd('b'),boot:$('boot-on')?.checked?{diameter:read('boot-diam'),length:read('boot-len'),position:opt('boot-pos'),head:hd('boot-head')}:null};
}
// Proporzioni solo illustrative, usate per mostrare le sigle finché mancano le quote.
function schema(){
 const g=readGeometry(), H=(x,d)=>x&&{type:x.type,depth:d*.45,tipDiameter:d*.2,flange:d*.07,thickness:0};
 return {kind:g.kind,h:0,closed:g.closed,diameter:2,length:g.kind==='tank'?2.4:g.kind==='box'?4:g.kind==='vertical'?3.4:4.4,width:2,height:2.2,a:H(g.a,2),b:H(g.b,2),boot:g.boot&&{diameter:.6,length:.8,position:1.5,head:H(g.boot.head,.6)}};
}
let focused='', moreOpen=null;
function highlight(){for(const d of $('sketch').querySelectorAll('.sk-d'))d.classList.toggle('on',d.dataset.k===focused);}
function refreshSketch(blocked=false){
 const target=$('sketch'), name=kind.selectedOptions[0].textContent, old=target.querySelector('.sk-more');
 if(old)moreOpen=old.open;
 let html;
 if(!blocked)try{
  const g=readGeometry(), base=aiutoGeometry(g);
  html=aiutoSketch(g,base.max,readLevel(base.max),unit.value,name,base.boot);
 }catch{}
 if(!html){const g=schema(), base=aiutoGeometry(g);html=aiutoSketch(g,base.max,base.max*(g.boot?.55:.4),'m',name,base.boot,{schema:true});}
 target.innerHTML=html;
 const more=target.querySelector('.sk-more');if(more)more.open=moreOpen??matchMedia('(min-width:701px)').matches;
 highlight();
}
function run(ask=true){
 const {missing,bad,errors}=check(ask), stop=missing.length||bad.length||errors.length;
 refreshSketch(errors.length>0);
 const detailOpen=breakdown.querySelector('details')?.open;
 error.hidden=true;limit.textContent=`Quote in ${unit.value}.`;breakdown.replaceChildren();
 try{
  // Il livello ammesso si può mostrare anche se manca solo h.
  let base;if(!errors.length)try{base=aiutoGeometry(readGeometry());}catch(e){if(!stop)throw e;}
  if(base)limit.textContent=`Livello ammesso: da 0 a ${show(base.max/factor())} ${unit.value}`;
  if(stop){
   results.textContent=errors.length||bad.length?'Nessun risultato: correggi i campi in rosso.':'Compila le quote e premi Calcola.';
   if(ask){error.textContent=errors.length||bad.length?'Correggi i campi in rosso.':`Mancano ${missing.length===1?'una quota':missing.length+' quote'}: ${missing.map(el=>symbolOf(el.id)).join(', ')}.`;error.hidden=false;form.querySelector('input[data-level=error]')?.focus();}
   return;
  }
  const g=readGeometry();
  g.h=readLevel(base.max);if(Number.isNaN(g.h)){message('level',`Deve stare tra 0 e ${show(base.max/factor())} ${unit.value}.`,'error');throw new Error('Livello h fuori intervallo.');}
  const r=aiutoGeometry(g);
  const imperial=unit.value==='ft'||unit.value==='in', len=imperial?'ft':'m', a2=METRES[len]**2, v3=METRES[len]**3;
  const metrics=[['Volume totale',r.v/v3,len+'³'],['Volume liquido',r.vl/v3,len+'³'],['Superficie interna totale',r.a/a2,len+'²'],['Superficie bagnata',r.aw/a2,len+'²'],['Superficie del pelo libero',r.free/a2,len+'²'],['Riempimento in volume',r.fill,'%']];
  results.innerHTML='<dl class="cards">'+metrics.map(([label,value,u])=>`<div><dt>${label}</dt><dd>${result(value)} <small>${u}</small></dd></div>`).join('')+'</dl>';
  breakdown.innerHTML=`<details ${detailOpen?'open':''}><summary>Dettaglio per componente</summary><div class="table-scroll"><table><caption>Volumi in ${len}³, superfici in ${len}²</caption><thead><tr><th scope="col">Parte</th><th scope="col">V tot.</th><th scope="col">V liq.</th><th scope="col">A int.</th><th scope="col">A bagn.</th></tr></thead><tbody>${r.parts.map(x=>`<tr><th scope="row">${x.name}</th>${[x.v/v3,x.vl/v3,x.a/a2,x.aw/a2].map(n=>`<td>${result(n)}</td>`).join('')}</tr>`).join('')}</tbody></table></div></details>`;
 }catch(e){results.textContent='Nessun risultato per le quote inserite.';breakdown.replaceChildren();error.textContent=e.message;error.hidden=false;}
}
form.addEventListener('submit',e=>{e.preventDefault();run();});
kind.addEventListener('change',()=>{build();toggle();run(false);});
unit.addEventListener('change',()=>{
 for(const el of form.querySelectorAll('input:not([type=checkbox])'))convert(el,previousUnit,unit.value);
 previousUnit=unit.value;run(false);
});
fields.addEventListener('change',e=>{if(e.target.matches('select,#boot-on')){toggle();run(false);}});
form.addEventListener('input',e=>{if(e.target.matches('input:not([type=checkbox])')){
 const {errors}=check(false);refreshSketch(errors.length>0);
 limit.textContent=`Quote in ${unit.value}. Premi Calcola per aggiornare i risultati.`;results.textContent='Premi Calcola per i risultati.';breakdown.replaceChildren();error.hidden=true;
}});
// Il campo attivo accende la sua quota sullo sketch.
form.addEventListener('focusin',e=>{focused=e.target.dataset.k||'';highlight();});
form.addEventListener('focusout',()=>{focused='';highlight();});
build();toggle();run(false);
})();