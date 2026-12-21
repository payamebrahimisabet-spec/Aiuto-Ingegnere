/* Profili interni di rivoluzione. x cresce dall'apice verso il mantello. */
(function(root){
'use strict';
const labels=Object.freeze({flat:'Piano',cone:'Conico / tronco-conico',asme:'Ellittico 2:1 ASME',asmeArc:'ASME 2:1 · approssimazione a due archi',din:'Pseudoellittico DIN 28013',nf:'Semiellittico NF E 81-103',f:'Semiellittico Tipo F (Tecnofondi)'});
const curved=k=>['asme','asmeArc','din','nf','f'].includes(k);
const usesThickness=k=>k==='din'||k==='f';
const HPI=Math.PI/2;
const dim=(x,n,zero=false)=>{if(!Number.isFinite(x)||x>1e6||x<(zero?0:1e-6))throw new Error(n+': valore fuori intervallo.');return x;};
function profile(data,R){
 const type=data?.type||'flat', D=2*R, pieces=[];
 let dish=0, flange=0, tip=R, crown, knuckle, ratio, outside;
 if(type==='cone'){
  dish=dim(data.depth,'Profondità assiale');tip=dim(data.tipDiameter,'Diametro terminale',true)/2;
  if(tip>=R)throw new Error('Il diametro terminale deve essere minore del diametro del mantello.');
  pieces.push(t=>[dish*t,tip+(R-tip)*t,dish,Math.hypot(dish,R-tip)]);
 }else if(curved(type)){
  tip=0;flange=dim(data.flange??0,'Collarino cilindrico',true);
  if(type==='asme'||type==='nf'){
   ratio=type==='asme'?2:1.9;dish=R/ratio;
   pieces.push(t=>{const a=t*HPI;return [2*dish*Math.sin(a/2)**2,R*Math.sin(a),dish*Math.sin(a)*HPI,Math.hypot(dish*Math.sin(a),R*Math.cos(a))*HPI];});
  }else{
   outside=usesThickness(type)?D+2*dim(data.thickness??0,'Spessore del fondo',true):undefined;
   crown=type==='asmeArc'?.9*D:.8*outside;
   knuckle=type==='asmeArc'?.17*D:type==='din'?.154*outside:outside/6.5;
   if(type==='f'){
    if(data.crown!=null)crown=dim(data.crown,'Raggio interno di bombatura');
    if(data.knuckle!=null)knuckle=dim(data.knuckle,'Raggio interno di raccordo');
   }
   if(!(knuckle<R&&crown>R))throw new Error('Profilo a due archi non valido: serve r < Di/2 < Rc.');
   const beta=Math.asin((R-knuckle)/(crown-knuckle)), delta=HPI-beta;
   dish=knuckle+2*(crown-knuckle)*Math.sin(beta/2)**2;
   pieces.push(t=>{const a=beta*t;return [2*crown*Math.sin(a/2)**2,crown*Math.sin(a),crown*Math.sin(a)*beta,crown*beta];});
   pieces.push(t=>{const a=beta+delta*t;return [dish-knuckle*Math.cos(a),R-2*knuckle*Math.sin((HPI-a)/2)**2,knuckle*Math.sin(a)*delta,knuckle*delta];});
  }
  if(flange)pieces.push(t=>[dish+flange*t,R,flange,flange]);
 }else if(type!=='flat')throw new Error('Tipo di fondo non supportato.');
 return {type,d:dish+flange,dish,flange,tip,R,crown,knuckle,ratio,outside,pieces};
}
function cut(piece,index,target){
 if(target<=piece(0)[index])return 0;
 if(target>=piece(1)[index])return 1;
 let a=0,b=1;
 for(let i=0;i<52;i++){const m=(a+b)/2;if(piece(m)[index]<target)a=m;else b=m;}
 return (a+b)/2;
}
function radiusAt(head,x){
 if(x<=0)return head.tip;
 for(const piece of head.pieces)if(x<=piece(1)[0])return piece(cut(piece,0,x))[1];
 return head.R;
}
function xAtRadius(head,r){
 if(r<=head.tip)return 0;
 for(const piece of head.pieces)if(r<=piece(1)[1])return piece(cut(piece,1,r))[0];
 return head.dish;
}
function points(head){
 const out=[[0,head.tip]];
 for(const piece of head.pieces){
  const n=curved(head.type)?64:1;
  for(let i=1;i<=n;i++)out.push(piece(i/n).slice(0,2));
 }
 out[out.length-1]=[head.d,head.R];
 return out;
}
const api={labels,curved,usesThickness,profile,cut,radiusAt,xAtRadius,points};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.aiutoHeads=api;
})(globalThis);
