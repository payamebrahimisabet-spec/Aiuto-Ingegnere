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
// Pesi atomici standard IUPAC (valori abbreviati), g/mol.
const ATOMS={H:1.008,He:4.002602,Li:6.94,Be:9.012183,B:10.81,C:12.011,N:14.007,O:15.999,F:18.998403,Ne:20.1797,Na:22.989769,Mg:24.305,Al:26.981538,Si:28.085,P:30.973762,S:32.06,Cl:35.45,Ar:39.95,K:39.0983,Ca:40.078,Sc:44.955907,Ti:47.867,V:50.9415,Cr:51.9961,Mn:54.938043,Fe:55.845,Co:58.933194,Ni:58.6934,Cu:63.546,Zn:65.38,Ga:69.723,Ge:72.63,As:74.921595,Se:78.971,Br:79.904,Kr:83.798,Rb:85.4678,Sr:87.62,Y:88.905838,Zr:91.224,Nb:92.90637,Mo:95.95,Ru:101.07,Rh:102.90549,Pd:106.42,Ag:107.8682,Cd:112.414,In:114.818,Sn:118.71,Sb:121.76,Te:127.6,I:126.90447,Xe:131.293,Cs:132.905452,Ba:137.327,La:138.90547,Ce:140.116,Pr:140.90766,Nd:144.242,Sm:150.36,Eu:151.964,Gd:157.25,Tb:158.925354,Dy:162.5,Ho:164.930329,Er:167.259,Tm:168.934219,Yb:173.045,Lu:174.9668,Hf:178.486,Ta:180.94788,W:183.84,Re:186.207,Os:190.23,Ir:192.217,Pt:195.084,Au:196.96657,Hg:200.592,Tl:204.38,Pb:207.2,Bi:208.9804,Th:232.0377,Pa:231.03588,U:238.02891};
const fold=s=>s.trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[’']/g,' ').replace(/\s+/g,' ');
const NAMES={'acqua':'H2O','vapore':'H2O','ammoniaca':'NH3','urea':'CO(NH2)2','biureto':'NH(CONH2)2','carbammato':'NH2COONH4','carbammato di ammonio':'NH2COONH4','carbammato d ammonio':'NH2COONH4','anidride carbonica':'CO2','biossido di carbonio':'CO2','monossido di carbonio':'CO','ossido di carbonio':'CO','azoto':'N2','ossigeno':'O2','idrogeno':'H2','argon':'Ar','elio':'He','metano':'CH4','etano':'C2H6','propano':'C3H8','butano':'C4H10','n-butano':'C4H10','isobutano':'C4H10','pentano':'C5H12','n-pentano':'C5H12','isopentano':'C5H12','esano':'C6H14','n-esano':'C6H14','etilene':'C2H4','propilene':'C3H6','acetilene':'C2H2','benzene':'C6H6','toluene':'C7H8','metanolo':'CH3OH','etanolo':'C2H5OH','formaldeide':'CH2O','glicole etilenico':'C2H6O2','mea':'C2H7NO','mdea':'C5H13NO2','idrogeno solforato':'H2S','acido solfidrico':'H2S','anidride solforosa':'SO2','biossido di zolfo':'SO2','acido solforico':'H2SO4','acido nitrico':'HNO3','acido cloridrico':'HCl','cloro':'Cl2','soda':'NaOH','soda caustica':'NaOH','idrossido di sodio':'NaOH','cloruro di sodio':'NaCl','nitrato di ammonio':'NH4NO3','nitrato d ammonio':'NH4NO3','solfato di ammonio':'(NH4)2SO4','solfato d ammonio':'(NH4)2SO4'};
const COMMON=new Map([...new Set([...Object.values(NAMES),'NO','NO2','N2O','SO3','COS','CS2','HCN','HF','KOH','Na2CO3','CaCO3','CaO','NH4OH','NH4HCO3','H2O2','C2H5OH','SO2','O3'])].map(f=>[f.toLowerCase(),f]));
const AIR=28.9655;
// Massa molare da una formula: parentesi, idrati con · o *, pedici Unicode. Null se non è una formula valida.
function formulaMass(text){
 const s=text.trim().replace(/[₀-₉]/g,c=>'₀₁₂₃₄₅₆₇₈₉'.indexOf(c)).replace(/\s+/g,'');
 if(!s)return null;let i=0;
 const num=()=>{const m=/^\d+/.exec(s.slice(i));if(!m)return 1;i+=m[0].length;return Number(m[0]);};
 function part(end){
  let sum=0,any=false;
  while(i<s.length&&!'·*.'.includes(s[i])){
   const c=s[i];
   if('([{'.includes(c)){i++;const x=part(')]}'['([{'.indexOf(c)]);if(x===null)return null;const n=num();if(!n)return null;sum+=x*n;any=true;}
   else if(')]}'.includes(c)){if(c!==end||!any)return null;i++;return sum;}
   else{const m=/^[A-Z][a-z]?/.exec(s.slice(i));if(!m)return null;let e=m[0];if(!(e in ATOMS)&&e.length===2)return null;if(!(e in ATOMS))return null;i+=e.length;const n=num();if(!n)return null;sum+=ATOMS[e]*n;any=true;}
  }
  return end||!any?null:sum;
 }
 let total=0;
 for(;;){const k=num();if(!k)return null;const x=part('');if(x===null)return null;total+=k*x;if(i>=s.length)return total;i++;}
}
// Riconosce nome o formula. Es.: "Co2" è quasi certamente CO₂, non due atomi di cobalto.
function identify(text){
 const t=text.trim();if(!t)return null;
 const f=fold(t);
 if(f==='aria'||f==='aria secca')return {formula:null,name:'Aria secca',M:AIR};
 if(Object.hasOwn(NAMES,f))return {formula:NAMES[f],M:formulaMass(NAMES[f])};
 const plain=t.replace(/[₀-₉]/g,c=>'₀₁₂₃₄₅₆₇₈₉'.indexOf(c)).replace(/\s+/g,''),M=formulaMass(plain),known=COMMON.get(plain.toLowerCase());
 if(known&&known!==plain&&!(plain in ATOMS))return {formula:known,M:formulaMass(known),changed:true};
 if(M===null)return null;
 return {formula:plain,M,twin:known&&known!==plain?known:undefined};
}
// rows: [{M, x}], basis 'mol' o 'mass'. Frazioni normalizzate e massa molare media.
function composition(rows,basis){
 const n=rows.map(r=>basis==='mol'?r.x:r.x/r.M),m=rows.map(r=>basis==='mol'?r.x*r.M:r.x),N=n.reduce((a,b)=>a+b,0),W=m.reduce((a,b)=>a+b,0);
 return {mol:n.map(x=>x/N),mass:m.map(x=>x/W),M:W/N};
}
// Interpolazione tra due punti; lx, ly = scala logaritmica.
function interpolate(x1,y1,x2,y2,x,lx=false,ly=false){
 const X=lx?Math.log:v=>v,t=(X(x)-X(x1))/(X(x2)-X(x1));
 return ly?Math.exp(Math.log(y1)+t*(Math.log(y2)-Math.log(y1))):y1+t*(y2-y1);
}
function bilinear(x1,x2,y1,y2,f11,f12,f21,f22,x,y){ // fij = f(xi, yj)
 const a=interpolate(x1,f11,x2,f21,x),b=interpolate(x1,f12,x2,f22,x);
 return {a,b,f:interpolate(y1,a,y2,b,y)};
}
const api={ATOMS,formulaMass,identify,composition,interpolate,bilinear,R,MOL,TEMP,LBMOL,GASES,REF,ROUGH,LAMINAR,TURBULENT,gasConstant,pengRobinson,density,colebrook,friction,regime,zone,pipe};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.aiutoCalc=api;
})(globalThis);
