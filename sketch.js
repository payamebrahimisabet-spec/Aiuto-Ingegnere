/* Sezione ortografica parametrica. Nessun dato esterno. */
(function(root){
'use strict';
const fmt=new Intl.NumberFormat('it-IT',{maximumSignificantDigits:8});
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
function sketch(g,max,h,unit,name){
 const {kind}=g, horizontal=kind==='horizontal', vertical=kind==='vertical', box=kind==='box', sphere=kind==='sphere', tank=kind==='tank'||box, open=tank&&!g.closed;
 const D=g.diameter, R=D/2, L=g.length;
 const cap=c=>c?.type==='cone'?{depth:c.depth,tip:c.tipDiameter}:{depth:0,tip:D};
 const a=cap(g.a), b=cap(g.b);
 const W=horizontal?a.depth+L+b.depth:box?L:D, H=max;
 const scale=Math.min(440/W,218/H), X=x=>310+(x-W/2)*scale, Y=y=>157+(H/2-y)*scale;
 const x0=X(0),x1=X(W),y0=Y(0),y1=Y(H);
 const points=horizontal?[[0,R-a.tip/2],[a.depth,0],[a.depth+L,0],[W,R-b.tip/2],[W,R+b.tip/2],[a.depth+L,D],[a.depth,D],[0,R+a.tip/2]]:
 vertical?[[D/2-a.tip/2,0],[D/2-R,a.depth],[0,a.depth+L],[D/2-b.tip/2,H],[D/2+b.tip/2,H],[D,a.depth+L],[D,a.depth],[D/2+a.tip/2,0]]:[[0,H],[0,0],[W,0],[W,H]];
 const outline=sphere?`<circle cx="310" cy="157" r="${R*scale}"/>`:`<${open?'polyline':'polygon'} points="${points.map(([x,y])=>`${X(x)},${Y(y)}`).join(' ')}"/>`;
 const mask=sphere?outline:`<polygon points="${points.map(([x,y])=>`${X(x)},${Y(y)}`).join(' ')}"/>`;
 const valid=Number.isFinite(h)&&h>=0&&h<=H+1e-12*H, hh=valid?(Math.abs(H-h)<=1e-14*H?H:Math.min(H,h)):0, wet=valid&&hh>0, yL=Y(hh);
 const unitFactor=unit==='mm'?1000:1, q=n=>`${fmt.format(n*unitFactor)} ${unit}`;
 const line=(x,y,x2,y2,cls='')=>`<line x1="${x}" y1="${y}" x2="${x2}" y2="${y2}" class="${cls}"/>`;
 const text=(x,y,t,cls='')=>`<text x="${x}" y="${y}" class="${cls}">${esc(t)}</text>`;
 const dims=[];
 const dh=(xa,xb,y,ya,yb,label,down)=>{
  dims.push(line(xa,ya,xa,y,'sk-ext'),line(xb,yb,xb,y,'sk-ext'),line(xa,y,xb,y,'sk-dim'),text((xa+xb)/2,y+(down?22:-7),label,'sk-center'));
 };
 const dv=(x,ya,yb,xa,xb,label,right)=>{
  dims.push(line(xa,ya,x,ya,'sk-ext'),line(xb,yb,x,yb,'sk-ext'),line(x,ya,x,yb,'sk-dim'),text(x+(right?9:-9),(ya+yb)/2+5,label,right?'sk-start':'sk-end'));
 };
 const info=[];
 const add=(k,v)=>info.push([k,v]);
 if(horizontal){
  dh(X(a.depth),X(a.depth+L),304,y0,y0,'L',true);
  dv(x1+25,y1,y0,X(a.depth+L),X(a.depth+L),'Ø D',true);
  add('Ø D · Diametro interno',q(D));add('L · Tratto cilindrico',q(L));add('Lunghezza interna totale',q(W));
 }else if(vertical){
  dh(x0,x1,29,Y(a.depth+L),Y(a.depth+L),'Ø D',false);
  dv(x1+25,Y(a.depth+L),Y(a.depth),x1,x1,'L',true);
  add('Ø D · Diametro interno',q(D));add('L · Tratto cilindrico',q(L));add('Altezza interna totale',q(H));
 }else if(sphere){
  dh(x0,x1,304,157,157,'Ø D',true);add('Ø D · Diametro interno',q(D));
 }else{
  dh(x0,x1,29,y1,y1,box?'L':'Ø D',false);
  dv(x1+25,y1,y0,x1,x1,'H',true);
  add(box?'L · Lunghezza interna':'Ø D · Diametro interno',q(W));add('H · Altezza interna',q(H));
  if(box)add('B · Larghezza interna (fuori piano)',q(g.width));
  add('Sommità',open?'Aperta':'Tetto piano');
 }
 if(horizontal||vertical){
  for(const [end,other,side] of [[a,g.a,horizontal?'Sinistro':'Inferiore'],[b,g.b,horizontal?'Destro':'Superiore']]){
   add('Fondo '+side.toLowerCase(),other?.type!=='cone'?'Piano':`${end.tip===0?'Conico a punta':'Tronco-conico'} · profondità ${q(end.depth)} · Ø terminale ${q(end.tip)}`);
  }
  if(horizontal){
   if(a.depth*scale>24)dh(x0,X(a.depth),29,Y(R+a.tip/2),y1,'a',false);
   if(b.depth*scale>24)dh(X(a.depth+L),x1,29,y1,Y(R+b.tip/2),'b',false);
  }else{
   if(a.depth*scale>22)dv(x1+25,Y(a.depth),y0,x1,X(D/2+a.tip/2),'a',true);
   if(b.depth*scale>22)dv(x1+25,y1,Y(a.depth+L),X(D/2+b.tip/2),x1,'b',true);
  }
  if(a.depth)info[info.length-2][0]+=' (a)';
  if(b.depth)info[info.length-1][0]+=' (b)';
 }
 if(wet){
  const leftAt=z=>{
   if(sphere)return R-Math.sqrt(Math.max(0,z*(D-z)));
   if(horizontal){const r=Math.abs(z-R), tip=a.tip/2;return a.depth&&r>tip?a.depth*(r-tip)/(R-tip):0;}
   if(vertical){
    if(a.depth&&z<a.depth)return (R-a.tip/2)*(1-z/a.depth);
    if(b.depth&&z>a.depth+L)return (R-b.tip/2)*(z-a.depth-L)/b.depth;
   }
   return 0;
  };
  dv(x0-25,yL,y0,X(leftAt(hh)),X(leftAt(0)),'h',false);
 }
 add('h · Livello dal punto più basso',valid?q(hh):'Non valido');
 const interfaceVisible=wet&&(hh<H||open);
 const datum=line(x0-8,y0,x1+8,y0,'sk-datum');
 const svg=`<svg class="vessel-sketch" viewBox="0 0 620 343" role="img" aria-labelledby="sk-svg-title sk-svg-desc"><title id="sk-svg-title">${esc(name)}</title><desc id="sk-svg-desc">Sezione ${horizontal?'longitudinale':'verticale'}; ${valid?'livello '+esc(q(hh)):'livello non valido'}. Il liquido è rappresentato in azzurro.</desc><defs><clipPath id="sk-clip">${mask}</clipPath><marker id="sk-arrow" markerWidth="7" markerHeight="7" refX="6" refY="3.5" orient="auto-start-reverse" markerUnits="userSpaceOnUse"><path d="M0 0 L7 3.5 L0 7 Z" class="sk-arrow"/></marker></defs><g clip-path="url(#sk-clip)"><rect x="${x0}" y="${y1}" width="${x1-x0}" height="${y0-y1}" class="sk-interior"/>${wet?`<rect x="${x0}" y="${yL}" width="${x1-x0}" height="${y0-yL}" class="sk-liquid"/>`:''}${interfaceVisible?line(x0,yL,x1,yL,'sk-interface'):''}</g>${datum}<g class="sk-outline">${outline}</g>${dims.join('')}</svg>`;
 let plan='';
 if(box){
  const ps=Math.min(300/W,110/g.width), pw=W*ps, pd=g.width*ps, px=310-pw/2, py=78-pd/2;
  plan=`<svg class="vessel-sketch sk-plan" viewBox="0 0 620 174" role="img" aria-label="Pianta del tank: lunghezza L e larghezza B">${text(20,25,'Pianta')}
  <rect x="${px}" y="${py}" width="${pw}" height="${pd}" class="sk-outline"/>
  ${line(px,py+pd,px,147,'sk-ext')}${line(px+pw,py+pd,px+pw,147,'sk-ext')}${line(px,147,px+pw,147,'sk-dim')}${text(310,167,'L','sk-center')}
  ${line(px+pw,py,px+pw+28,py,'sk-ext')}${line(px+pw,py+pd,px+pw+28,py+pd,'sk-ext')}${line(px+pw+28,py,px+pw+28,py+pd,'sk-dim')}${text(px+pw+38,83,'B')}</svg>`;
 }
 const state=!valid?'Livello fuori intervallo o non valido: mostro solo la geometria.':hh===0?'Recipiente vuoto.':hh===H?(open?'Tank pieno fino al bordo.':'Recipiente pieno: nessun pelo libero.'):'Riempimento parziale.';
 return `<figcaption><strong>${esc(name)}</strong> · ${horizontal?'Sezione longitudinale':'Sezione verticale'}${box?' (vista frontale)':''}<br>${state}</figcaption>${svg}${plan}<div class="sk-key"><span><i class="sk-swatch"></i> Liquido</span><span><i class="sk-swatch sk-surface"></i> Pelo libero</span></div><dl class="sk-quotes">${info.map(([k,v])=>`<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>`;
}
if(typeof module!=='undefined'&&module.exports)module.exports=sketch;
else root.aiutoSketch=sketch;
})(globalThis);
