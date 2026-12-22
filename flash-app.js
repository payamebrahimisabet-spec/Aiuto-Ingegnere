(() => {
'use strict';
// Sezioni aggiuntive dei moduli 3 e 4: calcolo PQ / TQ (acqua e ammoniaca) e miscela (solo acqua).
const F=aiutoFluid,$=id=>document.getElementById(id),WATER=document.body.dataset.fluid==='h2o',KEY='aiuto-flash-'+(WATER?'h2o':'nh3');
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
let mem={};try{mem=JSON.parse(localStorage.getItem(KEY))||{};}catch{}
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(mem));}catch{}};
function fmt(n,d=5){if(!Number.isFinite(n))return '—';if(Math.abs(n)<1e-12)return '0';return new Intl.NumberFormat('it-IT',{maximumSignificantDigits:d,useGrouping:false}).format(n).replace('-','−');}
const fix=(n,k)=>Number.isFinite(n)?n.toFixed(k).replace('.',',').replace('-','−'):'—';
function parse(t){let s=t.trim().replace('−','-').replace(/\s/g,'');if(/^[+-]?\d{1,3}(\.\d{3})+,\d+$/.test(s))s=s.replace(/\./g,'');s=s.replace(',','.');return /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i.test(s)?Number(s):NaN;}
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
const NAME=WATER?'acqua':'ammoniaca',PMIN=F.psat(F.TMIN+0.01),PCm=F.PC;

/* Calcolo PQ / TQ: stato bifasico da pressione o temperatura e duty */
$('s-pq').innerHTML=`<section class="panel"><h2>Calcolo PQ / TQ · ${NAME}</h2><form autocomplete="off"><div class="mix-top">
${select('q-mode','Calcolo',[['pq','PQ · pressione e duty'],['tq','TQ · temperatura e duty']],'pq')}
${field('q-p','Pressione',Object.keys(PU),'bara')}
${field('q-t','Temperatura',['°C'],'°C')}
${field('q-x','Duty · Q',['%'],'%')}</div>
<div id="q-out" aria-live="polite"></div></form></section>`;
function runPQ(){
 const pq=$('q-mode').value==='pq',out=$('q-out');$('q-p-box').hidden=!pq;$('q-t-box').hidden=pq;
 const u=$('q-p-u').value,TC=F.TC-273.15,TMn=F.TMIN-273.15;
 const p=pq?num('q-p',v=>{const P=toMPa(v,u);return P<=PMIN?'Pressione sotto il punto triplo.':P>=PCm?'Oltre la pressione critica: non esiste il bifasico.':'';}):0;
 const t=pq?0:num('q-t',v=>v<=TMn?'Sotto il punto triplo.':v>=TC?`Oltre la temperatura critica (${fix(TC,2)} °C).`:'');
 const x=num('q-x',v=>v<0||v>100?'Serve un valore da 0 a 100%.':'');save();
 if([p,t,x].some(v=>Number.isNaN(v))){out.innerHTML='<p class="muted">Correggi i campi in rosso.</p>';return;}
 if(p==null||t==null||x==null){out.innerHTML=`<p class="muted">Inserisci ${pq?'pressione':'temperatura'} e duty.</p>`;return;}
 let s;try{s=pq?F.saturation({p:toMPa(p,u),x:x/100}):F.saturation({T:t+273.15,x:x/100});}catch(e){out.innerHTML=`<p class="muted">${esc(e.message)}</p>`;return;}
 const m=s.m,f=s.f,g=s.g;
 out.innerHTML=`<div class="hv-cards">${pq?card('Temperatura di saturazione',fix(s.T-273.15,2),'°C'):card('Pressione di saturazione',fmt(s.p*10,5),'bara')}${card('Entalpia · h',fmt(m.h,6),'kJ/kg')}${card('Entropia · s',fmt(m.s,5),'kJ/(kg·K)')}${card('Densità · ρ',fmt(m.rho,5),'kg/m³')}</div>`
 +list([[pq?'Pressione':'Temperatura',pq?fmt(s.p*10,5)+' bara':fix(s.T-273.15,2)+' °C',''],['Volume specifico · v',fmt(m.v,5),'m³/kg'],['Energia interna · u',fmt(m.u,6),'kJ/kg'],['Entalpia liquido · hf',fmt(f.h,6),'kJ/kg'],['Entalpia vapore · hg',fmt(g.h,6),'kJ/kg'],['Calore latente · hfg',fmt(g.h-f.h,6),'kJ/kg'],['Entropia liquido · sf',fmt(f.s,5),'kJ/(kg·K)'],['Entropia vapore · sg',fmt(g.s,5),'kJ/(kg·K)'],['Densità liquido · ρf',fmt(1/f.v,5),'kg/m³'],['Densità vapore · ρg',fmt(1/g.v,5),'kg/m³']])
 +'<p class="muted">Miscela in equilibrio: φ = φf + Q·(φg − φf) per h, s, u, v, con Q = duty (frazione di vapore in massa). Q = 0: liquido saturo; Q = 100%: vapore saturo.</p>';
}

/* Miscelazione di correnti (solo acqua) */
// Temperatura: unità → °C e ritorno; portata: unità → kg/h.
const TU={'°C':[t=>t,t=>t],'°F':[t=>(t-32)/1.8,t=>t*1.8+32],'K':[t=>t-273.15,t=>t+273.15]};
const MU={'kg/h':1,'kg/s':3600,'t/h':1000,'lb/h':0.45359237};
if(WATER){
 const ST=[['t','Temperatura nota'],['sv','Vapore saturo'],['sl','Liquido saturo']];
 const stream=n=>`<h3>Corrente ${n} (${n===1?'vapore':'acqua liquida'})</h3><div class="mix-top">${select(`m${n}-s`,'Stato',n===1?ST.slice(0,2):[ST[0],ST[2]],'t')}${field(`m${n}-p`,'Pressione',Object.keys(PU),'bara')}${field(`m${n}-t`,'Temperatura',['§T'],'')}${field(`m${n}-m`,'Portata',['§M'],'')}</div>`;
 $('s-mix').innerHTML=`<section class="panel"><h2>Miscela · acqua e vapore</h2><form autocomplete="off"><div class="mix-top">${select('mx-mode','Calcolo',[['t','Stato finale della miscela'],['m2','Portata 2 per avere una temperatura finale']],'t')}${select('mx-tu','Unità di temperatura',Object.keys(TU),'°C')}${select('mx-mu','Unità di portata',Object.keys(MU),'kg/h')}</div>
 ${stream(1)}${stream(2)}<h3>Miscela</h3><div class="mix-top">${field('mx-p','Pressione della miscela',Object.keys(PU),'bara',true)}${field('mx-t','Temperatura finale voluta',['§T'],'')}</div>
 <div id="mx-out" aria-live="polite"></div></form></section>`;
}
function readStream(n){
 const st=$(`m${n}-s`).value,u=$(`m${n}-p-u`).value,tu=TU[$('mx-tu').value];$(`m${n}-t-box`).hidden=st!=='t';
 const p=num(`m${n}-p`,v=>{const P=toMPa(v,u);return P<=PMIN?'Pressione troppo bassa.':P>100?'Oltre 1000 bar.':st!=='t'&&P>=PCm?'Oltre la pressione critica: non c’è saturazione.':'';});
 const t=st==='t'?(v=>v==null||Number.isNaN(v)?v:tu[0](v))(num(`m${n}-t`,v=>tu[0](v)<0||tu[0](v)>800?'Serve una temperatura tra 0 e 800 °C.':'')):0;
 if([p,t].some(x=>Number.isNaN(x)))return NaN;if(p==null||t==null)return null;
 const P=toMPa(p,u);
 if(st==='sv')return {P,h:F.saturation({p:P}).g.h,T:F.tsat(P),d:'vapore saturo'};
 if(st==='sl')return {P,h:F.saturation({p:P}).f.h,T:F.tsat(P),d:'liquido saturo'};
 const o=F.single(t+273.15,P);return {P,h:o.h,T:t+273.15,d:t+273.15<F.tsat(Math.min(P,PCm*.999))?'liquido':'vapore'};
}
function finalState(P,h){
 if(P<PCm){const s=F.saturation({p:P});if(h>=s.f.h&&h<=s.g.h)return {T:s.T,x:(h-s.f.h)/(s.g.h-s.f.h)};}
 let a=273.16,b=1073.15;
 for(let i=0;i<80;i++){const m=(a+b)/2;if(F.single(m,P).h>h)b=m;else a=m;}return {T:(a+b)/2,x:null};
}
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
 try{
  if(mode==='t'){
   const h=(m1*a.h+m2*b.h)/(m1+m2),s=finalState(P,h);
   out.innerHTML=`<div class="hv-cards">${card('Temperatura della miscela',T(s.T-273.15),TN)}${card(s.x!=null?'Duty del vapore':'Stato',s.x!=null?fix(s.x*100,2):(s.T<(P<PCm?F.tsat(P):0)?'Liquido':'Vapore'),s.x!=null?'%':'')}</div>`
   +list([['Portata totale',M(m1+m2),MN],['Entalpia della miscela',fmt(h,6),'kJ/kg'],['Pressione della miscela',fmt(P*10,5),'bara'],['Corrente 1',`${a.d}, ${T(a.T-273.15)} ${TN}, ${fmt(a.h,5)} kJ/kg`,''],['Corrente 2',`${b.d}, ${T(b.T-273.15)} ${TN}, ${fmt(b.h,5)} kJ/kg`,'']])+warn
   +'<p class="muted">Miscelazione adiabatica: h = (m₁·h₁ + m₂·h₂)/(m₁ + m₂), stato finale alla pressione della miscela.</p>';
  }else{
   const TK=tf+273.15;let hT;
   if(P<PCm&&Math.abs(TK-F.tsat(P))<0.01){out.innerHTML='<p class="muted">La temperatura voluta coincide con la saturazione: indica un duty, non una temperatura.</p>';return;}
   hT=F.single(TK,P).h;
   const need=m1*(a.h-hT)/(hT-b.h);
   if(!(need>0)){out.innerHTML=`<div class="spec-verdict bad"><b>✗ Con queste correnti non si arriva a ${T(tf)} ${TN}:</b> la temperatura voluta deve stare tra quelle delle due correnti.</div>`+warn;return;}
   out.innerHTML=`<div class="hv-cards">${card('Portata della corrente 2',M(need),MN)}${card('Portata totale',M(m1+need),MN)}</div>`
   +list([['Entalpia finale',fmt(hT,6),'kJ/kg'],['Rapporto m₂/m₁',fmt(need/m1,5),''],['Pressione della miscela',fmt(P*10,5),'bara']])+warn
   +'<p class="muted">m₂ = m₁·(h₁ − h)/(h − h₂). Per un desurriscaldatore: corrente 1 il vapore, corrente 2 l’acqua.</p>';
  }
 }catch(e){out.innerHTML=`<p class="muted">${esc(e.message)}</p>`;}
}
const RUN={pq:runPQ,mix:runMix};
document.addEventListener('submit',e=>{if(e.target.closest('#s-pq,#s-mix'))e.preventDefault();});
document.addEventListener('input',e=>{const s=e.target.closest('#s-pq,#s-mix');if(s&&e.target.matches('input'))RUN[s.id.slice(2)]();});
document.addEventListener('change',e=>{const s=e.target.closest('#s-pq,#s-mix');if(!s||!e.target.matches('select'))return;
 // Cambiando unità, i valori già scritti vengono convertiti.
 const id=e.target.id,old=mem[id]||(id==='mx-tu'?'°C':'kg/h'),nw=e.target.value,cv=(ids,f)=>{for(const k of ids){const el=$(k),v=parse(el.value);if(el.value.trim()&&Number.isFinite(v))el.value=String(+f(v).toPrecision(6)).replace('.',',');}};
 if(id==='mx-tu'&&TU[old])cv(['m1-t','m2-t','mx-t'],v=>TU[nw][1](TU[old][0](v)));
 if(id==='mx-mu'&&MU[old])cv(['m1-m','m2-m'],v=>v*MU[old]/MU[nw]);
 mem[id]=nw;save();RUN[s.id.slice(2)]();});
function go(){const h=location.hash.slice(1),k=['pq',...(WATER?['mix']:[])].includes(h)?h:'prop';for(const x of ['prop','pq','mix']){const el=$('s-'+x);if(el)el.hidden=x!==k;}for(const a of document.querySelectorAll('.sub a'))a.toggleAttribute('aria-current',a.hash==='#'+k);}
addEventListener('hashchange',go);go();runPQ();runMix();
})();
