(() => {
'use strict';
const $=id=>document.getElementById(id), form=$('calc'), kind=$('kind'), unit=$('unit'), fields=$('fields'), error=$('error'), limit=$('limit'), results=$('results'), breakdown=$('breakdown');
const fmt=new Intl.NumberFormat('it-IT',{maximumSignificantDigits:8});
const show=n=>n!==0&&(Math.abs(n)<0.0001||Math.abs(n)>=1e9)?n.toExponential(5).replace('.',','):fmt.format(n);
let previousUnit='m';
function number(el){
 const s=el.value.trim().replace(',','.');
 return /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i.test(s)?Number(s):NaN;
}
const factor=()=>unit.value==='mm'?0.001:1;
const field=(id,label,v)=>`<label>${label}<input id="${id}" inputmode="decimal" value="${v}"></label>`;
const cap=(id,title,defaultDepth)=>`<fieldset><legend>${title}</legend><label>Tipo di fondo<select id="${id}">${Object.entries(aiutoHeads.labels).map(([k,v])=>`<option value="${k}">${v}</option>`).join('')}</select></label>
<div id="${id}-cone" hidden>${field(id+'-d','Profondità assiale',defaultDepth)}${field(id+'-tip','Diametro terminale',0)}</div>
<div id="${id}-curved" hidden>${field(id+'-flange','Collarino cilindrico (0 se assente o già incluso nel tratto cilindrico)',0)}</div>
<div id="${id}-thickness" hidden>${field(id+'-t','Spessore del fondo s (0 = approssimazione nominale)',0)}</div>
<div id="${id}-custom" hidden>${field(id+'-crown','Raggio interno di bombatura Rc (opzionale)','')}${field(id+'-knuckle','Raggio interno di raccordo r (opzionale)','')}</div></fieldset>`;
const bootFields=f=>`<fieldset class="boot-options"><legend>Boot inferiore</legend><label class="boot-toggle"><input id="boot-on" type="checkbox"> Aggiungi boot verticale</label><div id="boot-fields" hidden>${field('boot-diam','Diametro interno del boot',0.5*f)}${field('boot-len','Tratto cilindrico sotto il punto più basso del mantello',0.6*f)}${field('boot-pos','Posizione asse dal lato sinistro del mantello (vuoto = centrato)','')}${cap('boot-head','Fondo del boot',0.2*f)}</div></fieldset>`;
function build(){
 const k=kind.value, f=1/factor();
 const closure='<label>Tetto<select id="closure"><option value="open">Aperto</option><option value="closed">Chiuso, piano</option></select></label>';
 fields.innerHTML=k==='box'?field('l','Lunghezza interna',4*f)+field('w','Larghezza interna',2*f)+field('z','Altezza interna',3*f)+closure:field('diam','Diametro interno',2*f)+(k==='sphere'?'':field('l',k==='tank'?'Altezza interna':'Lunghezza tratto cilindrico',3*f))+(k==='tank'?closure:k==='sphere'?'':cap('a',k==='vertical'?'Fondo inferiore':'Fondo sinistro',0.5*f)+cap('b',k==='vertical'?'Fondo superiore':'Fondo destro',0.5*f))+(k==='horizontal'?bootFields(f):'');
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
 const f=factor(), read=id=>$(id)?number($(id))*f:undefined;
 const opt=id=>$(id)?.value.trim()?read(id):undefined;
 const hd=id=>$(id)?{type:$(id).value,depth:read(id+'-d'),tipDiameter:read(id+'-tip'),flange:read(id+'-flange'),thickness:read(id+'-t'),crown:opt(id+'-crown'),knuckle:opt(id+'-knuckle')}:undefined;
 return {kind:kind.value,h:0,diameter:read('diam'),length:read('l'),width:read('w'),height:read('z'),closed:$('closure')?.value==='closed',a:hd('a'),b:hd('b'),boot:$('boot-on')?.checked?{diameter:read('boot-diam'),length:read('boot-len'),position:opt('boot-pos'),head:hd('boot-head')}:null};
}
function refreshSketch(){
 const target=$('sketch');
 try{
  const g=readGeometry(), base=aiutoGeometry(g), h=number($('level'))*factor();
  target.innerHTML=aiutoSketch(g,base.max,h,unit.value,kind.selectedOptions[0].textContent,base.boot);
 }catch{
  target.innerHTML='<figcaption>Lo sketch non è disponibile: controlla le quote della geometria.</figcaption>';
 }
}
function run(){
 refreshSketch();
 error.hidden=true;
 try{
  const f=factor(), g=readGeometry();
  const base=aiutoGeometry(g);limit.textContent=`Quote in ${unit.value} · Livello ammesso: 0–${show(base.max/f)} ${unit.value}`;
  const h=number($('level'));if(!Number.isFinite(h)||h<0||h>base.max/f+1e-12*(base.max/f))throw new Error('Inserisci un livello valido nell’intervallo indicato.');
  g.h=Math.abs(h-base.max/f)<=1e-14*(base.max/f)?base.max:Math.min(base.max,h*f);
  const r=aiutoGeometry(g);
  const metrics=[['Volume totale',r.v,'m³'],['Volume liquido',r.vl,'m³'],['Superficie interna totale',r.a,'m²'],['Superficie bagnata',r.aw,'m²'],['Superficie del pelo libero',r.free,'m²'],['Riempimento in volume',r.fill,'%']];
  results.innerHTML='<dl class="cards">'+metrics.map(([label,value,u])=>`<div><dt>${label}</dt><dd>${show(value)} <small>${u}</small></dd></div>`).join('')+'</dl>';
  const wasOpen=breakdown.querySelector('details')?.open;
  breakdown.innerHTML=`<details ${wasOpen?'open':''}><summary>Dettaglio per componente</summary><table><caption>Volumi in m³, superfici in m²</caption><thead><tr><th scope="col">Parte</th><th scope="col">V tot.</th><th scope="col">V liq.</th><th scope="col">A int.</th><th scope="col">A bagn.</th></tr></thead><tbody>${r.parts.map(x=>`<tr><th scope="row">${x.name}</th>${[x.v,x.vl,x.a,x.aw].map(n=>`<td>${show(n)}</td>`).join('')}</tr>`).join('')}</tbody></table></details>`;
 }catch(e){results.textContent='Nessun risultato per le quote inserite.';breakdown.replaceChildren();error.textContent=e.message;error.hidden=false;}
}
form.addEventListener('submit',e=>{e.preventDefault();run();});
kind.addEventListener('change',()=>{build();toggle();run();});
unit.addEventListener('change',()=>{
 const scale=previousUnit==='m'?1000:0.001;
 for(const el of form.querySelectorAll('input:not([type=checkbox])')){const n=number(el);if(Number.isFinite(n))el.value=String(Number((n*scale).toPrecision(14))).replace('.',',');}
 previousUnit=unit.value;run();
});
fields.addEventListener('change',e=>{if(e.target.matches('select,#boot-on')){toggle();run();}});
form.addEventListener('input',e=>{if(e.target.matches('input:not([type=checkbox])')){refreshSketch();limit.textContent=`Quote in ${unit.value}. Premi Calcola per aggiornare i risultati.`;results.textContent='Quote modificate. Premi Calcola.';breakdown.replaceChildren();error.hidden=true;}});
build();toggle();run();
})();