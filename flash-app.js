(() => {
'use strict';
// Sezioni aggiuntive dei moduli 3 e 4: vapore di flash (acqua e ammoniaca) e miscelazione (solo acqua).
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
const pOK=(v,u)=>{const p=toMPa(v,u);return p<=PMIN?'Pressione sotto il punto triplo.':p>=PCm?'Oltre la pressione critica: non c’è flash.':'';};

/* Vapore di flash */
$('s-flash').innerHTML=`<section class="panel"><h2>Vapore di flash · ${NAME}</h2><form autocomplete="off"><div class="mix-top">
${select('f-in','Liquido a monte',[['sat','Liquido saturo alla pressione di monte'],['sub','Liquido a temperatura nota']],'sat')}
${field('f-p1','Pressione a monte',Object.keys(PU),'bara')}
${field('f-t1','Temperatura del liquido',['°C'],'°C')}
${field('f-p2','Pressione a valle (del flash)',Object.keys(PU),'bara')}
${field('f-m','Portata di liquido',['kg/h'],'kg/h',true)}</div>
<div id="f-out" aria-live="polite"></div></form></section>`;
function runFlash(){
 const sub=$('f-in').value==='sub';$('f-t1-box').hidden=!sub;
 const u1=$('f-p1-u').value,u2=$('f-p2-u').value;
 const p1=num('f-p1',v=>{const p=toMPa(v,u1);return p<=PMIN?'Pressione sotto il punto triplo.':p>F.ui.pmax(300)?'Pressione troppo alta.':(!sub&&p>=PCm)?'Oltre la pressione critica.':'';});
 const p2=num('f-p2',v=>pOK(v,u2)),t1=sub?num('f-t1',v=>v+273.15<=F.TMIN?'Sotto il punto triplo.':''):0,m=num('f-m',v=>v<=0?'Deve essere maggiore di zero.':'');save();
 const out=$('f-out');
 if([p1,p2,t1,m].some(x=>Number.isNaN(x))){out.innerHTML='<p class="muted">Correggi i campi in rosso.</p>';return;}
 if(p1==null||p2==null||(sub&&t1==null)){out.innerHTML='<p class="muted">Inserisci le pressioni'+(sub?' e la temperatura':'')+'.</p>';return;}
 const P1=toMPa(p1,u1),P2=toMPa(p2,u2);
 if(P2>=P1){out.innerHTML='<div class="spec-verdict bad"><b>✗ La pressione a valle deve essere minore di quella a monte.</b></div>';return;}
 let h1,T1;
 try{
  if(sub){T1=t1+273.15;if(P1<PCm&&T1>F.tsat(P1)+1e-6){out.innerHTML=`<div class="spec-verdict bad"><b>✗ A ${fix(F.tsat(P1)-273.15,2)} °C il liquido bolle già a questa pressione: la temperatura deve essere più bassa.</b></div>`;return;}h1=F.single(T1,P1,'liquid').h;}
  else{const s=F.saturation({p:P1});T1=s.T;h1=s.f.h;}
 }catch(e){out.innerHTML=`<p class="muted">${esc(e.message)}</p>`;return;}
 const s2=F.saturation({p:P2}),hf=s2.f.h,hg=s2.g.h,x=(h1-hf)/(hg-hf);
 if(x<=0){out.innerHTML=`<div class="spec-verdict good"><b>Nessun flash:</b> il liquido a ${fix(T1-273.15,2)} °C resta liquido a ${fix(P2*10,4)} bara (saturazione ${fix(s2.T-273.15,2)} °C).</div>`;return;}
 const mv=m!=null?m*x:null,ml=m!=null?m*(1-x):null;
 out.innerHTML=`<div class="hv-cards">${card('Frazione di flash',fix(x*100,2),'%','in massa')}${card('Temperatura dopo il flash',fix(s2.T-273.15,2),'°C')}${mv!=null?card('Vapore di flash',fmt(mv,5),'kg/h')+card('Liquido residuo',fmt(ml,5),'kg/h'):''}</div>`
 +list([['Entalpia del liquido a monte',fmt(h1,6),'kJ/kg'],['Temperatura a monte',fix(T1-273.15,2),'°C'],['Entalpia del liquido a valle · hf',fmt(hf,6),'kJ/kg'],['Calore latente a valle · hfg',fmt(hg-hf,6),'kJ/kg'],['Volume specifico del vapore',fmt(s2.g.v,5),'m³/kg'],...(mv!=null?[['Portata volumetrica del vapore',fmt(mv*s2.g.v,5),'m³/h']]:[])])
 +'<p class="muted">Bilancio di energia adiabatico: x = (h₁ − hf₂)/(hg₂ − hf₂), liquido a monte, vapore e liquido saturi a valle.</p>';
}

/* Miscelazione di correnti (solo acqua) */
if(WATER){
 const ST=[['t','Temperatura nota'],['sv','Vapore saturo'],['sl','Liquido saturo']];
 const stream=n=>`<h3>Corrente ${n}</h3><div class="mix-top">${select(`m${n}-s`,'Stato',ST,n===1?'t':'t')}${field(`m${n}-p`,'Pressione',Object.keys(PU),'bara')}${field(`m${n}-t`,'Temperatura',['°C'],'°C')}${field(`m${n}-m`,'Portata',['kg/h'],'kg/h')}</div>`;
 $('s-mix').innerHTML=`<section class="panel"><h2>Miscelazione di correnti · acqua e vapore</h2><form autocomplete="off"><div class="mix-top">${select('mx-mode','Calcolo',[['t','Stato finale della miscela'],['m2','Portata 2 per avere una temperatura finale']],'t')}</div>
 ${stream(1)}${stream(2)}<h3>Miscela</h3><div class="mix-top">${field('mx-p','Pressione della miscela',Object.keys(PU),'bara',true)}${field('mx-t','Temperatura finale voluta',['°C'],'°C')}</div>
 <div id="mx-out" aria-live="polite"></div></form></section>`;
}
function readStream(n){
 const st=$(`m${n}-s`).value,u=$(`m${n}-p-u`).value;$(`m${n}-t-box`).hidden=st!=='t';
 const p=num(`m${n}-p`,v=>{const P=toMPa(v,u);return P<=PMIN?'Pressione troppo bassa.':P>100?'Oltre 1000 bar.':st!=='t'&&P>=PCm?'Oltre la pressione critica: non c’è saturazione.':'';});
 const t=st==='t'?num(`m${n}-t`,v=>v<0||v>800?'Serve una temperatura tra 0 e 800 °C.':''):0;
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
 let a,b;try{a=readStream(1);b=readStream(2);}catch(e){out.innerHTML=`<p class="muted">${esc(e.message)}</p>`;save();return;}
 const m1=num('m1-m',v=>v<=0?'Deve essere maggiore di zero.':''),m2=mode==='t'?num('m2-m',v=>v<=0?'Deve essere maggiore di zero.':''):0;
 const um=$('mx-p-u').value,pm=num('mx-p',v=>toMPa(v,um)<=PMIN?'Troppo bassa.':''),tf=mode==='m2'?num('mx-t',v=>v<0||v>800?'Fuori campo.':''):0;save();
 if([a,b,m1,m2,pm,tf].some(x=>Number.isNaN(x))){out.innerHTML='<p class="muted">Correggi i campi in rosso.</p>';return;}
 if([a,b,m1,m2,tf].some(x=>x==null)){out.innerHTML='<p class="muted">Inserisci i dati delle due correnti.</p>';return;}
 const P=pm!=null?toMPa(pm,um):Math.min(a.P,b.P);
 const warn=P>Math.min(a.P,b.P)+1e-9?'<p class="muted">La pressione della miscela supera quella di una corrente: in pratica non può entrare senza pompa o compressore.</p>':'';
 try{
  if(mode==='t'){
   const h=(m1*a.h+m2*b.h)/(m1+m2),s=finalState(P,h);
   out.innerHTML=`<div class="hv-cards">${card('Temperatura della miscela',fix(s.T-273.15,2),'°C')}${card(s.x!=null?'Titolo del vapore':'Stato',s.x!=null?fix(s.x*100,2):(s.T<(P<PCm?F.tsat(P):0)?'Liquido':'Vapore'),s.x!=null?'%':'')}</div>`
   +list([['Portata totale',fmt(m1+m2,6),'kg/h'],['Entalpia della miscela',fmt(h,6),'kJ/kg'],['Pressione della miscela',fmt(P*10,5),'bara'],['Corrente 1',`${a.d}, ${fix(a.T-273.15,2)} °C, ${fmt(a.h,5)} kJ/kg`,''],['Corrente 2',`${b.d}, ${fix(b.T-273.15,2)} °C, ${fmt(b.h,5)} kJ/kg`,'']])+warn
   +'<p class="muted">Miscelazione adiabatica: h = (m₁·h₁ + m₂·h₂)/(m₁ + m₂), stato finale alla pressione della miscela.</p>';
  }else{
   const T=tf+273.15;let hT;
   if(P<PCm&&Math.abs(T-F.tsat(P))<0.01){out.innerHTML='<p class="muted">La temperatura voluta coincide con la saturazione: indica un titolo, non una temperatura.</p>';return;}
   hT=F.single(T,P).h;
   const need=m1*(a.h-hT)/(hT-b.h);
   if(!(need>0)){out.innerHTML=`<div class="spec-verdict bad"><b>✗ Con queste correnti non si arriva a ${fix(tf,1)} °C:</b> la temperatura voluta deve stare tra quelle delle due correnti.</div>`+warn;return;}
   out.innerHTML=`<div class="hv-cards">${card('Portata della corrente 2',fmt(need,5),'kg/h')}${card('Portata totale',fmt(m1+need,5),'kg/h')}</div>`
   +list([['Entalpia finale',fmt(hT,6),'kJ/kg'],['Rapporto m₂/m₁',fmt(need/m1,5),''],['Pressione della miscela',fmt(P*10,5),'bara']])+warn
   +'<p class="muted">m₂ = m₁·(h₁ − h)/(h − h₂). Per un desurriscaldatore: corrente 1 il vapore, corrente 2 l’acqua.</p>';
  }
 }catch(e){out.innerHTML=`<p class="muted">${esc(e.message)}</p>`;}
}
const RUN={flash:runFlash,mix:runMix};
document.addEventListener('submit',e=>{if(e.target.closest('#s-flash,#s-mix'))e.preventDefault();});
document.addEventListener('input',e=>{const s=e.target.closest('#s-flash,#s-mix');if(s&&e.target.matches('input'))RUN[s.id.slice(2)]();});
document.addEventListener('change',e=>{const s=e.target.closest('#s-flash,#s-mix');if(!s||!e.target.matches('select'))return;mem[e.target.id]=e.target.value;save();RUN[s.id.slice(2)]();});
function go(){const h=location.hash.slice(1),k=['flash',...(WATER?['mix']:[])].includes(h)?h:'prop';for(const x of ['prop','flash','mix']){const el=$('s-'+x);if(el)el.hidden=x!==k;}for(const a of document.querySelectorAll('.sub a'))a.toggleAttribute('aria-current',a.hash==='#'+k);}
addEventListener('hashchange',go);go();runFlash();runMix();
})();
