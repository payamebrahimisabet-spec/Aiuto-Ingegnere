const assert=require('node:assert/strict'),W=require('./iapws95.js'),I=require('./steam.js');
const near=(a,b,tol)=>assert.ok(Math.abs(a/b-1)<=tol,`${a} != ${b}`);
// Valori di verifica IAPWS R6-95, tabella 7: T, ρ, p, cv, s.
for(const [T,r,p,cv,s] of [[300,996.556,.0992418352,4.13018112,.393062643],[500,.435,.0999679423,1.50817541,7.94488271],[500,838.025,10.0003858,3.22106219,2.56690919],[500,1084.564,700.000405,3.07437693,2.03237509],[647,358,22.0384756,6.18315728,4.32092307],[900,.241,.100062559,1.75890657,9.16653194],[900,870.769,700.000006,2.6642235,4.17223802]]){const o=W.state(T,r);near(o.p,p,1e-6);near(o.cv,cv,2e-8);near(o.s,s,2e-8);}
// Tabella 8: saturazione.
for(const [T,p,l,v,hl,hv] of [[275,.000698451167,999.887406,.00550664919,7.75972202,2504.28995],[450,.932203564,890.341250,4.81200360,749.161585,2774.41078],[625,16.9082693,567.090385,118.290280,1686.26976,2550.71625]]){const o=W.saturation({T});near(o.p,p,1e-7);near(o.f.rho,l,1e-7);near(o.g.rho,v,1e-7);near(o.f.h,hl,1e-7);near(o.g.h,hv,1e-7);near(W.tsat(o.p),T,1e-9);}
// Viscosità R12-08 (tabella 5) e conduttività R15-11 (tabella 5) a 647,35 K, con i contributi critici.
for(const [r,mu,k] of [[122,25.520677,130.922885],[222,31.337589,367.787459],[272,36.228143,757.959776],[322,42.961579,1443.75556],[372,45.688204,650.319402],[422,49.436256,448.883487]]){const o=W.transport(W.state(647.35,r));near(o.mu*1e6,mu,1e-6);near(o.k*1e3,k,1e-5);}
// Lontano dal critico coincide con IF97.
for(const [T,p] of [[300,1],[450,.2],[600,20],[800,10],[1000,50]]){const a=W.single(T,p),b=I.single(T,p);near(a.rho,b.rho,5e-4);near(a.h,b.h,5e-4);near(a.k,b.k,2e-3);}
console.log('Test IAPWS-95 superati.');
