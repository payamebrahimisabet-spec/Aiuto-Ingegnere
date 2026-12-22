const assert=require('node:assert/strict'),P=require('./pipe.js');
const near=(a,b,r)=>assert.ok(Math.abs(a-b)<=r*Math.abs(b),`${a} ≠ ${b}`);
// B36.10M: 2" sch 40 → 60,3 × 3,91, 5,44 kg/m; 6" sch 80 → 168,3 × 10,97, 42,56 kg/m; 24" STD → 610 × 9,53, 141,12 kg/m.
let r=P.pipe(2,'cs','40',7850);near(r.D,60.3,1e-9);near(r.t,3.91,1e-9);near(r.mass,5.44,2e-3);
r=P.pipe(6,'cs','80',7850);near(r.d,146.36,1e-6);near(r.mass,42.56,2e-3);
r=P.pipe(24,'cs','STD',7850);near(r.D,610,1e-9);near(r.t,9.53,1e-9);near(r.mass,141.12,2e-4);
assert.equal(P.pipe(2,'ss','40S',7930).t,3.91);assert.equal(P.pipe(2,'ss','160',7930),null);
// B16.5 gruppo 1.1: tabella e interpolazione; classe 150 a 120 °C = 17,7 − 0,4·1,9 = 16,94.
near(P.pmax('1.1',0,20),19.6,1e-12);near(P.pmax('1.1',0,120),16.94,1e-9);assert.equal(P.pmax('1.1',0,600),null);near(P.pmax('1.1',0,-40),19.6,1e-12);
near(P.pmax('2.2',1,100),42.2,1e-12);assert.equal(P.pmax('2.1',0,550),null);near(P.pmax('2.1',1,550),23.6,1e-12);
// Temperatura massima: classe 300 gruppo 1.1 a 40 bar → tra 250 (41,9) e 300 (39,8).
near(P.tmax('1.1',1,40),250+(41.9-40)/(41.9-39.8)*50,1e-9);assert.equal(P.tmax('1.1',0,20),null);near(P.tmax('2.1',1,2),816,0);
for(const g of Object.values(P.GROUPS)){assert.equal(g.P.length,g.T.length);for(let c=0;c<7;c++)for(let i=1;i<g.T.length;i++)if(g.P[i][c]!=null)assert.ok(g.P[i][c]<=g.P[i-1][c],`${g.name} ${c} ${i}`);
 for(const row of g.P){const v=row.filter(x=>x!=null);for(let i=1;i<v.length;i++)assert.ok(v[i]>v[i-1]);}}
// B31.3: A106 B 20 ksi = 137,9 MPa fino a 300 °F; a 260 °C (500 °F) 19,0 ksi (ed. 2016). 6" a 40 bar: t = P·D/2(S·E + P·Y).
near(P.allow('a106',100),137.895,1e-4);near(P.allow('a106',260),19.0*6.894757,1e-4);assert.equal(P.allow('ti2',300),null);
near(P.thickness(4,168.3,137.895,1,1,.4),4*168.3/(2*(137.895+1.6)),1e-12);near(P.pAllow(P.thickness(4,168.3,137.895,1,1,.4),168.3,137.895,1,1,.4),4,1e-9);
near(P.yCoef('f',496),.45,1e-9);near(P.yCoef('a',700),.7,1e-12);
// Dilatazione: acciaio al carbonio da 70 a 400 °F = 2,70 in/100 ft (B31.3 tabella C-1).
near(P.expansion('cs',30.48,21.1111,204.4444).dL/25.4,2.70,1e-6);
// Ai limiti accettati dal campo (−34,5 e 538 °C) la dilatazione è definita: prima il calcolo si fermava.
{const P=require('./pipe.js');for(const id in P.EXP)for(const [a,b] of [[20,538],[-34.5,20],[537.7778,20]])if(!P.expansion(id,10,a,b))throw new Error('dilatazione al limite');}
console.log('Test tubazioni superati.');
// B16.5-2020: gruppo 1.15 rivisto da 600 °C, LF3 nel gruppo 1.1, limiti dei materiali.
near(P.pmax('1.15',1,600),18.6,1e-12);near(P.pmax('1.15',5,650),41.1,1e-12);
assert.ok(P.MATS['1.1'].some(m=>m[0]==='A350 LF3'));assert.ok(!P.MATS['1.2'].some(m=>/LF3/.test(m[0])));
assert.equal(P.limit('1.3','A352 LCB'),340);assert.equal(P.limit('2.8','A182 F51 (duplex)'),315);assert.equal(P.limit('2.8','A182 F44 (6Mo)'),400);assert.equal(P.limit('1.1',''),538);
assert.deepEqual(Object.keys(P.MATS).sort(),[...P.ORDER].sort());
