/* Acqua, IAPWS-95 (IAPWS R6-95(2018)): Wagner e Pruß, JPCRD 31, 387 (2002). Formulazione scientifica, alternativa a IF97 nel modulo 3.
   Viscosità IAPWS R12-08 e conduttività IAPWS R15-11 complete dei contributi critici. Unità interne come steam.js. */
(function(root){
'use strict';
const node=typeof module!=='undefined'&&module.exports,I=node?require('./steam.js'):root.aiutoFluid;
const R=.46151805,TC=647.096,PC=22.064,RHOC=322,TMIN=273.15,TMAX=1273.15,PMAX=100;
const POW=[[0.012533547935523, -0.5, 1, 0], [7.8957634722828, 0.875, 1, 0], [-8.7803203303561, 1, 1, 0], [0.31802509345418, 0.5, 2, 0], [-0.26145533859358, 0.75, 2, 0], [-0.0078199751687981, 0.375, 3, 0], [0.0088089493102134, 1, 4, 0], [-0.66856572307965, 4, 1, 1], [0.20433810950965, 6, 1, 1], [-6.6212605039687e-05, 12, 1, 1], [-0.19232721156002, 1, 2, 1], [-0.25709043003438, 5, 2, 1], [0.16074868486251, 4, 3, 1], [-0.040092828925807, 2, 4, 1], [3.9343422603254e-07, 13, 4, 1], [-7.5941377088144e-06, 9, 5, 1], [0.00056250979351888, 3, 7, 1], [-1.5608652257135e-05, 4, 9, 1], [1.1537996422951e-09, 11, 10, 1], [3.6582165144204e-07, 4, 11, 1], [-1.3251180074668e-12, 13, 13, 1], [-6.2639586912454e-10, 1, 15, 1], [-0.10793600908932, 7, 1, 2], [0.017611491008752, 1, 2, 2], [0.22132295167546, 9, 2, 2], [-0.40247669763528, 10, 2, 2], [0.58083399985759, 10, 3, 2], [0.0049969146990806, 3, 4, 2], [-0.031358700712549, 7, 4, 2], [-0.74315929710341, 10, 4, 2], [0.4780732991548, 10, 5, 2], [0.020527940895948, 6, 6, 2], [-0.13636435110343, 10, 6, 2], [0.014180634400617, 10, 7, 2], [0.0083326504880713, 1, 9, 2], [-0.029052336009585, 2, 9, 2], [0.038615085574206, 3, 9, 2], [-0.020393486513704, 4, 9, 2], [-0.0016554050063734, 8, 9, 2], [0.0019955571979541, 6, 10, 2], [0.00015870308324157, 9, 10, 2], [-1.638856834253e-05, 8, 12, 2], [0.043613615723811, 16, 3, 3], [0.034994005463765, 22, 4, 3], [-0.076788197844621, 23, 4, 3], [0.022446277332006, 23, 5, 3], [-6.2689710414685e-05, 10, 14, 4], [-5.5711118565645e-10, 50, 3, 6], [-0.19905718354408, 44, 6, 6], [0.31777497330738, 46, 6, 6], [-0.11841182425981, 50, 6, 6]]; // n,t,d,l
const GAU=[[-31.306260323435, 0, 3, 20, 150, 1.21, 1], [31.546140237781, 1, 3, 20, 150, 1.21, 1], [-2521.3154341695, 4, 3, 20, 250, 1.25, 1]]; // n,t,d,eta,beta,gamma,epsilon
const NAN_=[[-0.14874640856724, 3.5, 0.85, 0.3, 0.32, 0.2, 28, 700], [0.31806110878444, 3.5, 0.95, 0.3, 0.32, 0.2, 32, 800]]; // n,a,b,beta,A,B,C,D (termini non analitici)
const PE=[[0.012436, 1.28728967], [0.97315, 3.53734222], [1.2795, 7.74073708], [0.96956, 9.24437796], [0.24873, 27.5075105]];
function residual(tau,d){
 let a=0,ad=0,add=0,at=0,att=0,adt=0;
 const put=(v,ld,ldd,lt,ltt)=>{a+=v;ad+=v*ld;add+=v*(ld*ld+ldd);at+=v*lt;att+=v*(lt*lt+ltt);adt+=v*ld*lt;};
 for(const [n,t,k,l] of POW){const e=l?d**l:0;put(n*d**k*tau**t*Math.exp(-e),(k-l*e)/d,(-k-l*(l-1)*e)/d/d,t/tau,-t/tau/tau);}
 for(const [n,t,k,h,b,g,e] of GAU){const x=d-e,y=tau-g;put(n*d**k*tau**t*Math.exp(-h*x*x-b*y*y),k/d-2*h*x,-k/d/d-2*h,t/tau-2*b*y,-t/tau/tau-2*b);}
 // Termini non analitici (come IAPWS-95), scritti in modo da restare finiti vicino a δ = 1.
 for(const [n,ai,bi,be,A,B,C,D] of NAN_){
  let dm=d-1;if(Math.abs(dm)<1e-10)dm=1e-10;const tm=tau-1,q=dm*dm;
  const th=-tm+A*q**(1/(2*be)),De=th*th+B*q**ai;if(De<=0)continue;
  const ps=Math.exp(-C*q-D*tm*tm),pd=-2*C*dm*ps,pdd=(2*C*q-1)*2*C*ps,pt=-2*D*tm*ps,ptt=(2*D*tm*tm-1)*2*D*ps,pdt=4*C*D*dm*tm*ps;
  const g1=A*th*(2/be)*q**(1/(2*be)-1)+2*B*ai*q**(ai-1); // (1/(δ−1))·dΔ/dδ
  const Dd=dm*g1,Ddd=g1+q*(4*B*ai*(ai-1)*q**(ai-2)+2*A*A*(1/be)**2*(q**(1/(2*be)-1))**2)+A*th*(4/be)*(1/(2*be)-1)*q**(1/(2*be)-1);
  const Db=De**bi,Dbd=bi*De**(bi-1)*Dd,Dbdd=bi*(De**(bi-1)*Ddd+(bi-1)*De**(bi-2)*Dd*Dd),Dbt=-2*th*bi*De**(bi-1),Dbtt=2*bi*De**(bi-1)+4*th*th*bi*(bi-1)*De**(bi-2);
  const Dbdt=-A*bi*(2/be)*De**(bi-1)*dm*q**(1/(2*be)-1)-2*th*bi*(bi-1)*De**(bi-2)*Dd;
  a+=n*Db*d*ps;ad+=n*(Db*(ps+d*pd)+Dbd*d*ps);add+=n*(Db*(2*pd+d*pdd)+2*Dbd*(ps+d*pd)+Dbdd*d*ps);
  at+=n*d*(Dbt*ps+Db*pt);att+=n*d*(Dbtt*ps+2*Dbt*pt+Db*ptt);adt+=n*(Db*(pt+d*pdt)+d*Dbd*pt+Dbt*(ps+d*pd)+Dbdt*d*ps);
 }
 return [a,ad,add,at,att,adt];
}
function ideal(tau,d){
 let a=Math.log(d)-8.3204464837497+6.6832105275932*tau+3.00632*Math.log(tau),at=6.6832105275932+3.00632/tau,att=-3.00632/tau/tau;
 for(const [n,t] of PE){const e=Math.exp(-t*tau);a+=n*Math.log(1-e);at+=n*t*e/(1-e);att-=n*t*t*e/(1-e)**2;}
 return [a,at,att];
}
const pressure=(rho,T)=>{const d=rho/RHOC;return rho*R*T*(1+d*residual(TC/T,d)[1])/1000;};
function state(T,rho,p){
 const tau=TC/T,d=rho/RHOC,[a,ad,add,at,att,adt]=residual(tau,d),[b,bt,btt]=ideal(tau,d);
 const X=1+d*ad-d*tau*adt,Y=1+2*d*ad+d*d*add,cv=-R*tau*tau*(att+btt),v=1/rho;
 p=p??rho*R*T*(1+d*ad)/1000;
 const o={T,p,rho,v,h:R*T*(1+tau*(at+bt)+d*ad),s:R*(tau*(at+bt)-a-b),cv,cp:cv+R*X*X/Y,alpha:X/Y/T,kT:1000/(rho*R*T*Y)};
 o.u=o.h-1000*p*v;o.a=o.u-T*o.s;o.g=o.h-T*o.s;o.z=1000*p*v/(R*T);o.gamma=o.cp/o.cv;o.jt=1000*v*(T*o.alpha-1)/o.cp;
 return o;
}
// Equazioni ausiliarie IAPWS SR1-86: stime iniziali per la saturazione.
const guessL=t=>RHOC*(1+1.99274064*t**(1/3)+1.09965342*t**(2/3)-.510839303*t**(5/3)-1.75493479*t**(16/3)-45.5170352*t**(43/3)-674694.45*t**(110/3));
const guessV=t=>RHOC*Math.exp(-2.0315024*t**(1/3)-2.6830294*t**(2/3)-5.38626492*t**(4/3)-17.2991605*t**3-44.7586581*t**(37/6)-63.9201063*t**(71/6));
const cache=new Map();
function equilibrium(T){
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
const psat=T=>equilibrium(T)[2],PMIN=psat(TMIN);
function tsat(p){
 if(p>=PC)return TC;
 let lo=TMIN,hi=TC,x=1/(1/TMIN+(1/TC-1/TMIN)*Math.log(p/PMIN)/Math.log(PC/PMIN));
 for(let i=0;i<80;i++){
  const e=Math.log(psat(x)/p);if(Math.abs(e)<1e-13)break;
  if(e>0)hi=x;else lo=x;
  if(hi-lo<1e-10)break;
  const n=1/(1/x+e/4700);x=n>lo&&n<hi&&i<40?n:(lo+hi)/2;
 }
 return x;
}
function density(T,p,side){
 let lo=1e-9,hi=1300;
 if(T<TC){const [l,v,ps]=equilibrium(T);if((side||(p>=ps?'liquid':'vapor'))==='liquid')lo=l*.99999;else hi=v*1.00001;if(side)return side==='liquid'?l:v;}
 for(let i=0;i<200&&hi-lo>1e-13*hi;i++){const m=lo>hi/4?(lo+hi)/2:Math.sqrt(lo*hi);if(pressure(m,T)<p)lo=m;else hi=m;}
 return (lo+hi)/2;
}
// ζ = ∂(ρ/ρc)/∂(p/pc) a T costante; Δχ è l'eccesso rispetto alla temperatura di riferimento 1,5·Tc.
function excess(o){
 const d=o.rho/RHOC,[,ad,add]=residual(1/1.5,d),ref=PC*1000/(RHOC*R*1.5*TC*(1+2*d*ad+d*d*add));
 return Math.max(0,d*(o.rho*o.kT*PC/RHOC-ref*1.5*TC/o.T));
}
const xiOf=dx=>.13*(dx/.06)**(.63/1.239);
function mu2(xi){
 const qc=1/1.9,qd=1/1.1,c=qc*xi,q=qd*xi;let Y;
 if(xi<=.3817016416)Y=c/5*q**5*(1-c+c*c-765/504*q*q);
 else{
  const f=Math.acos((1+q*q)**-.5),w=Math.sqrt(Math.abs((c-1)/(c+1)))*Math.tan(f/2),L=c>1?Math.log((1+w)/(1-w)):2*Math.atan(Math.abs(w));
  Y=Math.sin(3*f)/12-Math.sin(2*f)/4/c+(1-1.25*c*c)/c/c*Math.sin(f)-((1-1.5*c*c)*f-Math.abs(c*c-1)**1.5*L)/c**3;
 }
 return Math.exp(.068*Y);
}
function transport(o){
 const xi=xiOf(excess(o)),d=o.rho/RHOC;
 if(o.T<=1173.15){
  o.mu=I.viscosity(o.rho,o.T)*mu2(xi);o.nu=o.mu/o.rho;
  let l2=0;const y=xi/.4;
  if(y>=1.2e-7){const k=o.cv/o.cp,Z=2/Math.PI/y*((1-k)*Math.atan(y)+k*y-(1-Math.exp(-1/(1/y+y*y/3/d/d))));l2=177.8514*d*(o.cp/R)*(o.T/TC)/(o.mu*1e6)*Z;}
  o.k=I.background(o.rho,o.T)+l2/1000;o.pr=1000*o.mu*o.cp/o.k;
 }
 if(o.T<=873.15)o.eps=I.dielectric(o.rho,o.T);
 return o;
}
const valid=(T,p)=>Number.isFinite(T)&&Number.isFinite(p)&&p>0&&T>=TMIN&&T<=TMAX&&p<=PMAX;
function single(T,p,side){
 if(!valid(T,p))throw new Error('Fuori dal campo usato per IAPWS-95: da 0 a 1000 °C e fino a 1000 bar.');
 return transport(state(T,density(T,p,side),p));
}
function saturation({T,p,x}){
 if(T===undefined)T=tsat(p);else p=psat(T);
 const f=single(T,p,'liquid'),g=single(T,p,'vapor'),sigma=I.tension(T);
 f.x=0;g.x=1;f.sigma=g.sigma=sigma;
 // Sul punto critico cp, β, κT e λ divergono: non hanno un valore finito da mostrare.
 if(TC-T<2.1e-3)for(const o of [f,g])for(const k of ['cp','cv','gamma','alpha','kT','jt','k','pr'])o[k]=undefined;
 if(x===undefined)return {T,p,f,g};
 const m={T,p,x,sigma};
 for(const k of ['v','h','s','u','a','g'])m[k]=f[k]+x*(g[k]-f[k]);
 m.rho=1/m.v;m.z=1000*p*m.v/(R*T);m.jt=g.h-f.h>1e-6?1000*T*(g.v-f.v)/(g.h-f.h):NaN;
 return {T,p,f,g,m};
}
const notes=(o,show)=>{
 const w=[];
 if(Math.abs(o.T-TC)<10&&Math.abs(o.p-PC)<3)w.push('Sei vicino al punto critico: cp, cv, β, κT e λ cambiano moltissimo con piccole variazioni di T e P. Controlla bene i dati inseriti.');
 if(o.p<.02&&o.T<353.15&&o.rho<1&&(o.x===undefined||o.x===1))w.push('μJT del vapore freddo a bassissima pressione è incerto: qui IAPWS-95 può sovrastimarlo di circa il 5–12%, più di IF97.');
 if(o.T>1173.15)w.push(`Viscosità, conduttività e Prandtl non sono dati: le correlazioni IAPWS arrivano a ${show('T',1173.15)}.`);
 if(o.T>873.15)w.push(`La costante dielettrica non è data: la correlazione IAPWS arriva a ${show('T',873.15)}.`);
 return w;
};
const api={R,TC,PC,RHOC,TMIN,TMAX,PMIN,psat,tsat,single,saturation,valid,state,transport};
if(node)module.exports=api;
else{
 // Le sezioni del modulo 3 leggono sempre aiutoFluid: cambiare formulazione sostituisce solo le funzioni di calcolo.
 const F=root.aiutoFluid,K=['TMAX','psat','tsat','single','saturation','valid'],base=Object.fromEntries(K.map(k=>[k,F[k]])),n0=F.ui.notes,p0=F.ui.pmax;
 F.model='if97';
 F.setModel=m=>{const s=m==='95';for(const k of K)F[k]=(s?api:base)[k];F.ui.notes=s?notes:n0;F.ui.pmax=s?()=>PMAX:p0;F.model=s?'95':'if97';};
}
})(globalThis);
