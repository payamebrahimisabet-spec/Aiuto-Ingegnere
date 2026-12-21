/* Modulo 06: potere calorifico. Gas ideale, valori molari superiori ISO 6976:2016 a 25 °C;
   a 15 °C valori ISO dove disponibili, altrimenti riportati da 25 °C con i calori specifici (scarto dai valori ISO noti: nullo al centesimo). */
(function(root){
'use strict';
const node=typeof module!=='undefined'&&module.exports,K=node?require('./calc.js'):root.aiutoCalc;
// nome, formula, HHV 25 °C e 15 °C in kJ/mol, mol di H2O per mol, nomi accettati
const FUELS=[
 ["Metano", "CH4", 890.58, 891.51, 2, "metano|methane"],
 ["Etano", "C2H6", 1560.69, 1562.14, 3, "etano|ethane"],
 ["Propano", "C3H8", 2219.17, 2221.1, 4, "propano|propane"],
 ["n-Butano", "C4H10", 2877.4, 2879.77, 5, "butano|n-butano|n-c4|nc4|n-c4h10|butane"],
 ["Isobutano", "C4H10", 2868.2, 2870.59, 5, "isobutano|i-butano|i-c4|ic4|i-c4h10|isobutane"],
 ["n-Pentano", "C5H12", 3535.77, 3538.61, 6, "pentano|n-pentano|n-c5|nc5|n-c5h12|pentane"],
 ["Isopentano", "C5H12", 3528.83, 3531.68, 6, "isopentano|i-pentano|i-c5|ic5|i-c5h12|isopentane"],
 ["n-Esano", "C6H14", 4194.95, 4198.25, 7, "esano|n-esano|c6|c6+|n-c6|nc6|hexane"],
 ["n-Eptano", "C7H16", 4853.43, 4857.19, 8, "eptano|n-eptano|c7|heptane"],
 ["n-Ottano", "C8H18", 5511.8, 5516.0, 9, "ottano|n-ottano|c8|octane"],
 ["Etilene", "C2H4", 1411.18, 1412.12, 2, "etilene|ethylene"],
 ["Propilene", "C3H6", 2058.02, 2059.43, 3, "propilene|propylene"],
 ["Acetilene", "C2H2", 1301.05, 1301.37, 1, "acetilene|acetylene"],
 ["Benzene", "C6H6", 3301.43, 3302.91, 3, "benzene"],
 ["Toluene", "C7H8", 3947.89, 3949.83, 4, "toluene"],
 ["Metanolo", "CH3OH", 764.09, 765.09, 2, "metanolo|ch4o|methanol"],
 ["Etanolo", "C2H5OH", 1410.0, 1411.48, 3, "etanolo|c2h6o|ethanol"],
 ["Idrogeno", "H2", 285.83, 286.15, 1, "idrogeno|hydrogen"],
 ["Monossido di carbonio", "CO", 282.98, 282.91, 0, "monossido di carbonio|ossido di carbonio|carbon monoxide"],
 ["Idrogeno solforato", "H2S", 562.01, 562.38, 1, "idrogeno solforato|acido solfidrico|hydrogen sulfide"],
 ["Ammoniaca", "NH3", 382.81, 383.51, 1.5, "ammoniaca|ammonia"],
 ["Acido cianidrico", "HCN", 671.5, 671.67, 0.5, "acido cianidrico"],
 ["Solfuro di carbonile", "COS", 548.23, 548.14, 0, "solfuro di carbonile"],
 ["Solfuro di carbonio", "CS2", 1104.06, 1103.89, 0, "solfuro di carbonio"]
];
const INERT=[['Azoto','N2'],['Anidride carbonica','CO2'],['Ossigeno','O2'],['Argon','Ar'],['Elio','He'],['Anidride solforosa','SO2']];
const VAP={25:44.013,15:44.431}; // entalpia di vaporizzazione dell'acqua, kJ/mol
const AIR=28.96546,MW=18.0153;
const fold=s=>s.trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[₀-₉]/g,c=>'₀₁₂₃₄₅₆₇₈₉'.indexOf(c)).replace(/[’']/g,' ').replace(/\s+/g,' ');
const item=(name,formula,h25=0,h15=0,w=0)=>({name,formula,M:K.formulaMass(formula),h:{25:h25,15:h15},w});
const MAP=new Map();
for(const [n,f,a,b,w,al] of FUELS){const x=item(n,f,a,b,w);for(const k of [f.toLowerCase(),...al.split('|')])if(!MAP.has(k))MAP.set(k,x);}
for(const [n,f] of INERT){const x=item(n,f);MAP.set(f.toLowerCase(),x);MAP.set(fold(n),x);}
MAP.set('biossido di carbonio',MAP.get('co2'));MAP.set('biossido di zolfo',MAP.get('so2'));
// Vapore d'acqua: per convenzione ISO 6976 ha HHV pari al calore di condensazione e LHV nullo.
{const x=item('Vapore d’acqua','H2O',VAP[25],VAP[15],1);for(const k of ['h2o','acqua','vapore','vapore d acqua'])MAP.set(k,x);}
{const x={name:'Aria',formula:null,M:AIR,h:{25:0,15:0},w:0};MAP.set('aria',x);MAP.set('aria secca',x);}
function find(text){
 const f=fold(text);if(!f)return null;
 if(MAP.has(f))return MAP.get(f);
 const c=K.identify(text);return c?.formula?MAP.get(c.formula.toLowerCase())||null:null;
}
const lower=(x,t)=>x.h[t]-x.w*VAP[t];
// Miscela: x frazioni molari. kJ/mol = MJ/kmol.
function mixture(rows,basis,t=25){
 const c=K.composition(rows.map(r=>({M:r.f.M,x:r.x})),basis);
 const hhv=c.mol.reduce((s,x,i)=>s+x*rows[i].f.h[t],0),lhv=c.mol.reduce((s,x,i)=>s+x*lower(rows[i].f,t),0);
 return {...c,hhv,lhv,rel:c.M/AIR};
}
// Combustibili liquidi e solidi, % in massa tal quale. MJ/kg.
const WATER=VAP[25]/MW, HW=MW/(2*1.008); // MJ per kg d'acqua; kg d'acqua per kg di idrogeno
const channiwala=e=>.3491*e.C+1.1783*e.H+.1005*e.S-.1034*e.O-.0151*e.N-.0211*e.A;
const gap=(H,W)=>WATER*(HW*H+W)/100; // HHV − LHV
const V={normal:K.R*273.15/101325,standard:K.R*288.15/101325,scf:K.R*(519.67*5/9)/101325}; // m³/mol
// Combustione completa con aria secca. Atomi in kmol per unità di combustibile (kmol o kg).
const AIRC={O2:.20946,N2:.7808,Ar:.00934,CO2:.0004};
const MM={CO2:44.009,H2O:18.015,SO2:64.064,N2:28.014,O2:31.998,Ar:39.948,He:4.0026};
const AIRM=Object.entries(AIRC).reduce((s,[k,x])=>s+x*MM[k],0);
function atoms(formula){
 if(!formula)return {O:2*(AIRC.O2+AIRC.CO2),N:2*AIRC.N2,Ar:AIRC.Ar,C:AIRC.CO2};
 const a={};for(const [,e,n] of formula.matchAll(/([A-Z][a-z]?)(\d*)/g))a[e]=(a[e]||0)+(Number(n)||1);return a;
}
// Gas: atomi per kmol di miscela e azoto legato (non N2) per il massimo teorico di NOx.
function gasAtoms(rows,mol){
 const a={},fuelN={v:0};
 rows.forEach((r,i)=>{const t=atoms(r.f.formula);for(const k in t)a[k]=(a[k]||0)+mol[i]*t[k];if(r.f.formula&&r.f.formula!=='N2')fuelN.v+=mol[i]*(t.N||0);});
 return {a,fuelN:fuelN.v};
}
// Liquidi e solidi: % in massa sul tal quale → kmol per kg. L'umidità diventa H2O nei fumi.
function solidAtoms(e){
 const w=e.W/MW;
 return {a:{C:e.C/12.011/100,H:e.H/1.008/100+2*w/100,O:e.O/15.999/100+w/100,N:e.N/14.007/100,S:e.S/32.06/100},fuelN:e.N/14.007/100};
}
// opt.excess in %, oppure opt.o2 = % O2 nei fumi secchi.
function combustion(a,opt){
 const C=a.C||0,H=a.H||0,O=a.O||0,N=a.N||0,S=a.S||0,Ar=a.Ar||0,He=a.He||0,need=C+H/4+S-O/2;
 if(!(need>1e-12))return null;
 const air=need/AIRC.O2,flue=l=>({CO2:C+l*air*AIRC.CO2,H2O:H/2,SO2:S,O2:(l-1)*need,N2:N/2+l*air*AIRC.N2,Ar:Ar+l*air*AIRC.Ar,He});
 const dry=f=>Object.entries(f).reduce((s,[k,x])=>k==='H2O'?s:s+x,0),D0=dry(flue(1));
 const lam=o2=>1+o2/100*D0/(air*(AIRC.O2-o2/100));
 const l=opt.o2!==undefined?lam(opt.o2):1+opt.excess/100,f=flue(l),wet=Object.values(f).reduce((s,x)=>s+x,0);
 return {lambda:l,need,air,airUsed:l*air,flue:f,wet,dry:dry(f),dryAt:o2=>D0*AIRC.O2/(AIRC.O2-o2/100),
  mass:Object.entries(f).reduce((s,[k,x])=>s+x*MM[k],0),co2:C*MM.CO2};
}
// Correzione all'O2 di riferimento come nella Direttiva 2010/75/UE, allegato VI.
const o2correct=(c,o2m,o2r)=>c*(21-o2r)/(21-o2m);
const NO2=46.0055;
// Fattori di somma a 15 °C (ISO 6976:2016, tabella 2): Z = 1 − (Σ xᵢ·sᵢ)². Aria: Z = 0,999585.
const S15={Metano:.04452,Etano:.0919,Propano:.1344,'n-Butano':.184,Isobutano:.1722,'n-Pentano':.2361,Isopentano:.2251,'n-Esano':.3001,'n-Eptano':.3668,'n-Ottano':.4346,
 Etilene:.08,Propilene:.1265,Acetilene:.0837,Benzene:.272,Toluene:.3421,Metanolo:.3578,Idrogeno:0,'Monossido di carbonio':.0224,'Idrogeno solforato':.1,Ammoniaca:.1095,
 'Acido cianidrico':.2966,'Solfuro di carbonile':.114,'Solfuro di carbonio':.1949,Azoto:.017,'Anidride carbonica':.0752,Ossigeno:.0283,Argon:.0283,Elio:.0002,
 'Anidride solforosa':.1449,'Vapore d’acqua':.2345,Aria:Math.sqrt(1-.999585)};
const ZAIR15=.999585;
// Stessi fattori a 0 °C, per i Nm³. Aria: Z = 0,999419.
const S0={Metano:.04886,Etano:.0997,Propano:.1465,'n-Butano':.2022,Isobutano:.1885,'n-Pentano':.2586,Isopentano:.2458,'n-Esano':.3319,'n-Eptano':.4076,'n-Ottano':.4845,
 Etilene:.0866,Propilene:.1378,Acetilene:.0949,Benzene:.3017,Toluene:.3886,Metanolo:.4764,Idrogeno:0,'Monossido di carbonio':.0265,'Idrogeno solforato':.1,Ammoniaca:.1225,
 'Acido cianidrico':.3362,'Solfuro di carbonile':.1225,'Solfuro di carbonio':.2145,Azoto:.0214,'Anidride carbonica':.0821,Ossigeno:.0316,Argon:.0316,Elio:.0006,
 'Anidride solforosa':.1549,'Vapore d’acqua':.2646,Aria:Math.sqrt(1-.999419)};
const ZAIR0=.999419;
function zmix(rows,mol,T){const S=T===0?S0:S15,tot=mol.reduce((a,b)=>a+b,0);let s=0;const missing=[];rows.forEach((r,i)=>{const f=S[r.f.name];if(f===undefined)missing.push(r.f.name);else s+=mol[i]/tot*f;});return {Z:1-s*s,missing};}
// Indice di Wobbe da gas reale (ISO 6976:2016): combustione a tc °C, volume a tv = 0 o 15 °C. MJ/m³.
function wobbe(rows,basis,tc,tv){
 const m=mixture(rows,basis,tc),{Z,missing}=zmix(rows,m.mol,tv),Vm=tv===0?V.normal:V.standard,za=tv===0?ZAIR0:ZAIR15;
 const hs=m.hhv/Vm/1000/Z,hi=m.lhv/Vm/1000/Z,d=m.rel*za/Z;
 return {Z,missing,d,dIdeal:m.rel,hsIdeal:m.hhv/Vm/1000,hs,hi,ws:hs/Math.sqrt(d),wi:hi/Math.sqrt(d)};
}
// Fattore di compressibilità a 15 °C e 1 atm; missing = componenti senza fattore tabulato.
function z15(rows,mol){const tot=mol.reduce((a,b)=>a+b,0);let s=0;const missing=[];rows.forEach((r,i)=>{const f=S15[r.f.name];if(f===undefined)missing.push(r.f.name);else s+=mol[i]/tot*f;});return {Z:1-s*s,missing};}
// Acqua nel gas naturale: correlazione di Bukacek (1955), W in lb/MMscf = 47484·pv/P + B, log B = −3083,87/(T + 459,6) + 6,69449; T in °F, P e pv in psia.
// pv: tensione di vapore dell'acqua liquida (IAPWS-IF97; sotto 0 °C acqua sottoraffreddata, Hyland e Wexler).
function pvWater(t){
 const T=t+273.15;
 if(T<273.16)return Math.exp(-5.8002206e3/T+1.3914993-4.8640239e-2*T+4.1764768e-5*T*T-1.4452093e-8*T**3+6.5459673*Math.log(T))/1000;
 const N=[1167.0521452767,-724213.16703206,-17.073846940092,12020.82470247,-3232555.0322333,14.91510861353,-4823.2657361591,405113.40542057,-.23855557567849,650.17534844798];
 const q=T+N[8]/(T-N[9]),a=q*q+N[0]*q+N[1],b=N[2]*q*q+N[3]*q+N[4],c=N[5]*q*q+N[6]*q+N[7];return 1000*(2*c/(-b+Math.sqrt(b*b-4*a*c)))**4;
}
// mg per Sm³ (15 °C, 1,01325 bar) di 1 lb/MMscf (60 °F, 14,696 psia).
const PSI=6.894757293;
const MG_PER_LBMM=453592.37/(28316.846592*288.15/288.7056);
function waterContent(t,pBar){const tF=t*1.8+32,P=pBar*100/PSI,pv=pvWater(t)/PSI,B=10**(-3083.87/(tF+459.6)+6.69449);return (47484*pv/P+B)*MG_PER_LBMM;}
function waterDew(w,pBar){let a=-60,b=150;if(waterContent(a,pBar)>w)return null;for(let i=0;i<80;i++){const m=(a+b)/2;if(waterContent(m,pBar)>w)b=m;else a=m;}return (a+b)/2;}
const api={pvWater,waterContent,waterDew,MG_PER_LBMM,AIRC,S15,ZAIR15,z15,S0,ZAIR0,zmix,wobbe,AIRM,MM,NO2,atoms,gasAtoms,solidAtoms,combustion,o2correct,FUELS,INERT,VAP,AIR,find,lower,mixture,channiwala,gap,V,WATER,HW};
if(node)module.exports=api;else root.aiutoHV=api;
})(globalThis);
