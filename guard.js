/* Numeri ambigui: "1.500" può essere 1500 o 1,5. I moduli li rifiutano, qui si spiega perché. */
(()=>{
'use strict';
const RE=/^[+\-−]?[1-9]\d{0,2}\.\d{3}%?$/;let box;
function check(){
 const el=[...document.querySelectorAll('main input')].find(e=>e.offsetParent&&e.type!=='checkbox'&&RE.test(e.value.trim()));
 if(!el){if(box)box.hidden=true;return;}
 if(!box){box=document.createElement('div');box.className='num-guard';box.setAttribute('role','alert');document.body.append(box);}
 const s=el.value.trim();box.textContent=`“${s}” è ambiguo: scrivi ${s.replace('.','')} oppure ${s.replace('.',',')}.`;box.hidden=false;
}
for(const t of ['input','change','click'])document.addEventListener(t,()=>setTimeout(check));addEventListener('hashchange',()=>setTimeout(check));setTimeout(check,300);
})();

/* Cambio di unità: il valore già scritto resta la stessa grandezza fisica (18 barg → 19,01325 bara), come nei moduli 1–3 e 6. */
(()=>{
'use strict';
const $=id=>document.getElementById(id),k=f=>[x=>x*f,x=>x/f],off=(f,b)=>[x=>x*f+b,x=>(x-b)/f],PSI=.0689475729317,ATM=1.01325;
const P={bara:k(1),barg:off(1,ATM),mbar:k(.001),bar:k(1),kPa:k(.01),MPa:k(10),psia:k(PSI),psig:off(PSI,ATM),mmHg:k(.00133322387415),
 kPag:off(.01,ATM),MPag:off(10,ATM),'kg/cm²g':off(.980665,ATM)};
const T={'°C':k(1),K:off(1,-273.15),'°F':off(1/1.8,-32/1.8)},M={'kg/h':k(1),'kg/s':k(3600),'t/h':k(1000),'lb/h':k(.45359237)},MOL=22.413969545;
const Q={kW:k(1),MW:k(1000),W:k(.001),'kcal/h':k(4.1868/3600),'Mcal/h':k(4186.8/3600),'Btu/h':k(1.05505585262/3600)};
const H={'MJ/kg':k(1),'kJ/kg':k(.001),'kcal/kg':k(.0041868),'kWh/kg':k(3.6),'Btu/lb':k(.002326)};
const W={'mg/Sm³':k(1),'mg/Nm³':k(273.15/288.15),'lb/MMscf':k(453592.37/(28316.846592*288.15/288.7055555556)),ppmv:k(18015.28*101325/(8.314462618*288.15)/1e6)};
// Portate di gas: kg/h passa dalla massa molare della miscela, scritta dalla pagina in data-m quando è nota.
const G=m=>({'kmol/h':k(1),'Nm³/h':k(1/MOL),'Sm³/h':k(273.15/288.15/MOL),...(m>0?{'kg/h':k(1/m)}:{})});
const SEL={'q-p1-u':P,'q-p2-u':P,'m1-p-u':P,'m2-p-u':P,'mx-p-u':P,'q-m-u':M,'q-q-u':Q,'q-tu':[T,'q-t1','q-t2'],'mx-tu':[T,'m1-t','m2-t','mx-t'],'mx-mu':[M,'m1-m','m2-m'],
 'r-p-u':P,'b-p-u':P,'r-t-u':T,'b-t-u':T,'d-t1-u':T,'d-t2-u':T,'a-p-u':P,'w-p-u':P,'w-w-u':W,'c-nox-u':{'mg/Nm³':k(1),ppmv:k(46.0055/22.414)},'l-v-u':H,'l-q-u':M,'g-q-u':G,'x-tot-u':G};
const old={},exact=new WeakMap();
function parse(t){let s=t.trim().replace('−','-').replace(/\s/g,'');if(/^[+-]?[1-9]\d{0,2}\.\d{3}$/.test(s))return NaN;if(/^[+-]?\d{1,3}(\.\d{3})+,\d+$/.test(s))s=s.replace(/\./g,'');s=s.replace(',','.');return /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i.test(s)?Number(s):NaN;}
for(const id in SEL)if($(id))old[id]=$(id).value;
// In fase di cattura: la conversione avviene prima che la pagina legga i campi.
document.addEventListener('change',e=>{
 const id=e.target.id,def=SEL[id];if(!def)return;
 const from=old[id],to=e.target.value,[tab,...ids]=Array.isArray(def)?def:[def,id.replace(/-u$/,'')];old[id]=to;
 for(const f of ids){const el=$(f);if(!el||!el.value.trim())continue;
  const t=typeof tab==='function'?tab(Number(el.dataset.m)):tab;if(!t[from]||!t[to])continue;
  const c=exact.get(el),v=parse(el.value),base=c&&c.text===el.value?c.base:t[from][0](v);if(!Number.isFinite(base))continue;
  el.value=String(Number(t[to][1](base).toPrecision(7))).replace('.',',');exact.set(el,{text:el.value,base});}
},true);
})();
