(() => {
'use strict';
const P=aiutoPipe,$=id=>document.getElementById(id),KEY='aiuto-tubi';
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
let mem={};try{const o=JSON.parse(localStorage.getItem(KEY));if(o&&typeof o==='object'&&!Array.isArray(o))mem=o;}catch{}
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(mem));}catch{}};
function fmt(n,d=5){if(!Number.isFinite(n))return '—';if(Math.abs(n)<1e-12)return '0';return new Intl.NumberFormat('it-IT',{maximumSignificantDigits:d,useGrouping:false}).format(n).replace('-','−');}
const fix=(n,k)=>Number.isFinite(n)?n.toFixed(k).replace('.',',').replace('-','−'):'—';
function parse(t){let s=t.trim().replace('−','-').replace(/\s/g,'');if(/^[+-]?[1-9]\d{0,2}\.\d{3}$/.test(s))return NaN;if(/^[+-]?\d{1,3}(\.\d{3})+,\d+$/.test(s))s=s.replace(/\./g,'');s=s.replace(',','.');return /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i.test(s)?Number(s):NaN;}
const options=(l,s)=>l.map(o=>{const [v,t]=Array.isArray(o)?o:[o,o];return `<option value="${esc(v)}"${String(v)===String(s)?' selected':''}>${esc(t)}</option>`;}).join('');
const pick=(id,l,def)=>l.some(o=>String(Array.isArray(o)?o[0]:o)===String(mem[id]))?mem[id]:def;
const select=(id,label,l,def)=>`<label id="${id}-box">${label}<select id="${id}" data-mem>${options(l,pick(id,l,def))}</select></label>`;
const card=(l,v,u,sub='')=>`<div class="state-card"><span>${l}</span><div class="big"><strong>${v}</strong> <span>${u}</span></div>${sub?`<span>${sub}</span>`:''}</div>`;
const list=rows=>`<table class="units plain"><tbody>${rows.map(([k,v,u])=>`<tr><th scope="row">${k}</th><td>${v}${u?` <small>${u}</small>`:''}</td></tr>`).join('')}</tbody></table>`;
const qty=(id,label,units,def,hint='',opt=true)=>`<div class="field qty" id="${id}-box"><label for="${id}"><span class="field-name"><span class="name">${label}${opt?' <i>facoltativa</i>':''}</span></span>${hint?`<small class="hint">${hint}</small>`:''}</label><div class="qty-row"><input id="${id}" inputmode="text" aria-describedby="${id}-msg" value="${esc(mem[id]??'')}"><select id="${id}-u" data-mem aria-label="Unità">${options(units,pick(id+'-u',units,def))}</select></div><small class="msg" id="${id}-msg" hidden></small></div>`;
const FR={.125:'1/8',.25:'1/4',.375:'3/8',.5:'1/2',.75:'3/4',1.25:'1¼',1.5:'1½',2.5:'2½',3.5:'3½'};
const npsName=n=>(FR[n]||String(n))+'"';

/* 8.1 Dimensioni del tubo */
$('s-tubo').innerHTML=`<section class="panel"><h2>Dimensioni del tubo</h2><form autocomplete="off"><div class="mix-top">
${select('p-std','Norma dimensionale',[['asme','ASME B36.10M / B36.19M (NPS, schedule)'],['en','EN 10220 (DE metrico, spessore)']],'asme')}
${select('p-mat','Materiale',P.MATERIALS.map(m=>[m[0],m[1]]),'cs')}
<label id="p-nps-box">Diametro nominale<select id="p-nps" data-mem></select></label>
<label id="p-sch-box">Schedule<select id="p-sch" data-mem></select></label>
<label id="p-de-box">Diametro esterno<select id="p-de" data-mem></select></label>
<label id="p-en-box">Spessore<select id="p-ent" data-mem></select></label>
<div class="field qty" id="p-t-box"><label for="p-t"><span class="field-name"><span class="name">Spessore</span></span></label><div class="qty-row"><input id="p-t" inputmode="decimal" aria-describedby="p-t-msg" value="${esc(mem['p-t']??'')}"><span class="unit-tag">mm</span></div><small class="msg" id="p-t-msg" hidden></small></div>
${select('p-u','Unità dei risultati',[['si','mm, kg/m'],['us','in, lb/ft']],'si')}</div>
<div id="p-out" aria-live="polite"></div></form></section>
<section class="panel moody-panel" id="p-all-box"><h2>Tutti gli schedule di questo diametro</h2><div id="p-all"></div></section>`;
const OTHER='__altro';
function fillNps(){
 const l=P.PIPES.map(r=>[r[0],`${npsName(r[0])} · DN ${r[1]}`]),cur=Number($('p-nps').value||mem['p-nps']||2);
 $('p-nps').innerHTML=options(l,l.some(o=>o[0]===cur)?cur:2);
}
function fillSch(){
 const l=P.schedules(Number($('p-nps').value)).map(x=>[x[0],`${x[0]} · ${fix(x[1],2)} mm`]);l.push([OTHER,'Altro spessore…']);
 const cur=$('p-sch').value||mem['p-sch'],def=l.find(o=>o[0]==='40')?.[0]||l.find(o=>o[0]==='STD')?.[0]||l.find(o=>o[0]==='40S')?.[0]||l[0][0];
 $('p-sch').innerHTML=options(l,l.some(o=>o[0]===cur)?cur:def);
}
function fillEn(){
 const cur=Number($('p-de').value||mem['p-de']||60.3);$('p-de').innerHTML=options(P.EN.map(([d,dn])=>[d,`${fix(d,1)} mm · DN ${dn}`]),P.EN.some(e=>e[0]===cur)?cur:60.3);
 const D=Number($('p-de').value),l=P.EN_T.filter(t=>t<D/2).map(t=>[t,`${fix(t,t<10&&t%1?1:t%1?1:0)} mm`]);l.push([OTHER,'Altro spessore…']);
 const ct=$('p-ent').value||mem['p-ent'];$('p-ent').innerHTML=options(l,l.some(o=>String(o[0])===String(ct))?ct:(l.find(o=>o[0]>=D*0.06)||l[0])[0]);
}
function runTubo(){
 const en=$('p-std').value==='en',us=$('p-u').value==='us',mat=P.MATERIALS.find(m=>m[0]===$('p-mat').value);
 for(const [id,on] of [['p-nps',!en],['p-sch',!en],['p-de',en],['p-en',en]])$(id+'-box').hidden=!on;
 const other=en?$('p-ent').value===OTHER:$('p-sch').value===OTHER;$('p-t-box').hidden=!other;
 let D,Din,name,t;
 if(en){D=Number($('p-de').value);Din=D/25.4;const e=P.EN.find(x=>x[0]===D);name=`DE ${fix(D,1)} mm · DN ${e[1]}, EN 10220`;}
 else{const r=P.PIPES.find(x=>x[0]===Number($('p-nps').value));D=r[2];Din=r[3];name=`${npsName(r[0])} · DN ${r[1]}`;}
 const m=$('p-t-msg'),el=$('p-t');el.removeAttribute('aria-invalid');m.hidden=true;
 if(other){
  const tv=parse(el.value);mem['p-t']=el.value;save();
  if(!el.value.trim()){$('p-out').innerHTML='<p class="muted">Inserisci lo spessore.</p>';allSch();return;}
  if(!(tv>0&&tv<D/2)){el.setAttribute('aria-invalid','true');m.textContent=`Serve uno spessore tra 0 e ${fix(D/2,1)} mm.`;m.hidden=false;$('p-out').innerHTML='';allSch();return;}
  t=tv;name+=', spessore inserito';
 }else if(en){t=Number($('p-ent').value);name+=`, spessore ${fix(t,1)} mm`;}
 else{const s=P.schedules(Number($('p-nps').value)).find(x=>x[0]===$('p-sch').value);t=s[1];name+=`, schedule ${esc(s[0])} (${s[2]})`;}
 const r=P.dims(D,t,mat[2]),water=r.mass+r.vol,L=x=>us?fix(x/25.4,3):fix(x,2),Lu=us?'in':'mm',alt=x=>us?`${fix(x,2)} mm`:`${fix(x/25.4,3)} in`;
 let near='';if(!en&&other){const ss=P.schedules(Number($('p-nps').value)),hit=ss.filter(x=>Math.abs(x[1]-t)<0.005);near=hit.length?`Corrisponde allo schedule ${hit.map(x=>x[0]).join(' / ')}.`:'Non corrisponde a uno schedule ASME.';}
 $('p-out').innerHTML=`<div class="hv-cards">${card('Diametro esterno · DE',us?fix(Din,3):fix(D,1),Lu,us?`${fix(D,1)} mm`:`${fix(Din,3)} in`)}${card('Spessore · s',L(t),Lu,alt(t))}${card('Diametro interno · DI',L(r.d),Lu,alt(r.d))}${card('Sezione interna',us?fmt(r.A/0.0254**2):fmt(r.A*1e4),us?'in²':'cm²',us?`${fmt(r.A*1e4)} cm²`:`${fmt(r.A/0.0254**2)} in²`)}</div>`
 +list(us?[['Peso del tubo vuoto',fmt(r.mass/1.48816394),'lb/ft'],['Peso pieno d’acqua',fmt(water/1.48816394),'lb/ft'],['Volume interno',fmt(r.vol/3.785411784*0.3048),'gal/ft'],['Superficie esterna',fmt(r.surf/0.3048),'ft²/ft'],['Rapporto DE/s',fmt(D/t,4),'']]
  :[['Peso del tubo vuoto',fmt(r.mass),'kg/m'],['Peso pieno d’acqua',fmt(water),'kg/m'],['Volume interno',fmt(r.vol),'L/m'],['Superficie esterna',fmt(r.surf),'m²/m'],['Rapporto DE/s',fmt(D/t,4),'']])
 +`<p class="muted">${name}. ${near} Peso con densità ${mat[2]} kg/m³ (${esc(mat[1])}); pieno d’acqua a 1000 kg/m³.</p>`;
 allSch(t,mat[2],us);
}
// Tabella di confronto di tutti gli schedule del NPS scelto.
function allSch(tSel,rho=P.MATERIALS.find(m=>m[0]===$('p-mat').value)[2],us=$('p-u').value==='us'){
 const en=$('p-std').value==='en';$('p-all-box').hidden=en;if(en)return;
 const r=P.PIPES.find(x=>x[0]===Number($('p-nps').value)),k=us?1/25.4:1,w=us?1/1.48816394:1;
 $('p-all').innerHTML=`<table class="units plain hv sch"><thead><tr><th scope="col">Schedule</th><th scope="col">s, ${us?'in':'mm'}</th><th scope="col">DI, ${us?'in':'mm'}</th><th scope="col">${us?'lb/ft':'kg/m'}</th></tr></thead><tbody>${P.schedules(r[0]).map(([s,t,n])=>{const d=P.dims(r[2],t,rho);return `<tr${Math.abs(t-tSel)<1e-9&&($('p-sch').value===s||$('p-sch').value===OTHER)?' class="sel"':''}><th scope="row">${esc(s)}</th><td>${fix(t*k,us?3:2)}</td><td>${fix(d.d*k,us?3:2)}</td><td>${fmt(d.mass*w,4)}</td></tr>`;}).join('')}</tbody></table><p class="muted">${npsName(r[0])} · DN ${r[1]}, DE ${fix(r[2],1)} mm. Schedule con S: inox, ASME B36.19M; gli altri: ASME B36.10M (usati anche per l’inox negli spessori maggiori). Tocca una riga per sceglierla.</p>`;
}
document.addEventListener('click',e=>{const tr=e.target.closest('#p-all tbody tr');if(!tr)return;$('p-sch').value=tr.querySelector('th').textContent;mem['p-sch']=$('p-sch').value;save();runTubo();});

/* 8.2 Rating delle flange ASME B16.5 */
const PU=[['barg',1],['psig',0.0689475729],['kPag',0.01],['MPag',10],['kg/cm²g',0.980665]];
const TU=[['°C',t=>t,t=>t],['°F',t=>(t-32)/1.8,t=>t*1.8+32]];
$('s-rating').innerHTML=`<section class="panel"><h2>Rating delle flange · ASME B16.5</h2><form autocomplete="off"><div class="mix-top">
${select('r-g','Gruppo di materiale',P.ORDER.map(k=>[k,P.GROUPS[k].name]),'1.1')}<label id="r-m-box">Materiale<select id="r-m" data-mem></select></label></div>
<div class="mix-top">${qty('r-t','Temperatura di progetto',TU.map(u=>u[0]),'°C')}${qty('r-p','Pressione di progetto',PU.map(u=>u[0]),'barg')}</div>
<p class="muted">Inserisci T, P o entrambe: con T ottieni la pressione massima di ogni classe, con P la temperatura massima, con entrambe la classe minima.</p>
<div id="r-out" aria-live="polite"></div></form></section><section class="panel moody-panel"><h2>Diagramma pressione–temperatura</h2><figure id="r-chart"></figure></section>`;
function num(id,check){
 const el=$(id),m=$(id+'-msg'),t=el.value.trim();el.removeAttribute('aria-invalid');m.hidden=true;mem[id]=t;
 if(!t)return null;const v=parse(t),e=Number.isFinite(v)?check(v):'Non è un numero.';
 if(e){el.setAttribute('aria-invalid','true');m.textContent=e;m.hidden=false;return NaN;}return v;
}
// Materiali del gruppo scelto; senza un materiale preciso i limiti particolari restano da controllare a mano.
function fillMat(){
 const g=$('r-g').value,cur=$('r-m').value||mem['r-m'],l=[['','Tutto il gruppo'],...P.MATS[g].map(m=>[m[0],m[0]+(m[1]?` · max ${m[1]} °C`:'')])];
 $('r-m').innerHTML=options(l,l.some(o=>o[0]===cur)?cur:'');
}
const CARE={g:'uso prolungato ammesso ma sconsigliato (grafitizzazione)',c:'uso prolungato ammesso ma sconsigliato',k:'solo con carbonio ≥ 0,04%'};
function runRating(){
 const g=$('r-g').value,mat=$('r-m').value,M=P.MATS[g].find(m=>m[0]===mat),lim=P.limit(g,mat),G=P.GROUPS[g],pu=PU.find(u=>u[0]===$('r-p-u').value),tu=TU.find(u=>u[0]===$('r-t-u').value);
 const tmaxC=G.T[G.T.length-1];
 const tv=num('r-t',v=>{const c=tu[1](v);return c<-200?'Fuori campo.':c>lim+1e-9?(lim<tmaxC?`${mat}: la B16.5 non ammette l’uso oltre ${fmt(tu[2](lim),4)} ${tu[0]}.`:`Oltre ${fmt(tu[2](tmaxC),4)} ${tu[0]} il gruppo ${g} non ha rating.`):'';});
 const pv=num('r-p',v=>v<0?'Serve una pressione relativa positiva.':'');save();
 const T=tv==null||Number.isNaN(tv)?null:tu[1](tv),Pb=pv==null||Number.isNaN(pv)?null:pv*pu[1];
 const fP=b=>fmt(b/pu[1],4),fT=c=>fmt(tu[2](c),4);
 let h='';
 if(T===null&&Pb===null){$('r-out').innerHTML='';chart(g,null,null);return;}
 const rows=P.CLASSES.map((c,i)=>{const pm=T!==null?P.pmax(g,i,T):undefined,tm=Pb!==null?((x)=>x==null?x:Math.min(x,lim))(P.tmax(g,i,Pb)):undefined,ok=T!==null&&Pb!==null?pm!=null&&Pb<=pm+1e-9:null;return {c,pm,tm,ok};});
 if(T!==null&&Pb!==null){
  const best=rows.find(r=>r.ok);
  h+=`<div class="spec-verdict ${best?'good':'bad'}"><b>${best?`✓ Classe minima: ${best.c}`:'✗ Nessuna classe B16.5 basta'}</b>${best?` · a ${fT(T)} ${tu[0]} regge fino a ${fP(best.pm)} ${pu[0]}.`:` a ${fT(T)} ${tu[0]} e ${fP(Pb)} ${pu[0]}.`}</div>`;
 }
 h+=`<table class="units plain spec"><thead><tr><th scope="col">Classe</th>${T!==null?`<th scope="col">P max a ${fT(T)} ${tu[0]}</th>`:''}${Pb!==null?`<th scope="col">T max a ${fP(Pb)} ${pu[0]}</th>`:''}${T!==null&&Pb!==null?'<th scope="col">Esito</th>':''}</tr></thead><tbody>${rows.map(r=>`<tr${r.ok===false?' class="dim"':''}><th scope="row">${r.c}</th>${T!==null?`<td>${r.pm==null?'—':fP(r.pm)+' '+pu[0]}</td>`:''}${Pb!==null?`<td>${r.tm==null?'—':(r.tm>=lim-1e-9?(lim<tmaxC?'limite ':'≥ '):'')+fT(r.tm)+' '+tu[0]}</td>`:''}${r.ok===null?'':`<td>${r.ok?'✓ OK':'✗ No'}</td>`}</tr>`).join('')}</tbody></table>`;
 const notes=[],hot=T!==null?T:Pb!==null?1e9:0,show=c=>`${fmt(tu[2](c),4)} ${tu[0]}`;
 if(M){if(M[2]&&hot>M[2])notes.push(`${mat} sopra ${show(M[2])}: ${CARE[M[3]]}.`);}
 else{
  // Senza materiale: elenca i limiti superati (con T) o tutti quelli del gruppo (con la sola P).
  const by={};for(const m of P.MATS[g])if(m[1]&&hot>m[1])(by[m[1]]??=[]).push(m[0].replace(/ \(.*/,''));
  const no=Object.entries(by).map(([t,l])=>`${l.join(', ')} oltre ${show(+t)}`);
  if(no.length)h+=`<div class="alert alert-standard"><strong>⚠ Limiti di temperatura</strong> Non ammessi dalla B16.5: ${esc(no.join('; '))}. Scegli il materiale per applicare il suo limite.</div>`;
  const w=[...new Set(P.MATS[g].filter(m=>m[2]&&hot>m[2]).map(m=>m[2]+'|'+m[3]))].map(x=>x.split('|'));
  for(const [t,k] of w)notes.push(`${P.MATS[g].filter(m=>m[2]==t&&m[3]===k).map(m=>m[0]).join(', ')} sopra ${show(+t)}: ${CARE[k]}.`);
 }
 if(T!==null&&T<P.TMIN-1e-9)h+='<div class="alert alert-standard"><strong>⚠ Sotto −29 °C</strong> Vale al massimo il rating a −29 °C, e solo con un materiale idoneo alla bassa temperatura: verifica le prove di resilienza (per i tubi B31.3, 323.2.2).</div>';
 else if(T!==null&&T<38)notes.push('Tra −29 e 38 °C vale il rating della prima riga.');
 if(T!==null&&T>200)notes.push(T>400?'Sopra 400 °C (200 °C per la classe 150) la B16.5 avverte che i giunti possono perdere se ci sono forti carichi esterni o gradienti termici.':'Sopra 200 °C la B16.5 avverte che i giunti in classe 150 possono perdere se ci sono forti carichi esterni o gradienti termici.');
 h+=notes.map(n=>`<p class="muted">${esc(n)}</p>`).join('')+'<p class="muted">Pressioni relative. Valori intermedi interpolati linearmente, come ammesso dalla norma. Se le due flange sono di materiali diversi vale il rating più basso.</p>';
 $('r-out').innerHTML=h;chart(g,T,Pb);
}
function chart(g,T,Pb){
 const G=P.GROUPS[g],lim=P.limit(g,$('r-m').value),W=innerWidth<700?460:620,H=innerWidth<700?380:420,L=46,R=50,top=30,B=56,t0=-29,t1=G.T[G.T.length-1],p0=1,p1=500;
 const X=t=>L+(t-t0)/(t1-t0)*(W-L-R),Y=p=>top+Math.log10(p1/p)/Math.log10(p1/p0)*(H-top-B);
 const tx=(x,y,s,c='')=>`<text x="${x}" y="${y}" class="${c}">${s}</text>`;
 let s='';
 for(let t=0;t<=t1;t+=100)s+=`<line x1="${X(t)}" x2="${X(t)}" y1="${top}" y2="${H-B}" class="ts-grid"/>${tx(X(t),H-B+20,t,'sk-center')}`;
 for(const p of [1,2,5,10,20,50,100,200,500])s+=`<line x1="${L}" x2="${W-R}" y1="${Y(p)}" y2="${Y(p)}" class="ts-grid"/>${tx(L-8,Y(p)+5,p,'sk-end')}`;
 const best=T!==null&&Pb!==null?P.CLASSES.findIndex((c,i)=>{const m=P.pmax(g,i,T);return m!=null&&Pb<=m+1e-9;}):-1;
 P.CLASSES.forEach((c,i)=>{const pts=[...G.T.filter(t=>t<lim),lim].map(t=>[t,P.pmax(g,i,t)]).filter(x=>x[1]!=null);const d=pts.map(([t,p],j)=>`${j?'L':'M'}${X(t).toFixed(1)} ${Y(p).toFixed(1)}`).join('');
  s+=`<path d="${d}" class="${i===best?'md-own':'md-curve'}"/>${tx(L+6,Y(pts[0][1])-6,c,'md-label')}`;});
 if(T!==null&&T>=t0)s+=`<line x1="${X(T)}" x2="${X(T)}" y1="${top}" y2="${H-B}" class="md-drop"/>`;
 if(Pb!==null&&Pb>=p0)s+=`<line x1="${L}" x2="${W-R}" y1="${Y(Math.min(Pb,p1))}" y2="${Y(Math.min(Pb,p1))}" class="md-drop"/>`;
 if(T!==null&&T>=t0&&Pb!==null&&Pb>=p0&&Pb<=p1)s+=`<circle cx="${X(T)}" cy="${Y(Pb)}" r="9" class="ts-point"/>`;
 s+=tx(W-R,H-5,'Temperatura, °C','sk-end ts-axis');
 $('r-chart').innerHTML=`<svg class="vessel-sketch moody" viewBox="0 0 ${W} ${H}" role="img" aria-label="Rating pressione-temperatura delle classi ASME B16.5, gruppo ${g}">${s}${tx(L-8,top-12,'bar g','ts-axis')}</svg><p class="muted">Curve: pressione massima di ogni classe (bar g, scala logaritmica) in funzione della temperatura. ${best>=0?'In blu la classe minima; punto rosa: condizione di progetto.':T!==null||Pb!==null?'Linee rosa: i valori inseriti.':''}</p>`;
}

/* 8.3 Spessore minimo, ASME B31.3 */
const EOPT=[['1','1,00 · senza saldatura, EFW con RT 100%'],['0.95','0,95 · API 5L SAW (arco sommerso)'],['0.9','0,90 · EFW con RT a campione'],['0.85','0,85 · ERW, oppure EFW a doppia saldatura senza RT'],['0.8','0,80 · EFW a saldatura singola senza RT'],['0.6','0,60 · saldatura di testa in forno (A53 F)']];
$('s-spess').innerHTML=`<section class="panel"><h2>Spessore minimo · ASME B31.3</h2><form autocomplete="off"><div class="mix-top">
<label id="b-nps-box">Diametro nominale<select id="b-nps" data-mem>${options(P.PIPES.map(r=>[r[0],`${npsName(r[0])} · DN ${r[1]} · DE ${fix(r[2],1)} mm`]),pick('b-nps',P.PIPES.map(r=>r[0]),2))}</select></label>
${select('b-mat','Materiale',[...Object.entries(P.STRESS).map(([k,m])=>[k,m.name]),['man','Altro: inserisco S']],'a106')}
<div class="field qty" id="b-s-box"><label for="b-s"><span class="field-name"><span class="name">Tensione ammissibile S</span></span></label><div class="qty-row"><input id="b-s" inputmode="decimal" aria-describedby="b-s-msg" value="${esc(mem['b-s']??'')}"><span class="unit-tag">MPa</span></div><small class="msg" id="b-s-msg" hidden></small></div>
${qty('b-p','Pressione di progetto',PU.map(u=>u[0]),'barg','',false)}${qty('b-t','Temperatura di progetto',TU.map(u=>u[0]),'°C','',false)}
${select('b-e','Efficienza del giunto E',EOPT,'1')}
<div class="field qty" id="b-c-box"><label for="b-c"><span class="field-name"><span class="name">Sovraspessore c <i>corrosione, filettatura</i></span></span></label><div class="qty-row"><input id="b-c" inputmode="decimal" aria-describedby="b-c-msg" value="${esc(mem['b-c']??'0')}"><span class="unit-tag">mm</span></div><small class="msg" id="b-c-msg" hidden></small></div>
${select('b-tol','Tolleranza di fabbricazione',[['12.5','−12,5% · tubi A106, A312, API 5L'],['0','Nessuna']],'12.5')}</div>
<div id="b-out" aria-live="polite"></div></form></section>`;
function runSpess(){
 const mat=$('b-mat').value,man=mat==='man',r=P.PIPES.find(x=>x[0]===Number($('b-nps').value)),D=r[2];
 $('b-s-box').hidden=!man;
 const pu=PU.find(u=>u[0]===$('b-p-u').value),tu=TU.find(u=>u[0]===$('b-t-u').value);
 const pv=num('b-p',v=>v<=0?'Serve una pressione maggiore di zero.':''),tv=num('b-t',v=>tu[1](v)<-200||tu[1](v)>900?'Fuori campo.':'');
 const cv=num('b-c',v=>v<0||v>20?'Serve un valore tra 0 e 20 mm.':''),sv=man?num('b-s',v=>v<=0?'Deve essere maggiore di zero.':''):0;save();
 const out=$('b-out');
 if([pv,tv,cv,sv].some(x=>Number.isNaN(x))){out.innerHTML='<p class="muted">Correggi i campi in rosso.</p>';return;}
 if(pv==null||tv==null||(man&&sv==null)){out.innerHTML='<p class="muted">Inserisci pressione e temperatura di progetto'+(man?' e la tensione S':'')+'.</p>';return;}
 const T=tu[1](tv),Pm=pv*pu[1]/10,c=cv||0,E=Number($('b-e').value),W=1,tol=Number($('b-tol').value)/100;
 const S=man?sv:P.allow(mat,T),kind=man?'o':P.STRESS[mat].kind;
 if(S==null){const m=P.STRESS[mat];out.innerHTML=`<div class="spec-verdict bad"><b>✗ ${esc(m.name)}: la tabella inserita arriva a ${fix((m.F[m.F.length-1]-32)/1.8,0)} °C.</b> Scegli “Altro: inserisco S” con il valore della B31.3.</div>`;return;}
 const Y=P.yCoef(kind,T),t=P.thickness(Pm,D,S,E,W,Y),tm=t+c,tn=tm/(1-tol);
 const sch=P.schedules(r[0]).filter(x=>kind!=='f'||!/S$/.test(x[0])),ok=sch.find(x=>x[1]*(1-tol)-c>=t-1e-9);
 const notes=[];if(t>=D/6)notes.push('t ≥ D/6: la formula semplice non basta, la B31.3 chiede una verifica speciale (304.1.2 b).');
 // Tabella 302.3.5: W = 1 per l'acciaio al carbonio; Cr-Mo sotto 1 già da 427 °C, austenitici saldati oltre 510 °C.
 if(man&&T>=427||!man&&kind!=='f'&&T>510)notes.push(`Tubi saldati: qui W = 1, ma la tabella 302.3.5 dà valori minori ${man?'per i Cr-Mo da 427 °C e per gli inox austenitici oltre 510 °C':'oltre 510 °C'}. Per i tubi senza saldatura W = 1 è corretto.`);
 if(mat==='a106'&&T>427)notes.push('Acciaio al carbonio sopra 427 °C: rischio di grafitizzazione nell’uso prolungato.');
 if(Pm/(S*E)>.385)notes.push('P/(S·E) > 0,385: la B31.3 chiede una verifica speciale.');
 if(mat==='a106'&&T<-29)notes.unshift('<b>⚠ Sotto −29 °C questi acciai non sono ammessi senza prove di resilienza.</b> Serve per esempio A333 Gr. 6, fino a −45 °C.');
 else if(mat==='a106'&&T<0&&ok&&ok[1]>12.7)notes.unshift('Oltre 12,7 mm di spessore la temperatura minima senza prove di resilienza è più alta di −29 °C: vedi la figura 323.2.2A della B31.3.');
 if((mat==='s31803'||mat==='s32750')&&T>315)notes.push('Duplex: non oltre 315 °C.');
 out.innerHTML=`<div class="spec-verdict ${ok?'good':'bad'}"><b>${ok?`✓ Schedule minimo: ${esc(ok[0])}`:'✗ Nessuno schedule basta'}</b>${ok?` · ${fix(ok[1],2)} mm per ${npsName(r[0])}.`:` per ${npsName(r[0])}.`}</div>`
 +`<div class="hv-cards">${card('Spessore di pressione · t',fix(t,2),'mm')}${card('Spessore nominale minimo',fix(tn,2),'mm',`t + c${tol?' e tolleranza':''}`)}</div>`
 +list([['Tensione ammissibile S',fmt(S,4),'MPa'],['Coefficiente Y',fix(Y,2),''],['Efficienza E · fattore W',`${fix(E,2)} · ${fix(W,2)}`,''],['Spessore minimo t + c',fix(tm,2),'mm']])
 +`<table class="units plain hv sch"><thead><tr><th scope="col">Schedule</th><th scope="col">s, mm</th><th scope="col">P max, ${pu[0]}</th><th scope="col">Esito</th></tr></thead><tbody>${sch.map(([s,ts])=>{const pa=P.pAllow(ts*(1-tol)-c,D,S,E,W,Y)*10/pu[1],good=pa>=pv-1e-9;return `<tr${ok&&s===ok[0]?' class="sel"':''}><th scope="row">${esc(s)}</th><td>${fix(ts,2)}</td><td>${fmt(pa,4)}</td><td>${good?'✓':'✗'}</td></tr>`;}).join('')}</tbody></table>`
 +notes.map(n=>`<p class="muted">${n}</p>`).join('')+`<p class="muted">t = P·D / 2(S·E·W + P·Y), con P = ${fmt(Pm,4)} MPa e D = ${fix(D,1)} mm. P max di ogni schedule con lo spessore utile s·(1 − tolleranza) − c. Pressione interna; per il vuoto serve la verifica a pressione esterna.</p>`;
}

/* 8.4 Dilatazione termica */
$('s-dil').innerHTML=`<section class="panel"><h2>Dilatazione termica</h2><form autocomplete="off"><div class="mix-top">
${select('d-mat','Materiale',Object.entries(P.EXP).map(([k,m])=>[k,m.name]),'cs')}
<div class="field qty" id="d-l-box"><label for="d-l"><span class="field-name"><span class="name">Lunghezza del tratto</span></span></label><div class="qty-row"><input id="d-l" inputmode="decimal" aria-describedby="d-l-msg" value="${esc(mem['d-l']??'')}"><span class="unit-tag">m</span></div><small class="msg" id="d-l-msg" hidden></small></div>
${qty('d-t1','Temperatura di montaggio',TU.map(u=>u[0]),'°C','',false)}${qty('d-t2','Temperatura di esercizio',TU.map(u=>u[0]),'°C','',false)}</div>
<div id="d-out" aria-live="polite"></div></form></section>`;
function runDil(){
 const tu1=TU.find(u=>u[0]===$('d-t1-u').value),tu2=TU.find(u=>u[0]===$('d-t2-u').value);
 const chk=tu=>v=>{const c=tu[1](v);return c<-34.5||c>538?'Serve un valore tra −34 e 538 °C.':'';};
 const L=num('d-l',v=>v<=0?'Deve essere maggiore di zero.':''),a=num('d-t1',chk(tu1)),b=num('d-t2',chk(tu2));save();
 const out=$('d-out');
 if([L,a,b].some(x=>Number.isNaN(x))){out.innerHTML='<p class="muted">Correggi i campi in rosso.</p>';return;}
 if(L==null||a==null||b==null){out.innerHTML='<p class="muted">Inserisci lunghezza e le due temperature.</p>';return;}
 const r=P.expansion($('d-mat').value,L,tu1[1](a),tu2[1](b));
 out.innerHTML=`<div class="hv-cards">${card(r.dL>=0?'Allungamento · ΔL':'Accorciamento · ΔL',fix(Math.abs(r.dL),1),'mm')}${card('Per metro di tubo',fix(Math.abs(r.perM),3),'mm/m')}</div>`
 +list([['Coefficiente medio α',Number.isFinite(r.alpha)?fmt(r.alpha*1e6,4):'—','µm/(m·°C)'],['Salto di temperatura',fmt(tu2[1](b)-tu1[1](a),4),'°C']])
 +'<p class="muted">Dilatazione libera, senza vincoli. Per la flessibilità della linea servono l’analisi degli sforzi o un compensatore.</p>';
}

const RUN={tubo:runTubo,rating:runRating,spess:runSpess,dil:runDil};
fillNps();fillSch();fillEn();fillMat();
document.addEventListener('submit',e=>e.preventDefault());
document.addEventListener('input',e=>{const s=e.target.closest('.calc');if(!s||!e.target.matches('input'))return;if(e.target.id==='p-t')runTubo();else if(s.id!=='s-tubo')RUN[s.id.slice(2)]();});
document.addEventListener('change',e=>{const s=e.target.closest('.calc');if(!s||!e.target.matches('select'))return;if(e.target.id)mem[e.target.id]=e.target.value;
 if(e.target.id==='p-nps')fillSch();if(e.target.id==='p-de')fillEn();if(e.target.id==='r-g'){$('r-m').value='';mem['r-m']='';fillMat();}for(const k of ['p-nps','p-sch','p-de','p-ent'])mem[k]=$(k).value;for(const x of s.querySelectorAll('input[id]'))mem[x.id]=x.value.trim();save();RUN[s.id.slice(2)]();});
function go(){const h=location.hash.slice(1),k=RUN[h]?h:'tubo';for(const x in RUN)$('s-'+x).hidden=x!==k;for(const a of document.querySelectorAll('.sub a'))a.toggleAttribute('aria-current',a.hash==='#'+k);}
addEventListener('hashchange',go);go();runTubo();runRating();runSpess();runDil();
})();
