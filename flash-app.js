(() => {
'use strict';
// Sezioni aggiuntive dei moduli 3 e 4: calcolo PQ / TQ (acqua e ammoniaca) e miscela (solo acqua).
const F=aiutoFluid,$=id=>document.getElementById(id),WATER=document.body.dataset.fluid==='h2o',KEY='aiuto-flash-'+document.body.dataset.fluid;
const {esc,parse}=aiutoNum;
let mem={};try{const o=JSON.parse(localStorage.getItem(KEY));if(o&&typeof o==='object'&&!Array.isArray(o))mem=o;}catch{}
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(mem));}catch{}};
function fmt(n,d=5){if(!Number.isFinite(n))return '—';if(Math.abs(n)<1e-12)return '0';return new Intl.NumberFormat('it-IT',{maximumSignificantDigits:d,useGrouping:false}).format(n).replace('-','−');}
// Entalpia da mostrare, con lo zero scelto nel modulo 3 (F.hz).
const fh=(h,d)=>F.hz?fmt(h+F.hz,6):fmt(h,d);
const fix=(n,k)=>Number.isFinite(n)?n.toFixed(k).replace('.',',').replace('-','−'):'—';
const options=(l,s)=>l.map(o=>{const [v,t]=Array.isArray(o)?o:[o,o];return `<option value="${esc(v)}"${String(v)===String(s)?' selected':''}>${esc(t)}</option>`;}).join('');
const pick=(id,l,def)=>l.some(o=>String(Array.isArray(o)?o[0]:o)===String(mem[id]))?mem[id]:def;
const select=(id,label,l,def)=>`<label id="${id}-box">${label}<select id="${id}" data-fm>${options(l,pick(id,l,def))}</select></label>`;
const card=(l,v,u,sub='')=>`<div class="state-card"><span>${l}</span><div class="big"><strong>${v}</strong> <span>${u}</span></div>${sub?`<span>${sub}</span>`:''}</div>`;
const list=rows=>`<table class="units plain"><tbody>${rows.map(([k,v,u])=>`<tr><th scope="row">${k}</th><td>${v}${u?` <small>${u}</small>`:''}</td></tr>`).join('')}</tbody></table>`;
// Pressione: unità → MPa assoluti (le relative con 1,01325 bar).
const PU={bara:[.1,0],barg:[.1,.101325],kPa:[.001,0],MPa:[1,0],psia:[.00689475729,0],psig:[.00689475729,.101325]};
const toMPa=(v,u)=>v*PU[u][0]+PU[u][1];
const field=(id,label,units,def,opt=false)=>`<div class="field qty" id="${id}-box"><label for="${id}"><span class="field-name"><span class="name">${label}${opt?' <i>facoltativa</i>':''}</span></span></label><div class="qty-row"><input id="${id}" inputmode="text" aria-describedby="${id}-msg" value="${esc(mem[id]??'')}">${units.length>1?`<select id="${id}-u" data-fm aria-label="Unità">${options(units,pick(id+'-u',units,def))}</select>`:`<span class="unit-tag">${units[0]}</span>`}</div><small class="msg" id="${id}-msg" hidden></small></div>`;
function num(id,check){
 const el=$(id),m=$(id+'-msg'),t=el.value.trim();el.removeAttribute('aria-invalid');m.hidden=true;mem[id]=t;
 if(!t)return null;const v=parse(t),e=Number.isFinite(v)?check(v):'Non è un numero.';
 if(e){el.setAttribute('aria-invalid','true');m.textContent=e;m.hidden=false;return NaN;}return v;
}
const FL=document.body.dataset.fluid,NAME=WATER?'acqua':FL==='co2'?'CO₂':'ammoniaca',PMIN=F.psat(F.TMIN+0.01),PCm=F.PC;

// Temperatura: unità → °C e ritorno; portata: unità → kg/h; duty: unità → kW.
const TU={'°C':[t=>t,t=>t],'°F':[t=>(t-32)/1.8,t=>t*1.8+32],'K':[t=>t-273.15,t=>t+273.15]};
const MU={'kg/h':1,'kg/s':3600,'t/h':1000,'lb/h':0.45359237};
const QU={kW:1,MW:1000,W:.001,'kcal/h':4.1868/3600,'Mcal/h':4186.8/3600,'Btu/h':1.05505585/3600};
const TH=WATER?1073.15:F.TMAX;
// La CO₂ è solida oltre la linea di fusione: i limiti della ricerca restano nel fluido.
function tLow(P){let a=F.TMIN+.01;if(!F.pmelt||P<=F.pmelt(a))return a;let b=F.TMAX;for(let i=0;i<80;i++){const m=(a+b)/2;if(F.pmelt(m)<P)a=m;else b=m;}return b;}
const pHigh=T=>F.pmelt?Math.min(F.ui.pmax(T),F.pmelt(T)):F.ui.pmax(T);
// Stato a P e h: bifasico se hf ≤ h ≤ hg, altrimenti monofase trovato per bisezione sulla temperatura.
function statePH(P,h){
 if(P<PCm&&P>PMIN){const s=F.saturation({p:P});if(h>=s.f.h-1e-9&&h<=s.g.h+1e-9)return {T:s.T,P,x:Math.min(1,Math.max(0,(h-s.f.h)/(s.g.h-s.f.h))),h};}
 let a=tLow(P),b=TH;if(F.single(a,P).h>h)return {err:FL==='co2'&&P<=PMIN?'Sotto 5,18 bar la CO₂ liquida non esiste: con questa entalpia si forma neve carbonica (CO₂ solida) e gas, fuori dal campo di questo calcolo.':'Entalpia troppo bassa: il fluido si solidificherebbe.'};if(F.single(b,P).h<h)return {err:`Entalpia troppo alta: oltre ${fix(TH-273.15,0)} °C.`};
 for(let i=0;i<90;i++){const m=(a+b)/2;if(F.single(m,P).h>h)b=m;else a=m;}
 const T=(a+b)/2;return {T,P,x:P<=PMIN?1:P<PCm?(T>F.tsat(P)?1:0):null,h};
}
// Stato a T e h: pressione di saturazione se bifasico, altrimenti ricerca sulla pressione.
// A T costante h non è monotona con P: si parte dalle pressioni basse e si prende la prima soluzione; multi segnala se ce n'è un'altra.
function stateTH(T,h){
 const pmax=pHigh(T),pmin=1e-4;
 if(T<F.TC){const s=F.saturation({T});if(h>=s.f.h-1e-9&&h<=s.g.h+1e-9)return {T,P:s.p,x:Math.min(1,Math.max(0,(h-s.f.h)/(s.g.h-s.f.h))),h};
  if(h>s.g.h)return scan(T,h,pmin,s.p*(1-1e-7),1)||{err:'Con questo duty a questa temperatura servirebbe una pressione quasi nulla: alza la temperatura di uscita.'};
  return scan(T,h,s.p*(1+1e-7),pmax,0)||{err:'Liquido sottoraffreddato: l’entalpia cambia troppo poco con la pressione, non c’è una pressione che dia questo stato.'};}
 return scan(T,h,pmin,pmax,null)||{err:'Nessuna pressione nel campo dell’equazione dà questo stato.'};
}
function scan(T,h,lo,hi,x){
 const f=p=>F.single(T,p).h-h,N=160,at=i=>i===N?hi:lo*(hi/lo)**(i/N);let a=lo,fa=f(lo),P=null,multi=false;
 for(let i=1;i<=N;i++){const b=at(i),fb=f(b);
  if(fa===0||fa*fb<0){if(P!==null){multi=true;break;}let l=a,r=b;for(let k=0;k<70;k++){const m=(l+r)/2;if((f(m)>0)===(fa>0))l=m;else r=m;}P=(l+r)/2;}
  a=b;fa=fb;}
 return P===null?null:{T,P,x:x===null&&P<PCm?1:x,h,multi};
}

/* Calcolo PQ / TQ: condizione d'ingresso, duty termico, condizione d'uscita */
const tfield=(id,label,opt=false)=>`<div class="field qty" id="${id}-box"><label for="${id}"><span class="field-name"><span class="name">${label}${opt?' <i>facoltativa</i>':''}</span></span></label><div class="qty-row"><input id="${id}" inputmode="text" aria-describedby="${id}-msg" value="${esc(mem[id]??'')}"><select data-tu="q-tu" aria-label="Unità di temperatura">${options(Object.keys(TU),pick('q-tu',Object.keys(TU),'°C'))}</select></div><small class="msg" id="${id}-msg" hidden></small></div>`;
$('s-pq').innerHTML=`<form autocomplete="off" class="flow"><div class="bar"><h2>Bilancio di energia</h2>${select('q-mode','Calcolo',[['pq','PQ · pressione d’uscita e duty'],['tq','TQ · temperatura d’uscita e duty']],'pq').replace('<select','<select data-seg="PQ|TQ"')}</div>
<div class="flow-in"><h2>Ingresso</h2>
${select('q-in','Stato',[['tp','Temperatura e pressione note'],['sl','Liquido saturo'],['sv','Vapore saturo']],'tp')}${select('q-k','Dato noto',[['p','Pressione'],['t','Temperatura']],'p')}
${field('q-p1','Pressione',Object.keys(PU),'bara')}${tfield('q-t1','Temperatura')}${field('q-m','Portata',Object.keys(MU),'kg/h')}
<p class="muted" id="q-inlet"></p></div>
<div class="node" id="q-node"><svg></svg><div>${field('q-q','Duty',Object.keys(QU),'kW')}<p class="muted" id="q-heat"></p></div></div>
<div class="flow-out"><h2>Uscita</h2><div class="field-box">${field('q-p2','Pressione',Object.keys(PU),'bara')}${tfield('q-t2','Temperatura')}</div>
<div id="q-out" aria-live="polite"></div></div>
<label hidden>Unità di temperatura<select id="q-tu" data-fm>${options(Object.keys(TU),pick('q-tu',Object.keys(TU),'°C'))}</select></label></form>`;
function phase(s){if(s.x==null)return s.T<F.TC?'liquido compresso':'fluido supercritico';if(s.P<=PMIN)return s.x>=1?'gas':'liquido';if(s.x<=0)return 'liquido';if(s.x>=1)return 'vapore';return 'bifasico';}
// Fase di uno stato con T e P note: x = 0 liquido, 1 vapore, null oltre la pressione critica. gap: distanza dalla saturazione, K.
function side(T,P){if(P>=PCm)return {x:null};if(P<=PMIN)return {x:1};const ts=F.tsat(P);return {x:T>ts?1:0,gap:T-ts,ts};}
// T e P insieme non dicono la fase se si è quasi sulla saturazione: mezzo grado decide tutto il calore latente.
function nearSat(list,T,TN,k){
 const l=list.filter(([,s])=>s.gap!==undefined&&Math.abs(s.gap)<1);
 return l.map(([n,s])=>{const q=F.saturation({p:s.P});return `<div class="alert alert-standard"><strong>Fase ${n} da confermare</strong> Sei a ${fix(Math.abs(s.gap)*k,2)} ${TN} dalla saturazione (${T(s.ts)} ${TN}): il calcolo la tratta come ${s.x?'vapore':'liquido'}. Se in realtà è ${s.x?'liquido':'vapore'}, l’entalpia cambia di ${fmt(q.g.h-q.f.h,4)} kJ/kg. In quel caso scegli ${s.x?'“Liquido saturo”':'“Vapore saturo”'}.</div>`;}).join('');
}
function runPQ(){
 const flowEl=$('s-pq').firstElementChild,inlet=$('q-inlet'),heat=$('q-heat');inlet.textContent='';heat.textContent='Duty positivo: calore fornito. Negativo: calore tolto. Zero: laminazione.';
 const pq=$('q-mode').value==='pq',inp=$('q-in').value,sat=inp!=='tp',k=$('q-k').value,out=$('q-out'),TN=$('q-tu').value,tu=TU[TN];
 for(const el of document.querySelectorAll('[data-tu=q-tu]'))el.value=TN;
 $('q-k-box').hidden=!sat;$('q-p1-box').hidden=sat&&k!=='p';$('q-t1-box').hidden=sat&&k!=='t';$('q-p2-box').hidden=!pq;$('q-t2-box').hidden=pq;
 const pu1=$('q-p1-u').value,pu2=$('q-p2-u').value,TC=F.TC-273.15,TMn=F.TMIN-273.15;
 const tc=v=>v==null||Number.isNaN(v)?v:tu[0](v);
 const needP1=!sat||k==='p',needT1=!sat||k==='t';
 const p1=needP1?num('q-p1',v=>{const P=toMPa(v,pu1);return P<=PMIN?'Sotto il punto triplo.':P>F.ui.pmax(300)?'Pressione troppo alta.':sat&&P>=PCm?'Oltre la pressione critica: non c’è saturazione.':'';}):0;
 const t1=needT1?tc(num('q-t1',v=>{const c=tu[0](v);return c<=TMn?'Sotto il punto triplo.':c>TH-273.15?'Temperatura troppo alta.':sat&&c>=TC?'Oltre la temperatura critica.':'';})):0;
 const p2=pq?num('q-p2',v=>{const P=toMPa(v,pu2);return P<=1e-4?'Pressione troppo bassa.':P>F.ui.pmax(300)?'Pressione troppo alta.':'';}):0;
 const t2=pq?0:tc(num('q-t2',v=>{const c=tu[0](v);return c<=TMn?'Sotto il punto triplo.':c>TH-273.15?'Temperatura troppo alta.':'';}));
 const mu=MU[$('q-m-u').value],m=(v=>v==null||Number.isNaN(v)?v:v*mu)(num('q-m',v=>v<=0?'Deve essere maggiore di zero.':''));
 const qk=QU[$('q-q-u').value],Q=(v=>v==null||Number.isNaN(v)?v:v*qk)(num('q-q',()=>''));save();
 if([p1,t1,p2,t2,m,Q].some(v=>Number.isNaN(v))){out.innerHTML='<p class="muted">Correggi i campi in rosso.</p>';return;}
 if([p1,t1,p2,t2,Q].some(v=>v==null)){out.innerHTML='<p class="muted">Inserisci le condizioni d’ingresso, '+(pq?'la pressione':'la temperatura')+' d’uscita e il duty (anche 0).</p>';return;}
 if(Q!==0&&m==null){out.innerHTML='<p class="muted">Con un duty diverso da zero serve la portata.</p>';return;}
 let s1;
 try{
  if(inp==='tp'){const P=toMPa(p1,pu1),T=t1+273.15;s1={P,T,h:F.single(T,P).h,...side(T,P)};}
  else{const s=k==='p'?F.saturation({p:toMPa(p1,pu1)}):F.saturation({T:t1+273.15});s1={P:s.p,T:s.T,h:inp==='sl'?s.f.h:s.g.h,x:inp==='sl'?0:1};}
 }catch(e){out.innerHTML=`<p class="muted">${esc(e.message)}</p>`;return;}
 const dh=Q===0?0:Q*3600/m,h2=s1.h+dh,cap=t=>t[0].toUpperCase()+t.slice(1);
 flowEl.dataset.heat=Q>0?'hot':Q<0?'cold':'none';
 inlet.textContent=`${cap(phase(s1))}, ${fh(s1.h,6)} kJ/kg${sat?`, ${k==='p'?fix(tu[1](s1.T-273.15),2)+' '+TN:fmt(s1.P*10,5)+' bara'}`:''}`;
 heat.textContent=Q===0?'Duty zero: entalpia costante.':`${Q>0?'Calore fornito':'Calore tolto'}, ${fmt(Math.abs(dh),5)} kJ/kg.`;
 let s2;try{s2=pq?statePH(toMPa(p2,pu2),h2):stateTH(t2+273.15,h2);}catch(e){out.innerHTML=`<p class="muted">${esc(e.message)}</p>`;return;}
 if(s2.err){out.innerHTML=`<div class="spec-verdict bad"><b>✗ ${esc(s2.err)}</b></div>`;return;}
 const M=v=>fmt(v/mu,5),MN=$('q-m-u').value,T=c=>fix(tu[1](c-273.15),2),x=s2.x,two=x!=null&&x>0&&x<1;
 const rows=two?[...(m!=null?[['Portata di vapore',M(m*x),MN],['Portata di liquido',M(m*(1-x)),MN],['Portata volumetrica del vapore',fmt(m*x*F.saturation({p:s2.P}).g.v,5),'m³/h']]:[])]:[];
 const line=`${cap(phase(s2))}, ${fh(h2,6)} kJ/kg`;
 out.innerHTML=`<div class="hv-cards">${pq?card('<span class="sr">Temperatura d’uscita</span>',T(s2.T),TN,line):card('<span class="sr">Pressione d’uscita</span>',fmt(s2.P*10,5),'bara',line)}${two?card('Frazione di vapore',fix(x*100,2),'%'):''}</div>`
 +(rows.length?list(rows):'')
 +(s2.P>s1.P*(1+1e-4)?`<div class="alert alert-standard"><strong>La pressione sale da ${fmt(s1.P*10,4)} a ${fmt(s2.P*10,4)} bara</strong> Con il solo scambio di calore non è possibile: serve una pompa o un compressore, e il suo lavoro va sommato al duty. ${pq?'Controlla la pressione d’uscita.':'Controlla temperatura d’uscita e duty.'}</div>`:'')
 +nearSat([['d’ingresso',s1]],c=>T(c),TN,tu[1](1)-tu[1](0))
 +(()=>{const w=[[s1,'ingresso'],[s2,'uscita']].map(([s,n])=>[F.ui.near?F.ui.near(s.T,s.P):0,n]).filter(z=>z[0]),c=Math.max(0,...w.map(z=>z[0]));return c?`<div class="alert"><strong>${c===2?'A ridosso del':'Vicino al'} punto critico</strong> Condizione di ${w.map(z=>z[1]).join(' e ')}: T, P e densità sono molto sensibili ai dati inseriti.${F.model==='if97'?' Scegli IAPWS-95 in alto.':''}</div>`:'';})()
 +(s2.multi?'<p class="muted"><b>Attenzione:</b> a questa temperatura la stessa entalpia si ha anche a una pressione più alta; qui vedi la soluzione a pressione più bassa.</p>':'')+'<p class="muted">Bilancio di energia: h₂ = h₁ + Q/m; stato d’uscita a '+(pq?'pressione':'temperatura')+' e entalpia note, con le stesse equazioni di stato di questo modulo.</p>';
}

if(WATER){
 const ST=[['t','Temperatura nota'],['sv','Vapore saturo'],['sl','Liquido saturo']];
 const stream=n=>`<div class="flow-in s${n}">${n===2?'<span class="gap"></span>':''}<h2>Corrente ${n}, ${n===1?'vapore':'acqua'}</h2>${select(`m${n}-s`,'Stato',n===1?ST.slice(0,2):[ST[0],ST[2]],'t')}${field(`m${n}-p`,'Pressione',Object.keys(PU),'bara')}${field(`m${n}-t`,'Temperatura',['§T'],'')}${field(`m${n}-m`,'Portata',['§M'],'')}</div>`;
 $('s-mix').innerHTML=`<form autocomplete="off" class="flow mixer">${select('mx-mode','Calcolo',[['t','Stato finale della miscela'],['m2','Portata 2 per avere una temperatura finale']],'t')}<div class="pair">${select('mx-tu','Unità di temperatura',Object.keys(TU),'°C')}${select('mx-mu','Unità di portata',Object.keys(MU),'kg/h')}</div>
 ${stream(1)}${stream(2)}<div class="node" id="mx-node"><svg></svg><p class="muted">Miscelazione adiabatica</p></div>
 <div class="flow-out"><h2>Miscela</h2><div class="field-box">${field('mx-p','Pressione',Object.keys(PU),'bara',true)}${field('mx-t','Temperatura voluta',['§T'],'')}</div><div id="mx-out" aria-live="polite"></div></div></form>`;
}
function readStream(n){
 const st=$(`m${n}-s`).value,u=$(`m${n}-p-u`).value,tu=TU[$('mx-tu').value];$(`m${n}-t-box`).hidden=st!=='t';
 const p=num(`m${n}-p`,v=>{const P=toMPa(v,u);return P<=PMIN?'Pressione troppo bassa.':P>100?'Oltre 1000 bar.':st!=='t'&&P>=PCm?'Oltre la pressione critica: non c’è saturazione.':'';});
 const t=st==='t'?(v=>v==null||Number.isNaN(v)?v:tu[0](v))(num(`m${n}-t`,v=>tu[0](v)<0||tu[0](v)>800?'Serve una temperatura tra 0 e 800 °C.':'')):0;
 if([p,t].some(x=>Number.isNaN(x)))return NaN;if(p==null||t==null)return null;
 const P=toMPa(p,u);
 if(st==='sv')return {P,h:F.saturation({p:P}).g.h,T:F.tsat(P),d:'vapore saturo'};
 if(st==='sl')return {P,h:F.saturation({p:P}).f.h,T:F.tsat(P),d:'liquido saturo'};
 const o=F.single(t+273.15,P);const q=side(t+273.15,P);return {P,h:o.h,T:t+273.15,...q,d:phase({T:t+273.15,P,x:q.x})};
}
function finalState(P,h){const s=statePH(P,h);if(s.err)throw new Error(s.err);return {T:s.T,x:s.x!=null&&s.x>0&&s.x<1?s.x:null,d:phase(s)};}
function runMix(){
 if(!WATER)return;
 const mode=$('mx-mode').value,out=$('mx-out');$('mx-t-box').hidden=mode!=='m2';$('m2-m-box').hidden=mode==='m2';
 const TN=$('mx-tu').value,MN=$('mx-mu').value,tu=TU[TN],mk=MU[MN],T=c=>fix(tu[1](c),2),M=v=>fmt(v/mk,5);
 for(const el of document.querySelectorAll('#s-mix .unit-tag'))if(el.textContent==='§T'||el.dataset.k==='T'){el.textContent=TN;el.dataset.k='T';}else if(el.textContent==='§M'||el.dataset.k==='M'){el.textContent=MN;el.dataset.k='M';}
 let a,b;try{a=readStream(1);b=readStream(2);}catch(e){out.innerHTML=`<p class="muted">${esc(e.message)}</p>`;save();return;}
 const kg=v=>v==null||Number.isNaN(v)?v:v*mk,m1=kg(num('m1-m',v=>v<=0?'Deve essere maggiore di zero.':'')),m2=mode==='t'?kg(num('m2-m',v=>v<=0?'Deve essere maggiore di zero.':'')):0;
 const um=$('mx-p-u').value,pm=num('mx-p',v=>toMPa(v,um)<=PMIN?'Troppo bassa.':''),tf=mode==='m2'?(v=>v==null||Number.isNaN(v)?v:tu[0](v))(num('mx-t',v=>tu[0](v)<0||tu[0](v)>800?'Serve una temperatura tra 0 e 800 °C.':'')):0;save();
 if([a,b,m1,m2,pm,tf].some(x=>Number.isNaN(x))){out.innerHTML='<p class="muted">Correggi i campi in rosso.</p>';return;}
 if([a,b,m1,m2,tf].some(x=>x==null)){out.innerHTML='<p class="muted">Inserisci i dati delle due correnti.</p>';return;}
 const P=pm!=null?toMPa(pm,um):Math.min(a.P,b.P);
 const warn=P>Math.min(a.P,b.P)+1e-9?'<p class="muted">La pressione della miscela supera quella di una corrente: in pratica non può entrare senza pompa o compressore.</p>':'';
 const sat=nearSat([['della corrente 1',a],['della corrente 2',b]],c=>T(c-273.15),TN,tu[1](1)-tu[1](0));
 try{
  if(mode==='t'){
   const h=(m1*a.h+m2*b.h)/(m1+m2),s=finalState(P,h);
   out.innerHTML=`<div class="hv-cards">${card('Temperatura della miscela',T(s.T-273.15),TN)}${card(s.x!=null?'Frazione di vapore':'Stato',s.x!=null?fix(s.x*100,2):s.d[0].toUpperCase()+s.d.slice(1),s.x!=null?'%':'')}</div>`
   +list([['Portata totale',M(m1+m2),MN],['Entalpia della miscela',fh(h,6),'kJ/kg'],['Pressione della miscela',fmt(P*10,5),'bara'],['Corrente 1',`${a.d}, ${T(a.T-273.15)} ${TN}, ${fh(a.h,5)} kJ/kg`,''],['Corrente 2',`${b.d}, ${T(b.T-273.15)} ${TN}, ${fh(b.h,5)} kJ/kg`,'']])+warn+sat
   +'<p class="muted">Miscelazione adiabatica: h = (m₁·h₁ + m₂·h₂)/(m₁ + m₂), stato finale alla pressione della miscela.</p>';
  }else{
   const TK=tf+273.15;let hT;
   if(P<PCm&&Math.abs(TK-F.tsat(P))<0.01){out.innerHTML='<p class="muted">La temperatura voluta coincide con la saturazione alla pressione della miscela: lì la frazione di vapore può essere qualsiasi e la portata 2 non è determinata. Scegli una temperatura più alta o più bassa.</p>';return;}
   hT=F.single(TK,P).h;
   const need=m1*(a.h-hT)/(hT-b.h);
   if(!(need>0)){out.innerHTML=`<div class="spec-verdict bad"><b>✗ Con queste correnti non si arriva a ${T(tf)} ${TN}:</b> la temperatura voluta deve stare tra quelle delle due correnti.</div>`+warn;return;}
   out.innerHTML=`<div class="hv-cards">${card('Portata della corrente 2',M(need),MN)}${card('Portata totale',M(m1+need),MN)}</div>`
   +list([['Entalpia finale',fh(hT,6),'kJ/kg'],['Rapporto m₂/m₁',fmt(need/m1,5),''],['Pressione della miscela',fmt(P*10,5),'bara']])+warn+sat
   +'<p class="muted">m₂ = m₁·(h₁ − h)/(h − h₂). Per un desurriscaldatore: corrente 1 il vapore, corrente 2 l’acqua.</p>';
  }
 }catch(e){out.innerHTML=`<p class="muted">${esc(e.message)}</p>`;}
}
const RUN={pq:runPQ,mix:runMix};
document.addEventListener('submit',e=>{if(e.target.closest('#s-pq,#s-mix'))e.preventDefault();});
document.addEventListener('input',e=>{const s=e.target.closest('#s-pq,#s-mix');if(s&&e.target.matches('input'))RUN[s.id.slice(2)]();});
document.addEventListener('change',e=>{const s=e.target.closest('#s-pq,#s-mix');
 if(e.target.dataset.tu){const t=$(e.target.dataset.tu);t.value=e.target.value;t.dispatchEvent(new Event('change',{bubbles:true}));return;}
 if(!s||!e.target.matches('select'))return;
 // I valori già scritti li converte guard.js, prima di questo evento.
 // Si salvano tutti i campi, anche quelli nascosti: con l'unità nuova il numero vecchio avrebbe un altro significato.
 mem[e.target.id]=e.target.value;for(const x of s.querySelectorAll('input[id]'))mem[x.id]=x.value.trim();save();RUN[s.id.slice(2)]();});
function go(){const h=location.hash.slice(1),k=['pq',...(WATER?['mix']:[])].includes(h)?h:'prop';for(const x of ['prop','pq','mix']){const el=$('s-'+x);if(el)el.hidden=x!==k;}for(const a of document.querySelectorAll('.sub a'))a.toggleAttribute('aria-current',a.hash==='#'+k);}
document.addEventListener('eos',()=>{runPQ();runMix();});
addEventListener('hashchange',go);go();runPQ();runMix();
})();
