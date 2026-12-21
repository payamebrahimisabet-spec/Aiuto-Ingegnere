/* Sketch parametrico. Ogni sigla (data-k) è la stessa mostrata accanto al campo da compilare. */
(function(root){
'use strict';
const heads=typeof module!=='undefined'&&module.exports?require('./heads.js'):root.aiutoHeads;
const fmt=new Intl.NumberFormat('it-IT',{maximumSignificantDigits:8});
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
const line=(x,y,x2,y2,cls)=>`<line x1="${x}" y1="${y}" x2="${x2}" y2="${y2}" class="${cls}"/>`;
const text=(x,y,t,cls='')=>`<text x="${x}" y="${y}" class="${cls}">${esc(t)}</text>`;
const group=(k,s)=>`<g class="sk-d" data-k="${k}">${s}</g>`;
const label=k=>/^(D|Db|d[ABF])$/.test(k)?'Ø '+k:k;
// Quota con frecce; se lo spazio è poco, solo tacche.
function span(x,y,x2,y2){
 const hor=y===y2, len=Math.abs(hor?x2-x:y2-y), s=len<20?0:7, out=line(x,y,x2,y2,'sk-dim');
 if(!s)return out+(hor?line(x,y-5,x,y+5,'sk-dim')+line(x2,y-5,x2,y+5,'sk-dim'):line(x-5,y,x+5,y,'sk-dim')+line(x-5,y2,x+5,y2,'sk-dim'));
 const tip=(a,b,d)=>`<path class="sk-arrow" d="${hor?`M${a} ${b}l${d*s} -3.5v7Z`:`M${a} ${b}l-3.5 ${d*s}h7Z`}"/>`, dir=(hor?x2>x:y2>y)?1:-1;
 return out+tip(x,y,dir)+tip(x2,y2,-dir);
}
// Quota orizzontale all'altezza y; at = 'up' | 'down' | 'right'.
const dimH=(k,x,x2,y,ya,yb,at='up')=>group(k,line(x,ya,x,y,'sk-ext')+line(x2,yb,x2,y,'sk-ext')+span(x,y,x2,y)+(at==='right'?text(Math.max(x,x2)+10,y+6,label(k)):text((x+x2)/2,y+(at==='down'?23:Math.abs(x2-x)<20?-11:-8),label(k),'sk-center')));
const dimV=(k,y,y2,x,xa,xb,side='right',ty=(y+y2)/2+6)=>group(k,line(xa,y,x,y,'sk-ext')+line(xb,y2,x,y2,'sk-ext')+span(x,y,x,y2)+text(x+(side==='right'?10:-10),ty,label(k),side==='right'?'':'sk-end'));
const mark=(k,x,y,tx,ty,t,cls='')=>group(k,line(x,y,tx,ty+5,'sk-ext')+`<circle cx="${x}" cy="${y}" r="3.5" class="sk-dot"/>`+text(tx,ty,t,cls));

function sketch(g,max,h,unit,name,boot,options={}){
 const {kind}=g, schema=!!options.schema, horizontal=kind==='horizontal', vertical=kind==='vertical', box=kind==='box', sphere=kind==='sphere', open=(kind==='tank'||box)&&!g.closed;
 if(horizontal&&g.boot&&!boot&&typeof module!=='undefined'&&module.exports)boot=require('./geometry.js')({...g,h:0}).boot;
 if(!g.boot)boot=null;
 const D=g.diameter,R=D/2,L=g.length,H=max,CX=300;
 const a=horizontal||vertical?heads.profile(g.a,R):null, b=a?heads.profile(g.b,R):null;
 const W=horizontal?a.d+L+b.d:box?L:D, drop=boot?boot.drop:0;
 const scale=Math.min(390/W,(boot?235:215)/H), top=a?86:56;
 const X=x=>CX+(x-W/2)*scale, Y=y=>top+(H-y)*scale; // y dal punto interno più basso
 const x0=X(0),x1=X(W),y0=Y(0),y1=Y(H),yS=Y(drop);
 const pa=a?heads.points(a):[], pb=b?heads.points(b):[], rev=(arr,fn)=>arr.slice().reverse().map(fn), m=drop+R;
 let pts=[[0,H],[0,0],[W,0],[W,H]];
 if(horizontal){
  const c=boot?a.d+boot.pos:0, ph=boot?heads.points(boot.head):[];
  pts=[...pa.map(([x,r])=>[x,m-r]),...(boot?[[c-boot.r,drop],...rev(ph,([x,r])=>[c-r,x]),...ph.map(([x,r])=>[c+r,x]),[c+boot.r,drop]]:[]),...rev(pb,([x,r])=>[W-x,m-r]),...pb.map(([x,r])=>[W-x,m+r]),...rev(pa,([x,r])=>[x,m+r])];
 }else if(vertical)pts=[...pa.map(([x,r])=>[R-r,x]),...rev(pb,([x,r])=>[R-r,H-x]),...pb.map(([x,r])=>[R+r,H-x]),...rev(pa,([x,r])=>[R+r,x])];
 const coords=pts.map(([x,y])=>`${X(x)},${Y(y)}`).join(' ');
 const mask=sphere?`<circle cx="${CX}" cy="${Y(R)}" r="${R*scale}"/>`:`<polygon points="${coords}"/>`, outline=open?`<polyline points="${coords}"/>`:mask;
 const valid=Number.isFinite(h)&&h>=0&&h<=H+1e-12*H, hh=valid?(Math.abs(H-h)<=1e-14*H?H:Math.min(H,h)):0, wet=valid&&hh>0, yL=Y(hh), surface=wet&&(hh<H||open);
 const U={m:1,mm:.001,ft:.3048,in:.0254}[unit]||1, q=n=>`${fmt.format(n/U)} ${unit}`;
 const dims=[],guides=[],info=[],add=(k,v)=>info.push([k,v]);
 let bottom=y0;
 if(horizontal){
  const t1=X(a.d),t2=X(a.d+L);
  dims.push(dimH('L',t1,t2,28,y1,y1),dimV('D',y1,yS,x1+30,t2,t2));
  for(const [P,k,xe,xt,s] of [[a,'A',x0,t1,1],[b,'B',x1,t2,-1]]){
   if(P.d>0)dims.push(dimH(k,Math.min(xe,xt),Math.max(xe,xt),28,Y(m+P.tip),y1));
   if(heads.curved(P.type)){
    const xj=xt-s*P.flange*scale;
    dims.push(P.flange>0?dimH('c'+k,Math.min(xj,xt),Math.max(xj,xt),64,y1,y1):mark('c'+k,xt,y1,xt+s*14,66,`c${k} = 0`,s>0?'':'sk-end'));
    if(P.flange>0)guides.push(line(xj,y1,xj,yS,'sk-joint'));
   }
   if(P.type==='cone'){const xi=xe+s*7;dims.push(P.tip>0?dimV('d'+k,Y(m+P.tip),Y(m-P.tip),xi,xe,xe,s>0?'right':'left'):group('d'+k,`<circle cx="${xe}" cy="${Y(m)}" r="3.5" class="sk-dot"/>`+text(xe+s*24,Y(m)-6,`d${k} = 0`,s>0?'':'sk-end')));}
   guides.push(line(xt,y1,xt,yS,'sk-joint'));
  }
  guides.push(line(x0,Y(m),x1,Y(m),'sk-axis'));
  if(boot){
   const c=X(a.d+boot.pos),r=boot.r*scale,F=boot.head,yt=Y(F.d),side=c+r+28;
   guides.push(line(c,yS,c,y0,'sk-axis'),line(c-r,yS,c+r,yS,'sk-joint'),line(c-r,yt,c+r,yt,'sk-joint'));
   dims.push(dimH('X',t1,c,yS+Math.min(34,(y0-yS)*.6),yS,yS,'down'));
   dims.push(dimV('Lb',yS,yt,side,c+r,c+r));
   const yLb=(yS+yt)/2+6;
   if(F.d>0)dims.push(dimV('F',yt,y0,side,c+r,c+F.tip*scale,'right',Math.max((yt+y0)/2+6,yLb+24)));
   if(heads.curved(F.type))dims.push(F.flange>0?dimV('cF',yt,Y(F.dish),side+56,c+r,c+r):mark('cF',c+r,yt,side+42,Math.max((yt+y0)/2+6,yLb+24),'cF = 0'));
   if(F.type==='cone')dims.push(F.tip>0?dimH('dF',c-F.tip*scale,c+F.tip*scale,y0+16,y0,y0,'right'):mark('dF',c,y0,c+r+14,y0+26,'dF = 0'));
   bottom=y0+(F.type==='cone'?40:20);
   dims.push(dimH('Db',c-r,c+r,bottom,yt,yt,'down'));bottom+=24;
   guides.push();
  }
 }else if(vertical){
  const t1=Y(a.d),t2=Y(a.d+L);
  dims.push(dimH('D',x0,x1,26,t2,t2),dimV('L',t2,t1,x1+72,x1,x1));
  for(const [P,k,ye,yt,s] of [[a,'A',y0,t1,-1],[b,'B',y1,t2,1]]){
   if(P.d>0)dims.push(dimV(k,Math.min(ye,yt),Math.max(ye,yt),x1+72,s<0?x1:X(R+P.tip),s<0?X(R+P.tip):x1));
   if(heads.curved(P.type)){
    const yj=yt-s*P.flange*scale;
    dims.push(P.flange>0?dimV('c'+k,Math.min(yj,yt),Math.max(yj,yt),x1+20,x1,x1):group('c'+k,`<circle cx="${x0}" cy="${yt}" r="3.5" class="sk-dot"/>`+text(x0-10,yt+(s>0?2:-4),`c${k} = 0`,'sk-end')));
    if(P.flange>0)guides.push(line(x0,yj,x1,yj,'sk-joint'));
   }
   if(P.type==='cone')dims.push(P.tip>0?dimH('d'+k,X(R-P.tip),X(R+P.tip),s<0?y0+18:y1-14,ye,ye,'right'):mark('d'+k,CX,ye,CX+30,s<0?y0+22:y1-12,`d${k} = 0`));
   guides.push(line(x0,yt,x1,yt,'sk-joint'));
  }
  guides.push(line(CX,y1,CX,y0,'sk-axis'));bottom+=a.type==='cone'?22:0;
 }else if(sphere){dims.push(dimH('D',x0,x1,26,Y(R),Y(R)));guides.push(line(CX,y1,CX,y0,'sk-axis'));}
 else{dims.push(dimH(box?'L':'D',x0,x1,28,y1,y1),dimV('H',y1,y0,x1+30,x1,x1));if(!box)guides.push(line(CX,y1,CX,y0,'sk-axis'));}
 if(wet)dims.push(dimV('h',yL,y0,x0-(vertical&&(a.type!=='cone'||b.type!=='cone')&&!schema?78:vertical?40:28),x0,boot?X(a.d+boot.pos):x0,'left'));

 // Dati testuali
 const headText=P=>{
  if(P.type==='flat')return 'Piano';
  if(P.type==='cone')return `${P.tip===0?'Conico a punta':'Tronco-conico'} · profondità ${q(P.d)} · Ø terminale ${q(2*P.tip)}`;
  return `${heads.labels[P.type]} · parte curva ${q(P.dish)} · bordo dritto ${q(P.flange)}`+(P.crown?` · Rc ${q(P.crown)} · r ${q(P.knuckle)}`:'')+(P.outside?` · Ø esterno di riferimento ${q(P.outside)}`:'');
 };
 add(box?'L · Lunghezza':'Ø D · Diametro interno',q(W===L&&box?L:D));
 if(box)add('B · Larghezza',q(g.width));
 if(a){add('L · Tratto cilindrico',q(L));add('A · Fondo '+(horizontal?'sinistro':'inferiore'),headText(a));add('B · Fondo '+(horizontal?'destro':'superiore'),headText(b));add(horizontal?'Lunghezza interna totale':'Altezza interna totale',q(horizontal?W:H));}
 else if(!sphere){add('H · Altezza',q(H));add('Sommità',open?'Aperta':'Tetto piano');}
 if(boot){add('Ø Db · Diametro interno boot',q(2*boot.r));add('Lb · Altezza dritta del boot',q(boot.len));add('X · Asse del boot dall’inizio di L',q(boot.pos));add('F · Fondo del boot',headText(boot.head));add('Altezza del mantello sopra il fondo del boot',q(drop));}
 add('h · Livello',valid?q(hh):'Non inserito o non valido');

 const VH=Math.ceil(bottom+26), viewName=boot?'Vista laterale longitudinale':horizontal?'Sezione longitudinale':box?'Sezione verticale (vista frontale)':'Sezione verticale';
 const svg=`<svg class="vessel-sketch" viewBox="0 0 620 ${VH}" role="img" aria-label="${esc(name)}: ${viewName.toLowerCase()} con le sigle delle quote"><defs><clipPath id="sk-clip">${mask}</clipPath></defs><g clip-path="url(#sk-clip)"><rect x="${x0}" y="${y1}" width="${x1-x0}" height="${y0-y1}" class="sk-interior"/>${wet?`<rect x="${x0}" y="${yL}" width="${x1-x0}" height="${y0-yL}" class="sk-liquid"/>`:''}${surface?line(x0,yL,x1,yL,'sk-interface'):''}${guides.join('')}</g><g class="sk-outline">${outline}</g>${dims.join('')}</svg>`;
 let plan='';
 if(box){
  const ps=Math.min(300/W,100/g.width),pw=W*ps,pd=g.width*ps,px=CX-pw/2,py=16;
  plan=`<div class="sk-view-label">Pianta</div><svg class="vessel-sketch sk-plan" viewBox="0 0 620 ${pd+72}" role="img" aria-label="Pianta del tank: lunghezza L e larghezza B"><rect x="${px}" y="${py}" width="${pw}" height="${pd}" class="sk-outline"/>${dimH('L',px,px+pw,py+pd+18,py+pd,py+pd,'down')}${dimV('B',py,py+pd,px+pw+28,px+pw,px+pw)}</svg>`;
 }else if(horizontal&&!boot&&!schema){
  const r=68,cy=80,yl=cy+r-(hh/H)*2*r;
  plan=`<div class="sk-view-label">Sezione trasversale nel mantello</div><svg class="vessel-sketch sk-plan" viewBox="0 0 620 160" role="img" aria-label="Sezione trasversale nel tratto cilindrico"><defs><clipPath id="sk-cross-clip"><circle cx="${CX}" cy="${cy}" r="${r}"/></clipPath></defs><g clip-path="url(#sk-cross-clip)"><rect x="${CX-r}" y="${cy-r}" width="${2*r}" height="${2*r}" class="sk-interior"/>${wet?`<rect x="${CX-r}" y="${yl}" width="${2*r}" height="${cy+r-yl}" class="sk-liquid"/>`:''}${surface?line(CX-r,yl,CX+r,yl,'sk-interface'):''}</g><circle cx="${CX}" cy="${cy}" r="${r}" class="sk-outline"/>${dimV('D',cy-r,cy+r,400,CX,CX)}</svg>`;
 }
 const z=hh-drop;
 const state=schema?'Schema delle sigle, non in scala: quote mancanti o impossibili.':!valid?'Livello h non inserito o non valido: mostro solo la geometria.':hh===0?'Recipiente vuoto.':hh===H?(open?'Tank pieno fino al bordo.':'Recipiente pieno: nessun pelo libero.'):boot?(z<0?'Liquido confinato nel boot.':z===0?'Liquido al punto più basso del mantello.':'Liquido nel boot e nel vessel.'):'Riempimento parziale.';
 const data=schema?'':`<dl class="sk-quotes">${info.map(([k,v])=>`<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>`;
 return `<figcaption><strong>${esc(name)}</strong> · ${viewName}<br>${state}</figcaption>${svg}${box?plan:''}${data?`<details class="sk-more"><summary>Dati del disegno</summary>${box?'':plan}<div class="sk-key"><span><i class="sk-swatch"></i> Liquido</span><span><i class="sk-swatch sk-surface"></i> Pelo libero</span></div>${data}</details>`:''}`;
}
if(typeof module!=='undefined'&&module.exports)module.exports=sketch;
else root.aiutoSketch=sketch;
})(globalThis);
