const assert=require('node:assert/strict');
const S=require('./steam.js');
const near=(a,b,tol=2e-8)=>assert.ok(Math.abs(a-b)<=tol*Math.max(Math.abs(b),1e-12),`${a} != ${b}`);
const check=(o,e,tol)=>{for(const k in e)near(o[k],e[k],tol);};
// Valori di verifica pubblicati nei documenti IAPWS.
check(S.region1(300,3),{v:.00100215168,h:115.331273,u:112.324818,s:.392294792,cp:4.17301218});
check(S.region1(300,80),{s:.368563852,cp:4.01008987,cv:3.91736606});check(S.region1(500,3),{alpha:.00164118128,kT:.00112892188});
check(S.region2(300,.0035),{v:39.4913866,h:2549.91145,s:8.52238967,cp:1.91300162});check(S.region2(700,30),{v:.00542946619,h:2631.49474,s:5.17540298,cp:10.3505092});
check(S.region3(500,650),{p:25.5837018,h:1863.43019,s:4.05427273,cp:13.8935717});check(S.region3(500,750),{alpha:.00441515098,kT:.00806710817});
check(S.region5(1500,.5),{v:1.3845509,h:5219.76855,u:4527.4931});check(S.region5(1500,30),{s:7.72970133,cp:2.72724317,cv:2.19274829});check(S.region5(2000,30),{alpha:.000508830641,kT:.0329193892});
near(S.psat(300),.00353658941);near(S.psat(600),12.3443146);near(S.tsat(.1),372.755919);near(S.tsat(10),584.149488);
near(S.viscosity(998,298.15),889.7351e-6,1e-7);near(S.viscosity(600,873.15),77.430195e-6,1e-7);
near(S.tension(300),.0716859625,1e-8);near(S.tension(450),.0428914992,1e-8);
near(S.dielectric(999.242866,298.15),78.590725,1e-8);near(S.dielectric(26.0569558,873.15),1.1262097,1e-8);
// Coerenza: derivate numeriche, Gibbs uguale in saturazione, estremi del titolo.
for(const [T,p] of [[300,1],[450,.2],[600,20],[640,30],[660,24],[700,40],[900,15],[1000,90],[1500,20]]){
 const o=S.single(T,p),d=1e-4,a=S.single(T+T*d,p),b=S.single(T-T*d,p),c=S.single(T,p*(1+d)),e=S.single(T,p*(1-d));
 near((a.h-b.h)/(2*T*d),o.cp,1e-4);near((a.v-b.v)/(2*T*d)/o.v,o.alpha,1e-4);near(-(c.v-e.v)/(2*p*d)/o.v,o.kT,1e-4);
 near(-(c.h-e.h)/(2*p*d)/o.cp,o.jt,2e-3);near(o.g,o.a+1000*p*o.v,1e-9);
}
let last=0;
for(let T=273.16;T<647.05;T+=2.5){
 const s=S.saturation({T,x:.4});assert.ok(Math.abs(s.f.g-s.g.g)<.1,`${T}: ${s.f.g} ${s.g.g}`);
 assert.ok(s.p>last&&s.f.rho>s.g.rho);last=s.p;near(S.tsat(s.p),T,1e-7);
 near(s.m.h,.6*s.f.h+.4*s.g.h);near(S.saturation({T,x:0}).m.s,s.f.s);near(S.saturation({T,x:1}).m.v,s.g.v);
}
assert.throws(()=>S.single(1200,60));assert.throws(()=>S.single(270,1));assert.throws(()=>S.single(300,101));
console.log('Test vapore superati.');
