(() => {
'use strict';
const P=aiutoPipe,$=id=>document.getElementById(id),KEY='aiuto-tubi';
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
let mem={};try{mem=JSON.parse(localStorage.getItem(KEY))||{};}catch{}
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(mem));}catch{}};
function fmt(n,d=5){if(!Number.isFinite(n))return '—';if(Math.abs(n)<1e-12)return '0';return new Intl.NumberFormat('it-IT',{maximumSignificantDigits:d,useGrouping:false}).format(n).replace('-','−');}
const fix=(n,k)=>Number.isFinite(n)?n.toFixed(k).replace('.',',').replace('-','−'):'—';
function parse(t){let s=t.trim().replace('−','-').replace(/\s/g,'');if(/^[+-]?\d{1,3}(\.\d{3})+,\d+$/.test(s))s=s.replace(/\./g,'');s=s.replace(',','.');return /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i.test(s)?Number(s):NaN;}
const options=(l,s)=>l.map(o=>{const [v,t]=Array.isArray(o)?o:[o,o];return `<option value="${esc(v)}"${String(v)===String(s)?' selected':''}>${esc(t)}</option>`;}).join('');
const pick=(id,l,def)=>l.some(o=>String(Array.isArray(o)?o[0]:o)===String(mem[id]))?mem[id]:def;
const select=(id,label,l,def)=>`<label id="${id}-box">${label}<select id="${id}" data-mem>${options(l,pick(id,l,def))}</select></label>`;
const card=(l,v,u,sub='')=>`<div class="state-card"><span>${l}</span><div class="big"><strong>${v}</strong> <span>${u}</span></div>${sub?`<span>${sub}</span>`:''}</div>`;
const list=rows=>`<table class="units plain"><tbody>${rows.map(([k,v,u])=>`<tr><th scope="row">${k}</th><td>${v}${u?` <small>${u}</small>`:''}</td></tr>`).join('')}</tbody></table>`;
const qty=(id,label,units,def,hint='',opt=true)=>`<div class="field qty" id="${id}-box"><label for="${id}"><span class="field-name"><span class="name">${label}${opt?' <i>facoltativa</i>':''}</span></span>${hint?`<small class="hint">${hint}</small>`:''}</label><div class="qty-row"><input id="${id}" inputmode="text" aria-describedby="${id}-msg" value="${esc(mem[id]??'')}"><select id="${id}-u" data-mem aria-label="Unità">${options(units,pick(id+'-u',units,def))}</select></div><small class="msg" id="${id}-msg" hidden></small></div>`;
const FR={.125:'1/8',.25:'1/4',.375:'3/8',.5:'1/2',.75:'3/4',1.25:'1¼',1.5:'1½',2.5:'2½',3.5:'3½'};
const npsName=n=>(FR[n]||String(n))+'"';

/* 7.1 Dimensioni del tubo */
$('s-tubo').innerHTML=`<section class="panel"><h2>Dimensioni del tubo</h2><form autocomplete="off"><div class="mix-top">
${select('p-std','Norma e materiale',[['cs','Acciaio al carbonio · ASME B36.10M'],['ss','Inox · ASME B36.19M']],'cs')}
<label id="p-nps-box">Diametro nominale<select id="p-nps" data-mem></select></label>
<label id="p-sch-box">Schedule<select id="p-sch" data-mem></select></label>
${select('p-u','Unità dei risultati',[['si','mm, kg/m'],['us','in, lb/ft']],'si')}</div>
<div id="p-out" aria-live="polite"></div></form></section>`;
function fillNps(){
 const std=$('p-std').value,l=P.PIPES.filter(r=>(std==='ss'?r[5]:r[4]).length).map(r=>[r[0],`${npsName(r[0])} · DN ${r[1]}`]);
 const cur=Number($('p-nps').value||mem['p-nps']||2);$('p-nps').innerHTML=options(l,l.some(o=>o[0]===cur)?cur:2);
}
function fillSch(){
 const std=$('p-std').value,r=P.PIPES.find(x=>x[0]===Number($('p-nps').value)),l=(std==='ss'?r[5]:r[4]).map(x=>[x[0],`${x[0]} · ${fix(x[1],2)} mm`]);
 const cur=$('p-sch').value||mem['p-sch'],def=l.find(o=>o[0]===(std==='ss'?'40S':'40'))?.[0]||l.find(o=>o[0]==='STD')?.[0]||l[0][0];
 $('p-sch').innerHTML=options(l,l.some(o=>o[0]===cur)?cur:def);
}
function runTubo(){
 const std=$('p-std').value,us=$('p-u').value==='us',r=P.pipe(Number($('p-nps').value),std,$('p-sch').value,std==='ss'?7930:7850);
 if(!r){$('p-out').innerHTML='';return;}
 const L=x=>us?fix(x/25.4,3):fix(x,2),Lu=us?'in':'mm',alt=x=>us?`${fix(x,2)} mm`:`${fix(x/25.4,3)} in`;
 const water=r.mass+r.vol;
 $('p-out').innerHTML=`<div class="hv-cards">${card('Diametro esterno · DE',us?fix(r.Din,3):fix(r.D,1),Lu,us?`${fix(r.D,1)} mm`:`${fix(r.Din,3)} in`)}${card('Spessore · s',L(r.t),Lu,alt(r.t))}${card('Diametro interno · DI',L(r.d),Lu,alt(r.d))}${card('Sezione interna',us?fmt(r.A/0.0254**2):fmt(r.A*1e4),us?'in²':'cm²',us?`${fmt(r.A*1e4)} cm²`:`${fmt(r.A/0.0254**2)} in²`)}</div>`
 +list(us?[['Peso del tubo vuoto',fmt(r.mass/1.48816394),'lb/ft'],['Peso pieno d’acqua',fmt(water/1.48816394),'lb/ft'],['Volume interno',fmt(r.vol/3.785411784*0.3048),'gal/ft'],['Superficie esterna',fmt(r.surf/0.3048),'ft²/ft']]
  :[['Peso del tubo vuoto',fmt(r.mass),'kg/m'],['Peso pieno d’acqua',fmt(water),'kg/m'],['Volume interno',fmt(r.vol),'L/m'],['Superficie esterna',fmt(r.surf),'m²/m']])
 +`<p class="muted">${npsName(r.nps)} · DN ${r.dn}, schedule ${esc($('p-sch').value)}. Peso con densità ${std==='ss'?'7930 (inox austenitico)':'7850 (acciaio al carbonio)'} kg/m³; pieno d’acqua a 1000 kg/m³.</p>`;
}

/* 7.2 Rating delle flange ASME B16.5 */
const PU=[['barg',1],['psig',0.0689475729],['kPag',0.01],['MPag',10],['kg/cm²g',0.980665]];
const TU=[['°C',t=>t,t=>t],['°F',t=>(t-32)/1.8,t=>t*1.8+32]];
$('s-rating').innerHTML=`<section class="panel"><h2>Rating delle flange · ASME B16.5</h2><form autocomplete="off"><div class="mix-top">
${select('r-g','Gruppo di materiale',Object.entries(P.GROUPS).map(([k,g])=>[k,g.name]),'1.1')}</div><p class="muted" id="r-spec"></p>
<div class="mix-top">${qty('r-t','Temperatura di progetto',TU.map(u=>u[0]),'°C')}${qty('r-p','Pressione di progetto',PU.map(u=>u[0]),'barg')}</div>
<p class="muted">Inserisci T, P o entrambe: con T ottieni la pressione massima di ogni classe, con P la temperatura massima, con entrambe la classe minima.</p>
<div id="r-out" aria-live="polite"></div></form></section><section class="panel moody-panel"><h2>Diagramma pressione–temperatura</h2><figure id="r-chart"></figure></section>`;
function num(id,check){
 const el=$(id),m=$(id+'-msg'),t=el.value.trim();el.removeAttribute('aria-invalid');m.hidden=true;mem[id]=t;
 if(!t)return null;const v=parse(t),e=Number.isFinite(v)?check(v):'Non è un numero.';
 if(e){el.setAttribute('aria-invalid','true');m.textContent=e;m.hidden=false;return NaN;}return v;
}
function runRating(){
 const g=$('r-g').value,G=P.GROUPS[g],pu=PU.find(u=>u[0]===$('r-p-u').value),tu=TU.find(u=>u[0]===$('r-t-u').value);
 $('r-spec').textContent=`Materiali: ${G.spec}.`;
 const tmaxC=G.T[G.T.length-1];
 const tv=num('r-t',v=>{const c=tu[1](v);return c<P.TMIN-1e-9?`Sotto −29 °C la tabella non vale: servono materiali e prove per bassa temperatura.`:c>tmaxC+1e-9?`Oltre ${tmaxC} °C il gruppo ${g} non ha rating.`:'';});
 const pv=num('r-p',v=>v<0?'Serve una pressione relativa positiva.':'');save();
 const T=tv==null||Number.isNaN(tv)?null:tu[1](tv),Pb=pv==null||Number.isNaN(pv)?null:pv*pu[1];
 const fP=b=>fmt(b/pu[1],4),fT=c=>fmt(tu[2](c),4);
 let h='';
 if(T===null&&Pb===null){$('r-out').innerHTML='';chart(g,null,null);return;}
 const rows=P.CLASSES.map((c,i)=>{const pm=T!==null?P.pmax(g,i,T):undefined,tm=Pb!==null?P.tmax(g,i,Pb):undefined,ok=T!==null&&Pb!==null?pm!=null&&Pb<=pm+1e-9:null;return {c,pm,tm,ok};});
 if(T!==null&&Pb!==null){
  const best=rows.find(r=>r.ok);
  h+=`<div class="spec-verdict ${best?'good':'bad'}"><b>${best?`✓ Classe minima: ${best.c}`:'✗ Nessuna classe B16.5 basta'}</b>${best?` · a ${fT(T)} ${tu[0]} regge fino a ${fP(best.pm)} ${pu[0]}.`:` a ${fT(T)} ${tu[0]} e ${fP(Pb)} ${pu[0]}.`}</div>`;
 }
 h+=`<table class="units plain spec"><thead><tr><th scope="col">Classe</th>${T!==null?`<th scope="col">P max a ${fT(T)} ${tu[0]}</th>`:''}${Pb!==null?`<th scope="col">T max a ${fP(Pb)} ${pu[0]}</th>`:''}${T!==null&&Pb!==null?'<th scope="col">Esito</th>':''}</tr></thead><tbody>${rows.map(r=>`<tr${r.ok===false?' class="dim"':''}><th scope="row">${r.c}</th>${T!==null?`<td>${r.pm==null?'—':fP(r.pm)+' '+pu[0]}</td>`:''}${Pb!==null?`<td>${r.tm==null?'—':(r.tm>=tmaxC-1e-9?'≥ ':'')+fT(r.tm)+' '+tu[0]}</td>`:''}${r.ok===null?'':`<td>${r.ok?'✓ OK':'✗ No'}</td>`}</tr>`).join('')}</tbody></table>`;
 const notes=[];if(T!==null&&T>425&&g==='1.1')notes.push(G.note);if(T!==null&&T>538&&g!=='1.1')notes.push(G.note);
 if(T!==null&&T<38)notes.push('Tra −29 e 38 °C vale il rating della prima riga.');
 h+=notes.map(n=>`<p class="muted">${esc(n)}</p>`).join('')+'<p class="muted">Pressioni relative. Valori intermedi interpolati linearmente, come ammesso dalla norma.</p>';
 $('r-out').innerHTML=h;chart(g,T,Pb);
}
function chart(g,T,Pb){
 const G=P.GROUPS[g],W=innerWidth<700?460:620,H=innerWidth<700?380:420,L=46,R=50,top=30,B=56,t0=-29,t1=G.T[G.T.length-1],p0=1,p1=500;
 const X=t=>L+(t-t0)/(t1-t0)*(W-L-R),Y=p=>top+Math.log10(p1/p)/Math.log10(p1/p0)*(H-top-B);
 const tx=(x,y,s,c='')=>`<text x="${x}" y="${y}" class="${c}">${s}</text>`;
 let s='';
 for(let t=0;t<=t1;t+=100)s+=`<line x1="${X(t)}" x2="${X(t)}" y1="${top}" y2="${H-B}" class="ts-grid"/>${tx(X(t),H-B+20,t,'sk-center')}`;
 for(const p of [1,2,5,10,20,50,100,200,500])s+=`<line x1="${L}" x2="${W-R}" y1="${Y(p)}" y2="${Y(p)}" class="ts-grid"/>${tx(L-8,Y(p)+5,p,'sk-end')}`;
 const best=T!==null&&Pb!==null?P.CLASSES.findIndex((c,i)=>{const m=P.pmax(g,i,T);return m!=null&&Pb<=m+1e-9;}):-1;
 P.CLASSES.forEach((c,i)=>{const pts=G.T.map((t,j)=>[t,G.P[j][i]]).filter(x=>x[1]!=null);const d=pts.map(([t,p],j)=>`${j?'L':'M'}${X(t).toFixed(1)} ${Y(p).toFixed(1)}`).join('');
  s+=`<path d="${d}" class="${i===best?'md-own':'md-curve'}"/>${tx(L+6,Y(pts[0][1])-6,c,'md-label')}`;});
 if(T!==null)s+=`<line x1="${X(T)}" x2="${X(T)}" y1="${top}" y2="${H-B}" class="md-drop"/>`;
 if(Pb!==null&&Pb>=p0)s+=`<line x1="${L}" x2="${W-R}" y1="${Y(Math.min(Pb,p1))}" y2="${Y(Math.min(Pb,p1))}" class="md-drop"/>`;
 if(T!==null&&Pb!==null&&Pb>=p0&&Pb<=p1)s+=`<circle cx="${X(T)}" cy="${Y(Pb)}" r="9" class="ts-point"/>`;
 s+=tx(W-R,H-5,'Temperatura, °C','sk-end ts-axis');
 $('r-chart').innerHTML=`<svg class="vessel-sketch moody" viewBox="0 0 ${W} ${H}" role="img" aria-label="Rating pressione-temperatura delle classi ASME B16.5, gruppo ${g}">${s}${tx(L-8,top-12,'bar g','ts-axis')}</svg><p class="muted">Curve: pressione massima di ogni classe (bar g, scala logaritmica) in funzione della temperatura. ${best>=0?'In blu la classe minima; punto rosa: condizione di progetto.':T!==null||Pb!==null?'Linee rosa: i valori inseriti.':''}</p>`;
}

const RUN={tubo:runTubo,rating:runRating};
fillNps();fillSch();
document.addEventListener('submit',e=>e.preventDefault());
document.addEventListener('input',e=>{if(e.target.closest('#s-rating')&&e.target.matches('input'))runRating();});
document.addEventListener('change',e=>{const s=e.target.closest('.calc');if(!s||!e.target.matches('select'))return;if(e.target.id)mem[e.target.id]=e.target.value;
 if(e.target.id==='p-std'){fillNps();fillSch();}else if(e.target.id==='p-nps')fillSch();mem['p-nps']=$('p-nps').value;mem['p-sch']=$('p-sch').value;save();RUN[s.id.slice(2)]();});
function go(){const h=location.hash.slice(1),k=RUN[h]?h:'tubo';for(const x in RUN)$('s-'+x).hidden=x!==k;for(const a of document.querySelectorAll('.sub a'))a.toggleAttribute('aria-current',a.hash==='#'+k);}
addEventListener('hashchange',go);go();runTubo();runRating();
})();
