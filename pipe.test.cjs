const assert=require('node:assert/strict'),P=require('./pipe.js');
const near=(a,b,r)=>assert.ok(Math.abs(a-b)<=r*Math.abs(b),`${a} ≠ ${b}`);
// B36.10M: 2" sch 40 → 60,3 × 3,91, 5,44 kg/m; 6" sch 80 → 168,3 × 10,97, 42,56 kg/m; 24" STD → 609,6 × 9,53.
let r=P.pipe(2,'cs','40',7850);near(r.D,60.3,1e-9);near(r.t,3.91,1e-9);near(r.mass,5.44,2e-3);
r=P.pipe(6,'cs','80',7850);near(r.d,146.36,1e-6);near(r.mass,42.56,2e-3);
r=P.pipe(24,'cs','STD',7850);near(r.D,609.6,1e-9);near(r.t,9.53,1e-9);
assert.equal(P.pipe(2,'ss','40S',7930).t,3.91);assert.equal(P.pipe(2,'ss','160',7930),null);
// B16.5 gruppo 1.1: tabella e interpolazione; classe 150 a 120 °C = 17,7 − 0,4·1,9 = 16,94.
near(P.pmax('1.1',0,20),19.6,1e-12);near(P.pmax('1.1',0,120),16.94,1e-9);assert.equal(P.pmax('1.1',0,600),null);assert.equal(P.pmax('1.1',0,-40),undefined);
near(P.pmax('2.2',1,100),42.2,1e-12);assert.equal(P.pmax('2.1',0,550),null);near(P.pmax('2.1',1,550),23.6,1e-12);
// Temperatura massima: classe 300 gruppo 1.1 a 40 bar → tra 250 (41,9) e 300 (39,8).
near(P.tmax('1.1',1,40),250+(41.9-40)/(41.9-39.8)*50,1e-9);assert.equal(P.tmax('1.1',0,20),null);near(P.tmax('2.1',1,2),816,0);
for(const g of Object.values(P.GROUPS)){assert.equal(g.P.length,g.T.length);for(let c=0;c<7;c++)for(let i=1;i<g.T.length;i++)if(g.P[i][c]!=null)assert.ok(g.P[i][c]<=g.P[i-1][c],`${g.name} ${c} ${i}`);
 for(const row of g.P){const v=row.filter(x=>x!=null);for(let i=1;i<v.length;i++)assert.ok(v[i]>v[i-1]);}}
console.log('Test tubazioni superati.');
