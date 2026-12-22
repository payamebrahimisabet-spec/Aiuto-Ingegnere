const assert=require('node:assert/strict'),R=require('./reg.js');
const near=(a,b,t)=>assert.ok(Math.abs(a-b)<=t*Math.max(1,Math.abs(b)),`${a} ≠ ${b}`);
const xs=[1,2,3,4,5,6];
// Polinomio esatto di 3° grado.
let r=R.fit('p3',xs,xs.map(x=>1-2*x+.5*x*x+.1*x**3));[1,-2,.5,.1].forEach((v,i)=>near(r.coef[i][1],v,1e-9));near(r.stats.r2,1,1e-12);
// Retta con rumore: confronto con numpy.polyfit.
const y=[2.1,3.9,6.2,7.8,10.1,12.0];r=R.fit('lin',xs,y);near(r.coef[1][1],1.99142857143,1e-9);near(r.coef[0][1],0.0466666667,1e-8);
// Antoine dell'acqua (mmHg, °C): A 8,07131, B 1730,63, C 233,426.
const T=[1,20,40,60,80,100],P=T.map(t=>10**(8.07131-1730.63/(233.426+t)));r=R.fit('ant',T,P);near(r.coef[0][1],8.07131,1e-6);near(r.coef[2][1],233.426,1e-5);
near(R.solveX(r.f,760,0,120),100,1e-4);
// Potenza, esponenziale, Arrhenius, logaritmica, iperbolica esatte.
near(R.fit('pow',xs,xs.map(x=>3*x**1.5)).coef[1][1],1.5,1e-12);near(R.fit('exp',xs,xs.map(x=>2*Math.exp(-.3*x))).coef[1][1],-.3,1e-12);
near(R.fit('arr',[300,350,400,450],[300,350,400,450].map(x=>5e6*Math.exp(-4000/x))).coef[1][1],-4000,1e-9);
near(R.fit('log',xs,xs.map(x=>1+2*Math.log(x))).coef[1][1],2,1e-12);near(R.fit('inv',xs,xs.map(x=>4-3/x)).coef[0][1],4,1e-12);
// Interpolazioni: passano per i punti; spline naturale di dati lineari = retta.
r=R.fit('spl',xs,xs.map(x=>2*x+1));near(r.f(3.5),8,1e-12);r=R.fit('pw',[0,2],[0,4]);near(r.f(1.5),3,1e-12);
assert.ok(R.fit('pow',[0,1],[1,2]).err);assert.ok(R.fit('p3',[1,2,3],[1,2,3]).err);
// Adattamento sul logaritmo di y: ln(y) = ln 3 + 0,4·x; con log₁₀ i coefficienti si dividono per ln 10.
const ye=xs.map(x=>3*Math.exp(.4*x));r=R.fit('lin',xs,ye,'ln');near(r.coef[1][1],.4,1e-12);near(R.fit('lin',xs,ye,'log10').coef[1][1],.4/Math.LN10,1e-12);near(r.stats.r2,1,1e-12);
assert.equal(R.form('p2','ln'),'ln(y) = a + b·x + c·x²');near(R.fit('ant',T,P,'ln').coef[0][1],8.07131*Math.LN10,1e-6);
// Esponenziale in forma logaritmica: ln(y) = ln a + b·x; log₁₀(y) = log₁₀ a + (b/ln 10)·x.
r=R.fit('exp',xs,ye,'log10');near(r.coef[0][1],Math.log10(3),1e-12);near(r.coef[1][1],.4/Math.LN10,1e-12);assert.equal(R.form('pow','ln'),'ln(y) = a + b·ln(x)');
// x quasi uguali: messaggio, non blocco.
for(const id of ['lin','p2','exp','pow','log','inv','arr','ant'])assert.doesNotThrow(()=>R.fit(id,[1e6,1e6+1e-7,1e6+2e-7],[1,2,3]),id);
assert.ok(R.fit('exp',[1e6,1e6+1e-7,1e6+2e-7],[1,2,3]).err);
// Coefficienti mostrati: con le cifre indicate l'equazione ricopiata riproduce la curva entro lo 0,01%.
{const S=require('./steam.js'),x=[313,333,353,373,393,413,433,453,473,493],y=x.map(t=>S.psat(t)*10);
 for(const id of ['lin','p2','p3','p4','p5','p6','exp','arr']){const q=R.fit(id,x,y),d=R.digits(q,x),c=q.coef.map(v=>+v[1].toPrecision(d)),g=R.evalCoef(id,c);const sp=Math.max(...y);for(const t of x)near(g(t),q.f(t),Math.max(1.01e-4*Math.abs(q.f(t)),1.01e-6*sp));assert.ok(d>=6&&d<=15);}}
assert.equal(R.solveAll(x=>x*x,4,-3,3).length,2);
assert.equal(R.solveAll(x=>1/x,.013,-3,3.01).length,0);
console.log('Test regressione superati.');
// y costante: nessuna pendenza fittizia e R² non definito.
{const R=require('./reg.js'),r=R.fit('lin',[1,2,3,4],[5,5,5,5]);require('node:assert/strict').ok(r.coef[1][1]===0&&Number.isNaN(r.stats.r2)&&Math.abs(r.coef[0][1]-5)<1e-12);}
