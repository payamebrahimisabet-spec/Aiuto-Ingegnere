// Regressione e interpolazione di dati (x, y) per la sezione 6.7.
(()=>{
'use strict';
// Minimi quadrati con QR di Householder e colonne normalizzate: A (n×m), b (n) → coefficienti.
function lsq(A,b){
 const n=A.length,m=A[0].length,s=[];for(let j=0;j<m;j++){let q=0;for(let i=0;i<n;i++)q+=A[i][j]**2;s[j]=Math.sqrt(q)||1;}
 const R=A.map(r=>r.map((v,j)=>v/s[j])),y=b.slice();
 for(let k=0;k<m;k++){
  let nr=0;for(let i=k;i<n;i++)nr+=R[i][k]**2;nr=Math.sqrt(nr);if(nr===0)return null;
  const al=R[k][k]>0?-nr:nr,v=[];for(let i=0;i<n;i++)v[i]=i<k?0:R[i][k];v[k]-=al;
  let vv=0;for(let i=k;i<n;i++)vv+=v[i]*v[i];if(vv===0)continue;
  for(let j=k;j<m;j++){let d=0;for(let i=k;i<n;i++)d+=v[i]*R[i][j];d=2*d/vv;for(let i=k;i<n;i++)R[i][j]-=d*v[i];}
  let d=0;for(let i=k;i<n;i++)d+=v[i]*y[i];d=2*d/vv;for(let i=k;i<n;i++)y[i]-=d*v[i];
 }
 const c=new Array(m);for(let k=m-1;k>=0;k--){if(Math.abs(R[k][k])<1e-13*Math.abs(R[0][0]))return null;let t=y[k];for(let j=k+1;j<m;j++)t-=R[k][j]*c[j];c[k]=t/R[k][k];}
 return c.map((v,j)=>v/s[j]);
}
const sum=a=>a.reduce((s,v)=>s+v,0);
// Bontà dell'adattamento sui valori di y originali.
function stats(xs,ys,f,p){
 const n=xs.length,yb=sum(ys)/n,res=xs.map((x,i)=>ys[i]-f(x)),sse=sum(res.map(r=>r*r)),sst=sum(ys.map(y=>(y-yb)**2));
 const r2=sst>0?1-sse/sst:1,adj=n-p-1>0?1-(1-r2)*(n-1)/(n-p-1):NaN;
 return {r2,adj,rmse:Math.sqrt(sse/n),maxe:Math.max(...res.map(Math.abs)),maxr:Math.max(...res.map((r,i)=>ys[i]!==0?Math.abs(r/ys[i]):0))};
}
const MODELS={
 lin:{name:'Lineare',eq:'y = a + b·x',need:2},
 p2:{name:'Polinomiale di 2° grado',eq:'y = a + b·x + c·x²',need:3,deg:2},
 p3:{name:'Polinomiale di 3° grado',eq:'y = a + b·x + c·x² + d·x³',need:4,deg:3},
 p4:{name:'Polinomiale di 4° grado',eq:'y = a + b·x + … + e·x⁴',need:5,deg:4},
 p5:{name:'Polinomiale di 5° grado',eq:'y = a + b·x + … + f·x⁵',need:6,deg:5},
 p6:{name:'Polinomiale di 6° grado',eq:'y = a + b·x + … + g·x⁶',need:7,deg:6},
 exp:{name:'Esponenziale',eq:'y = a·e^(b·x)',need:2},
 pow:{name:'Potenza',eq:'y = a·x^b',need:2},
 log:{name:'Logaritmica in x',eq:'y = a + b·ln(x)',need:2},
 inv:{name:'Iperbolica',eq:'y = a + b/x',need:2},
 arr:{name:'Arrhenius / Clausius-Clapeyron',eq:'y = a·e^(b/x)',need:2},
 ant:{name:'Antoine',eq:'log₁₀(y) = A − B/(C + x)',need:3},
 pw:{name:'Lineare a tratti (interpolazione)',eq:'segmenti tra i punti',need:2,interp:true},
 spl:{name:'Spline cubica naturale (interpolazione)',eq:'cubica a tratti per i punti',need:3,interp:true}
};
const L=['a','b','c','d','e','f','g'];
// Trasformazioni di y: il modello si adatta su g(y) e la curva torna in y con l'inversa.
const TR={none:{g:y=>y,inv:v=>v,lab:'y'},log10:{g:Math.log10,inv:v=>10**v,lab:'log₁₀(y)'},ln:{g:Math.log,inv:Math.exp,lab:'ln(y)'}};
// Modelli in cui la trasformazione di y è già nella forma (o la scelta riguarda solo la base del logaritmo, Antoine).
const OWN={exp:1,pow:1,arr:1};
function form(id,tr='none'){
 const M=MODELS[id];if(M.interp)return M.eq;
 if(OWN[id]){if(tr==='none')return M.eq;const L=tr==='ln'?'ln':'log₁₀';return {exp:`${L}(y) = a + b·x`,pow:`${L}(y) = a + b·${L}(x)`,arr:`${L}(y) = a + b/x`}[id];}
 if(id==='ant')return `${tr==='ln'?'ln':'log₁₀'}(y) = A − B/(C + x)`;
 return M.eq.replace(/^y =/,TR[tr].lab+' =');
}
// Adatta il modello; restituisce {f, coef:[[nome,valore]], err} oppure {err}.
function fit(id,xs,ys,tr='none'){
 // Modelli già logaritmici: stessa curva, coefficienti espressi nella forma logaritmica scelta.
 if(tr!=='none'&&OWN[id]){const r=fit(id,xs,ys,'none');if(r.err)return r;const a=r.coef[0][1],b=r.coef[1][1],lg=tr==='ln'?Math.log:Math.log10,k=tr==='ln'?1:1/Math.LN10;
  return {...r,coef:[['a',lg(a)],['b',id==='pow'?b:b*k]],tr};}
 if(tr!=='none'&&!OWN[id]&&id!=='ant'){
  if(!ys.every(v=>v>0))return {err:'Per adattare il logaritmo di y servono y > 0.'};
  const T=TR[tr],r=fit(id,xs,ys.map(T.g),'none');if(r.err)return r;
  const g=r.f,f=x=>T.inv(g(x));return {f,coef:r.coef,stats:stats(xs,ys,f,r.coef.length?r.coef.length-1:0),model:MODELS[id],tr};
 }
 const M=MODELS[id],n=xs.length;
 if(n<M.need)return {err:`Servono almeno ${M.need} punti.`};
 if(new Set(xs).size<Math.min(n,M.need))return {err:'Servono valori di x diversi tra loro.'};
 const pos=a=>a.every(v=>v>0);
 let f,coef;
 if(id==='lin'||M.deg){const d=M.deg||1,c=lsq(xs.map(x=>Array.from({length:d+1},(_,j)=>x**j)),ys);if(!c)return {err:'Sistema mal condizionato: prova un grado più basso.'};f=x=>c.reduce((s,v,j)=>s+v*x**j,0);coef=c.map((v,j)=>[L[j],v]);}
 else if(id==='exp'){if(!pos(ys))return {err:'Serve y > 0.'};const c=lsq(xs.map(x=>[1,x]),ys.map(Math.log));f=x=>Math.exp(c[0])*Math.exp(c[1]*x);coef=[['a',Math.exp(c[0])],['b',c[1]]];}
 else if(id==='pow'){if(!pos(ys)||!pos(xs))return {err:'Servono x > 0 e y > 0.'};const c=lsq(xs.map(x=>[1,Math.log(x)]),ys.map(Math.log));f=x=>Math.exp(c[0])*x**c[1];coef=[['a',Math.exp(c[0])],['b',c[1]]];}
 else if(id==='log'){if(!pos(xs))return {err:'Serve x > 0.'};const c=lsq(xs.map(x=>[1,Math.log(x)]),ys);f=x=>c[0]+c[1]*Math.log(x);coef=[['a',c[0]],['b',c[1]]];}
 else if(id==='inv'){if(xs.some(x=>x===0))return {err:'Serve x ≠ 0.'};const c=lsq(xs.map(x=>[1,1/x]),ys);f=x=>c[0]+c[1]/x;coef=[['a',c[0]],['b',c[1]]];}
 else if(id==='arr'){if(!pos(ys)||xs.some(x=>x===0))return {err:'Servono y > 0 e x ≠ 0.'};const c=lsq(xs.map(x=>[1,1/x]),ys.map(Math.log));f=x=>Math.exp(c[0]+c[1]/x);coef=[['a',Math.exp(c[0])],['b',c[1]]];}
 else if(id==='ant'){
  if(!pos(ys))return {err:'Serve y > 0.'};const LG=tr==='ln'?Math.log:Math.log10,EX=tr==='ln'?Math.exp:v=>10**v,ly=ys.map(LG),xmin=Math.min(...xs),xmax=Math.max(...xs);
  // Per C fissato il modello è lineare in A e B; C si cerca con la sezione aurea in un intervallo ampio.
  const at=C=>{const c=lsq(xs.map(x=>[1,-1/(C+x)]),ly);if(!c)return [Infinity];return [sum(xs.map((x,i)=>(ly[i]-c[0]+c[1]/(C+x))**2)),c];};
  const span=Math.max(xmax-xmin,1),lo0=-xmin+span*1e-3,hi0=-xmin+span*1e3;
  let best=[Infinity],bc=0;for(let k=0;k<=200;k++){const C=lo0+(hi0-lo0)*(k/200)**3,r=at(C);if(r[0]<best[0]){best=r;bc=C;}}
  let a=Math.max(lo0,bc-(hi0-lo0)/150),b=Math.min(hi0,bc+(hi0-lo0)/150);const g=(Math.sqrt(5)-1)/2;
  for(let k=0;k<120;k++){const c1=b-g*(b-a),c2=a+g*(b-a);if(at(c1)[0]<at(c2)[0])b=c2;else a=c1;}
  const C=(a+b)/2,[,c]=at(C);if(!c)return {err:'Antoine non converge con questi dati.'};
  f=x=>EX(c[0]-c[1]/(C+x));coef=[['A',c[0]],['B',c[1]],['C',C]];
 }
 else if(id==='pw'||id==='spl'){
  const o=xs.map((x,i)=>[x,ys[i]]).sort((p,q)=>p[0]-q[0]);
  for(let i=1;i<o.length;i++)if(o[i][0]===o[i-1][0])return {err:'Per interpolare, le x devono essere tutte diverse.'};
  const X=o.map(p=>p[0]),Y=o.map(p=>p[1]),N=X.length,seg=x=>{let i=1;while(i<N-1&&x>X[i])i++;return i;};
  if(id==='pw')f=x=>{const i=seg(x);return Y[i-1]+(Y[i]-Y[i-1])*(x-X[i-1])/(X[i]-X[i-1]);};
  else{
   const h=X.slice(1).map((x,i)=>x-X[i]),Mm=new Array(N).fill(0),al=[0],mu=[0],z=[0];
   for(let i=1;i<N-1;i++){const l=2*(X[i+1]-X[i-1])-h[i-1]*mu[i-1];mu[i]=h[i]/l;z[i]=(3*((Y[i+1]-Y[i])/h[i]-(Y[i]-Y[i-1])/h[i-1])-h[i-1]*z[i-1])/l;}
   const c=new Array(N).fill(0);for(let j=N-2;j>=1;j--)c[j]=z[j]-mu[j]*c[j+1];
   f=x=>{const i=seg(x)-1,dx=x-X[i],b=(Y[i+1]-Y[i])/h[i]-h[i]*(c[i+1]+2*c[i])/3,d=(c[i+1]-c[i])/(3*h[i]);return Y[i]+b*dx+c[i]*dx*dx+d*dx**3;};
  }
  coef=[];
 }
 const p=M.interp?0:coef.length-1;
 return {f,coef,stats:stats(xs,ys,f,p),model:M,tr:id==='ant'?tr:'none'};
}
// x per un y dato, per bisezione nell'intervallo [a, b] (prende la prima radice trovata).
function solveX(f,y,a,b){
 const N=400;let pa=a,fa=f(a)-y;
 for(let k=1;k<=N;k++){const x=a+(b-a)*k/N,fx=f(x)-y;if(Number.isFinite(fa)&&Number.isFinite(fx)&&(fa===0||fa*fx<=0)){let lo=pa,hi=x,flo=fa;for(let i=0;i<80;i++){const m=(lo+hi)/2,fm=f(m)-y;if((fm>0)===(flo>0)){lo=m;flo=fm;}else hi=m;}return (lo+hi)/2;}pa=x;fa=fx;}
 return null;
}
const api={TR,OWN,form,MODELS,lsq,fit,solveX,stats};
if(typeof module!=='undefined')module.exports=api;else window.aiutoReg=api;
})();
