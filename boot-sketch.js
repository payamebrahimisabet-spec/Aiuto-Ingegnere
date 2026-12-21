/* Sezioni del vessel con boot: longitudinale e trasversale sull'asse del boot. */
(function(root){
'use strict';
const heads=typeof module!=='undefined'&&module.exports?require('./heads.js'):root.aiutoHeads;
const fmt=new Intl.NumberFormat('it-IT',{maximumSignificantDigits:8});
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
function draw(g,max,h,unit,name,boot){
 const R=g.diameter/2,L=g.length,{drop,pos,r,len,join,head}=boot;
 const A=heads.profile(g.a,R),B=heads.profile(g.b,R),W=A.d+L+B.d, c=A.d+pos;
 const pa=heads.points(A),pb=heads.points(B),ph=heads.points(head), rev=(a,f)=>a.slice().reverse().map(f);
 const valid=Number.isFinite(h)&&h>=0&&h<=max+1e-12*max, hh=valid?(Math.abs(max-h)<=1e-14*max?max:Math.min(h,max)):0, z=hh-drop;
 const q=x=>`${fmt.format(x*(unit==='mm'?1000:1))} ${unit}`;
 const long=[...pa.map(([x,rr])=>[x,R-rr]),[c-r,0],...rev(ph,([x,rr])=>[c-rr,x-drop]),...ph.map(([x,rr])=>[c+rr,x-drop]),[c+r,0],...rev(pb,([x,rr])=>[W-x,R-rr]),...pb.map(([x,rr])=>[W-x,R+rr]),...rev(pa,([x,rr])=>[x,R+rr])];
 const alpha=Math.asin(r/R), arc=Array.from({length:145},(_,i)=>{const a=alpha+(2*Math.PI-2*alpha)*i/144;return [R*Math.sin(a),R*(1-Math.cos(a))];});
 arc[0]=[r,join];arc[arc.length-1]=[-r,join];
 const cross=[...arc,...rev(ph,([x,rr])=>[-rr,x-drop]),...ph.map(([x,rr])=>[rr,x-drop])];
 function view(transverse){
  const id=transverse?'boot-cross':'boot-long', xmin=transverse?-R:0, xmax=transverse?R:W, width=xmax-xmin;
  const scale=Math.min(428/width,226/max), X=x=>310+(x-(xmin+xmax)/2)*scale, Y=y=>157+(R-drop/2-y)*scale;
  const x0=X(xmin),x1=X(xmax),y0=Y(-drop),y1=Y(2*R),yL=Y(z),datum=Y(0);
  const shape=`<polygon points="${(transverse?cross:long).map(([x,y])=>`${X(x)},${Y(y)}`).join(' ')}"/>`;
  const line=(x,y,x2,y2,cls)=>`<line x1="${x}" y1="${y}" x2="${x2}" y2="${y2}" class="${cls}"/>`;
  const text=(x,y,t,cls='')=>`<text x="${x}" y="${y}" class="${cls}">${esc(t)}</text>`;
  const dim=(xa,xb,y,ya,yb,label,below=false)=>line(xa,ya,xa,y,'sk-ext')+line(xb,yb,xb,y,'sk-ext')+line(xa,y,xb,y,'sk-boot-dim')+text((xa+xb)/2,y+(below?20:-7),label,'sk-center');
  const vertical=(x,ya,yb,xa,xb,label,right)=>line(xa,ya,x,ya,'sk-ext')+line(xb,yb,x,yb,'sk-ext')+line(x,ya,x,yb,'sk-boot-dim')+text(x+(right?9:-9),(ya+yb)/2+5,label,right?'sk-start':'sk-end');
  const mid=X(transverse?0:c), bx0=X((transverse?0:c)-r), bx1=X((transverse?0:c)+r), bt=Y(-len);
  const axis=line(mid,Y(transverse?2*R:0),mid,y0,'sk-axis')+line(x0,Y(R),x1,Y(R),'sk-axis');
  const joints=line(bx0,bt,bx1,bt,'sk-joint')+(transverse?'':line(X(A.d),y1,X(A.d),datum,'sk-joint')+line(X(A.d+L),y1,X(A.d+L),datum,'sk-joint'));
  const dimMarkup=transverse?dim(bx0,bx1,303,bt,bt,'Ø Db',true)+vertical(x1+25,y1,datum,X(0),X(0),'Ø D',true):dim(X(A.d),X(A.d+L),29,y1,y1,'L')+dim(bx0,bx1,303,bt,bt,'Ø Db',true)+vertical(x1+24,datum,bt,bx1,bx1,'Lb',true);
  const hDim=valid&&hh>0?vertical(x0-25,yL,y0,x0,mid,'h',false):'';
  const saddle=transverse?'':line(bx0,datum,bx1,datum,'sk-joint');
  const title=transverse?'Sezione trasversale sull’asse del boot':'Sezione longitudinale sull’asse del vessel';
  return `<div class="sk-view-label">${title}</div><svg class="vessel-sketch" viewBox="0 0 620 333" role="img" aria-label="${title}"><defs><clipPath id="${id}">${shape}</clipPath><marker id="${id}-arrow" markerWidth="7" markerHeight="7" refX="6" refY="3.5" orient="auto-start-reverse" markerUnits="userSpaceOnUse"><path d="M0 0 L7 3.5 L0 7 Z" class="sk-arrow"/></marker></defs><g clip-path="url(#${id})"><rect x="${x0}" y="${y1}" width="${x1-x0}" height="${y0-y1}" class="sk-interior"/>${valid&&hh>0?`<rect x="${x0}" y="${yL}" width="${x1-x0}" height="${y0-yL}" class="sk-liquid"/>`:''}${axis}${joints}${saddle}${valid&&hh>0&&hh<max?line(x0,yL,x1,yL,'sk-interface'):''}</g><g class="sk-outline">${shape}</g><g style="--sk-boot-arrow:url(#${id}-arrow)">${dimMarkup}${hDim}</g></svg>`;
 }
 const desc=H=>heads.labels[H.type]+(H.type==='cone'?` · profondità ${q(H.d)} · Ø terminale ${q(2*H.tip)}`:heads.curved(H.type)?` · bombatura ${q(H.dish)} · collarino ${q(H.flange)}`:'');
 const data=[['Ø D · Diametro interno vessel',q(2*R)],['L · Mantello vessel',q(L)],['Fondo sinistro',desc(A)],['Fondo destro',desc(B)],['Ø Db · Diametro interno boot',q(2*r)],['Lb · Tratto cilindrico boot sotto il mantello',q(len)],['Fondo boot',desc(head)],['Asse boot dal lato sinistro del mantello',q(pos)],['Quota del punto più basso del mantello',q(drop)],['h · Livello dal fondo del boot',valid?q(hh):'Non valido']];
 const state=!valid?'Livello non valido: mostro solo la geometria.':hh===0?'Recipiente vuoto.':hh===max?'Recipiente pieno: nessun pelo libero.':z<0?'Liquido confinato nel boot.':z===0?'Liquido al punto più basso del mantello.':'Liquido nel boot e nel vessel.';
 return `<figcaption><strong>${esc(name)} con boot</strong><br>${state}</figcaption>${view(false)}${view(true)}<div class="sk-key"><span><i class="sk-swatch"></i> Liquido</span><span><i class="sk-swatch sk-surface"></i> Pelo libero</span></div><dl class="sk-quotes">${data.map(([k,v])=>`<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>`;
}
if(typeof module!=='undefined'&&module.exports)module.exports=draw;else root.aiutoBootSketch=draw;
})(globalThis);
