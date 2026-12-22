// Aria umida secondo ASHRAE Handbook Fundamentals 2017, cap. 1. t in °C, p in kPa, W in kg/kg di aria secca.
(()=>{
'use strict';
const MW=0.621945,RDA=0.287042;
// Pressione di saturazione del vapore puro (kPa): IAPWS-IF97 sull'acqua, IAPWS 2011 sul ghiaccio sotto il punto triplo.
const N=[1167.0521452767,-724213.16703206,-17.073846940092,12020.82470247,-3232555.0322333,14.91510861353,-4823.2657361591,405113.40542057,-.23855557567849,650.17534844798];
function pws(t){
 const T=t+273.15;
 if(T<273.16){const th=T/273.16;return .611657*Math.exp((-21.2144006*th**.00333333333+27.3203819*th**1.20666667-6.1059813*th**1.70333333)/th);}
 const q=T+N[8]/(T-N[9]),a=q*q+N[0]*q+N[1],b=N[2]*q*q+N[3]*q+N[4],c=N[5]*q*q+N[6]*q+N[7];
 return 1000*(2*c/(-b+Math.sqrt(b*b-4*a*c)))**4;
}
// Fattore di aumento per l'aria umida (Buck 1981): la saturazione nell'aria è un po' più alta che nel vapore puro.
const fe=(t,p)=>t<0.01?1.0003+4.18e-5*p:1.0007+3.46e-5*p;
const psat=(t,p)=>fe(t,p)*pws(t);
const Wfrom=(pw,p)=>MW*pw/(p-pw);
const pwFrom=(W,p)=>p*W/(MW+W);
const enthalpy=(t,W)=>1.006*t+W*(2501+1.86*t);
const volume=(t,W,p)=>RDA*(t+273.15)*(1+1.607858*W)/p;
// W da bulbo secco e bulbo umido (eq. 33 e 35).
function Wwb(t,tw,p){
 const Ws=Wfrom(psat(tw,p),p);
 return tw>=0?((2501-2.326*tw)*Ws-1.006*(t-tw))/(2501+1.86*t-4.186*tw):((2830-0.24*tw)*Ws-1.006*(t-tw))/(2830+1.86*t-2.1*tw);
}
function bisect(f,a,b){let fa=f(a);for(let i=0;i<100;i++){const m=(a+b)/2,fm=f(m);if((fm>0)===(fa>0)){a=m;fa=fm;}else b=m;if(b-a<1e-9)break;}return (a+b)/2;}
const dew=(pw,p)=>bisect(t=>psat(t,p)-pw,-100,200);
// Il bulbo umido sta sotto l'ebollizione alla pressione p: oltre, la tensione di vapore supera p e l'equazione non ha senso.
const boiling=p=>bisect(t=>psat(t,p)-p,-100,250);
const wetbulb=(t,W,p)=>{const b=boiling(p);return bisect(tw=>Wwb(t,tw,p)-W,-100,t<b?t:b-1e-6);};
// Umidità relativa dalla sola coppia t, rugiada: vale anche con rugiada oltre l'ebollizione atmosferica (camere in pressione).
const relHum=(t,td,p=101.325)=>100*psat(td,p)/psat(t,p);
const altitude=z=>101.325*(1-2.25577e-5*z)**5.2559;
// Stato completo da t e una seconda grandezza: rh (%), tw, td (°C), W (kg/kg), h (kJ/kg).
function state(p,t,kind,v){
 const ps=psat(t,p),Wsat=ps<p?Wfrom(ps,p):Infinity;let W;
 if(kind==='rh')W=Wfrom(v/100*ps,p);
 else if(kind==='tw')W=Wwb(t,v,p);
 else if(kind==='td')W=Wfrom(psat(v,p),p);
 else if(kind==='W')W=v;
 else if(kind==='h')W=(v-1.006*t)/(2501+1.86*t);
 const out={p,t,W,Wsat,ps};
 if(!(W>=-1e-12)){out.err='neg';return out;}
 W=Math.max(W,0);out.W=W;
 if(W>Wsat*(1+1e-6)){out.err='sat';return out;}
 const pw=pwFrom(W,p),v_=volume(t,W,p);
 Object.assign(out,{pw,rh:100*pw/ps,mu:W/Wsat,h:enthalpy(t,W),v:v_,rho:(1+W)/v_,td:pw>0?dew(pw,p):-Infinity,tw:wetbulb(t,W,p)});
 return out;
}
const api={boiling,relHum,pws,psat,fe,Wfrom,pwFrom,enthalpy,volume,Wwb,dew,wetbulb,altitude,state};
if(typeof module!=='undefined')module.exports=api;else window.aiutoPsy=api;
})();
