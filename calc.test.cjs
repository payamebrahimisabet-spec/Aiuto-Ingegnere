const assert=require('node:assert/strict');
const C=require('./calc.js'),U=require('./units.js');
const near=(a,b,t=1e-6)=>assert.ok(Math.abs(a-b)<=t*Math.abs(b),`${a} != ${b}`);
const pv=(p,v)=>U.toSI('pressure',p,1)*U.toSI('volume',v,1), en=e=>U.toSI('energy',e,1);
near(C.gasConstant(pv('bara','m³'),'kmol','K'),.0831446262);near(C.gasConstant(pv('atm','L'),'mol','K'),.0820573661);near(C.gasConstant(pv('psia','ft³'),'lbmol','°R'),10.7315773);
near(C.gasConstant(en('kJ'),'kmol','K'),8.31446262);near(C.gasConstant(en('cal'),'mol','K'),1.98587527);near(C.gasConstant(en('Btu'),'lbmol','°R'),1.98587527);near(C.gasConstant(en('ft·lbf'),'lbmol','°R'),1545.3471);
// Volume molare: 22,414 m³/kmol normale; 23,645 a 15 °C; 379,48 ft³/lbmol a 60 °F.
near(C.R*C.REF.normal.T/C.REF.normal.p*1000,22.4139695);near(C.R*C.REF.standard.T/C.REF.standard.p*1000,23.6448305,1e-6);near(C.R*C.REF.standardUS.T/C.REF.standardUS.p*C.LBMOL/.3048**3,379.482,1e-5);
near(C.density(273.15,101325,28.9655),1.29229,1e-4);
// Peng-Robinson: punto critico Zc = 0,3074; gas rarefatto Z → 1.
const crit=C.pengRobinson(300,5e6,300,5e6,.2).z;assert.ok(Math.abs(crit-.3074)<2e-3,crit);near(C.pengRobinson(300,1,190.56,4.6e6,.011).z,1);
assert.equal(C.pengRobinson(293,3e6,369.9,4.25e6,.152).liquid,true);assert.equal(C.pengRobinson(293,5e5,369.9,4.25e6,.152).liquid,false);
// Attrito: residuo di Colebrook, laminare, valori noti.
for(const Re of [4e3,1e5,1e8])for(const e of [0,1e-5,1e-3,.05]){const f=C.colebrook(Re,e);assert.ok(Math.abs(1/Math.sqrt(f)+2*Math.log10(e/3.7+2.51/Re/Math.sqrt(f)))<1e-9);}
near(C.colebrook(1e5,0),.0179903,1e-4);near(C.friction(1000,.01),.064);
assert.deepEqual([1000,2300,4000,4001].map(C.regime),['laminar','transition','transition','turbulent']);
const w=C.pipe({rho:998.2,mu:1.002e-3,D:.1,v:1,eps:4.5e-5});near(w.Re,99620.76,1e-6);assert.equal(w.regime,'turbulent');near(w.gradient,w.f*998.2/2/.1);
assert.equal(C.zone(1e5,4.5e-4),'mixed');assert.equal(C.zone(1e8,.01),'rough');assert.equal(C.zone(5e3,1e-6),'smooth');
// Masse molari, riconoscimento e composizione.
for(const [f,m] of [['H2O',18.015],['NH3',17.031],['CO(NH2)2',60.056],['NH2COONH4',78.071],['(NH4)2SO4',132.134],['CuSO4·5H2O',249.68],['CuSO4*5H2O',249.68],['CO₂',44.009],['Ca3(PO4)2',310.174],['[Co(NH3)6]Cl3',267.469]])near(C.formulaMass(f),m,2e-5);
for(const f of ['','h2o','H2O)','(H2O','()','Xx2','H0','2','CO2·','urea'])assert.equal(C.formulaMass(f),null,f);
assert.equal(C.identify('Co2').formula,'CO2');assert.equal(C.identify('Nh3').formula,'NH3');assert.equal(C.identify('Co').formula,'Co');assert.equal(C.identify('Co').twin,'CO');assert.equal(C.identify('CO').twin,undefined);
assert.equal(C.identify('Anidride  carbonica').formula,'CO2');assert.equal(C.identify('carbammato d’ammonio').formula,'NH2COONH4');assert.equal(C.identify('olio'),null);near(C.identify('aria').M,28.9655);
const mx=[{M:28,x:79},{M:32,x:21}],p1=C.composition(mx,'mol');near(p1.M,28.84);near(p1.mass[1],.21*32/28.84);
const p2=C.composition(mx.map((r,i)=>({M:r.M,x:p1.mass[i]})),'mass');near(p2.mol[0],.79);near(p2.M,28.84);
near(C.interpolate(10,100,20,200,13),130);near(C.interpolate(0,1,2,100,1,false,true),10);near(C.interpolate(1,1,100,1e4,10,true,true),100);near(C.interpolate(100,10,200,20,130),13);
near(C.bilinear(0,10,0,10,0,10,20,30,5,5).f,15);near(C.bilinear(1,2,1,2,1,2,2,4,1.5,1.5).f,2.25);
console.log('Test calcoli superati.');
