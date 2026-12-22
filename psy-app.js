(() => {
'use strict';
const A=aiutoPsy,$=id=>document.getElementById(id),KEY='aiuto-aria';
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
let mem={};try{const o=JSON.parse(localStorage.getItem(KEY));if(o&&typeof o==='object'&&!Array.isArray(o))mem=o;}catch{}
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(mem));}catch{}};
function fmt(n,d=5){if(!Number.isFinite(n))return '—';if(Math.abs(n)<1e-12)return '0';return new Intl.NumberFormat('it-IT',{maximumSignificantDigits:d,useGrouping:false}).format(n).replace('-','−');}
const fix=(n,k)=>Number.isFinite(n)?(Math.abs(n)<.5*10**-k?0:n).toFixed(k).replace('.',',').replace('-','−'):'—';
function parse(t){let s=t.trim().replace('−','-').replace(/\s/g,'');if(/^[+-]?[1-9]\d{0,2}\.\d{3}$/.test(s))return NaN;if(/^[+-]?\d{1,3}(\.\d{3})+,\d+$/.test(s))s=s.replace(/\./g,'');s=s.replace(',','.');return /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i.test(s)?Number(s):NaN;}
const options=(l,s)=>l.map(o=>{const [v,t]=Array.isArray(o)?o:[o,o];return `<option value="${esc(v)}"${String(v)===String(s)?' selected':''}>${esc(t)}</option>`;}).join('');
const pick=(id,l,def)=>l.some(o=>String(Array.isArray(o)?o[0]:o)===String(mem[id]))?mem[id]:def;
const select=(id,label,l,def)=>`<label id="${id}-box">${label}<select id="${id}" data-mem>${options(l,pick(id,l,def))}</select></label>`;
const field=(id,label,unit,def='')=>`<div class="field qty" id="${id}-box"><label for="${id}"><span class="field-name"><span class="name" id="${id}-name">${label}</span></span></label><div class="qty-row"><input id="${id}" inputmode="text" aria-describedby="${id}-msg" value="${esc(mem[id]??def)}"><span class="unit-tag" id="${id}-unit">${unit}</span></div><small class="msg" id="${id}-msg" hidden></small></div>`;
const card=(l,v,u)=>`<div class="state-card"><span>${l}</span><div class="big"><strong>${v}</strong> <span>${u}</span></div></div>`;
const PU={kPa:1,bar:100,mbar:.1,mmHg:.133322387,psia:6.89475729};
// Calcolo richiesto → grandezze da inserire.
const CALC={
 rh:{name:'Umidità relativa (RH)',need:['t','td'],res:s=>[fix(s.rh,1),'%']},
 td:{name:'Punto di rugiada',need:['t','rh'],res:s=>[fix(s.td,2),'°C']},
 W:{name:'Umidità specifica (humidity ratio)',need:['t','rh','p'],res:s=>[fmt(s.W*1000,5),'g/kg aria secca']},
 tw:{name:'Temperatura di bulbo umido',need:['t','rh','p'],res:s=>[fix(s.tw,2),'°C']},
 h:{name:'Entalpia dell’aria umida',need:['t','rh','p'],res:s=>[fix(s.h,2),'kJ/kg aria secca']},
 av:{name:'Umidità assoluta',need:['t','rh','p'],res:s=>[fmt(s.W/s.v*1000,5),'g/m³']}
};
$('s-aria').innerHTML=`<section class="panel"><h2>Aria umida</h2><form autocomplete="off"><div class="mix-top">
${select('a-c','Calcolo richiesto',Object.entries(CALC).map(([k,c])=>[k,c.name]),'rh')}</div>
<p class="muted" id="a-need"></p><div class="mix-top">
${field('a-t','Temperatura (bulbo secco)','°C')}
${field('a-rh','Umidità relativa','%')}
${field('a-td','Punto di rugiada','°C')}
${select('a-pm','Pressione da',[['p','Pressione assoluta'],['z','Altitudine']],'p')}
<div class="field qty" id="a-p-box"><label for="a-p"><span class="field-name"><span class="name">Pressione assoluta</span></span></label><div class="qty-row"><input id="a-p" inputmode="text" aria-describedby="a-p-msg" value="${esc(mem['a-p']??'101,325')}"><select id="a-p-u" data-mem aria-label="Unità">${options(Object.keys(PU),pick('a-p-u',Object.keys(PU),'kPa'))}</select></div><small class="msg" id="a-p-msg" hidden></small></div>
${field('a-z','Altitudine sul livello del mare','m','0')}</div>
<div id="a-out" aria-live="polite"></div></form></section>
<section class="panel moody-panel"><h2>Diagramma psicrometrico</h2><figure id="a-chart"></figure></section>`;
function num(id,check){
 const el=$(id),m=$(id+'-msg'),t=el.value.trim();el.removeAttribute('aria-invalid');m.hidden=true;mem[id]=t;
 if(!t)return null;const v=parse(t),e=Number.isFinite(v)?check(v):'Non è un numero.';
 if(e){el.setAttribute('aria-invalid','true');m.textContent=e;m.hidden=false;return NaN;}return v;
}
const LAB={t:'temperatura',rh:'umidità relativa',td:'punto di rugiada',p:'pressione'};
function run(){
 const c=CALC[$('a-c').value],need=c.need,usesP=need.includes('p'),byZ=$('a-pm').value==='z';
 $('a-t-box').hidden=false;$('a-rh-box').hidden=!need.includes('rh');$('a-td-box').hidden=!need.includes('td');
 $('a-pm-box').hidden=!usesP;$('a-p-box').hidden=!usesP||byZ;$('a-z-box').hidden=!usesP||!byZ;
 $('a-need').textContent='Servono: '+need.map(k=>LAB[k]).join(', ')+'.';
 let p=101.325;
 if(usesP){const v=byZ?num('a-z',z=>z<-500||z>10000?'Serve un’altitudine tra −500 e 10 000 m.':''):num('a-p',v=>v*PU[$('a-p-u').value]<10||v*PU[$('a-p-u').value]>1000?'Serve una pressione tra 10 e 1000 kPa.':'');
  p=v==null||Number.isNaN(v)?v:byZ?A.altitude(v):v*PU[$('a-p-u').value];}
 const t=num('a-t',v=>v<-60||v>150?'Serve una temperatura tra −60 e 150 °C.':'');
 const rh=need.includes('rh')?num('a-rh',x=>x<0||x>100?'Serve un valore da 0 a 100%.':''):0;
 const td=need.includes('td')?num('a-td',x=>Number.isFinite(t)&&t!==null&&x>t+1e-9?'Non può superare la temperatura.':x<-90?'Troppo bassa.':''):0;
 save();
 const vals=[p,t,rh,td];
 if(vals.some(x=>Number.isNaN(x))){$('a-out').innerHTML='<p class="muted">Correggi i campi in rosso.</p>';chart(p>0?p:101.325,null);return;}
 if(vals.some(x=>x==null)){$('a-out').innerHTML='<p class="muted">Inserisci i dati richiesti.</p>';chart(p>0?p:101.325,null);return;}
 const s=need.includes('td')?A.state(p,t,'td',td):A.state(p,t,'rh',rh);
 if(s.err&&need.includes('td')&&td<=t+1e-9){ // rugiada oltre l'ebollizione a 1 atm: RH è comunque definita
  $('a-out').innerHTML=`<div class="hv-cards one">${card(c.name,fix(A.relHum(t,td),1),'%')}</div><p class="muted">Con rugiada a ${fix(td,1)} °C la pressione deve essere almeno ${fmt(A.psat(td,p),4)} kPa: il punto non sta sul diagramma a 101,325 kPa.</p>`;chart(p,null);return;}
 if(s.err){const top=100*p/A.psat(t,p);$('a-out').innerHTML=`<div class="spec-verdict bad"><b>✗ ${s.err==='sat'?`Oltre la saturazione a ${fix(t,1)} °C.`:`A ${fix(t,1)} °C e ${fmt(p,5)} kPa l’umidità relativa deve essere sotto ${fix(Math.floor(top*10)/10,1)}%:`}</b>${s.err==='sat'?'':' oltre, la pressione del vapore supererebbe quella totale.'}</div>`;chart(p,null);return;}
 const [v,u]=c.res(s);
 $('a-out').innerHTML=`<div class="hv-cards one">${card(c.name,v,u)}</div>`+(usesP?'':'<p class="muted">Non dipende dalla pressione: diagramma a 101,325 kPa.</p>');
 chart(p,s);
}
function chart(p,s){
 const W=innerWidth<700?460:620,H=innerWidth<700?400:440,L=40,R=50,top=30,B=56;
 let t0=-10,t1=50,w1=30;
 if(s){t0=Math.min(t0,Math.floor((Math.min(s.t,s.td)-5)/10)*10);t1=Math.max(t1,Math.ceil((s.t+5)/10)*10);w1=Math.max(w1,Math.ceil(s.W*1000*1.15/5)*5);}
 t0=Math.max(t0,-40);
 const X=t=>L+(t-t0)/(t1-t0)*(W-L-R),Y=w=>top+(1-w/w1)*(H-top-B);
 const tx=(x,y,str,c='')=>`<text x="${x.toFixed(1)}" y="${y.toFixed(1)}" class="${c}">${str}</text>`;
 const Ws=t=>{const ps=A.psat(t,p);return ps<p?A.Wfrom(ps,p)*1000:Infinity;};
 // Curva a umidità relativa costante, tagliata al bordo superiore.
 const curve=f=>{let d='',on=false,end=null;for(let i=0;i<=120;i++){const t=t0+(t1-t0)*i/120,w=Ws(t)*f;if(w>w1){if(on){const a=t-(t1-t0)/120;let lo=a,hi=t;for(let k=0;k<30;k++){const m=(lo+hi)/2;if(Ws(m)*f>w1)hi=m;else lo=m;}d+=`L${X(lo).toFixed(1)} ${Y(w1).toFixed(1)}`;end=[lo,w1];}break;}d+=`${on?'L':'M'}${X(t).toFixed(1)} ${Y(w).toFixed(1)}`;on=true;end=[t,w];}return {d,end};};
 let g='';
 for(let t=Math.ceil(t0/5)*5;t<=t1;t+=5)g+=`<line x1="${X(t)}" x2="${X(t)}" y1="${top}" y2="${H-B}" class="ts-grid"/>${t%10===0?tx(X(t),H-B+20,t,'sk-center'):''}`;
 const ws=w1>60?20:w1>30?10:5;for(let w=0;w<=w1;w+=ws)g+=`<line x1="${L}" x2="${W-R}" y1="${Y(w)}" y2="${Y(w)}" class="ts-grid"/>${tx(W-R+6,Y(w)+5,w,'')}`;
 // Rette a entalpia costante: x = (h − 1,006 t)/(2501 + 1,86 t).
 const hs=w1>60?50:20;
 for(let h=Math.ceil((1.006*t0)/hs)*hs;h<=1.006*t1+2.6*w1;h+=hs){
  const wt=t=>(h-1.006*t)/(2501+1.86*t)*1000;let a=null,b=null;
  for(let i=0;i<=200;i++){const t=t0+(t1-t0)*i/200,w=wt(t);if(w>=0&&w<=w1&&w<=Ws(t)){if(!a)a=[t,w];b=[t,w];}}
  if(a&&b&&a!==b)g+=`<line x1="${X(a[0])}" y1="${Y(a[1])}" x2="${X(b[0])}" y2="${Y(b[1])}" class="psy-h"/>${Y(a[1])>top+14&&X(a[0])>L+14?tx(X(a[0])-3,Y(a[1])-4,h,'psy-hl sk-end'):''}`;
 }
 for(const f of [.1,.2,.3,.4,.5,.6,.7,.8,.9]){const c=curve(f);g+=`<path d="${c.d}" class="md-curve"/>`;
  // Etichette in colonna, alla temperatura in cui la saturazione arriva al 95% dell'altezza.
  let a=t0,b=t1;for(let k=0;k<40;k++){const m=(a+b)/2;if(Ws(m)>w1*.95)b=m;else a=m;}const lt=Math.min(a,t1-(t1-t0)*.08);
  g+=tx(X(lt)+4,Y(Ws(lt)*f)+4,Math.round(f*100)+'%','md-label');}
 const sat=curve(1);g+=`<path d="${sat.d}" class="md-lam"/>`;
 if(s){g+=`<line x1="${X(s.t)}" x2="${X(s.t)}" y1="${Y(s.W*1000)}" y2="${H-B}" class="md-drop"/><line x1="${X(s.t)}" x2="${W-R}" y1="${Y(s.W*1000)}" y2="${Y(s.W*1000)}" class="md-drop"/>`;
  if(s.td>=t0)g+=`<line x1="${X(s.td)}" x2="${X(s.t)}" y1="${Y(s.W*1000)}" y2="${Y(s.W*1000)}" class="md-drop"/><circle cx="${X(s.td)}" cy="${Y(s.W*1000)}" r="5" class="psy-dew"/>`;
  g+=`<circle cx="${X(s.t)}" cy="${Y(s.W*1000)}" r="9" class="ts-point"/>`;}
 $('a-chart').innerHTML=`<svg class="vessel-sketch moody psy" viewBox="0 0 ${W} ${H}" role="img" aria-label="Diagramma psicrometrico a ${fmt(p,5)} kPa${s?`: punto a ${fix(s.t,1)} °C e ${fix(s.W*1000,2)} g/kg, umidità relativa ${fix(s.rh,1)}%`:''}">${g}${tx(W-R,H-5,'Bulbo secco, °C','sk-end ts-axis')}${tx(W-4,top-12,'x, g/kg','sk-end ts-axis')}${tx(L,top-12,'h, kJ/kg','ts-axis psy-hl')}</svg><p class="muted">A ${fmt(p,5)} kPa. Curva spessa: saturazione; curve sottili: umidità relativa; rette tratteggiate: entalpia in kJ/kg.${s?' Punto arancio: il tuo stato; punto piccolo: la rugiada.':''}</p>`;
}
document.addEventListener('submit',e=>e.preventDefault());
document.addEventListener('input',e=>{if(e.target.matches('input'))run();});
document.addEventListener('change',e=>{if(!e.target.matches('select'))return;if(e.target.id)mem[e.target.id]=e.target.value;for(const x of document.querySelectorAll('#s-aria input'))mem[x.id]=x.value.trim();save();run();});
run();
})();
