// Vapore di flash e miscelazione con le equazioni di stato dei moduli 3 e 4, confrontati con CoolProp.
const assert=require('node:assert/strict'),S=require('./steam.js'),A=require('./ammonia.js');
const near=(a,b,t)=>assert.ok(Math.abs(a-b)<=t,`${a} ≠ ${b}`);
const flash=(F,p1,p2)=>{const h1=F.saturation({p:p1}).f.h,s=F.saturation({p:p2});return (h1-s.f.h)/(s.g.h-s.f.h);};
near(flash(S,1,.15),.13270,3e-4);near(flash(A,2,.2),.24408,3e-4);
const ha=S.single(573.15,1).h,hb=S.single(293.15,1).h,h=(1000*ha+200*hb)/1200,s=S.saturation({p:1});near((h-s.f.h)/(s.g.h-s.f.h),.89083,1e-3);
console.log('Test flash e miscelazione superati.');
