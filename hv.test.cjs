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
// Combustione del metano: aria 2/0,20946 = 9,548 Nm³/Nm³; fumi secchi 8,548.
const c=H.combustion(H.atoms('CH4'),{excess:0});near(c.air,9.5484,1e-4);near(c.dry,8.5484,1e-4);near(c.wet,10.5484,1e-4);near(c.flue.O2,0,1);
const c3=H.combustion(H.atoms('CH4'),{o2:3});near(100*c3.flue.O2/c3.dry,3,1e-9);near(c3.dry,c.dryAt(3),1e-9);
// EPA Method 19: Fd ≈ 8710 dscf/MMBtu (HHV) per il gas naturale; metano puro un po' meno.
const fd=c.dry*22.414/890.58*35.3147*293.15/273.15*1055.056;assert.ok(fd>8450&&fd<8710,fd);
// 100 mg/Nm³ a 3% O2 nel metano ≈ 27,9 g/GJ (PCI).
near(100*c.dryAt(3)*22.414/H.lower(ch4,25),27.87,2e-3);
near(H.o2correct(50,6,3),60,1e-12);near(H.NO2/22.414,2.0525,1e-4);
// Acqua nel combustibile: nessun ossigeno richiesto, solo vapore nei fumi.
const s=H.solidAtoms({C:85,H:15,O:0,N:0,S:0,A:0,W:0}),s2=H.solidAtoms({C:68,H:12,O:0,N:0,S:0,A:0,W:20});near(H.combustion(s2.a,{excess:0}).need,.8*H.combustion(s.a,{excess:0}).need,1e-9);
const g=H.gasAtoms([{f:ch4},{f:H.find('NH3')},{f:H.find('N2')}],[.9,.05,.05]);near(g.fuelN,.05,1e-12);near(g.a.N,.15,1e-12);
// Gas della centrale San Giorgio Mare (dati MASE): PCS 37,822 MJ/Sm³, Wobbe 50,325, densità relativa 0,5648.
{const comp=[['CH4',98.52],['C2H6',.4],['C3H8',.2],['i-C4',.06],['n-C4',.03],['i-C5',.02],['n-C5',.01],['CO2',.21],['N2',.56]],rows=comp.map(([n,x])=>({f:H.find(n),x}));
 const m=H.mixture(rows,'mol',15),{Z}=H.z15(rows,m.mol),pcs=m.hhv/H.V.standard/1000/Z,d=m.rel*H.ZAIR15/Z;
 near(pcs,37.822,4e-4);near(d,.5648,4e-4);near(pcs/Math.sqrt(d),50.325,4e-4);}
{const rows=[['CH4',98.52],['C2H6',.4],['C3H8',.2],['i-C4',.06],['n-C4',.03],['i-C5',.02],['n-C5',.01],['CO2',.21],['N2',.56]].map(([n,x])=>({f:H.find(n),x}));
 const w=H.wobbe(rows,'mol',15,15);near(w.ws,50.325,4e-4);near(w.hs,37.822,4e-4);
 // Metano puro, ISO 6976:2016: PCS reale 25/0 = 39,840 MJ/m³ (890,58/22,414/0,99762), Wobbe 53,45 circa.
 const c=H.wobbe([{f:H.find('CH4'),x:100}],'mol',25,0);near(c.Z,1-.04886**2,1e-12);near(c.hs,890.58/(H.V.normal*1000)/c.Z,1e-12);assert.ok(c.ws>53.2&&c.ws<53.6,c.ws);}
// Bukacek: 1000 psia e 100 °F → circa 60 lb/MMscf (diagramma di McKetta e Wehe).
near(H.waterContent(37.7778,68.94757293)/H.MG_PER_LBMM,60.4,0.01);near(H.waterDew(H.waterContent(10,50),50),10,1e-6);
console.log('Test potere calorifico superati.');
