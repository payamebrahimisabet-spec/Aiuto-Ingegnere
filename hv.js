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
const api={FUELS,INERT,VAP,AIR,find,lower,mixture,channiwala,gap,V,WATER,HW};
if(node)module.exports=api;else root.aiutoHV=api;
})(globalThis);
