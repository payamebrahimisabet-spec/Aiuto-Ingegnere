const assert=require('node:assert/strict');
const calc=require('./geometry.js');
const P=Math.PI;
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-8*Math.max(1,Math.abs(b)),`${a} != ${b}`);
const cone=(depth,tipDiameter)=>({type:'cone',depth,tipDiameter});
const flat={type:'flat'};
const sph=calc({kind:'sphere',diameter:2,h:1});
close(sph.v,4*P/3);close(sph.vl,2*P/3);close(sph.aw,2*P);close(sph.free,P);
const box=calc({kind:'box',length:4,width:2,height:3,h:1});
close(box.v,24);close(box.vl,8);close(box.a,44);close(box.aw,20);close(box.free,8);
const cyl=calc({kind:'horizontal',diameter:2,length:3,h:1,a:flat,b:flat});
close(cyl.v,3*P);close(cyl.vl,1.5*P);close(cyl.a,8*P);close(cyl.aw,4*P);close(cyl.free,6);
const vert=calc({kind:'vertical',diameter:2,length:3,h:.5,a:cone(1,0),b:flat});
close(vert.vl,P/24);close(vert.free,P/4);close(vert.aw,P*Math.SQRT2/4);
const hor=calc({kind:'horizontal',diameter:2,length:3,h:1,a:cone(1,0),b:cone(.5,1)});
close(hor.vl,hor.v/2);close(hor.aw,hor.a/2);close(hor.free,7.75);
for(const g of [{kind:'box',length:4,width:2,height:3},{kind:'tank',diameter:2,length:3},{kind:'sphere',diameter:2},{kind:'vertical',diameter:2,length:3,a:cone(1,0),b:cone(.5,1)},{kind:'horizontal',diameter:2,length:3,a:cone(1,0),b:cone(.5,1)}]){
 for(const closed of [true,false]){
  const empty=calc({...g,h:0,closed});close(empty.vl,0);close(empty.aw,0);close(empty.free,0);
  const full=calc({...g,h:empty.max,closed});close(full.vl,full.v);close(full.aw,full.a);
  close(full.free,!closed&&g.kind==='box'?8:!closed&&g.kind==='tank'?P:0);
  let prev=0;
  for(let i=1;i<20;i++){
   const h=empty.max*i/20,r=calc({...g,h,closed}),dh=1e-5*empty.max;
   const grad=(calc({...g,h:h+dh,closed}).vl-calc({...g,h:h-dh,closed}).vl)/(2*dh);
   close(grad,r.free);assert.ok(r.vl>prev&&r.aw<=r.a);prev=r.vl;
  }
  assert.throws(()=>calc({...g,h:empty.max+1,closed}));
 }
}
assert.throws(()=>calc({kind:'horizontal',diameter:2,length:3,h:1,a:cone(1,2)}));
console.log('Test geometrici superati.');