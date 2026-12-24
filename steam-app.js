(() => {
'use strict';
const S=aiutoFluid,$=id=>document.getElementById(id),form=$('steam'),state=$('state'),system=$('system'),results=$('results'),alerts=$('alerts'),diagram=$('diagram'),copy=$('copy');
const id=x=>x, by=k=>x=>x*k;
// Ogni sistema: unità e conversione dalle unità interne (K, MPa, kg/m³, kJ/kg, kJ/(kg·K), Pa·s, W/(m·K), N/m).
const energy=(u,k)=>({h:[u,by(k)],u:[u,by(k)],a:[u,by(k)],g:[u,by(k)]});
const heat=(u,k)=>({s:[u,by(k)],cp:[u,by(k)],cv:[u,by(k)]});
const PSI=.006894757293168,KGF=.0980665;
const metric={v:['m³/kg',id],rho:['kg/m³',id],nu:['mm²/s (cSt)',by(1e6)],mu:['mPa·s (cP)',by(1e3)]};
const SYSTEMS={
 bar:{T:['°C',t=>t-273.15,t=>t+273.15],p:['bar',by(10),by(.1)],...metric,...energy('kJ/kg',1),...heat('kJ/(kg·K)',1),alpha:['1/K',id],kT:['1/bar',by(.1)],k:['W/(m·K)',id],sigma:['mN/m',by(1e3)],jt:['K/bar',by(.1)],dT:['K',id]},
 si:{T:['K',id,id],p:['MPa',id,id],...metric,nu:['m²/s',id],mu:['Pa·s',id],...energy('kJ/kg',1),...heat('kJ/(kg·K)',1),alpha:['1/K',id],kT:['1/MPa',id],k:['W/(m·K)',id],sigma:['N/m',id],jt:['K/MPa',id],dT:['K',id]},
 mks:{T:['°C',t=>t-273.15,t=>t+273.15],p:['kgf/cm²',by(1/KGF),by(KGF)],...metric,...energy('kcal/kg',1/4.1868),...heat('kcal/(kg·°C)',1/4.1868),alpha:['1/°C',id],kT:['cm²/kgf',by(KGF)],k:['kcal/(h·m·°C)',by(3.6/4.1868)],sigma:['kgf/m',by(1/9.80665)],jt:['°C·cm²/kgf',by(KGF)],dT:['°C',id]},
 us:{T:['°F',t=>t*1.8-459.67,t=>(t+459.67)/1.8],p:['psi',by(1/PSI),by(PSI)],v:['ft³/lb',by(16.018463373960142)],rho:['lb/ft³',by(1/16.018463373960142)],nu:['ft²/h',by(3600/.09290304)],mu:['lb/(ft·h)',by(3600*.3048/.45359237)],...energy('Btu/lb',1/2.326),...heat('Btu/(lb·°F)',1/4.1868),alpha:['1/°F',by(1/1.8)],kT:['1/psi',by(PSI)],k:['Btu/(h·ft·°F)',by(1/1.730734666)],sigma:['lbf/ft',by(.3048/4.4482216152605)],jt:['°F/psi',by(1.8*PSI)],dT:['°F',by(1.8)]}
};
// Sistema misto: unità derivate dalle scelte. [etichetta, fattore da unità interna].
const PICK={
 p:{bar:10,MPa:1,kPa:1000,Pa:1e6,'kgf/cm²':1/KGF,atm:1/.101325,mmHg:1e6/133.322387415,psi:1/PSI},
 T:{'°C':0,'K':0,'°F':0,'°R':0},
 L:{m:1,cm:100,mm:1000,ft:1/.3048,in:1/.0254},
 E:{kJ:1,J:1000,MJ:.001,kcal:1/4.1868,Btu:1/1.05505585262,kWh:1/3600},
 M:{kg:1,g:1000,lb:1/.45359237}
};
const picks={p:'bar',T:'°C',L:'m',E:'kJ',M:'kg'};
function custom(){
 const {p,T,L,E,M}=picks,kp=PICK.p[p],l=PICK.L[L],e=PICK.E[E],m=PICK.M[M],th=T==='°F'||T==='°R'?1/1.8:1,d=T,P=p,K=p==='kgf/cm²',imp=L==='ft'||L==='in';
 const watt=['kJ','J','MJ','kWh'].includes(E);
 return {T:{K:SYSTEMS.si.T,'°C':SYSTEMS.bar.T,'°F':SYSTEMS.us.T,'°R':['°R',by(1.8),by(1/1.8)]}[T],p:[p,by(kp),by(1/kp)],
  v:[`${L}³/${M}`,by(l**3/m)],rho:[`${M}/${L}³`,by(m/l**3)],nu:[`${L}²/s`,by(l*l)],mu:metric.mu,
  ...energy(`${E}/${M}`,e/m),...heat(`${E}/(${M}·${d})`,e/m*th),alpha:[`1/${d}`,by(th)],kT:[K?'cm²/kgf':`1/${P}`,by(1/kp)],
  k:watt?[`W/(${L}·${d})`,by(th/l)]:[`${E}/(h·${L}·${d})`,by(3.6*e*th/l)],sigma:imp?[`lbf/${L}`,by(1/4.4482216152605/l)]:[`mN/${L}`,by(1000/l)],jt:[K?`${d}·cm²/kgf`:`${d}/${P}`,by(1/th/kp)],dT:[d,by(1/th)]};
}
const ROWS=[
 ['Stato',[['T','T','Temperatura'],['p','P','Pressione'],['x','x','Titolo (frazione di vapore)','–']]],
 ['Volume',[['v','v','Volume specifico'],['rho','ρ','Densità'],['z','Z','Fattore di compressibilità','–']]],
 ['Energia',[['h','h','Entalpia'],['s','s','Entropia'],['u','u','Energia interna'],['a','a','Energia libera di Helmholtz'],['g','g','Energia libera di Gibbs']]],
 ['Calori specifici',[['cp','cp','Calore specifico a pressione costante'],['cv','cv','Calore specifico a volume costante'],['gamma','γ','Rapporto cp/cv','–']]],
 ['Derivate',[['alpha','β','Coefficiente di espansione termica'],['kT','κT','Compressibilità isoterma'],['jt','μJT','Coefficiente di Joule-Thomson']]],
 ['Trasporto e altre',[['mu','μ','Viscosità dinamica'],['nu','ν','Viscosità cinematica'],['k','λ','Conduttività termica'],['pr','Pr','Numero di Prandtl','–'],['sigma','σ','Tensione superficiale'],['eps','ε','Costante dielettrica','–']]]
];
// Pressione relativa = assoluta − patm. Il calcolo usa sempre la pressione assoluta.
const PATM=.101325, punit=$('punit');
let patm=PATM;
let relative=false;
const gauge=()=>relative;
// bar → bara / barg, psi → psia / psig. Le altre: nome semplice se assoluta, con g se relativa.
const pressureName=(u,g)=>u==='bar'||u==='psi'?u+(g?'g':'a'):!g?u:u.endsWith('Pa')?u+'g':u+' g';
const unitKey=()=>(system.value==='custom'?Object.values(picks).join('|'):system.value)+(gauge()?'|g'+patm:'');
let current=null,currentKey='';
const rows=()=>ROWS.map(([g,r])=>[g,r.flatMap(x=>x[0]!=='p'?[x]:gauge()?[['p','P','Pressione relativa'],['pa','Pass','Pressione assoluta']]:[['p','P','Pressione assoluta']])]);
const U=()=>{const k=unitKey();if(k!==currentKey){currentKey=k;const base=system.value==='custom'?custom():SYSTEMS[system.value],[n,to,from]=base.p;
 current={...base,pa:[pressureName(n,false),to,from],p:gauge()?[pressureName(n,true),x=>to(x-patm),y=>from(y)+patm]:[pressureName(n,false),to,from]};}return current;};
let known='p'; // in saturazione: la grandezza scritta per ultima; l'altra è calcolata
const SUP={'-':'⁻',0:'⁰',1:'¹',2:'²',3:'³',4:'⁴',5:'⁵',6:'⁶',7:'⁷',8:'⁸',9:'⁹'};
function fmt(n,d=5){
 if(n===undefined||!Number.isFinite(n))return '—';
 if(Math.abs(n)<1e-15)return '0';
 const a=Math.abs(n);
 if(a<1e-3||a>=1e6){const [m,e]=n.toExponential(d-1).split('e');return m.replace('.',',').replace('-','−')+'·10'+[...String(Number(e))].map(c=>SUP[c]).join('');}
 return new Intl.NumberFormat('it-IT',{minimumSignificantDigits:d,maximumSignificantDigits:d,useGrouping:false}).format(n).replace('-','−');
}
const short=(n,digits=6)=>new Intl.NumberFormat('it-IT',{maximumSignificantDigits:digits,useGrouping:false}).format(Math.abs(n)<1e-9?0:n).replace('-','−');
const show=(k,n,d)=>`${short(U()[k][1](n),d)} ${U()[k][0]}`;
// Limiti arrotondati verso l'interno, così il valore mostrato è sempre accettato.
const bound=(k,n,up)=>{const x=U()[k][1](n),m=10**(5-Math.floor(Math.log10(Math.max(Math.abs(x),1e-9)))),r=(up?Math.floor(x*m+1e-6):Math.ceil(x*m-1e-6))/m||0;return `${short(r,7)} ${U()[k][0]}`;};

const store={}; // valore interno esatto e testo mostrato, per non perdere cifre cambiando unità
const field=(k,sym,name,hint)=>`<label class="field"><span class="field-name"><b class="sym">${sym}</b><span class="name">${name}${U()[k]?' · '+U()[k][0]:''}</span><i class="auto">calcolata</i></span><small class="hint">${hint}</small><input id="in-${k}" inputmode="${k==='T'||k==='p'&&gauge()?'text':'decimal'}" autocapitalize="off" aria-describedby="msg-${k}"><small class="msg" id="msg-${k}" hidden></small></label>`;
const saturated=()=>['liquid','vapor','mix'].includes(state.value);
function needs(){return saturated()?['p','T',...(state.value==='mix'?['x']:[])]:['T','p'];}
// Ogni unità di pressione si sceglie direttamente come assoluta o relativa.
function fillPressure(){
 const list=system.value==='custom'?Object.keys(PICK.p):[SYSTEMS[system.value].p[0]],base=system.value==='custom'?picks.p:list[0];
 punit.innerHTML=list.flatMap(u=>[false,true].map(g=>`<option value="${u}|${g?'g':'a'}"${u===base&&g===relative?' selected':''}>${pressureName(u,g)} · ${g?'relativa':'assoluta'}</option>`)).join('');
}
// La pressione atmosferica si scrive nell'unità scelta, sempre assoluta.
function checkPatm(){
 const n=U().pa[2](aiutoNum.parse($('patm').value)),ok=n>=.03&&n<=.12,m=$('patm-msg');
 if(gauge()&&!ok){$('patm').setAttribute('aria-invalid','true');m.textContent=`Valore non plausibile: da ${short(U().pa[1](.03),4)} a ${short(U().pa[1](.12),4)} ${U().pa[0]}. Resta in uso ${short(U().pa[1](patm),6)}.`;}
 else $('patm').removeAttribute('aria-invalid');
 m.hidden=!gauge()||ok;
 return ok?n:null;
}
function limits(k){
 if(k==='x')return [0,1];
 if(saturated())return k==='T'?[S.TMIN,S.TC]:[S.PMIN,S.PC];
 return k==='T'?[S.TMIN,state.value==='sub'?S.TC:S.TMAX]:[0,S.ui.pmax(0)];
}
function build(){
 $('picks').hidden=system.value!=='custom';
 fillPressure();
 $('patm-label').hidden=!gauge();$('patm-unit').textContent=U().pa[0];
 if(document.activeElement!==$('patm'))$('patm').value=short(U().pa[1](patm),7);
 checkPatm();
 if(!saturated())for(const k in store)if(store[k].derived)delete store[k];
 $('fields').innerHTML=(saturated()?'<p class="muted">Scrivi la pressione oppure la temperatura: l’altra si calcola da sola.</p>':'')+needs().map(k=>{
  const [a,b]=limits(k);
  return k==='x'?field('x','x','Titolo','Massa di vapore sulla massa totale: da 0 (liquido) a 1 (vapore). Esempio: 0,85.')
  :field(k,k==='T'?'T':'P',k==='T'?'Temperatura':'Pressione',k==='T'?`Da ${bound('T',a)} a ${bound('T',b,true)}.`:`${gauge()?'Pressione relativa, come la legge il manometro.':'Pressione assoluta, non relativa.'} ${a?`Da ${bound('p',a)} a ${bound('p',b,true)}.`:`Fino a ${bound('p',b,true)}.`}`);
 }).join('');
 for(const k of needs())if(store[k])write(k);
 if(saturated()&&!store[known]){const other=known==='p'?'T':'p';if(store[other])known=other;}
}
function write(k){
 const s=store[k],el=$('in-'+k);
 if(s.si===undefined){el.value=s.text;return;}
 el.value=s.system===unitKey()||k==='x'?s.text:short(U()[k][1](s.si),8).replace('−','-');
 s.text=el.value;s.system=unitKey();
}
function parse(k,text){
 const n=aiutoNum.parse(text);if(!Number.isFinite(n))return undefined;
 return k==='x'?n:U()[k][2](n);
}
function message(k,text){const el=$('in-'+k),m=$('msg-'+k);el.setAttribute('aria-invalid','true');m.textContent=text;m.hidden=false;}
function read(ask){
 const q={},sat=saturated(),other=known==='p'?'T':'p';let ok=true;
 if(sat){$('in-'+other).removeAttribute('aria-invalid');$('msg-'+other).hidden=true;}
 for(const k of needs()){
  if(sat&&k===other)continue;
  $('in-'+k).removeAttribute('aria-invalid');$('msg-'+k).hidden=true;
  const s=store[k],text=$('in-'+k).value.trim();
  if(!text){ok=false;if(ask)message(k,sat&&k!=='x'?'Inserisci la pressione oppure la temperatura.':'Inserisci un valore.');continue;}
  let n=s?.si;
  if(n===undefined){message(k,`“${text}” non è un numero valido. Usa la virgola per i decimali, senza separatore delle migliaia.`);ok=false;continue;}
  const [a,b]=limits(k),tol=k==='x'?0:1e-6*b;
  if(k==='p'&&n<=0){message(k,gauge()?`Sotto il vuoto assoluto: deve essere maggiore di ${show('p',0)}.`:'La pressione assoluta deve essere maggiore di zero.');ok=false;continue;}
  if(n<a-tol||n>b+tol){
   message(k,k==='x'?`Il titolo va da 0 a 1${n>1&&n<=100?`: per ${short(n)}% scrivi ${short(n/100)}`:''}.`
    :saturated()&&n>b?`Sopra il punto critico (${show('T',S.TC)}, ${show('p',S.PC)}) liquido e vapore saturo non esistono.`
    :state.value==='sub'&&k==='T'&&n>b?`Oltre la temperatura critica (${show('T',S.TC)}) il liquido non esiste.`
    :`Fuori dal campo della formulazione: da ${a||k==='p'&&gauge()?bound(k,a):'0'} a ${bound(k,b,true)}.`);
   ok=false;continue;
  }
  q[k]=Math.min(b,Math.max(a,n));
 }
 if(sat){ // compila l'altra grandezza con il valore di saturazione
  const box=$('in-'+other);
  if(q[known]===undefined){delete store[other];box.value='';}
  else{store[other]={si:known==='p'?Math.min(S.TC,S.tsat(q.p)):Math.min(S.PC,S.psat(q.T)),derived:true};write(other);}
  for(const k of ['p','T'])$('in-'+k).closest('label').classList.toggle('derived',k===other&&!!store[other]);
 }
 if(!ok||saturated())return ok?q:null;
 if(q.p>S.ui.pmax(q.T)){message('p',`A questa temperatura la formulazione arriva a ${show('p',S.ui.pmax(q.T))}.`);return null;}
 if(S.solid&&S.solid(q.T,q.p)){message('p',`A questa temperatura il fluido è solido sopra ${show('p',S.pmelt(q.T))}: l’equazione descrive solo il fluido.`);return null;}
 if(q.p<=S.PC){
  const ts=q.p<S.PMIN?0:Math.min(S.TC,S.tsat(q.p)), at=`A ${show('p',q.p)} la saturazione è a ${show('T',ts)}`;
  if(ts&&Math.abs(q.T-ts)<1e-5*ts){message('T',`${at}: su questa linea T e P non bastano. Scegli liquido saturo, vapore saturo o bifasico.`);return null;}
  if(state.value==='super'&&q.T<ts){message('T',`${at}: a questa T è liquido sottoraffreddato, non vapore surriscaldato.`);return null;}
  if(state.value==='sub'&&q.T>ts){message('T',ts?`${at}: a questa T è vapore surriscaldato, non liquido.`:'A questa pressione il liquido non esiste.');return null;}
 }else if(state.value==='super'&&q.T<S.TC){message('T',`Oltre la pressione critica serve T maggiore di ${show('T',S.TC)}; sotto è liquido compresso.`);return null;}
 return q;
}
function describe(q,o){
 const d=x=>show('dT',x,4);
 if(o.T>S.TC&&o.p>S.PC)return ['Fluido supercritico','Oltre il punto critico liquido e vapore non si distinguono.'];
 if(o.p>S.PC)return ['Liquido compresso','Pressione oltre quella critica: non c’è una temperatura di saturazione.'];
 if(o.p<S.PMIN)return ['Vapore surriscaldato',`Pressione sotto quella di saturazione ${S.ui.low}.`];
 const ts=S.tsat(o.p);
 return o.T>ts?['Vapore surriscaldato',`${d(o.T-ts)} sopra la saturazione (Tsat = ${show('T',ts)}).`]:['Liquido sottoraffreddato',`${d(ts-o.T)} sotto la saturazione (Tsat = ${show('T',ts)}).`];
}
let table=''; // testo per la copia
// Zero di entalpia ed entropia: si sposta solo ciò che si mostra; i calcoli usano sempre lo zero delle tabelle.
// Costanti ricavate da casi calcolati con Aspen e confrontate con ΔHf e ΔGf (kJ/kg, kJ/(kg·K)).
const ZERO={
 h2o:{h:-15970.3,s:0,note:'h di Aspen = h delle tabelle − 15 970,3 kJ/kg. Entropia, duty e temperature non cambiano.'},
 nh3:{h:-4393.47,s:-12.9098,note:'h di Aspen = h delle tabelle − 4393,5 kJ/kg; s di Aspen = s − 12,910 kJ/(kg·K). Duty e temperature non cambiano.'},
 co2:{h:-9448.26,s:-2.67346,note:'h di Aspen = h IIR − 9448,3 kJ/kg; s di Aspen = s − 2,673 kJ/(kg·K). Duty e temperature non cambiano.'}
}[document.body.dataset.fluid];
S.hz=0;S.sz=0;
const shifted=o=>{if(!S.hz)return o;const r={...o};for(const k of ['h','u','a','g'])if(o[k]!==undefined)r[k]=o[k]+S.hz-(k==='a'||k==='g'?o.T*S.sz:0);if(o.s!==undefined)r.s=o.s+S.sz;return r;};
function render(cols,title,note){
 const u=U(),many=cols.length>1,list=rows();
 for(const c of cols)c.o.pa=c.o.p;
 cols=cols.map(c=>({...c,o:shifted(c.o)}));
 const value=(k,o)=>k==='x'?(o.x===undefined?'—':short(o.x)):k==='T'||k==='p'||k==='pa'?fmt(u[k][1](o[k]),6):u[k]?(o[k]===undefined?'—':fmt(u[k][1](o[k]),S.hz&&'huag'.includes(k)?6:5)):fmt(o[k]);
 const cell=(k,o)=>o.x!==undefined&&o.x>0&&o.x<1&&k==='jt'?value(k,o)+'<sup>*</sup>':value(k,o);
 results.innerHTML=`<div class="state-card"><strong>${title}</strong><span>${note}</span></div><div class="table-scroll"><table class="props${many?' many':''}"><thead><tr><th scope="col">Proprietà</th>${cols.map(c=>`<th scope="col">${c.name}</th>`).join('')}</tr></thead>${list.map(([group,rows])=>`<tbody><tr class="group"><th colspan="${cols.length+1}" scope="rowgroup">${group}</th></tr>${rows.map(([k,sym,name,unit])=>`<tr><th scope="row"><div class="prop"><b class="sym">${sym}</b><span>${name}<small>${unit?'adimensionale':u[k][0]}</small></span></div></th>${cols.map(c=>`<td>${cell(k,c.o)}${k==='k'&&c.o.kAlt?`<small class="alt">Tufeu 1984: ${fmt(u.k[1](c.o.kAlt))}</small>`:''}</td>`).join('')}</tr>`).join('')}</tbody>`).join('')}</table></div>`+
 (many?'<p class="muted">— : per la miscela proprietà non applicabile. A P costante la T non cambia, quindi cp, β e κT sono infiniti; per le altre usa i valori delle due fasi. * Lungo la saturazione: dT/dP.</p>'
  :cols[0].o.sigma===undefined?'<p class="muted">La tensione superficiale esiste solo in saturazione, dove liquido e vapore convivono.</p>':'');
 table=[[ 'Proprietà','Simbolo','Unità',...cols.map(c=>c.name)],...list.flatMap(([,rows])=>rows.map(([k,sym,name,unit])=>[name,sym,unit||u[k][0],...cols.map(c=>{const n=k==='x'?c.o.x:u[k]?(c.o[k]===undefined?undefined:u[k][1](c.o[k])):c.o[k];return Number.isFinite(n)?String(Number(n.toPrecision(7))).replace('.',','):'';})])),
  ...(cols.some(c=>c.o.kAlt)?[['Conduttività termica (Tufeu 1984)','λ',u.k[0],...cols.map(c=>c.o.kAlt?String(Number(u.k[1](c.o.kAlt).toPrecision(7))).replace('.',','):'')]]:[]),
  ...(S.model?[['Equazione di stato','','',S.model==='95'?'IAPWS-95':'IAPWS-IF97']]:[]),...(S.hz?[[S.sz?'Zero di entalpia ed entropia':'Zero dell’entalpia','','','Aspen, elementi a 25 °C']]:[])].map(r=>r.join('\t')).join('\n');
 copy.hidden=false;
}
function warnings(o){
 const w=S.ui.notes(o,show);
 return w.length?`<div class="alert alert-standard"><strong>Attenzione</strong><ul>${w.map(x=>`<li>${x}</li>`).join('')}</ul></div>`:'';
}
// Diagramma T-s: campana di saturazione, isobara e punto di stato.
const dome=(()=>{const f=[],g=[];for(let i=0;i<=90;i++){const t=S.TMIN+(S.TC-S.TMIN)*(1-(1-i/90)**2),q=S.saturation({T:t});f.push([q.f.s,t,q.p,'Liquido saturo']);g.push([q.g.s,t,q.p,'Vapore saturo']);}return [...f,...g.reverse()];})();
let points=[];
function draw(o){
 const W=620,H=400,L=74,B=60,top=16,right=16,u=U(),Tmax=Math.max(S.ui.chart.Tmax,o?Math.min(S.TMAX,o.T+80):0),smin=0,smax=Math.max(S.ui.chart.smax,o?Math.ceil(o.s+.5):0);
 const X=s=>L+(s-smin)/(smax-smin)*(W-L-right),Y=t=>H-B-(t-S.TMIN)/(Tmax-S.TMIN)*(H-B-top);
 const path=a=>a.map(([s,t],i)=>`${i?'L':'M'}${X(s).toFixed(1)} ${Y(t).toFixed(1)}`).join('');
 const ticks=(a,b,n)=>{const r=(b-a)/n,m=10**Math.floor(Math.log10(r)),st=[1,2,2.5,5,10].map(x=>x*m).find(x=>x>=r),out=[];for(let v=Math.ceil(a/st-1e-9)*st;v<=b+1e-9;v+=st)out.push(v);return out;};
 const tT=ticks(u.T[1](S.TMIN),u.T[1](Tmax),5),sz=S.sz,sk=u.s[1](1),tS=ticks(sk*sz,sk*(smax+sz),5);
 let iso=[];
 if(o){
  const at=t=>S.valid(t,o.p)?S.single(t,o.p):null,ts=o.p>=S.PMIN&&o.p<S.PC?S.tsat(o.p):null;
  for(let i=0;i<=120;i++){const t=S.TMIN+(Tmax-S.TMIN)*i/120;
   if(ts&&t>ts&&iso.length&&iso[iso.length-1][1]<ts){const q=S.saturation({p:o.p});iso.push([q.f.s,ts,o.p,'Isobara'],[q.g.s,ts,o.p,'Isobara']);}
   const q=at(t);if(q&&q.s>=0&&q.s<=smax)iso.push([q.s,t,o.p,'Isobara']);}
 }
 points=[...dome,...iso].map(p=>[X(p[0]),Y(p[1]),p]);
 const txt=(x,y,t,c='')=>`<text x="${x}" y="${y}" class="${c}">${t}</text>`;
 const endLabel=iso.length>2?iso[iso.length-1]:null;
 diagram.innerHTML=`<svg class="vessel-sketch ts" viewBox="0 0 ${W} ${H}" role="img" aria-label="Diagramma temperatura-entropia con la campana di saturazione${o?', l’isobara e il punto di stato':''}">
 ${tT.map(v=>{const y=Y(u.T[2](v));return `<line x1="${L}" x2="${W-right}" y1="${y}" y2="${y}" class="ts-grid"/>${txt(L-8,y+6,short(v),'sk-end')}`;}).join('')}
 ${tS.map(v=>txt(X(v/sk-sz),H-B+24,short(v,3),'sk-center')).join('')}
 ${txt(W-right,H-6,`s · ${u.s[0]}`,'sk-end ts-axis')}${txt(L+8,top+16,`T · ${u.T[0]}`,'ts-axis')}
 <path d="${path(dome)}Z" class="ts-dome-fill"/>${iso.length?`<path d="${path(iso)}" class="ts-iso"/>`:''}<path d="${path(dome)}" class="ts-dome"/>
 ${S.ui.chart.labels.map(([t,s,T])=>txt(X(s),Y(T),t,'sk-center')).join('')}
 ${endLabel?txt(Math.min(X(endLabel[0])-10,W-right),Math.max(top+16,Y(endLabel[1])+16),show('p',o.p,4),'sk-end ts-iso-label'):''}
 ${o?`<circle cx="${X(o.s)}" cy="${Y(o.T)}" r="9" class="ts-point"/>`:''}
 <g class="ts-hover" hidden><circle r="6" class="ts-dot"/></g></svg><p class="muted ts-tip" aria-live="off">${o?'Punto arancio: il tuo stato. Linea tratteggiata: isobara. ':'Campana di saturazione. '}Tocca una curva per leggerne i valori.</p>`;
}
const tipDefault=()=>diagram.querySelector('.ts-tip');
diagram.addEventListener('pointermove',hover);diagram.addEventListener('pointerdown',hover);
function hover(e){
 const svg=diagram.querySelector('svg');if(!svg||!svg.contains(e.target))return;
 const r=svg.getBoundingClientRect(),x=(e.clientX-r.left)*620/r.width,y=(e.clientY-r.top)*400/r.height;
 let best=null,d=45;for(const p of points){const q=Math.hypot(p[0]-x,p[1]-y);if(q<d){d=q;best=p;}}
 const h=svg.querySelector('.ts-hover');if(!best){h.setAttribute('hidden','');return;}
 h.removeAttribute('hidden');h.setAttribute('transform',`translate(${best[0]} ${best[1]})`);
 const [s,t,p,name]=best[2];tipDefault().textContent=`${name}: T ${show('T',t,5)} · P ${show('p',p,5)} · s ${show('s',s+S.sz,5)}`;
}
function run(ask=false){
 const q=read(ask);alerts.innerHTML='';
 if(!q){
  results.innerHTML=`<p class="muted">${form.querySelector('[aria-invalid]')&&!ask?'Correggi i campi in rosso.':ask?'Completa o correggi i campi in rosso.':'Inserisci i valori: i risultati compaiono subito.'}</p>`;copy.hidden=true;draw();
  if(ask)form.querySelector('[aria-invalid]')?.focus();
  return;
 }
 let main;
 if(saturated()){
  const r=S.saturation(q),kind=state.value;
  main=kind==='mix'?r.m:kind==='liquid'?r.f:r.g;
  const at=known==='p'?`Temperatura di saturazione ${show('T',r.T)}.`:`Pressione di saturazione ${show('p',r.p)}.`;
  if(kind==='mix')render([{name:'Miscela',o:r.m},{name:'Liquido',o:r.f},{name:'Vapore',o:r.g}],`Bifasico, titolo ${short(q.x)}`,at);
  else render([{name:kind==='liquid'?'Liquido saturo':'Vapore saturo',o:main}],kind==='liquid'?'Liquido saturo':'Vapore saturo secco',at);
 }else{
  main=S.single(q.T,q.p);const [title,note]=describe(q,main);render([{name:'Valore',o:main}],title,note);
 }
 alerts.innerHTML=warnings(main);draw(main);
 if(ask&&matchMedia('(max-width:700px)').matches)$('output-title').scrollIntoView({behavior:'smooth'});
}
form.addEventListener('submit',e=>{e.preventDefault();run(true);});
form.addEventListener('input',e=>{
 if(e.target.id==='patm'){
  const n=checkPatm();if(n===null)return;
  patm=n;save();
  // La lettura del manometro resta quella scritta: cambia la pressione assoluta.
  const s=store.p;if(s&&!s.derived){s.si=parse('p',s.text);s.system=unitKey();}
  build();run();return;
 }
 const k=e.target.id?.replace('in-','');if(e.target.matches('input')){store[k]={text:e.target.value,si:parse(k,e.target.value),system:unitKey()};if(saturated()&&k!=='x')known=k;run();}});
const save=()=>{try{localStorage.setItem('aiuto-steam-units',JSON.stringify({system:system.value,picks,relative,patm}));}catch{}};
const NAMES={T:'Temperatura',L:'Lunghezza',E:'Energia',M:'Massa'};
try{const o=JSON.parse(localStorage.getItem('aiuto-steam-units'));if(o){if([...system.options].some(x=>x.value===o.system))system.value=o.system;relative=o.relative===true;if(o.patm>=.03&&o.patm<=.12)patm=o.patm;for(const k in picks)if(Object.hasOwn(PICK[k],o.picks?.[k]))picks[k]=o.picks[k];}}catch{}
$('picks').innerHTML='<legend>Unità scelte</legend><div class="pick-grid">'+Object.keys(NAMES).map(k=>`<label>${NAMES[k]}<select data-pick="${k}">${Object.keys(PICK[k]).map(u=>`<option${u===picks[k]?' selected':''}>${u}</option>`).join('')}</select></label>`).join('')+'</div>';
form.addEventListener('change',e=>{
 const k=e.target.dataset.pick;if(k)picks[k]=e.target.value;
 if(e.target===punit){const [u,r]=punit.value.split('|');relative=r==='g';if(system.value==='custom')picks.p=u;}
 if(k||e.target===system||e.target===punit)save();
 if(k||e.target===system||e.target===punit||e.target===state){build();run();}
});
copy.addEventListener('click',async()=>{try{await navigator.clipboard.writeText(table);copy.textContent='Copiato: incolla in Excel';}catch{copy.textContent='Copia non riuscita';}setTimeout(()=>copy.textContent='Copia tabella',2000);});
// Modulo 3: scelta della formulazione, valida per tutte le sezioni della pagina.
const eos=$('eos');
if(eos){
 const NOTE={if97:'Standard per uso industriale. Oltre circa 200 bar, vicino a 374 °C, usa IAPWS-95.','95':'Più accurata vicino al punto critico (220,64 bar, 373,9 °C). Da 0 a 1000 °C e fino a 1000 bar.'};
 const apply=()=>{S.setModel(eos.value);$('eos-note').textContent=NOTE[eos.value];};
 try{if(localStorage.getItem('aiuto-h2o-eos')==='95')eos.value='95';}catch{}
 apply();
 eos.addEventListener('change',()=>{apply();try{localStorage.setItem('aiuto-h2o-eos',eos.value);}catch{}build();run();document.dispatchEvent(new Event('eos'));});
}
const zero=$('hzero');
if(zero){
 const key='aiuto-'+document.body.dataset.fluid+'-zero',set=()=>{const on=zero.value==='aspen';S.hz=on?ZERO.h:0;S.sz=on?ZERO.s:0;$('hzero-note').hidden=!on;$('hzero-note').textContent=ZERO.note;};
 try{if(localStorage.getItem(key)==='aspen')zero.value='aspen';}catch{}
 set();
 zero.addEventListener('change',()=>{set();try{localStorage.setItem(key,zero.value);}catch{}run();document.dispatchEvent(new Event('eos'));});
}
build();run();
})();
