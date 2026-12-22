// CO₂: Span e Wagner 1996, valori di verifica dell'articolo e di CoolProp (stessa equazione).
const assert=require('node:assert/strict'),C=require('./co2.js');
const near=(a,b,r)=>assert.ok(Math.abs(a-b)<=r*Math.abs(b),`${a} ≠ ${b}`);
// Punto triplo 0,51795 MPa a 216,592 K; punto critico 7,3773 MPa a 304,1282 K.
near(C.psat(216.592),.51795,2e-4);near(C.psat(304.1),7.372494,1e-6);near(C.tsat(1),233.0282,1e-6);
// Saturazione a 0 °C (riferimento IIR): p 3,4851 MPa, ρ' 927,43, ρ'' 97,647 kg/m³, h' 200, h'' 430,89 kJ/kg.
const s=C.saturation({T:273.15});near(s.p,3.48514,1e-5);near(s.f.rho,927.432,1e-5);near(s.g.rho,97.6473,1e-5);near(s.f.h,200,1e-9);near(s.g.h,430.893,1e-5);near(s.f.s,1,1e-9);
// Monofase (CoolProp): 323,15 K e 10 MPa; 300 K e 0,1 MPa; 1000 K e 100 MPa.
let o=C.single(323.15,10);near(o.rho,384.3272,1e-5);near(o.cp,5.80771,1e-4);near(o.mu,2.779092e-5,1e-5);near(o.k,.0539801,1e-5);
o=C.single(300,.1);near(o.rho,1.773026,1e-6);near(o.mu,1.500307e-5,1e-5);near(o.k,.01677368,1e-5);
// Vicino al critico: 305 K e 7,5 MPa, cp ≈ 67,57 kJ/(kg·K) (CoolProp).
near(C.single(305,7.5).cp,67.5713,1e-5);
// Solido: a 250 K sopra la linea di fusione; sotto il punto triplo il fluido non è accettato.
assert.throws(()=>C.single(250,300));assert.throws(()=>C.single(200,.1));near(C.pmelt(250),182.1,2e-3);near(C.psub(194.69),.101325,3e-3);
near(C.tension(273.15),.004483,1e-3);
console.log('Test CO₂ superati.');
