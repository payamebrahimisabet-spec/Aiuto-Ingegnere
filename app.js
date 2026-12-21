(() => {
'use strict';
const $=id=>document.getElementById(id), form=$('calc'), kind=$('kind'), unit=$('unit'), fields=$('fields'), error=$('error'), limit=$('limit'), results=$('results'), breakdown=$('breakdown');
const fmt=new Intl.NumberFormat('it-IT',{maximumSignificantDigits:8});
const show=n=>n!==0&&(Math.abs(n)<0.0001||Math.abs(n)>=1e9)?n.toExponential(5).replace('.',','):fmt.format(n);
// Risultati: sempre due decimali; un valore piccolo ma non nullo non appare come zero.
const fixed=new Intl.NumberFormat('it-IT',{minimumFractionDigits:2,maximumFractionDigits:2});
const result=n=>n>0&&n<0.005?'&lt; 0,01':fixed.format(n);
const METRES={m:1,mm:0.001,ft:0.3048,in:0.0254};
const optional=new Set(['boot-pos','a-crown','a-knuckle','b-crown','b-knuckle','boot-head-crown','boot-head-knuckle']);
const saved=new Map();
let previousUnit=unit.value;
// In mm "1.500" è quasi sempre 1500 scritto con il separatore delle migliaia: non va letto come 1,5 mm.
const ambiguous=(s,u)=>u==='mm'&&/^[+-]?[1-9]\d{0,2}\.\d{3}$/.test(s);
function number(el,u=unit.value){
 const raw=el.value.trim(), s=raw.replace(',','.');
 if(ambiguous(raw,u))return NaN;
 return /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i.test(s)?Number(s):NaN;
}
const factor=()=>METRES[unit.value];
// Valore in metri. Dopo un cambio di unità usa il valore esatto, non il testo arrotondato.
const metres=(el,u=unit.value)=>el.dataset.si&&el.value===el.dataset.text?Number(el.dataset.si):number(el,u)*METRES[u];
const field=(id,label,v)=>`<label>${label}<input id="${id}" inputmode="decimal" value="${v}"></label>`;
const cap=(id,title,defaultDepth)=>`<fieldset><legend>${title}</legend><label>Tipo di fondo<select id="${id}">${Object.entries(aiutoHeads.labels).map(([k,v])=>`<option value="${k}">${v}</option>`).join('')}</select></label>
<div id="${id}-cone" hidden>${field(id+'-d','Profondità assiale',defaultDepth)}${field(id+'-tip','Diametro terminale',0)}</div>
<div id="${id}-curved" hidden>${field(id+'-flange','Collarino cilindrico (0 se assente o già incluso nel tratto cilindrico)',0)}</div>
<div id="${id}-thickness" hidden>${field(id+'-t','Spessore del fondo s (0 = approssimazione nominale)',0)}</div>
<div id="${id}-custom" hidden>${field(id+'-crown','Raggio interno di bombatura Rc (opzionale)','')}${field(id+'-knuckle','Raggio interno di raccordo r (opzionale)','')}</div></fieldset>`;
const bootFields=f=>`<fieldset class="boot-options"><legend>Boot inferiore</legend><label class="boot-toggle"><input id="boot-on" type="checkbox"> Aggiungi boot verticale</label><div id="boot-fields" hidden>${field('boot-diam','Diametro interno del boot',0.5*f)}${field('boot-len','Tratto cilindrico sotto il punto più basso del mantello',0.6*f)}${field('boot-pos','Posizione asse dal lato sinistro del mantello (vuoto = centrato)','')}${cap('boot-head','Fondo del boot',0.2*f)}</div></fieldset>`;
function fieldName(el){
 const label=el.closest('label').firstChild.textContent.trim().replace(/\s*\(.*\)$/,'');
 const group=el.closest('fieldset')?.querySelector('legend').textContent;
 return group?`${group} · ${label}`:label;
}
function checkInputs(){
 for(const el of form.querySelectorAll('input:not([type=checkbox])'))el.removeAttribute('aria-invalid');
 for(const el of form.querySelectorAll('input:not([type=checkbox]):not(:disabled)')){
  const s=el.value.trim();
  if((!s&&optional.has(el.id))||Number.isFinite(number(el)))continue;
  el.setAttribute('aria-invalid','true');
  throw new Error(`${fieldName(el)}: `+(!s?'inserisci un valore.':ambiguous(s,unit.value)?`“${s}” è ambiguo. Scrivi ${s.replace('.','')} oppure ${s.replace('.',',')}.`:`“${s}” non è un numero valido.`));
 }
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
 const k=kind.value, f=1; // valori iniziali in metri, convertiti sotto
 const closure='<label>Tetto<select id="closure"><option value="open">Aperto</option><option value="closed">Chiuso, piano</option></select></label>';
 fields.innerHTML=k==='box'?field('l','Lunghezza interna',4*f)+field('w','Larghezza interna',2*f)+field('z','Altezza interna',3*f)+closure:field('diam','Diametro interno',2*f)+(k==='sphere'?'':field('l',k==='tank'?'Altezza interna':'Lunghezza tratto cilindrico',3*f))+(k==='tank'?closure:k==='sphere'?'':cap('a',k==='vertical'?'Fondo inferiore':'Fondo sinistro',0.5*f)+cap('b',k==='vertical'?'Fondo superiore':'Fondo destro',0.5*f))+(k==='horizontal'?bootFields(f):'');
 for(const el of fields.querySelectorAll('input:not([type=checkbox])'))convert(el,'m',unit.value);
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
 const hd=id=>$(id)?{type:$(id).value,depth:read(id+'-d'),tipDiameter:read(id+'-tip'),flange:read(id+'-flange'),thickness:read(id+'-t'),crown:opt(id+'-crown'),knuckle:opt(id+'-knuckle')}:undefined;
 return {kind:kind.value,h:0,diameter:read('diam'),length:read('l'),width:read('w'),height:read('z'),closed:$('closure')?.value==='closed',a:hd('a'),b:hd('b'),boot:$('boot-on')?.checked?{diameter:read('boot-diam'),length:read('boot-len'),position:opt('boot-pos'),head:hd('boot-head')}:null};
}
function refreshSketch(){
 const target=$('sketch');
 try{
  const g=readGeometry(), base=aiutoGeometry(g), h=readLevel(base.max);
  target.innerHTML=aiutoSketch(g,base.max,h,unit.value,kind.selectedOptions[0].textContent,base.boot);
 }catch{
  target.innerHTML='<figcaption>Lo sketch non è disponibile: controlla le quote della geometria.</figcaption>';
 }
}
function run(){
 refreshSketch();
 error.hidden=true;limit.textContent=`Quote in ${unit.value}.`;
 try{
  checkInputs();
  const f=factor(), g=readGeometry();
  const base=aiutoGeometry(g);limit.textContent=`Quote in ${unit.value} · Livello ammesso: 0–${show(base.max/f)} ${unit.value}`;
  g.h=readLevel(base.max);if(Number.isNaN(g.h)){$('level').setAttribute('aria-invalid','true');throw new Error('Inserisci un livello valido nell’intervallo indicato.');}
  const r=aiutoGeometry(g);
  const imperial=unit.value==='ft'||unit.value==='in', len=imperial?'ft':'m', a2=METRES[len]**2, v3=METRES[len]**3;
  const metrics=[['Volume totale',r.v/v3,len+'³'],['Volume liquido',r.vl/v3,len+'³'],['Superficie interna totale',r.a/a2,len+'²'],['Superficie bagnata',r.aw/a2,len+'²'],['Superficie del pelo libero',r.free/a2,len+'²'],['Riempimento in volume',r.fill,'%']];
  results.innerHTML='<dl class="cards">'+metrics.map(([label,value,u])=>`<div><dt>${label}</dt><dd>${result(value)} <small>${u}</small></dd></div>`).join('')+'</dl>';
  const wasOpen=breakdown.querySelector('details')?.open;
  breakdown.innerHTML=`<details ${wasOpen?'open':''}><summary>Dettaglio per componente</summary><div class="table-scroll"><table><caption>Volumi in ${len}³, superfici in ${len}²</caption><thead><tr><th scope="col">Parte</th><th scope="col">V tot.</th><th scope="col">V liq.</th><th scope="col">A int.</th><th scope="col">A bagn.</th></tr></thead><tbody>${r.parts.map(x=>`<tr><th scope="row">${x.name}</th>${[x.v/v3,x.vl/v3,x.a/a2,x.aw/a2].map(n=>`<td>${result(n)}</td>`).join('')}</tr>`).join('')}</tbody></table></div></details>`;
 }catch(e){results.textContent='Nessun risultato per le quote inserite.';breakdown.replaceChildren();error.textContent=e.message;error.hidden=false;}
}
form.addEventListener('submit',e=>{e.preventDefault();run();});
kind.addEventListener('change',()=>{build();toggle();run();});
unit.addEventListener('change',()=>{
 for(const el of form.querySelectorAll('input:not([type=checkbox])'))convert(el,previousUnit,unit.value);
 previousUnit=unit.value;run();
});
fields.addEventListener('change',e=>{if(e.target.matches('select,#boot-on')){toggle();run();}});
form.addEventListener('input',e=>{if(e.target.matches('input:not([type=checkbox])')){refreshSketch();limit.textContent=`Quote in ${unit.value}. Premi Calcola per aggiornare i risultati.`;results.textContent='Quote modificate. Premi Calcola.';breakdown.replaceChildren();error.hidden=true;}});
build();toggle();run();
})();