/* Aiuto Ingegnere v0.2.3 | quote interne SI */
(function(root){
'use strict';
const P=Math.PI, disk=r=>P*r*r;
const heads=typeof module!=='undefined'&&module.exports?require('./heads.js'):root.aiutoHeads;
function dim(x,label,zero=false){
 if(!Number.isFinite(x)||x>1e6||(zero?x<0:x<1e-6)) throw new Error(label+': valore fuori intervallo.');
 return x;
}
function level(h,max){if(!Number.isFinite(h)||h<0||h>max)throw new Error('Il livello deve essere compreso tra 0 e '+new Intl.NumberFormat('it-IT',{maximumSignificantDigits:12}).format(max)+' m.');}
function segment(r,y){
 if(r===0||y<=-r)return [0,0,0];
 if(y>=r)return [disk(r),2*P*r,0];
 const s=Math.sqrt(Math.max(0,(r-y)*(r+y))), t=Math.atan2(s,Math.abs(y));
 const a=r*r*(t<0.01?t**3*(2/3+t*t*(-2/15+t*t*4/315)):t-Math.sin(t)*Math.cos(t));
 return [y>0?disk(r)-a:a,2*r*(y>0?P-t:t),2*s];
}
// Simpson composito con cambio di variabile per regolarizzare le tangenti.
function integral(fn,a,b){
 if(b<=a)return 0;
 const n=256, step=P/(2*n), w=b-a;
 let sum=0;
 for(let i=1;i<n;i++){
  const t=i*step,s=Math.sin(t),c=Math.cos(t);
  sum+=(i%2?4:2)*fn(a+w*s*s)*2*w*s*c;
 }
 return sum*step/3;
}
function head(headData,R){
 if(!headData||headData.type==='flat')return {d:0,r:R};
 if(headData.type!=='cone')throw new Error('Tipo di fondo non supportato.');
 const d=dim(headData.depth,'Profondità assiale'),r=dim(headData.tipDiameter,'Diametro terminale',true)/2;
 if(r>=R)throw new Error('Il diametro terminale deve essere minore del diametro del mantello.');
 return {d,r};
}
const frustum=(a,b,l)=>P*l*(a*a+a*b+b*b)/3;
const lateral=(a,b,l)=>P*(a+b)*Math.hypot(l,b-a);
// Motore per vessel con almeno un fondo bombato. I casi preesistenti restano invariati.
function dishedVessel(g,R,L){
 const {kind,h}=g, horizontal=kind==='horizontal', A=heads.profile(g.a,R), B=heads.profile(g.b,R);
 const max=horizontal?2*R:A.d+L+B.d;level(h,max);
 const y=h-R, parts=[];let free=0;
 const add=(name,v,a,vl,aw)=>parts.push({name,v,a,vl,aw});
 function addHead(H,first){
  const name=horizontal?(first?'Fondo sinistro':'Fondo destro'):(first?'Fondo inferiore':'Fondo superiore');
  const cap=disk(H.tip);let v=0,a=cap,vl=0,aw=horizontal?segment(H.tip,y)[0]:first&&h>0?cap:0;
  const z=first?h:max-h;
  for(const piece of H.pieces){
   const dv=t=>{const [,r,dx]=piece(t);return disk(r)*dx;};
   const da=t=>{const [,r,,ds]=piece(t);return 2*P*r*ds;};
   v+=integral(dv,0,1);a+=integral(da,0,1);
   if(h===0||h===max)continue;
   if(horizontal){
    const t0=heads.cut(piece,1,Math.abs(y));
    if(y>0){vl+=integral(dv,0,t0);aw+=integral(da,0,t0);}
    vl+=integral(t=>{const [,r,dx]=piece(t);return segment(r,y)[0]*dx;},t0,1);
    aw+=integral(t=>{const [,r,,ds]=piece(t);return segment(r,y)[1]*ds;},t0,1);
    free+=integral(t=>{const [,r,dx]=piece(t);return segment(r,y)[2]*dx;},t0,1);
   }else{
    const t0=heads.cut(piece,0,z), start=first?0:t0, end=first?t0:1;
    vl+=integral(dv,start,end);aw+=integral(da,start,end);
   }
  }
  add(name,v,a,h===0?0:h===max?v:Math.min(v,Math.max(0,vl)),h===0?0:h===max?a:Math.min(a,Math.max(0,aw)));
 }
 if(horizontal){
  const [area,arc,chord]=segment(R,y);
  add('Mantello',disk(R)*L,2*P*R*L,area*L,arc*L);free=chord*L;
  addHead(A,true);addHead(B,false);
 }else{
  addHead(A,true);
  const wet=Math.max(0,Math.min(L,h-A.d));
  add('Mantello',disk(R)*L,2*P*R*L,h===max?disk(R)*L:disk(R)*wet,h===max?2*P*R*L:2*P*R*wet);
  addHead(B,false);
  if(h>0&&h<max)free=disk(h<A.d?heads.radiusAt(A,h):h>A.d+L?heads.radiusAt(B,max-h):R);
 }
 const sum=k=>parts.reduce((s,p)=>s+p[k],0), v=sum('v'),a=sum('a'),vl=sum('vl'),aw=sum('aw');
 return {max,v,a,vl,aw,free,fill:100*vl/v,parts};
}
// Boot verticale centrato trasversalmente, innesto a sella sul mantello.
function withBoot(g){
 const R=dim(g.diameter,'Diametro interno del vessel')/2, L=dim(g.length,'Tratto cilindrico');
 const b=g.boot, r=dim(b.diameter,'Diametro interno del boot')/2, len=dim(b.length,'Tratto cilindrico del boot');
 if(r>=R)throw new Error('Il diametro del boot deve essere minore del diametro del vessel.');
 let pos=b.position??L/2;
 // Tolleranza per l'arrotondamento m/mm: un boot a filo del mantello è ammesso.
 const tol=1e-9*L;
 if(L<2*r-tol||!Number.isFinite(pos)||pos<r-tol||pos>L-r+tol)throw new Error('L’apertura del boot deve rientrare interamente nel mantello cilindrico.');
 pos=Math.max(r,Math.min(L-r,pos));
 const head=heads.profile(b.head,r), drop=len+head.d, max=drop+2*R;
 level(g.h,max);
 const z=g.h===max?2*R:g.h-drop;
 const main=geometry({...g,boot:null,h:Math.max(0,Math.min(2*R,z))});
 const boot=geometry({kind:'vertical',diameter:2*r,length:len,h:Math.max(0,Math.min(drop,g.h)),a:b.head});
 const saddle=y=>y*y/(R+Math.sqrt((R-y)*(R+y)));
 const join=saddle(r), full=z>=join;
 const cut=z<=0?0:full?r:Math.min(r,Math.sqrt(z*(2*R-z)));
 const angle=Math.asin(cut/r), half=P/2;
 const chordWeight=t=>4*r*r*Math.cos(t)**2;
 const zs=t=>saddle(r*Math.sin(t));
 const holeDensity=t=>chordWeight(t)*R/Math.sqrt((R-r*Math.sin(t))*(R+r*Math.sin(t)));
 const hole=integral(holeDensity,0,half), wetHole=full?hole:integral(holeDensity,0,angle);
 const extV=integral(t=>chordWeight(t)*zs(t),0,half);
 const extVL=full?extV:z>0?integral(t=>chordWeight(t)*zs(t),0,angle)+z*integral(chordWeight,angle,half):0;
 const extA=4*r*integral(zs,0,half);
 const extAW=full?extA:z>0?4*r*(integral(zs,0,angle)+z*(half-angle)):0;
 const free=main.free+(z<0?boot.free:full?0:integral(chordWeight,angle,half));
 const parts=main.parts.map(p=>p.name==='Mantello'?{...p,a:p.a-hole,aw:Math.max(0,p.aw-wetHole)}:p);
 const body=boot.parts.find(p=>p.name==='Mantello'), end=boot.parts.find(p=>p.name==='Fondo inferiore');
 parts.push({...body,name:'Boot · mantello e raccordo',v:body.v+extV,vl:body.vl+extVL,a:body.a+extA,aw:body.aw+extAW},{...end,name:'Boot · fondo'});
 const sum=k=>parts.reduce((s,p)=>s+p[k],0), v=sum('v'),a=sum('a'),vl=sum('vl'),aw=sum('aw');
 return {max,v,a,vl,aw,free,fill:100*vl/v,parts,boot:{drop,pos,r,len,join,head}};
}
function geometry(g){
 const {kind,h}=g;
 if(kind==='horizontal'&&g.boot)return withBoot(g);
 let max, parts=[], free=0;
 const add=(name,v,a,vl,aw)=>parts.push({name,v,a,vl,aw});
 if(kind==='box'){
  const l=dim(g.length,'Lunghezza'),w=dim(g.width,'Larghezza'),z=dim(g.height,'Altezza');
  max=z;level(h,max);
  add('Pareti',l*w*z,2*(l+w)*z,l*w*h,2*(l+w)*h);
  add('Fondo',0,l*w,0,h>0?l*w:0);
  if(g.closed)add('Tetto',0,l*w,0,h===max?l*w:0);
  free=h>0&&(h<max||!g.closed)?l*w:0;
 }else{
  const R=dim(g.diameter,'Diametro interno')/2;
  if(kind==='sphere'){
   max=2*R;level(h,max);
   add('Sfera',4*P*R**3/3,4*disk(R),P*h*h*(R-h/3),2*P*R*h);
   free=P*h*(2*R-h);
  }else if(kind==='tank'){
   max=dim(g.length,'Altezza cilindrica');level(h,max);
   add('Mantello',disk(R)*max,2*P*R*max,disk(R)*h,2*P*R*h);
   add('Fondo',0,disk(R),0,h>0?disk(R):0);
   if(g.closed)add('Tetto',0,disk(R),0,h===max?disk(R):0);
   free=h>0&&(h<max||!g.closed)?disk(R):0;
  }else if(kind==='vertical'||kind==='horizontal'){
   const L=dim(g.length,'Tratto cilindrico');
   if(heads.curved(g.a?.type)||heads.curved(g.b?.type))return dishedVessel(g,R,L);
   const A=head(g.a,R), B=head(g.b,R);
   if(kind==='vertical'){
    max=A.d+L+B.d;level(h,max);
    let z=0;
    for(const [name,r0,r1,l,cap] of [['Fondo inferiore',A.r,R,A.d,A.r],['Mantello',R,R,L,0],['Fondo superiore',R,B.r,B.d,B.r]]){
     const wet=Math.max(0,Math.min(l,h-z)), rw=l?r0+(r1-r0)*(wet/l):r0;
     const capWet=name==='Fondo inferiore'?h>0:h===max;
     add(name,frustum(r0,r1,l),lateral(r0,r1,l)+disk(cap),frustum(r0,rw,wet),lateral(r0,rw,wet)+(capWet?disk(cap):0));
     if(h>0&&h<max&&l&&h>=z&&h<=z+l)free=disk(rw);
     z+=l;
    }
   }else{
    max=2*R;level(h,max);
    const y=h-R;
    const [area,arc,chord]=segment(R,y);
    add('Mantello',disk(R)*L,2*P*R*L,area*L,arc*L);free=chord*L;
    for(const [name,{d,r}] of [['Fondo sinistro',A],['Fondo destro',B]]){
     const v=frustum(r,R,d),a=lateral(r,R,d)+disk(r);
     if(h===0||h===max){add(name,v,a,h===max?v:0,h===max?a:0);continue;}
     const cut=Math.min(1,Math.max(0,(Math.abs(y)-r)/(R-r||1)));
     const slant=Math.hypot(d,R-r), at=t=>segment(r+(R-r)*t,y);
     const cap=segment(r,y)[0];
     const vFull=y>0?frustum(r,r+(R-r)*cut,d*cut):0;
     const aFull=y>0?slant*P*cut*(2*r+(R-r)*cut):0;
     add(name,v,a,(d?vFull+d*integral(t=>at(t)[0],cut,1):0),cap+aFull+slant*integral(t=>at(t)[1],cut,1));
     free+=d*integral(t=>at(t)[2],cut,1);
    }
   }
  }else throw new Error('Geometria non supportata.');
 }
 if(h===0||h===max)for(const part of parts){part.vl=h===0?0:part.v;part.aw=h===0?0:part.a;}
 const sum=k=>parts.reduce((s,p)=>s+p[k],0);
 const v=sum('v'),a=sum('a'),vl=sum('vl'),aw=sum('aw');
 return {max,v,a,vl,aw,free,fill:100*vl/v,parts};
}
if(typeof module!=='undefined'&&module.exports)module.exports=geometry;
else root.aiutoGeometry=geometry;
})(globalThis);
