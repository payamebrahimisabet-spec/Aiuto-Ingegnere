const assert=require('node:assert/strict');
const S=require('./ammonia.js');
const near=(a,b,tol=1e-8)=>assert.ok(Math.abs(a-b)<=tol*Math.max(Math.abs(b),1e-12),`${a} != ${b}`);
// Valori di controllo pubblicati con le correlazioni di trasporto (Monogenidou, Assael, Huber 2018).
near(S.viscosity(0,300)*1e6,10.1812,6e-6);near(S.viscosity(8,300)*1e6,9.9219,6e-6);near(S.viscosity(609,300)*1e6,133.3937,1e-6);
const c=S.state(390,415),k=S.conductivity(c,S.viscosity(415,390),true).map(x=>x*1000);
near(k[0],35.969501,1e-7);near(k[1],218.750277,1e-7);near(k[2],9.409965,2e-5);
near(S.PC,11.3634,1e-4);near(S.dielectric(293.2),16.61,1e-3);
for(const [T,p] of [[200,1],[239,.05],[300,.5],[300,20],[390,15],[420,13],[450,30],[600,5],[700,90]]){
 const o=S.single(T,p),d=1e-4,a=S.single(T*(1+d),p),b=S.single(T*(1-d),p),e=S.single(T,p*(1+d)),f=S.single(T,p*(1-d));
 near(S.state(T,o.rho).p,p,1e-9);near((a.h-b.h)/(2*T*d),o.cp,1e-4);near((a.v-b.v)/(2*T*d)/o.v,o.alpha,1e-4);near(-(e.v-f.v)/(2*p*d)/o.v,o.kT,1e-4);
 near((a.s-b.s)/(2*T*d)*T,o.cp,1e-4);near(-(e.h-f.h)/(2*p*d)/o.cp,o.jt,3e-3);near(o.g,o.a+1000*p*o.v,1e-9);
}
let last=0;
for(let T=195.49;T<405.555;T+=1.17){
 const s=S.saturation({T,x:.4});assert.ok(Math.abs(s.f.g-s.g.g)<1e-5,`${T}: ${s.f.g-s.g.g}`);near(S.state(T,s.f.rho).p,s.p,1e-6);
 assert.ok(s.p>last&&s.f.rho>s.g.rho);last=s.p;assert.ok(Math.abs(S.tsat(s.p)-T)<1e-6);near(s.m.h,.6*s.f.h+.4*s.g.h);
}
for(const T of [405.5,405.55,405.557,405.559,405.56])S.saturation({T});
assert.throws(()=>S.single(190,1));assert.throws(()=>S.single(730,1));assert.throws(()=>S.single(300,101));
console.log('Test ammoniaca superati.');
{const N=require('./ammonia.js'),w=(T,p)=>(N.ui||{}).near?N.ui.near(T+273.15,p/10):null;if(N.ui){require('node:assert/strict').deepEqual([w(136,125),w(145,148),w(220,230),w(40,18)],[2,1,0,0]);}}
