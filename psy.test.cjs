const assert=require('node:assert/strict'),A=require('./psy.js');
const near=(a,b,t)=>assert.ok(Math.abs(a-b)<=t,`${a} ≠ ${b}`);
// IAPWS: 20 °C 2,3392 kPa; punto triplo 0,611657; 100 °C 101,418; ghiaccio a −20 °C 0,10324.
near(A.pws(20),2.3392,1e-4);near(A.pws(0.01),.611657,1e-5);near(A.pws(-20),.10324,2e-5);near(A.pws(100),101.418,0.005);
// Valori di riferimento CoolProp (HAPropsSI) a 101,325 kPa.
let s=A.state(101.325,25,'rh',50);near(s.W*1000,9.9257,0.01);near(s.tw,17.883,0.02);near(s.td,13.867,0.02);near(s.h,50.42,0.1);near(s.v,.85779,5e-4);
s=A.state(101.325,-10,'rh',60);near(s.W*1000,.9627,0.002);near(s.td,-15.631,0.02);
// Coerenza tra gli ingressi.
const b=A.state(101.325,30,'rh',40);for(const [k,v] of [['tw',b.tw],['td',b.td],['W',b.W],['h',b.h]]){const c=A.state(101.325,30,k,v);near(c.rh,40,1e-4);}
assert.equal(A.state(101.325,20,'W',.02).err,'sat');near(A.altitude(1000),89.875,0.01);
console.log('Test aria umida superati.');
