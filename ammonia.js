/* Ammoniaca (R717): equazione di stato NIST di Gao, Wu, Bell, Harvey e Lemmon, JPCRD 52, 013102 (2023).
   Viscosità e conduttività: Monogenidou, Assael e Huber, JPCRD 47, 023102 e 043101 (2018).
   Unità interne: K, MPa, kg/m³, kJ/kg, kJ/(kg·K), Pa·s, W/(m·K), N/m. */
(function(root){
'use strict';
const M=17.03052,RU=8.3144598,R=RU/M,TC=405.56,RHOC=13.696*M,TMIN=195.49,TMAX=725,PMAX=100;
// Termini residui n·F(δ)·G(τ): potenza [n,t,d,l], gaussiani e termini associativi (GaoB).
const POW=[[.006132232,1,4,0],[1.7395866,.382,1,0],[-2.2261792,1,1,0],[-.30127553,1,2,0],[.08967023,.677,3,0],[-.076387037,2.915,3,2],[-.84063963,3.51,2,2],[-.27026327,1.063,3,1]];
const GAU=[ // n,t,d,eta,beta,gamma,epsilon
 [6.212578,.655,1,.42776,1.708,1.036,-.0726],[-5.7844357,1.3,1,.6424,1.4865,1.2777,-.1274],[2.4817542,3.1,1,.8175,2.0915,1.083,.7527],[-2.3739168,1.4395,2,.7995,2.43,1.2906,.57],[.01493697,1.623,2,.91,.488,.928,2.2],
 [-3.7749264,.643,1,.3574,1.1,.934,-.243],[.0006254348,1.13,3,1.21,.85,.919,2.96],[-1.7359e-5,4.5,3,4.14,1.14,1.852,3.02],[-.13462033,1,1,22.56,945.64,1.05897,.9574],[.07749072839,4,1,22.68,993.85,1.05277,.9576]];
const GAO=[[-1.6909858,4.3315,1,-2.8452,.3696,1.108,.4478,1.244],[.93739074,4.015,1,-2.8342,.2962,1.313,.44689,.6826]]; // …,b
const PE=[[2.224,4.0585856593352405],[3.148,9.776605187888352],[.9579,17.829667620080876]],A1=-6.59406093943886,A2=5.60101151987913;
function residual(tau,d){
 let a=0,ad=0,add=0,at=0,att=0,adt=0;
 const put=(v,ld,ldd,lt,ltt)=>{a+=v;ad+=v*ld;add+=v*(ld*ld+ldd);at+=v*lt;att+=v*(lt*lt+ltt);adt+=v*ld*lt;};
 for(const [n,t,k,l] of POW){const e=l?d**l:0;put(n*d**k*tau**t*Math.exp(-e),(k-l*e)/d,(-k-l*(l-1)*e)/d/d,t/tau,-t/tau/tau);}
 for(const [n,t,k,h,b,g,e] of GAU){const x=d-e,y=tau-g;put(n*d**k*tau**t*Math.exp(-h*x*x-b*y*y),k/d-2*h*x,-k/d/d-2*h,t/tau-2*b*y,-t/tau/tau-2*b);}
 for(const [n,t,k,h,b,g,e,c] of GAO){const x=d-e,y=tau-g,q=b*y*y+c;put(n*d**k*tau**t*Math.exp(h*x*x+1/q),k/d+2*h*x,-k/d/d+2*h,t/tau-2*b*y/q/q,-t/tau/tau-2*b/q/q+8*b*b*y*y/q**3);}
 return [a,ad,add,at,att,adt];
}
function ideal(tau,d){
 let a=Math.log(d)+A1+A2*tau+3*Math.log(tau),at=A2+3/tau,att=-3/tau/tau;
 for(const [n,t] of PE){const e=Math.exp(-t*tau);a+=n*Math.log(1-e);at+=n*t*e/(1-e);att-=n*t*t*e/(1-e)**2;}
 return [a,at,att];
}
const pressure=(rho,T)=>{const d=rho/RHOC;return rho*R*T*(1+d*residual(TC/T,d)[1])/1000;};
const PC=pressure(RHOC,TC);
function state(T,rho,p){
 const tau=TC/T,d=rho/RHOC,[a,ad,add,at,att,adt]=residual(tau,d),[b,bt,btt]=ideal(tau,d);
 const X=1+d*ad-d*tau*adt,Y=1+2*d*ad+d*d*add,cv=-R*tau*tau*(att+btt),v=1/rho;
 p=p??rho*R*T*(1+d*ad)/1000;
 const o={T,p,rho,v,h:R*T*(1+tau*(at+bt)+d*ad),s:R*(tau*(at+bt)-a-b),cv,cp:cv+R*X*X/Y,alpha:X/Y/T,kT:1000/(rho*R*T*Y)};
 o.u=o.h-1000*p*v;o.a=o.u-T*o.s;o.g=o.h-T*o.s;o.z=1000*p*v/(R*T);o.gamma=o.cp/o.cv;o.jt=1000*v*(T*o.alpha-1)/o.cp;
 return o;
}
// Equazioni ausiliarie: solo stime iniziali per la saturazione.
const guessL=t=>RHOC*(1+2.447*t**.384+5.8341*t**1.65-25.944*t**2.2+53.383*t**2.75-54.411*t**3.35+22.771*t**4);
const guessV=t=>RHOC*Math.exp(-.053296*t**.14-3.4589*t**.44-6.7572*t**1.314-17.26*t**3.225-43.12*t**6.4-115.18*t**14);
const cache=new Map();
function equilibrium(T){ // densità di liquido e vapore con pressione e potenziale chimico uguali
 if(TC-T<2e-3)return [RHOC,RHOC,PC];
 if(cache.has(T))return cache.get(T);
 const th=1-T/TC,tau=TC/T;let l=guessL(th)/RHOC,v=guessV(th)/RHOC,ok=false;
 for(let i=0;i<60;i++){
  const [a,ad,add]=residual(tau,l),[b,bd,bdd]=residual(tau,v);
  const J=l*(1+l*ad)-v*(1+v*bd),K=l*ad+a+Math.log(l)-v*bd-b-Math.log(v);
  const Jl=1+2*l*ad+l*l*add,Jv=1+2*v*bd+v*v*bdd,Kl=2*ad+l*add+1/l,Kv=2*bd+v*bdd+1/v,D=Jv*Kl-Jl*Kv;
  const dl=(K*Jv-J*Kv)/D,dv=(K*Jl-J*Kl)/D,s=Math.min(1,.2*(l-1)/Math.max(Math.abs(dl),1e-30),.2*Math.min(v,1-v)/Math.max(Math.abs(dv),1e-30));
  l-=s*dl;v-=s*dv;
  if(!(l>1&&v<1&&v>0))break;
  if(Math.abs(dl)<1e-12*l&&Math.abs(dv)<1e-12*v||Math.abs(J)+Math.abs(K)<1e-15){ok=true;break;}
  if(i===59&&Math.abs(J)+Math.abs(K)<1e-10)ok=true;
 }
 if(!ok||l-v<1e-6)throw new Error('Saturazione non risolta.');
 const r=[l*RHOC,v*RHOC,pressure(v*RHOC,T)];if(cache.size>3000)cache.clear();cache.set(T,r);return r;
}
const psat=T=>equilibrium(T)[2], PMIN=psat(TMIN);
function tsat(p){
 if(p>=PC)return TC;
 let lo=TMIN,hi=TC,x=1/(1/TMIN+(1/TC-1/TMIN)*Math.log(p/PMIN)/Math.log(PC/PMIN));
 for(let i=0;i<80;i++){ // secante in 1/T e ln p, protetta dalla bisezione
  const e=Math.log(psat(x)/p);if(Math.abs(e)<1e-13)break;
  if(e>0)hi=x;else lo=x;
  if(hi-lo<1e-10)break;
  const n=1/(1/x+e/2900);x=n>lo&&n<hi&&i<40?n:(lo+hi)/2;
 }
 return x;
}
function density(T,p,side){
 let lo=1e-9,hi=1000;
 if(T<TC){const [l,v,ps]=equilibrium(T);if((side||(p>=ps?'liquid':'vapor'))==='liquid')lo=l*.99999;else hi=v*1.00001;if(side)return side==='liquid'?l:v;}
 for(let i=0;i<200&&hi-lo>1e-13*hi;i++){const m=lo>hi/4?(lo+hi)/2:Math.sqrt(lo*hi);if(pressure(m,T)<p)lo=m;else hi=m;}
 return (lo+hi)/2;
}
function viscosity(rho,T){
 const t=T/386,L=Math.log(t),S=Math.exp(.39175-.59918*L-.00022*L*L+.19871*L**3-.06942*L**4),e0=.021357*Math.sqrt(M*T)/(.2957**2*S);
 const B=[-19.572881,219.73999,-1015.3226,2471.0125,-3375.1717,2491.6597,-787.26086].reduce((s,b,i)=>s+b*t**(-.25*i),0)+14.085455*t**-2.5-.34664158*t**-5.5;
 const x=T/TC,d=rho/RHOC,D=d**(2/3)*Math.sqrt(x)*(.0393308+16.724735*d+1.1975934*d**4+.0016995*d**8/x**4-4.2399794*x*d*d);
 return 1e-6*(e0*(1+B*.602214076*.2957**3*rho/M)+D);
}
const NA=6.02214076e23,KB=1.380649e-23;
// Tufeu et al. (1984), senza contributo critico: solo confronto per il liquido freddo, dove è un'estrapolazione.
const tufeu=(r,T)=>.03589-.000175*T+4.551e-7*T*T+1.685e-10*T**3-4.828e-13*T**4+.00016207*r+1.2038e-6*r*r-2.3139e-9*r**3+3.2749e-12*r**4;
function conductivity(o,mu,parts){
 const t=o.T/TC,d=o.rho/RHOC,l0=1e-3*(86.9294-170.5502*t+608.0287*t*t-100.9764*t**3+85.1986*t**4)/(4.68994+9.21307*t-1.53637*t*t+t**3);
 const B1=[.103432,-.112597,.233301,-.112536,.0141129],B2=[-.0283976,.048252,-.0644124,.00529376,.00891203];
 const l1=B1.reduce((s,b,i)=>s+(b+B2[i]*t)*d**(i+1),0);
 const slope=T=>{const [,ad,add]=residual(TC/T,d);return 1000/(R*T*(1+2*d*ad+d*d*add));}; // (dρ/dp)T, kg/(m³·MPa)
 const chi=o.rho*PC/RHOC**2*(slope(o.T)-608.34/o.T*slope(608.34));let l2=0;
 if(chi>0){
  const xi=.14e-9*(chi/.053)**(.63/1.239),y=xi/4e-10,k=o.cv/o.cp,W=2/Math.PI*((1-k)*Math.atan(y)+k*y),W0=2/Math.PI*(1-Math.exp(-1/(1/y+y*y/3/d/d)));
  l2=o.rho*o.cp*1000*1.02*KB*o.T/(6*Math.PI*mu*xi)*(W-W0);
 }
 return parts?[l0,l1,l2]:l0+l1+l2;
}
const tension=T=>{const t=Math.max(0,1-T/405.4);return .1028*t**1.211-.09453*t**5.585;}; // Mulero et al., JPCRD 41, 043105 (2012)
const dielectric=T=>66.756-.24696*T+2.5913e-4*T*T; // liquido, 238–323 K
function transport(o){
 o.mu=viscosity(o.rho,o.T);o.nu=o.mu/o.rho;o.k=conductivity(o,o.mu);o.pr=1000*o.mu*o.cp/o.k;
 if(o.T<283.15&&o.rho>500)o.kAlt=tufeu(o.rho,o.T); // secondo valore di λ per il liquido freddo, dove i dati sono discordi
 if(o.rho>RHOC&&o.T>=238&&o.T<=323.15&&o.p<=10)o.eps=dielectric(o.T);
 return o;
}
const valid=(T,p)=>Number.isFinite(T)&&Number.isFinite(p)&&p>0&&T>=TMIN&&T<=TMAX&&p<=PMAX;
function single(T,p,side){
 if(!valid(T,p))throw new Error('Fuori dal campo dell’equazione.');
 return transport(state(T,density(T,p,side),p));
}
function saturation({T,p,x}){
 if(T===undefined)T=tsat(p);else p=psat(T);
 const f=single(T,p,'liquid'),g=single(T,p,'vapor'),sigma=tension(T);
 f.x=0;g.x=1;f.sigma=g.sigma=sigma;
 // Sul punto critico cp, β, κT e λ divergono: non hanno un valore finito da mostrare.
 if(TC-T<2.1e-3)for(const o of [f,g])for(const k of ['cp','cv','gamma','alpha','kT','jt','k','pr'])o[k]=undefined;
 if(x===undefined)return {T,p,f,g};
 const m={T,p,x,sigma};
 for(const k of ['v','h','s','u','a','g'])m[k]=f[k]+x*(g[k]-f[k]);
 m.rho=1/m.v;m.z=1000*p*m.v/(R*T);m.jt=g.h-f.h>1e-6?1000*T*(g.v-f.v)/(g.h-f.h):NaN;
 return {T,p,f,g,m};
}
// Vicinanza al punto critico: 2 = a ridosso, 1 = vicino, 0 = lontano. T in K, p in MPa.
const near=(T,p)=>T>TC-8&&T<TC+8&&p>PC*.85&&p<PC*1.33?2:T>TC-18&&T<TC+28&&p>PC*.7&&p<PC*2?1:0;
// Quanto cambia la densità con 1 °C in più o in meno: calcolato davvero, perché vicino al critico la pendenza locale inganna. Solo stati monofase.
const perDegree=o=>{
 if(o.x!==undefined)return '';
 try{const d=Math.max(...[-1,1].map(k=>Math.abs(single(o.T+k,o.p).rho/o.rho-1)))*100;return ` Qui 1 °C di differenza cambia la densità fino a circa ${String(+d.toPrecision(2)).replace('.',',')}%.`;}catch{return '';}
};
const critical=(o,where)=>{const n=near(o.T,o.p);return n===2?`Sei a ridosso del punto critico (${where}): il risultato è solo indicativo.${perDegree(o)} Non usare cp, β, κT e λ per dimensionare; per il duty usa la differenza di entalpia.`:n===1?`Sei vicino al punto critico (${where}): controlla bene T e P.${perDegree(o)} cp, β, κT e λ hanno incertezza maggiore; per il duty usa la differenza di entalpia, non cp × ΔT.`:'';};
const ui={
 near,pmax:()=>PMAX,low:'al punto triplo',chart:{Tmax:573.15,smax:9,labels:[['Bifasico',3.6,290],['Liquido',.9,400],['Vapore',8.3,310]]},
 notes(o,show){
  const w=[];
  const c=critical(o,'132,4 °C, 113,6 bar');if(c)w.push(c);
  if(o.T<283.15&&o.rho>500&&(o.x===undefined||o.x===0))w.push('λ del liquido freddo è incerta: i dati sperimentali sono discordi. Il valore principale è la correlazione NIST 2018; sotto trovi quello di Tufeu (1984), più alto. Pr usa il valore NIST.');
  if(o.p>5&&o.T<TMIN+o.p/12)w.push(`A questa pressione l’ammoniaca potrebbe essere solida: la solidificazione è stimata intorno a ${show('T',TMIN+o.p/12,4)}. L’equazione descrive solo il fluido.`);
  if(o.T>680||o.p>80)w.push(`La conduttività è estrapolata: la correlazione è validata fino a ${show('T',680)} e ${show('p',80)}.`);
  if(o.p>50)w.push(`La viscosità è estrapolata: la correlazione è validata fino a ${show('p',50)}.`);
  if(o.T>700)w.push('A queste temperature l’ammoniaca può dissociarsi in N₂ e H₂: il calcolo vale per NH₃ pura.');
  return w;
 }
};
const api={R,TC,PC,RHOC,TMIN,TMAX,PMAX,PMIN,psat,tsat,single,saturation,valid,state,viscosity,conductivity,tension,dielectric,ui};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else{root.aiutoFluid=api;(root.aiutoFluids??={}).nh3=api;}
})(globalThis);
