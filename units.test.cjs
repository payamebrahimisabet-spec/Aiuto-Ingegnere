const assert=require('node:assert/strict');
const U=require('./units.js');
const near=(a,b,t=1e-6)=>assert.ok(Math.abs(a-b)<=t*Math.max(Math.abs(b),1e-300),`${a} != ${b}`);
const cv=U.convert;
assert.equal(Object.keys(U.categories).length,44);
for(const [c,[,units,a,b]] of Object.entries(U.categories)){
 assert.equal(new Set(units.map(u=>u[0])).size,units.length,c);
 assert.ok(units.some(u=>u[0]===a)&&units.some(u=>u[0]===b),c);
 for(const [n] of units)for(const [m] of units)near(cv(c,m,n,cv(c,n,m,37.5)),37.5,1e-9);
}
for(const [c,a,b,x,y] of [['power','kcal/h','MW',1,1.163e-6],['power','hp (britannico)','kW',1,.745699872],['power','CV (hp metrico)','kW',1,.73549875],['power','TR (ton refrigerazione)','kW',1,3.51685284],
 ['pressure','barg','psig',10,145.037738],['pressure','barg','bara',0,1.01325],['pressure','psia','kPa',14.6959488,101.325],['pressure','atm','mH₂O',1,10.3322745],['pressure','atm','inHg',1,29.9212556],
 ['temperature','°C','°F',100,212],['temperature','°F','K',32,273.15],['temperature','°C','°R',0,491.67],['tempdiff','°C','°F',10,18],['temperature','°Ré','°C',80,100],
 ['enthalpy','kcal/kg','Btu/lb',1,1.8],['heatcapacity','kcal/(kg·°C)','Btu/(lb·°F)',1,1],['htc','Btu/(h·ft²·°F)','W/(m²·K)',1,5.67826334],['fouling','h·ft²·°F/Btu','m²·K/W',.001,1.76110184e-4],
 ['conductivity','Btu/(h·ft·°F)','W/(m·K)',1,1.73073467],['density','kg/m³','lb/ft³',1000,62.4279606],['density','kg/m³','m³/kg',800,.00125],['density','°API (60 °F)','kg/m³',10,999.016],
 ['fuel','L/100 km','mpg US',10,23.5214583],['volflow','m³/h','gpm US',1,4.40286754],['volume','bbl (petrolio)','L',1,158.987295],['viscdyn','cP','lb/(ft·h)',1,2.41908831],
 ['explinear','µm/(m·°C)','µin/(in·°F)',18,10],['angularvel','giri/min (rpm)','rad/s',3000,314.159265],['torque','lbf·ft','N·m',1,1.35581795],['inertia','slug·ft²','kg·m²',1,1.35581795],['volflux','gpm US/ft²','m³/(m²·h)',1,2.44475],['prefix','M (mega)','k (kilo)',1,1000]])near(cv(c,a,b,x),y,1e-7);
U.setPatm(90000);near(cv('pressure','barg','bara',1),1.9);U.setPatm(U.PATM);
// Unità con il kJ/h, usate dai simulatori di processo: valori attesi scritti a mano e coerenza tra grandezze.
{const U=require('./units.js'),q=(c,u)=>U.toSI(c,u,1),eq=(a,b)=>{if(!(Math.abs(a/b-1)<1e-12))throw new Error(`${a} ≠ ${b}`);};
eq(q('htc','kJ/(h·m²·°C)'),1/3.6);eq(q('heatflux','kJ/(h·m²)'),1/3.6);eq(q('conductivity','kJ/(h·m·°C)'),1/3.6);eq(q('fouling','m²·h·°C/kJ'),3.6);eq(q('power','Mcal/h'),1163);
eq(q('htc','kJ/(h·m²·°C)')*q('fouling','m²·h·°C/kJ'),1);eq(U.convert('htc','kcal/(h·m²·°C)','kJ/(h·m²·°C)',1),4.1868);eq(U.convert('power','Gcal/h','Mcal/h',1),1000);}
console.log('Test unità superati.');
