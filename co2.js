/* Anidride carbonica (R744): equazione di stato di Span e Wagner, JPCRD 25, 1509 (1996).
   Viscosità: Laesecke e Muzny, JPCRD 46, 013107 (2017). Conduttività: Huber et al., JPCRD 45, 013102 (2016).
   Tensione superficiale: Mulero et al. (2012). Riferimento entalpia/entropia IIR: h = 200 kJ/kg, s = 1 kJ/(kg·K) per il liquido saturo a 0 °C.
   Unità interne: K, MPa, kg/m³, kJ/kg, kJ/(kg·K), Pa·s, W/(m·K), N/m. */
(function(root){
'use strict';
const M=44.0098,RU=8.31451,R=RU/M,TC=304.1282,RHOC=467.6,TMIN=216.592,TMAX=1100,PMAX=800,PT=.51795;
const POW=[[0.388568232032, 0, 1, 0], [2.93854759427, 0.75, 1, 0], [-5.5867188535, 1, 1, 0], [-0.767531995925, 2, 1, 0], [0.317290055804, 0.75, 2, 0], [0.548033158978, 2, 2, 0], [0.122794112203, 0.75, 3, 0], [2.16589615432, 1.5, 1, 1], [1.58417351097, 1.5, 2, 1], [-0.231327054055, 2.5, 4, 1], [0.0581169164314, 0, 5, 1], [-0.553691372054, 1.5, 5, 1], [0.489466159094, 2, 5, 1], [-0.0242757398435, 0, 6, 1], [0.0624947905017, 1, 6, 1], [-0.121758602252, 2, 6, 1], [-0.370556852701, 3, 1, 2], [-0.0167758797004, 6, 1, 2], [-0.11960736638, 3, 4, 2], [-0.0456193625088, 6, 4, 2], [0.0356127892703, 8, 4, 2], [-0.00744277271321, 6, 7, 2], [-0.00173957049024, 0, 8, 2], [-0.0218101212895, 7, 2, 3], [0.0243321665592, 12, 3, 3], [-0.0374401334235, 16, 3, 3], [0.143387157569, 22, 5, 4], [-0.134919690833, 24, 5, 4], [-0.0231512250535, 16, 6, 4], [0.0123631254929, 24, 7, 4], [0.00210583219729, 8, 8, 4], [-0.000339585190264, 2, 10, 4], [0.00559936517716, 28, 4, 5], [-0.000303351180556, 14, 8, 6]];
const GAU=[[-213.654886883, 1, 2, 25, 325, 1.16, 1], [26641.5691493, 0, 2, 25, 300, 1.19, 1], [-24027.2122046, 1, 2, 25, 300, 1.19, 1], [-283.41603424, 3, 3, 15, 275, 1.25, 1], [212.472844002, 3, 3, 20, 275, 1.22, 1]]; // n,t,d,eta,beta,gamma,epsilon
const NAN_=[[-0.666422765408, 3.5, 0.875, 0.3, 0.7, 0.3, 10, 275], [0.726086323499, 3.5, 0.925, 0.3, 0.7, 0.3, 10, 275], [0.0550686686128, 3, 0.875, 0.3, 0.7, 1, 12.5, 275]]; // n,a,b,beta,A,B,C,D (termini non analitici)
const PE=[[1.99427042, 3.15163], [0.62105248, 6.1119], [0.41195293, 6.77708], [1.04028922, 11.32384], [0.08327678, 27.08792]],A1=-6.1248710624319,A2=5.115596318014529;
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
 let a=Math.log(d)+A1+A2*tau+2.5*Math.log(tau),at=A2+2.5/tau,att=-2.5/tau/tau;
 for(const [n,t] of PE){const e=Math.exp(-t*tau);a+=n*Math.log(1-e);at+=n*t*e/(1-e);att-=n*t*t*e/(1-e)**2;}
 return [a,at,att];
}
const pressure=(rho,T)=>{const d=rho/RHOC;return rho*R*T*(1+d*residual(TC/T,d)[1])/1000;};
const PC=7.3773;
function state(T,rho,p){
 const tau=TC/T,d=rho/RHOC,[a,ad,add,at,att,adt]=residual(tau,d),[b,bt,btt]=ideal(tau,d);
 const X=1+d*ad-d*tau*adt,Y=1+2*d*ad+d*d*add,cv=-R*tau*tau*(att+btt),v=1/rho;
 p=p??rho*R*T*(1+d*ad)/1000;
 const o={T,p,rho,v,h:R*T*(1+tau*(at+bt)+d*ad),s:R*(tau*(at+bt)-a-b),cv,cp:cv+R*X*X/Y,alpha:X/Y/T,kT:1000/(rho*R*T*Y)};
 o.u=o.h-1000*p*v;o.a=o.u-T*o.s;o.g=o.h-T*o.s;o.z=1000*p*v/(R*T);o.gamma=o.cp/o.cv;o.jt=1000*v*(T*o.alpha-1)/o.cp;
 return o;
}
// Equazioni ausiliarie di Span e Wagner: stime iniziali per la saturazione.
const guessL=t=>RHOC*Math.exp(1.9245108*t**.34-.62385555*t**.5-.32731127*t**(10/6)+.39245142*t**(11/6));
const guessV=t=>RHOC*Math.exp(-1.7074879*t**.34-.8227467*t**.5-4.6008549*t-10.111178*t**(7/3)-29.742252*t**(14/3));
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
const psat=T=>equilibrium(T)[2], PMIN=psat(TMIN);
function tsat(p){
 if(p>=PC)return TC;
 let lo=TMIN,hi=TC,x=1/(1/TMIN+(1/TC-1/TMIN)*Math.log(p/PMIN)/Math.log(PC/PMIN));
 for(let i=0;i<80;i++){
  const e=Math.log(psat(x)/p);if(Math.abs(e)<1e-13)break;
  if(e>0)hi=x;else lo=x;
  if(hi-lo<1e-10)break;
  const n=1/(1/x+e/2000);x=n>lo&&n<hi&&i<40?n:(lo+hi)/2;
 }
 return x;
}
function density(T,p,side){
 let lo=1e-9,hi=1800;
 if(T<TC){const [l,v,ps]=equilibrium(T);if((side||(p>=ps?'liquid':'vapor'))==='liquid')lo=l*.99999;else hi=v*1.00001;if(side)return side==='liquid'?l:v;}
 for(let i=0;i<200&&hi-lo>1e-13*hi;i++){const m=lo>hi/4?(lo+hi)/2:Math.sqrt(lo*hi);if(pressure(m,T)<p)lo=m;else hi=m;}
 return (lo+hi)/2;
}
// Linee di fusione e di sublimazione (Span e Wagner): oltre la prima, o sotto il punto triplo sopra la seconda, la CO₂ è solida.
const pmelt=T=>PT*(1+1955.539*(T/TMIN-1)+2055.4593*(T/TMIN-1)**2);
const psub=T=>{const x=1-T/TMIN;return PT*Math.exp(TMIN/T*(-14.740846*x+2.4327015*x**1.9-5.3061778*x**2.9));};
const NA=6.02214076e23,KB=1.380649e-23;
function viscosity(rho,T){
 const a=[1749.35489318835,-369.069300007128,5423856.34887691,-2.21283852168356,-269503.247933569,73145.021531826,5.34368649509278],c=Math.cbrt(T);
 const e0=.0010055*Math.sqrt(T)/(a[0]+a[1]*T**(1/6)+a[2]*Math.exp(a[3]*c)+(a[4]+a[5]*c)/Math.exp(c)+a[6]*Math.sqrt(T));
 const ts=T/200.76,b=[-19.572881,219.73999,-1015.3226,2471.0125,-3375.1717,2491.6597,-787.26086,14.085455,-.34664158],t=[0,-.25,-.5,-.75,-1,-1.25,-1.5,-2.5,-5.5];
 const Bs=b.reduce((s,v,i)=>s+v*ts**t[i],0)*NA*(3.78421e-10)**3; // m³/mol
 const Tr=T/TMIN,rr=rho/1178.53,etL=1178.53**(2/3)*Math.sqrt(RU*TMIN)/((M/1000)**(1/6)*84446887.43579945);
 return e0+e0*Bs*rho/(M/1000)+etL*(.360603235428487*Tr*rr**3+(rr*rr+rr**8.06282737481277)/(Tr-.121550806591497));
}
function conductivity(o,mu,parts){
 const tau=TC/o.T,d=o.rho/RHOC,l0=1e-3*tau**-.5/(.0151874307+.028067404*tau+.022856419*tau*tau-.0074162421*tau**3);
 const B=[.0100128,.0560488,-.081162,.0624337,-.0206336,.00253248,.00430829,-.0358563,.067148,-.0522855,.0174571,-.00196414];
 let l1=0;for(let i=0;i<6;i++)l1+=(B[i]+B[i+6]*o.T/TC)*d**(i+1);
 const slope=T=>{const [,ad,add]=residual(TC/T,d);return 1000/(R*T*(1+2*d*ad+d*d*add));};
 const chi=o.rho*PC/RHOC**2*(slope(o.T)-456.19/o.T*slope(456.19));let l2=0;
 if(chi>0){
  const xi=1.5e-10*(chi/.052)**(.63/1.239),y=xi*2.5e9,k=o.cv/o.cp,W=2/Math.PI*((1-k)*Math.atan(y)+k*y),W0=2/Math.PI*(1-Math.exp(-1/(1/y+y*y/3/d/d)));
  l2=o.rho*o.cp*1000*1.02*KB*o.T/(6*Math.PI*mu*xi)*(W-W0);
 }
 return parts?[l0,l1,l2]:l0+l1+l2;
}
const tension=T=>.07863*Math.max(0,1-T/304.128)**1.254;
// Costante dielettrica indicativa (Clausius-Mossotti, polarizzazione molare 7,35 cm³/mol).
const dielectric=rho=>{const y=7.35e-6*rho*1000/M;return (1+2*y)/(1-y);};
function transport(o){
 o.mu=viscosity(o.rho,o.T);o.nu=o.mu/o.rho;o.k=conductivity(o,o.mu);o.pr=1000*o.mu*o.cp/o.k;o.eps=dielectric(o.rho);
 return o;
}
// Tolleranza dello 0,1% sulla linea di fusione: al punto triplo psat e pmelt coincidono a meno degli arrotondamenti.
const over=(T,p)=>p>pmelt(T)*1.001;
const solid=(T,p)=>T<TMIN?p>psub(T):over(T,p);
const valid=(T,p)=>Number.isFinite(T)&&Number.isFinite(p)&&p>0&&T>=TMIN&&T<=TMAX&&p<=PMAX&&!over(T,p);
function single(T,p,side){
 if(Number.isFinite(T)&&Number.isFinite(p)&&T>=TMIN&&over(T,p)&&p<=PMAX)throw new Error(`A ${(T-273.15).toFixed(1).replace('.',',').replace('-','−')} °C la CO₂ è solida sopra ${(pmelt(T)*10).toFixed(0)} bar: l’equazione descrive solo il fluido.`);
 if(!valid(T,p))throw new Error(T<TMIN?'Sotto il punto triplo (−56,6 °C) la CO₂ è solida o gas: l’equazione descrive solo il fluido sopra il punto triplo.':'Fuori dal campo dell’equazione.');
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
const near=(T,p)=>T>TC-7&&T<TC+9&&p>PC*.85&&p<PC*1.36?2:T>TC-14&&T<TC+24&&p>PC*.7&&p<PC*2?1:0;
// Quanto cambia la densità con 1 °C in più o in meno: calcolato davvero, perché vicino al critico la pendenza locale inganna. Solo stati monofase.
const perDegree=o=>{
 if(o.x!==undefined)return '';
 try{const d=Math.max(...[-1,1].map(k=>Math.abs(single(o.T+k,o.p).rho/o.rho-1)))*100;return ` Qui 1 °C di differenza cambia la densità fino a circa ${String(+d.toPrecision(2)).replace('.',',')}%.`;}catch{return '';}
};
const critical=(o,where)=>{const n=near(o.T,o.p);return n===2?`Sei a ridosso del punto critico (${where}): il risultato è solo indicativo.${perDegree(o)} Non usare cp, β, κT e λ per dimensionare; per il duty usa la differenza di entalpia.`:n===1?`Sei vicino al punto critico (${where}): controlla bene T e P.${perDegree(o)} cp, β, κT e λ hanno incertezza maggiore; per il duty usa la differenza di entalpia, non cp × ΔT.`:'';};
const ui={
 near,pmax:()=>PMAX,low:'al punto triplo (−56,6 °C, 5,18 bar)',chart:{Tmax:473.15,smax:2.6,labels:[['Bifasico',1.4,240],['Liquido',.5,300],['Vapore',2.2,420]]},
 notes(o,show){
  const w=[];
  const c=critical(o,'31,0 °C, 73,8 bar');if(c)w.push(c);
  if(o.T>TC&&o.p>PC)w.push('CO₂ supercritica: non c’è distinzione tra liquido e vapore.');
  if(o.p>200)w.push(`La conduttività è estrapolata: la correlazione è validata fino a ${show('p',200)}.`);
  if(o.T<TMIN+15&&o.p>3)w.push(`Vicino alla linea di fusione: a questa temperatura la CO₂ solidifica sopra ${show('p',pmelt(o.T),4)}.`);
  return w;
 }
};
const api={R,M,TC,PC,RHOC,TMIN,TMAX,PMAX,PMIN,PT,psat,tsat,pmelt,psub,solid,single,saturation,valid,state,viscosity,conductivity,tension,dielectric,ui};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else{root.aiutoFluid=api;(root.aiutoFluids??={}).co2=api;}
})(globalThis);
