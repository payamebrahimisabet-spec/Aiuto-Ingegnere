const assert=require('node:assert/strict');
const sketch=require('./sketch.js'), calc=require('./geometry.js');
const cone=(depth,tipDiameter)=>({type:'cone',depth,tipDiameter});
const cases=[{kind:'tank',diameter:2,length:3},{kind:'box',length:4,width:2,height:3},{kind:'sphere',diameter:2},{kind:'vertical',diameter:2,length:3,a:cone(.5,0),b:cone(.7,1)},{kind:'horizontal',diameter:2,length:3,a:cone(.5,0),b:cone(.7,1)}];
for(const g of cases){
 const H=calc({...g,h:0}).max;
 const render=(h,closed)=>sketch({...g,closed},H,h,'m','Caso');
 for(const h of [0,H/4,H/2,H,NaN,H+1]){
  const html=render(h,true);assert.doesNotMatch(html,/NaN|Infinity|undefined/);
  assert.equal(html.includes('class="sk-liquid"'),h>0&&h<=H);
  assert.equal(html.includes('class="sk-interface"'),h>0&&h<H);
 }
 if(['tank','box'].includes(g.kind)){
  assert.match(render(H,false),/<polyline/);assert.match(render(H,false),/class="sk-interface"/);
  assert.doesNotMatch(render(H,true),/<polyline/);
 }
 if(g.kind==='box')assert.match(render(1,false),/Pianta del tank/);
 if(g.kind==='sphere')assert.match(render(1,true),/<circle/);
 if(g.a){assert.match(render(1,true),/Conico a punta/);assert.match(render(1,true),/Tronco-conico/);}
}
console.log('Test sketch superati.');