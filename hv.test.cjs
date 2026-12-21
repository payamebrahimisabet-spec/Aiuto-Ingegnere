const assert=require('node:assert/strict');
const H=require('./hv.js'),K=require('./calc.js');
const near=(a,b,t=1e-4)=>assert.ok(Math.abs(a-b)<=t*Math.abs(b),`${a} != ${b}`);
const ch4=H.find('CH4');assert.equal(ch4.h[25],890.58);near(H.lower(ch4,25),802.55);near(H.lower(ch4,15),802.65);
// Metano puro: 50,03 e 55,51 MJ/kg; 35,81 e 39,73 MJ/Nm³ (gas ideale, 25 °C); idrogeno 119,95 e 141,79 MJ/kg.
const m=H.mixture([{f:ch4,x:100}],'mol',25);near(m.lhv/m.M,50.026);near(m.hhv/m.M,55.513);near(m.lhv/H.V.normal/1000,35.806,2e-4);near(m.hhv/H.V.normal/1000,39.733,2e-4);
const h=H.mixture([{f:H.find('idrogeno'),x:1}],'mol',25);near(h.lhv/h.M,119.95,3e-4);near(h.hhv/h.M,141.79,3e-4);
near(H.lower(H.find('NH3'),25)/17.031,18.60,1e-3);near(H.lower(H.find('CO'),25),282.98);
// Base massa e base molare coerenti; inerti nulli.
const r=[{f:ch4,x:90},{f:H.find('C2H6'),x:6},{f:H.find('n2'),x:4}],a=H.mixture(r,'mol',15),b=H.mixture(r.map((q,i)=>({...q,x:a.mass[i]})),'mass',15);
near(a.hhv,b.hhv,1e-12);near(a.hhv,.9*891.51+.06*1562.14,1e-12);near(a.lhv,a.hhv-(.9*2+.06*3)*44.431,1e-12);
assert.equal(H.find('Co2').name,'Anidride carbonica');assert.equal(H.find('i-C4').name,'Isobutano');assert.equal(H.find('C4H10').name,'n-Butano');assert.equal(H.find('C6+').name,'n-Esano');assert.equal(H.find('urea'),null);assert.equal(H.find('Metano').M,ch4.M);
assert.equal(H.lower(H.find('H2O'),25),0);
for(const [n,f] of H.FUELS){assert.equal(H.find(n).name,n);assert.ok(Math.abs(H.find(n).h[15]/H.find(n).h[25]-1)<.003,n);}
// Correlazione elementare su sostanze note: errore entro 3%.
const el=(C,Hy,O=0)=>H.channiwala({C,H:Hy,O,N:0,S:0,A:0});
near(el(84.12,15.88),47.89,.02);near(el(92.26,7.74),41.83,.02);
near(H.gap(13,0),2.838,1e-3);near(H.gap(0,100),2.4431,1e-3);
console.log('Test potere calorifico superati.');
