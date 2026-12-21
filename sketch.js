/* Sezione ortografica parametrica. Nessun dato esterno. */
(function(root){
'use strict';
const heads=typeof module!=='undefined'&&module.exports?require('./heads.js'):root.aiutoHeads;
const fmt=new Intl.NumberFormat('it-IT',{maximumSignificantDigits:8});
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
function sketch(g,max,h,unit,name,boot){
 if(g.kind==='horizontal'&&g.boot){
  const draw=typeof module!=='undefined'&&module.exports?require('./boot-sketch.js'):root.aiutoBootSketch;
  if(!boot&&typeof module!=='undefined'&&module.exports)boot=require('./geometry.js')({...g,h:0}).boot;
  return draw(g,max,h,unit,name,boot);
 }
 const {kind}=g, horizontal=kind==='horizontal', vertical=kind==='vertical', box=kind==='box', sphere=kind==='sphere', tank=kind==='tank'||box, open=tank&&!g.closed;
 const D=g.diameter, R=D/2, L=g.length;
 const a=horizontal||vertical?heads.profile(g.a,R):null, b=horizontal||vertical?heads.profile(g.b,R):null;
 const W=horizontal?a.d+L+b.d:box?L:D, H=max;
 const scale=Math.min(440/W,218/H), X=x=>310+(x-W/2)*scale, Y=y=>157+(H/2-y)*scale;
 const x0=X(0),x1=X(W),y0=Y(0),y1=Y(H);
 const pa=a?heads.points(a):[], pb=b?heads.points(b):[];
 const rev=(arr,fn)=>arr.slice().reverse().map(fn);
 const points=horizontal?[...pa.map(([x,r])=>[x,R-r]),...rev(pb,([x,r])=>[W-x,R-r]),...pb.map(([x,r])=>[W-x,R+r]),...rev(pa,([x,r])=>[x,R+r])]:
 vertical?[...pa.map(([x,r])=>[R-r,x]),...rev(pb,([x,r])=>[R-r,H-x]),...pb.map(([x,r])=>[R+r,H-x]),...rev(pa,([x,r])=>[R+r,x])]:[[0,H],[0,0],[W,0],[W,H]];
 const outline=sphere?`<circle cx="310" cy="157" r="${R*scale}"/>`:`<${open?'polyline':'polygon'} points="${points.map(([x,y])=>`${X(x)},${Y(y)}`).join(' ')}"/>`;
 const mask=sphere?outline:`<polygon points="${points.map(([x,y])=>`${X(x)},${Y(y)}`).join(' ')}"/>`;
 const valid=Number.isFinite(h)&&h>=0&&h<=H+1e-12*H, hh=valid?(Math.abs(H-h)<=1e-14*H?H:Math.min(H,h)):0, wet=valid&&hh>0, yL=Y(hh);
 const unitFactor=1/({mm:.001,ft:.3048,in:.0254}[unit]||1), q=n=>`${fmt.format(n*unitFactor)} ${unit}`;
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
  dh(X(a.d),X(a.d+L),304,y0,y0,'L',true);
  dv(x1+25,y1,y0,X(a.d+L),X(a.d+L),'Ø D',true);
  add('Ø D · Diametro interno',q(D));add('L · Tratto cilindrico',q(L));add('Lunghezza interna totale',q(W));
 }else if(vertical){
  dh(x0,x1,29,Y(a.d+L),Y(a.d+L),'Ø D',false);
  dv(x1+25,Y(a.d+L),Y(a.d),x1,x1,'L',true);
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
  for(const [end,side,mark] of [[a,horizontal?'sinistro':'inferiore','A'],[b,horizontal?'destro':'superiore','B']]){
   let desc=heads.labels[end.type];
   if(end.type==='cone')desc=`${end.tip===0?'Conico a punta':'Tronco-conico'} · profondità ${q(end.d)} · Ø terminale ${q(2*end.tip)}`;
   if(heads.curved(end.type)){
    desc+=` · bombatura ${q(end.dish)} · collarino ${q(end.flange)} · totale ${q(end.d)}`;
    if(end.crown)desc+=` · Rc ${q(end.crown)} · r ${q(end.knuckle)}`;
    if(end.ratio)desc+=` · rapporto ${fmt.format(end.ratio)}:1`;
    if(end.outside)desc+=` · Ø esterno di riferimento ${q(end.outside)}`;
   }
   add(`Fondo ${side} (${mark})`,desc);
  }
  if(horizontal){
   if(a.d*scale>24)dh(x0,X(a.d),29,Y(R+a.tip),y1,'A',false);
   if(b.d*scale>24)dh(X(a.d+L),x1,29,y1,Y(R+b.tip),'B',false);
  }else{
   if(a.d*scale>22)dv(x1+25,Y(a.d),y0,x1,X(D/2+a.tip),'A',true);
   if(b.d*scale>22)dv(x1+25,y1,Y(a.d+L),X(D/2+b.tip),x1,'B',true);
  }
 }
 if(wet){
  const leftAt=z=>{
   if(sphere)return R-Math.sqrt(Math.max(0,z*(D-z)));
   if(horizontal)return heads.xAtRadius(a,Math.abs(z-R));
   if(vertical){
    if(a.d&&z<a.d)return R-heads.radiusAt(a,z);
    if(b.d&&z>a.d+L)return R-heads.radiusAt(b,H-z);
   }
   return 0;
  };
  dv(x0-25,yL,y0,X(leftAt(hh)),X(leftAt(0)),'h',false);
 }
 add('h · Livello dal punto più basso',valid?q(hh):'Non valido');
 const interfaceVisible=wet&&(hh<H||open);
 const datum=line(x0-8,y0,x1+8,y0,'sk-datum');
 const guides=[];
 if(horizontal){
  guides.push(line(x0,157,x1,157,'sk-axis'));
  for(const x of [a.d,a.d+L,...(a.flange?[a.dish]:[]),...(b.flange?[W-b.dish]:[])])guides.push(line(X(x),y1,X(x),y0,'sk-joint'));
 }else if(vertical){
  guides.push(line(310,y1,310,y0,'sk-axis'));
  for(const z of [a.d,a.d+L,...(a.flange?[a.dish]:[]),...(b.flange?[H-b.dish]:[])])guides.push(line(x0,Y(z),x1,Y(z),'sk-joint'));
 }else if(!box){guides.push(line(310,y1,310,y0,'sk-axis'));}
 const svg=`<svg class="vessel-sketch" viewBox="0 0 620 343" role="img" aria-labelledby="sk-svg-title sk-svg-desc"><title id="sk-svg-title">${esc(name)}</title><desc id="sk-svg-desc">Sezione ${horizontal?'longitudinale':'verticale'}; ${valid?'livello '+esc(q(hh)):'livello non valido'}. Il liquido è rappresentato in azzurro.</desc><defs><clipPath id="sk-clip">${mask}</clipPath><marker id="sk-arrow" markerWidth="7" markerHeight="7" refX="6" refY="3.5" orient="auto-start-reverse" markerUnits="userSpaceOnUse"><path d="M0 0 L7 3.5 L0 7 Z" class="sk-arrow"/></marker></defs><g clip-path="url(#sk-clip)"><rect x="${x0}" y="${y1}" width="${x1-x0}" height="${y0-y1}" class="sk-interior"/>${wet?`<rect x="${x0}" y="${yL}" width="${x1-x0}" height="${y0-yL}" class="sk-liquid"/>`:''}${interfaceVisible?line(x0,yL,x1,yL,'sk-interface'):''}${guides.join('')}</g>${datum}<g class="sk-outline">${outline}</g>${dims.join('')}</svg>`;
 let plan='';
 if(box){
  const ps=Math.min(300/W,110/g.width), pw=W*ps, pd=g.width*ps, px=310-pw/2, py=78-pd/2;
  plan=`<div class="sk-view-label">Pianta</div><svg class="vessel-sketch sk-plan" viewBox="0 0 620 174" role="img" aria-label="Pianta del tank: lunghezza L e larghezza B">
  <rect x="${px}" y="${py}" width="${pw}" height="${pd}" class="sk-outline"/>
  ${line(px,py+pd,px,147,'sk-ext')}${line(px+pw,py+pd,px+pw,147,'sk-ext')}${line(px,147,px+pw,147,'sk-dim')}${text(310,167,'L','sk-center')}
  ${line(px+pw,py,px+pw+28,py,'sk-ext')}${line(px+pw,py+pd,px+pw+28,py+pd,'sk-ext')}${line(px+pw+28,py,px+pw+28,py+pd,'sk-dim')}${text(px+pw+38,83,'B')}</svg>`;
 }
 if(horizontal){
  const r=68,cx=310,cy=92,top=cy-r,bot=cy+r,yl=bot-(hh/H)*2*r;
  plan=`<div class="sk-view-label">Sezione trasversale nel mantello</div><svg class="vessel-sketch sk-plan" viewBox="0 0 620 182" role="img" aria-label="Sezione trasversale nel tratto cilindrico">
  <defs><clipPath id="sk-cross-clip"><circle cx="${cx}" cy="${cy}" r="${r}"/></clipPath></defs>
  <g clip-path="url(#sk-cross-clip)"><rect x="${cx-r}" y="${top}" width="${2*r}" height="${2*r}" class="sk-interior"/>
  ${wet?`<rect x="${cx-r}" y="${yl}" width="${2*r}" height="${bot-yl}" class="sk-liquid"/>`:''}
  ${interfaceVisible?line(cx-r,yl,cx+r,yl,'sk-interface'):''}${line(cx-r,cy,cx+r,cy,'sk-axis')}${line(cx,top,cx,bot,'sk-axis')}</g>
  <circle cx="${cx}" cy="${cy}" r="${r}" class="sk-outline"/>
  ${line(cx,top,410,top,'sk-ext')}${line(cx,bot,410,bot,'sk-ext')}${line(410,top,410,bot,'sk-dim')}${text(421,cy+5,'Ø D')}</svg>`;
 }
 const state=!valid?'Livello fuori intervallo o non valido: mostro solo la geometria.':hh===0?'Recipiente vuoto.':hh===H?(open?'Tank pieno fino al bordo.':'Recipiente pieno: nessun pelo libero.'):'Riempimento parziale.';
 return `<figcaption><strong>${esc(name)}</strong> · ${horizontal?'Sezione longitudinale':'Sezione verticale'}${box?' (vista frontale)':''}<br>${state}</figcaption>${svg}${plan}<div class="sk-key"><span><i class="sk-swatch"></i> Liquido</span><span><i class="sk-swatch sk-surface"></i> Pelo libero</span></div><dl class="sk-quotes">${info.map(([k,v])=>`<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>`;
}
if(typeof module!=='undefined'&&module.exports)module.exports=sketch;
else root.aiutoSketch=sketch;
})(globalThis);
