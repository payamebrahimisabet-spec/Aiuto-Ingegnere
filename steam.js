/* Proprietà di acqua e vapore, IAPWS-IF97 (base delle ASME Steam Tables for Industrial Use).
   Unità interne: K, MPa, kg/m³, kJ/kg, kJ/(kg·K), Pa·s, W/(m·K), N/m. */
(function(root){
'use strict';
const node=typeof module!=='undefined'&&module.exports, C=node?require('./steam-data.js'):root.aiutoIF97;
const R=0.461526,TC=647.096,PC=22.064,RHOC=322,T13=623.15,T25=1073.15,TMIN=273.15,TMAX=2273.15;
const psat=T=>{
 const n=[1167.0521452767,-724213.16703206,-17.073846940092,12020.82470247,-3232555.0322333,14.91510861353,-4823.2657361591,405113.40542057,-0.23855557567849,650.17534844798];
 const t=T+n[8]/(T-n[9]),A=t*t+n[0]*t+n[1],B=n[2]*t*t+n[3]*t+n[4],D=n[5]*t*t+n[6]*t+n[7];
 return (2*D/(-B+Math.sqrt(B*B-4*A*D)))**4;
};
const tsat=p=>{
 const n=[1167.0521452767,-724213.16703206,-17.073846940092,12020.82470247,-3232555.0322333,14.91510861353,-4823.2657361591,405113.40542057,-0.23855557567849,650.17534844798];
 const b=p**.25,E=b*b+n[2]*b+n[5],F=n[0]*b*b+n[3]*b+n[6],G=n[1]*b*b+n[4]*b+n[7],D=2*G/(-F-Math.sqrt(F*F-4*E*G));
 return (n[9]+D-Math.sqrt((n[9]+D)**2-4*(n[8]+n[9]*D)))/2;
};
const p23=T=>348.05185628969-1.1671859879975*T+1.0192970039326e-3*T*T;
const PMIN=psat(TMIN);

// Dalle derivate dell'energia di Gibbs adimensionale (regioni 1, 2 e 5).
function fromGibbs(T,p,P,tau,g,gp,gpp,gt,gtt,gpt,region){
 const v=P*gp*R*T/p/1000, cp=-R*tau*tau*gtt, alpha=(1-tau*gpt/gp)/T, kT=-P*gpp/gp/p;
 return finish({T,p,v,h:tau*gt*R*T,s:R*(tau*gt-g),cp,cv:cp-1000*T*v*alpha*alpha/kT,alpha,kT,region});
}
function series(t,x,y,sx=1){ // somma n·x^i·y^j con derivate; sx = segno di dx
 let g=0,gp=0,gpp=0,gt=0,gtt=0,gpt=0;
 for(let k=0;k<t.n.length;k++){
  const n=t.n[k],i=t.i[k],j=t.j[k],a=x**i,b=y**j,a1=i?i*x**(i-1):0,b1=j?j*y**(j-1):0;
  g+=n*a*b;gp+=sx*n*a1*b;gt+=n*a*b1;gpt+=sx*n*a1*b1;
  if(i&&i!==1)gpp+=n*i*(i-1)*x**(i-2)*b;
  if(j&&j!==1)gtt+=n*a*j*(j-1)*y**(j-2);
 }
 return [g,gp,gpp,gt,gtt,gpt];
}
function region1(T,p){
 const tau=1386/T,P=p/16.53;
 return fromGibbs(T,p,P,tau,...series(C.r1,7.1-P,tau-1.222,-1),1);
}
function gas(T,p,Ts,ideal,res,shift,region){
 const tau=Ts/T;let g=Math.log(p),gt=0,gtt=0;
 ideal.n.forEach((n,k)=>{const j=ideal.j[k];g+=n*tau**j;gt+=n*j*tau**(j-1);gtt+=n*j*(j-1)*tau**(j-2);});
 const r=series(res,p,tau-shift);
 return fromGibbs(T,p,p,tau,g+r[0],1/p+r[1],-1/p/p+r[2],gt+r[3],gtt+r[4],r[5],region);
}
const region2=(T,p)=>gas(T,p,540,C.r2o,C.r2,.5,2), region5=(T,p)=>gas(T,p,1000,C.r5o,C.r5,0,5);
function region3(rho,T,p){
 const d=rho/RHOC,tau=TC/T,n1=1.0658070028513;
 let [f,fd,fdd,ft,ftt,fdt]=series(C.r3,d,tau);
 f+=n1*Math.log(d);fd+=n1/d;fdd-=n1/d/d;
 const a=2*d*fd+d*d*fdd,b=d*fd-d*tau*fdt,cv=-R*tau*tau*ftt;
 return finish({T,p:p??rho*R*T*d*fd/1000,v:1/rho,h:R*T*(tau*ft+d*fd),s:R*(tau*ft-f),cv,cp:cv+R*b*b/a,alpha:(d*fd-d*tau*fdt)/a/T,kT:1000/(a*rho*R*T),region:3});
}
const pressure3=(rho,T)=>{
 const d=rho/RHOC,tau=TC/T;let fd=1.0658070028513/d;
 for(let k=0;k<C.r3.n.length;k++){const i=C.r3.i[k];if(i)fd+=C.r3.n[k]*i*d**(i-1)*tau**C.r3.j[k];}
 return rho*R*T*d*fd/1000;
};
// Densità in regione 3. Sotto Tc si cerca il ramo del liquido o del vapore partendo dal suo estremo.
function density3(T,p,side){
 let lo,hi;
 if(T>=TC){lo=50;hi=900;}
 else{
  const liquid=side==='liquid';let a=liquid?900:50;
  const near=TC-T<.5,step=liquid?-1:1;
  for(;;){
   const gap=Math.abs(a-RHOC), b=a+step*(gap>120?10:near?.25:1);
   if(liquid?b<=RHOC:b>=RHOC){return RHOC;}
   if(liquid?pressure3(b,T)<=p:pressure3(b,T)>=p){lo=Math.min(a,b);hi=Math.max(a,b);break;}
   a=b;
  }
 }
 for(let k=0;k<70;k++){const m=(lo+hi)/2;if(pressure3(m,T)<p)lo=m;else hi=m;}
 return (lo+hi)/2;
}
function finish(o){
 const {T,p,v,h,s}=o;
 o.rho=1/v;o.u=h-1000*p*v;o.a=o.u-T*s;o.g=h-T*s;o.z=1000*p*v/(R*T);o.gamma=o.cp/o.cv;
 o.jt=1000*v*(T*o.alpha-1)/o.cp; // K/MPa
 return o;
}
// IAPWS R12-08, forma industriale (mu2 = 1).
function viscosity(rho,T){
 const t=T/TC,d=rho/RHOC,H=[1.67752,2.20462,.6366564,-.241605];
 const I=[0,1,2,3,0,1,2,3,5,0,1,2,3,4,0,1,0,3,4,3,5],J=[0,0,0,0,1,1,1,1,1,2,2,2,2,2,3,3,4,4,5,6,6];
 const N=[.520094,.0850895,-1.08374,-.289555,.222531,.999115,1.88797,1.26613,.120573,-.281378,-.906851,-.772479,-.489837,-.25704,.161913,.257399,-.0325372,.0698452,.00872102,-.00435673,-.000593264];
 const m0=100*Math.sqrt(t)/H.reduce((s,x,i)=>s+x/t**i,0);
 return 1e-6*m0*Math.exp(d*N.reduce((s,n,k)=>s+n*(1/t-1)**I[k]*(d-1)**J[k],0));
}
// IAPWS R15-11 con il termine critico nella forma industriale.
const ZR=[[.310559006,[6.53786807199516,-5.61149954923348,3.39624167361325,-2.27492629730878,10.2631854662709,1.97815050331519]],[.776397516,[6.52717759281799,-6.30816983387575,8.08379285492595,-9.82240510197603,12.1358413791395,-5.54349664571295]],[1.242236025,[5.35500529896124,-3.96415689925446,8.91990208918795,-12.033872950579,9.19494865194302,-2.16866274479712]],[1.863354037,[1.55225959906681,.464621290821181,8.93237374861479,-11.0321960061126,6.1678099993336,-.965458722086812]],[Infinity,[1.11999926419994,.595748562571649,9.8895256507892,-10.325505114704,4.66861294457414,-.503243546373828]]];
const LAM=[[1.60397357,-.646013523,.111443906,.102997357,-.0504123634,.00609859258],[2.33771842,-2.78843778,1.53616167,-.463045512,.0832827019,-.00719201245],[2.19650529,-4.54580785,3.55777244,-1.40944978,.275418278,-.0205938816],[-1.21051378,1.60812989,-.621178141,.0716373224,0,0],[-2.720337,4.57586331,-3.18369245,1.1168348,-.19268305,.012913842]];
// Conduttività senza il contributo critico, W/(m·K).
function background(rho,T){
 const t=T/TC,d=rho/RHOC;
 const l0=Math.sqrt(t)/[2.443221e-3,1.323095e-2,6.770357e-3,-3.454586e-3,4.096266e-4].reduce((s,x,i)=>s+x/t**i,0);
 const l1=Math.exp(d*LAM.reduce((s,row,i)=>s+(1/t-1)**i*row.reduce((q,n,j)=>q+n*(d-1)**j,0),0));
 return l0*l1/1000;
}
function conductivity(o,mu){
 const t=o.T/TC,d=o.rho/RHOC;
 const zr=1/ZR.find(r=>d<=r[0])[1].reduce((s,x,i)=>s+x*d**i,0), zeta=o.rho*o.kT*PC/RHOC;
 const dx=Math.max(0,d*(zeta-zr*1.5/t)), y=.13*(dx/.06)**(.63/1.239)/.4;
 let l2=0;
 if(y>=1.2e-7){
  const k=o.cv/o.cp, Z=2/Math.PI/y*((1-k)*Math.atan(y)+k*y-(1-Math.exp(-1/(1/y+y*y/3/d/d))));
  l2=177.8514*d*(o.cp/.46151805)*t/(mu*1e6)*Z;
 }
 return background(o.rho,o.T)+l2/1000;
}
const tension=T=>{const t=1-Math.min(T,TC)/TC;return .2358*t**1.256*(1-.625*t);}; // IAPWS R1-76(2014)
function dielectric(rho,T){ // IAPWS R8-97
 const k=1.380658e-23,Na=6.0221367e23,al=1.636e-40,e0=8.854187817e-12,m=6.138e-30,M=.018015268,d=rho/RHOC,t=TC/T;
 const I=[1,1,1,2,3,3,4,5,6,7,10],J=[.25,1,2.5,1.5,1.5,2.5,2,2,5,.5,10],N=[.978224486826,-.957771379375,.237511794148,.714692244396,-.298217036956,-.108863472196,.0949327488264,-.00980469816509,1.6516763497e-5,9.37359795772e-5,-1.2317921872e-10];
 const g=1+N.reduce((s,n,i)=>s+n*d**I[i]*t**J[i],0)+.00196096504426*d*(T/228-1)**-1.2;
 const A=Na*m*m*rho*g/(M*e0*k*T),B=Na*al*rho/(3*M*e0);
 return (1+A+5*B+Math.sqrt(9+2*A+18*B+A*A+10*A*B+9*B*B))/(4-4*B);
}
function transport(o){
 if(o.T<=1173.15){o.mu=viscosity(o.rho,o.T);o.nu=o.mu/o.rho;o.k=conductivity(o,o.mu);o.pr=1000*o.mu*o.cp/o.k;}
 if(o.T<=873.15)o.eps=dielectric(o.rho,o.T);
 return o;
}
function valid(T,p){return Number.isFinite(T)&&Number.isFinite(p)&&p>0&&T>=TMIN&&T<=TMAX&&p<=(T>T25?50:100);}
// Stato monofase da T e p. side forza il ramo quando si è sulla saturazione.
function single(T,p,side){
 if(!valid(T,p))throw new Error('Fuori dal campo IAPWS-IF97.');
 let o;
 if(T<=T13)o=(side?side==='liquid':p>=psat(T))?region1(T,p):region2(T,p);
 else if(T>T25)o=region5(T,p);
 else if(T<=863.15&&p>p23(T))o=region3(density3(T,p,side||(T<TC&&p<psat(T)?'vapor':'liquid')),T,p);
 else o=region2(T,p);
 return transport(o);
}
// Saturazione: liquido, vapore e, se x è dato, miscela in equilibrio.
function saturation({T,p,x}){
 if(T===undefined)T=Math.min(TC,tsat(p));else p=Math.min(PC,psat(T));
 const f=single(T,p,'liquid'),g=single(T,p,'vapor'),sigma=tension(T);
 f.x=0;g.x=1;f.sigma=g.sigma=sigma;
 // Sul punto critico cp, β, κT e λ divergono: non hanno un valore finito da mostrare.
 if(TC-T<2.1e-3)for(const o of [f,g])for(const k of ['cp','cv','gamma','alpha','kT','jt','k','pr'])o[k]=undefined;
 if(x===undefined)return {T,p,f,g};
 const m={T,p,x,sigma};
 for(const k of ['v','h','s','u','a','g'])m[k]=f[k]+x*(g[k]-f[k]);
 m.rho=1/m.v;m.z=1000*p*m.v/(R*T);
 m.jt=g.h-f.h>1e-6?1000*T*(g.v-f.v)/(g.h-f.h):NaN; // lungo la saturazione: dTsat/dp
 return {T,p,f,g,m};
}
const ui={
 near:(T,p)=>Math.abs(T-TC)<10&&Math.abs(p-PC)<3?2:Math.abs(T-TC)<20&&Math.abs(p-PC)<5?1:0,pmax:T=>T>T25?50:100,low:'a 0 °C',chart:{Tmax:923.15,smax:10,labels:[['Bifasico',4.9,400],['Liquido',1.6,610],['Vapore',8.6,560]]},
 notes(o,show){
  const w=[];
  if(Math.abs(o.T-TC)<10&&Math.abs(o.p-PC)<3)w.push('Sei a ridosso del punto critico: cp, cv, β e κT possono scostarsi di oltre il 10% dalla formulazione scientifica IAPWS-95 (fino al 50% proprio sul punto critico), il calore di evaporazione del 3–40%, la densità fino al 3%. Restano entro l’1% pressione di saturazione, h e s. Per questa zona scegli IAPWS-95 in alto.');
  else if(Math.abs(o.T-TC)<20&&Math.abs(o.p-PC)<5)w.push('Sei vicino al punto critico: cp, cv, β e κT possono scostarsi fino a circa il 7% dalla formulazione scientifica IAPWS-95; h, s e densità restano entro l’1%. Per più accuratezza scegli IAPWS-95 in alto.');
  if(o.p<.02&&o.T<353.15&&o.rho<1&&(o.x===undefined||o.x===1))w.push('μJT del vapore freddo a bassissima pressione è incerto del 5–10% circa.');
  if(o.T>1173.15)w.push(`Viscosità, conduttività e Prandtl non sono dati: le correlazioni IAPWS arrivano a ${show('T',1173.15)}.`);
  if(o.T>873.15)w.push(`La costante dielettrica non è data: la correlazione IAPWS arriva a ${show('T',873.15)}.`);
  return w;
 }
};
const api={ui,R,TC,PC,TMIN,TMAX,T25,PMIN,psat,tsat,single,saturation,valid,region1,region2,region3,region5,viscosity,conductivity,background,tension,dielectric};
if(node)module.exports=api;else{root.aiutoFluid=api;(root.aiutoFluids??={}).h2o=api;}
})(globalThis);
