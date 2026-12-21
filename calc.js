/* Modulo 05: costante dei gas, densità e portate, viscosità, Reynolds e fattore di attrito. Unità SI. */
(function(root){
'use strict';
const R=8.31446261815324; // J/(mol·K), esatta (CODATA 2018)
const LBMOL=453.59237;
const MOL={kmol:1000,mol:1,lbmol:LBMOL}, TEMP={K:1,'°R':5/9};
// R nelle unità scelte. work = unità di energia (o di p·V) espressa in J.
const gasConstant=(work,mole,temp)=>R*MOL[mole]*TEMP[temp]/work;
// nome, massa molare g/mol, Tc K, Pc MPa, fattore acentrico
const GASES=[
 ['Aria (secca)',28.9655,132.531,3.7860,0.0335],
 ['Ammoniaca NH₃',17.0305,405.560,11.3634,0.2557],
 ['Anidride carbonica CO₂',44.0098,304.128,7.3773,0.2239],
 ['Anidride solforosa SO₂',64.0638,430.640,7.8866,0.2561],
 ['Argon',39.9480,150.687,4.8630,-0.0022],
 ['Azoto N₂',28.0135,126.192,3.3958,0.0372],
 ['Elio',4.0026,5.195,0.2283,-0.3835],
 ['Etano C₂H₆',30.0690,305.322,4.8722,0.0990],
 ['Etilene C₂H₄',28.0532,282.350,5.0418,0.0866],
 ['Idrogeno H₂',2.0159,33.144,1.2964,-0.2190],
 ['Idrogeno solforato H₂S',34.0809,373.101,8.9989,0.1005],
 ['Metano CH₄',16.0428,190.564,4.5992,0.0114],
 ['Monossido di carbonio CO',28.0101,132.860,3.4982,0.0497],
 ['n-Butano C₄H₁₀',58.1222,425.125,3.7960,0.2008],
 ['Ossigeno O₂',31.9988,154.599,5.0464,0.0222],
 ['Propano C₃H₈',44.0956,369.890,4.2512,0.1521],
 ['Propilene C₃H₆',42.0797,364.211,4.5550,0.1460],
 ['Vapore d’acqua H₂O',18.0153,647.096,22.0640,0.3443]
];
const REF={normal:{T:273.15,p:101325},standard:{T:288.15,p:101325},standardUS:{T:(60+459.67)*5/9,p:101325}};
// Peng-Robinson (1976, con la correlazione 1978 per ω > 0,49).
function pengRobinson(T,p,Tc,pc,w){
 const k=w<=.49?.37464+1.54226*w-.26992*w*w:.379642+1.48503*w-.164423*w*w+.016666*w**3;
 const al=(1+k*(1-Math.sqrt(T/Tc)))**2,A=.45723553*al*(p/pc)/(T/Tc)**2,B=.07779607*(p/pc)/(T/Tc);
 const c2=B-1,c1=A-3*B*B-2*B,c0=-(A*B-B*B-B**3);
 const Q=(c2*c2-3*c1)/9,S=(2*c2**3-9*c2*c1+27*c0)/54;let z;
 if(S*S<Q**3){const t=Math.acos(S/Math.sqrt(Q**3));z=[0,1,2].map(i=>-2*Math.sqrt(Q)*Math.cos((t+2*Math.PI*(i-1))/3)-c2/3);}
 else{const u=-Math.sign(S||1)*Math.cbrt(Math.abs(S)+Math.sqrt(S*S-Q**3));z=[u+(u?Q/u:0)-c2/3];}
 z=z.filter(x=>x>B).sort((a,b)=>a-b);
 const s2=Math.SQRT2,phi=x=>x-1-Math.log(x-B)-A/(2*s2*B)*Math.log((x+(1+s2)*B)/(x+(1-s2)*B));
 const gas=z[z.length-1],liq=z[0];
 // Liquido se la radice bassa è più stabile, oppure se sotto Tc esiste solo una radice densa.
 const liquid=T<Tc&&(z.length>1?phi(liq)<phi(gas):gas<.3074*(p/pc)/(T/Tc)*1.0001);
 return {z:gas,liquid};
}
const density=(T,p,M,z=1)=>p*M/1000/(z*R*T); // M in g/mol
// Fattore di attrito di Darcy. Colebrook-White risolto per iterazione su 1/√f.
function colebrook(Re,rel){
 let x=-1.8*Math.log10((rel/3.7)**1.11+6.9/Re);
 for(let i=0;i<50;i++){const a=rel/3.7,b=2.51/Re,n=x-(x+2*Math.log10(a+b*x))/(1+2*b/Math.LN10/(a+b*x));if(Math.abs(n-x)<1e-13)break;x=n;}
 return 1/x**2;
}
const LAMINAR=2300,TURBULENT=4000;
function regime(Re){return Re<LAMINAR?'laminar':Re<=TURBULENT?'transition':'turbulent';}
const friction=(Re,rel)=>regime(Re)==='laminar'?64/Re:colebrook(Re,rel);
// Zona del diagramma: liscio o pienamente rugoso se f dista meno del 2% dal rispettivo limite.
function zone(Re,rel){const f=colebrook(Re,rel);return f<1.02*colebrook(Re,0)?'smooth':f<1.02*colebrook(1e16,rel)?'rough':'mixed';}
function pipe({rho,mu,D,v,eps=0}){
 const Re=rho*v*D/mu,rel=eps/D,f=friction(Re,rel);
 return {Re,rel,f,regime:regime(Re),zone:regime(Re)==='turbulent'?zone(Re,rel):null,gradient:f*rho*v*v/2/D,area:Math.PI*D*D/4,v};
}
const ROUGH=[['Acciaio commerciale nuovo',.045],['Acciaio inox',.015],['Acciaio zincato',.15],['Acciaio arrugginito',.5],['Ghisa',.26],['Plastica (PVC, PE), vetro, rame',.0015],['Vetroresina (GRP)',.005],['Calcestruzzo liscio',.3],['Tubo liscio ideale',0]];
const api={R,MOL,TEMP,LBMOL,GASES,REF,ROUGH,LAMINAR,TURBULENT,gasConstant,pengRobinson,density,colebrook,friction,regime,zone,pipe};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.aiutoCalc=api;
})(globalThis);
