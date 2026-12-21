const assert=require('node:assert/strict');
const calc=require('./geometry.js'), sketch=require('./sketch.js'), P=Math.PI;
const close=(a,b,tol=2e-8)=>assert.ok(Math.abs(a-b)<=tol*Math.max(1,Math.abs(b)),`${a} != ${b}`);
const g={kind:'horizontal',diameter:2,length:3,boot:{diameter:.5,length:.6,head:{type:'flat'}}};
const half=calc({...g,h:.3});close(half.vl,P*.25**2*.3);close(half.free,P*.25**2);close(half.aw,P*.25**2+2*P*.25*.3);
const invert=calc({...g,h:.6});close(invert.vl,P*.25**2*.6);close(invert.free,P*.25**2);
assert.equal(invert.parts.find(p=>p.name==='Mantello').vl,0);
for(const type of ['flat','cone','asme','asmeArc','din','nf','f']){
 const boot={...g.boot,head:{type,depth:.2,tipDiameter:.2,thickness:.01,flange:.03}};
 const base={...g,a:{type:'asme',flange:.03},b:{type:'cone',depth:.4,tipDiameter:.3},boot};
 const empty=calc({...base,h:0}),{drop,join}=empty.boot,full=calc({...base,h:empty.max});
 close(empty.vl,0);close(empty.aw,0);close(empty.free,0);close(full.vl,full.v);close(full.aw,full.a);close(full.free,0);
 const below=calc({...base,h:drop/2});assert.equal(below.parts[0].vl,0);
 const shifted=calc({...base,h:empty.max,boot:{...boot,position:.6}});close(shifted.v,full.v);close(shifted.a,full.a);
 let prev=0;
 for(const h of [.02,drop*.5,drop*.99,drop+join*.15,drop+join*.5,drop+join*.85,drop+join*1.1,drop+1,empty.max-.001].sort((a,b)=>a-b)){
  const r=calc({...base,h}), eps=1e-6;
  close((calc({...base,h:h+eps}).vl-calc({...base,h:h-eps}).vl)/(2*eps),r.free,4e-7);
  assert.ok(r.vl>prev&&r.aw<=r.a);prev=r.vl;
 }
 const html=sketch(base,empty.max,drop/2,'mm','Vessel',empty.boot);
 assert.match(html,/Liquido confinato nel boot/);assert.match(html,/Vista laterale longitudinale/);assert.doesNotMatch(html,/Sezione trasversale/);assert.equal((html.match(/<svg\b/g)||[]).length,1);assert.doesNotMatch(html,/NaN|Infinity|undefined/);
}
assert.throws(()=>calc({...g,h:0,boot:{...g.boot,position:.1}}));
assert.throws(()=>calc({...g,h:0,boot:{...g.boot,diameter:2}}));
assert.throws(()=>calc({...g,h:0,boot:{...g.boot,length:0}}));
assert.throws(()=>calc({...g,h:3}));
// Boot a filo del mantello con quote convertite da mm: l'arrotondamento non deve farlo rifiutare.
for(let L=500;L<6000;L+=50)for(const d of [100,150,300,350])for(const p of [d/2,L-d/2])
 assert.doesNotThrow(()=>calc({...g,h:0,length:L*.001,boot:{...g.boot,diameter:d*.001,position:p*.001}}));
assert.throws(()=>calc({...g,h:0,boot:{...g.boot,position:.249}}));
console.log('Test boot superati.');