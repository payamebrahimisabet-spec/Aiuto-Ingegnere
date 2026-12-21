const assert=require('node:assert/strict');
const heads=require('./heads.js'), calc=require('./geometry.js'), sketch=require('./sketch.js');
const P=Math.PI;
const close=(a,b,tol=2e-8)=>assert.ok(Math.abs(a-b)<=tol*Math.max(1,Math.abs(b)),`${a} != ${b}`);
const A={type:'asme',flange:.1}, B={type:'nf',flange:.05};
const base={diameter:2,length:3,a:A,b:B};
const a=heads.profile(A,1),b=heads.profile(B,1);
close(a.dish,.5);close(b.dish,1/1.9);
const e=Math.sqrt(.75), ellArea=P*(1+.25/e*Math.atanh(e));
const v=calc({...base,kind:'vertical',h:.25});
close(v.parts[0].v,P/3+.1*P);close(v.parts[0].a,ellArea+.2*P);
close(v.vl,P*(.25**2/.5-.25**3/(3*.5**2)));close(v.free,.75*P);
const horiz={...base,kind:'horizontal',a:{type:'asme'},b:{type:'flat'}};
for(const h of [.02,.4,1,1.5,1.99]){
 const o=calc({...horiz,h});close(o.parts[1].vl,.25*P*h*h*(1-h/3));
 const cylinderChord=2*Math.sqrt(h*(2-h))*3;close(o.free-cylinderChord,.25*P*h*(2-h));
}
for(const type of ['asme','asmeArc','din','nf','f']){
 const head={type,flange:.07,thickness:.015};const H=heads.profile(head,1);
 const points=heads.points(H);close(points.at(-1)[0],H.d);close(points.at(-1)[1],1);
 for(let i=1;i<points.length;i++){assert.ok(points[i][0]>=points[i-1][0]);assert.ok(points[i][1]>=points[i-1][1]-1e-14);}
 if(H.crown){const p0=H.pieces[0](1),p1=H.pieces[1](0);close(p0[0],p1[0]);close(p0[1],p1[1]);close(p0[2]/p0[3],p1[2]/p1[3]);}
 const bare={...head,flange:0};
 for(const kind of ['horizontal','vertical']){
  const g={kind,diameter:2,length:3,a:head,b:{type:'cone',depth:.8,tipDiameter:.4}};
  const empty=calc({...g,h:0}), full=calc({...g,h:empty.max}), bareR=calc({...g,a:bare,h:0});
  close(full.vl,full.v);close(full.aw,full.a);close(full.free,0);close(empty.vl,0);close(empty.aw,0);
  close(full.v-bareR.v,.07*P);close(full.a-bareR.a,.14*P);
  let prev=0;
  for(const fraction of [.001,.03,.13,.23,.49,.5,.68,.85,.97,.999]){
   const h=empty.max*fraction, eps=empty.max*1e-6, r=calc({...g,h});
   const dV=(calc({...g,h:h+eps}).vl-calc({...g,h:h-eps}).vl)/(2*eps);
   close(dV,r.free,3e-7);assert.ok(r.vl>prev&&r.aw<=r.a);prev=r.vl;
   if(kind==='horizontal'){
    const other=calc({...g,h:empty.max-h});close(r.vl+other.vl,r.v);close(r.aw+other.aw,r.a);
   }
  }
  const markup=sketch(g,empty.max,empty.max/2,'mm','Test');
  assert.ok(markup.includes(heads.labels[type]));assert.doesNotMatch(markup,/NaN|Infinity|undefined/);
  assert.equal(markup.includes('Sezione trasversale nel mantello'),kind==='horizontal');
 }
}
const din=heads.profile({type:'din',thickness:.015},1);close(din.crown,.8*2.03);close(din.knuckle,.154*2.03);
const f=heads.profile({type:'f',thickness:.015,crown:1.55,knuckle:.31},1);close(f.crown,1.55);close(f.knuckle,.31);
assert.throws(()=>heads.profile({type:'f',knuckle:1.01},1));
console.log('Test fondi bombati superati.');