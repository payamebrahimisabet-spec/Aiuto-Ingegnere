(() => {
'use strict';
// 5.7 Regressione: tabella x, y → curva scelta, coefficienti, bontà e grafico.
const R=aiutoReg,$=id=>document.getElementById(id),KEY='aiuto-reg';
const {esc,parse}=aiutoNum;
let mem={};try{const o=JSON.parse(localStorage.getItem(KEY));if(o&&typeof o==='object'&&!Array.isArray(o))mem=o;}catch{}
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(mem));}catch{}};
function fmt(n,d=6){if(!Number.isFinite(n))return '—';if(Math.abs(n)<1e-300)return '0';const a=Math.abs(n);if(a>=1e7||a<1e-4){const [m,e]=n.toExponential(d-1).split('e');return m.replace('.',',').replace('-','−')+'·10'+[...String(Number(e))].map(c=>'⁰¹²³⁴⁵⁶⁷⁸⁹'['0123456789'.indexOf(c)]??'⁻').join('');}return new Intl.NumberFormat('it-IT',{maximumSignificantDigits:d,useGrouping:false}).format(n).replace('-','−');}
const plain=n=>String(Number(n.toPrecision(10))).replace('.',',');
const options=(l,s)=>l.map(([v,t])=>`<option value="${esc(v)}"${v===s?' selected':''}>${esc(t)}</option>`).join('');
// Le interpolazioni (lineare a tratti, spline) non sono proposte: per interpolare c'è la 6.6.
const ids=Object.keys(R.MODELS).filter(k=>!R.MODELS[k].interp);
$('s-reg').innerHTML=`<section class="panel"><h2>Regressione e curve</h2><form autocomplete="off">
<p class="muted">Inserisci i punti (anche incollando due colonne da Excel), scegli il tipo di curva e leggi equazione, coefficienti e qualità dell’adattamento.</p>
<div class="mix-top"><label>Nome di x <input id="rg-xn" value="${esc(mem.xn??'x')}" autocapitalize="off"></label><label>Nome di y <input id="rg-yn" value="${esc(mem.yn??'y')}" autocapitalize="off"></label></div>
<div class="table-scroll"><table class="mix reg"><thead><tr><th scope="col">#</th><th scope="col" id="rg-hx">x</th><th scope="col" id="rg-hy">y</th><th scope="col"></th></tr></thead><tbody id="rg-rows"></tbody></table></div>
<div class="mix-actions"><button type="button" id="rg-add">+ Aggiungi riga</button><button type="button" id="rg-sign" class="ghost" aria-label="Cambia segno al valore selezionato">±</button><button type="button" id="rg-clear" class="ghost">Svuota</button></div>
<div class="mix-top"><label>Tipo di curva<select id="rg-model">${options(ids.map(k=>[k,R.MODELS[k].name]),ids.includes(mem.model)?mem.model:'lin')}</select></label>
<label>Scala di y<select id="rg-tr">${options([['none','Lineare · y'],['log10','Logaritmica · log₁₀(y)'],['ln','Logaritmica · ln(y)']],mem.tr||'none')}</select></label></div>
<div class="reg-form"><span>Forma dell’equazione</span><b id="rg-form"></b><small id="rg-trnote"></small></div>
<div id="rg-out" aria-live="polite"></div><div id="rg-cmp" aria-live="polite"></div>
<h3>Calcola con la curva</h3><div class="mix-top"><label>x <input id="rg-px" inputmode="decimal"></label><label>y <input id="rg-py" inputmode="decimal"></label></div><div id="rg-pred" aria-live="polite"></div>
</form></section>
<section class="panel moody-panel"><h2>Grafico</h2><figure id="rg-chart"></figure></section>`;
function addRow(x='',y='',focus){
 const r=document.createElement('tr'),n=$('rg-rows').children.length+1;
 r.innerHTML=`<th scope="row" class="num">${n}</th><td><input data-k="x" inputmode="decimal" aria-label="x del punto ${n}" value="${esc(x)}"></td><td><input data-k="y" inputmode="decimal" aria-label="y del punto ${n}" value="${esc(y)}"></td><td class="del"><button type="button" class="mix-del" aria-label="Elimina riga">×</button></td>`;
 $('rg-rows').append(r);if(focus)r.querySelector('input').focus();return r;
}
const renumber=()=>[...$('rg-rows').children].forEach((r,i)=>r.querySelector('.num').textContent=i+1);
(Array.isArray(mem.pts)?mem.pts.filter(Array.isArray):[]).forEach(([x,y])=>addRow(x,y));while($('rg-rows').children.length<5)addRow();
$('rg-add').addEventListener('click',()=>{addRow('','',true);});
// Il tastierino dell'iPhone non ha il segno meno: ± lo mette o lo toglie nell'ultima casella toccata.
let lastCell=null;$('s-reg').addEventListener('focusin',e=>{if(e.target.matches('[data-k],#rg-px,#rg-py'))lastCell=e.target;});
$('rg-sign').addEventListener('pointerdown',e=>e.preventDefault());
$('rg-sign').addEventListener('click',()=>{const c=lastCell?.isConnected?lastCell:$('rg-rows').querySelector('input'),t=c.value.trim();c.value=/^[-−]/.test(t)?t.slice(1):'-'+t;c.focus();run();});
$('rg-clear').addEventListener('click',()=>{$('rg-rows').innerHTML='';for(let i=0;i<5;i++)addRow();run();});
$('rg-rows').addEventListener('click',e=>{if(!e.target.matches('.mix-del'))return;e.target.closest('tr').remove();if(!$('rg-rows').children.length)addRow();renumber();run();});
$('rg-rows').addEventListener('paste',e=>{
 const t=e.clipboardData?.getData('text')||'';if(!/[\t\n]/.test(t.trim()))return;e.preventDefault();
 let r=e.target.closest('tr');const k=e.target.dataset.k;
 for(const l of t.replace(/\r/g,'').split('\n').filter(l=>l.trim())){const c=l.split(/\t|;/).map(s=>s.trim());r=r||addRow();
  if(k==='x'){r.querySelector('[data-k=x]').value=c[0]||'';if(c[1]!==undefined)r.querySelector('[data-k=y]').value=c[1];}else r.querySelector('[data-k=y]').value=c[0]||'';r=r.nextElementSibling;}
 run();
});
function points(){
 const pts=[],bad=[];mem.pts=[];
 [...$('rg-rows').children].forEach((r,i)=>{const a=r.querySelector('[data-k=x]'),b=r.querySelector('[data-k=y]'),tx=a.value.trim(),ty=b.value.trim();mem.pts.push([tx,ty]);a.removeAttribute('aria-invalid');b.removeAttribute('aria-invalid');
  if(!tx&&!ty)return;const x=parse(tx),y=parse(ty);if(!Number.isFinite(x)){a.setAttribute('aria-invalid','true');bad.push(i+1);return;}if(!Number.isFinite(y)){b.setAttribute('aria-invalid','true');bad.push(i+1);return;}pts.push([x,y]);});
 return {pts,bad};
}
function nice(a,b,n=5){const s=(b-a)/n,p=10**Math.floor(Math.log10(s)),m=s/p,st=(m<1.5?1:m<3?2:m<7?5:10)*p,t=[];for(let v=Math.ceil(a/st)*st;v<=b+st*1e-9;v+=st)t.push(Math.abs(v)<st*1e-9?0:v);return t;}
let cur=null,nd=6; // nd: cifre dei coefficienti che bastano a ricopiare l'equazione
function run(){
 const xn=$('rg-xn').value.trim()||'x',yn=$('rg-yn').value.trim()||'y';mem.xn=xn;mem.yn=yn;$('rg-hx').textContent=xn;$('rg-hy').textContent=yn;
 // Antoine è sempre logaritmica: niente scala lineare.
 const sel=$('rg-tr'),ant=$('rg-model').value==='ant',want=ant?[['log10','Logaritmica · log₁₀(y)'],['ln','Logaritmica · ln(y)']]:[['none','Lineare · y'],['log10','Logaritmica · log₁₀(y)'],['ln','Logaritmica · ln(y)']];
 if(sel.options.length!==want.length){const v=sel.value;sel.innerHTML=options(want,want.some(w=>w[0]===v)?v:(ant?'log10':(mem.trLin||'none')));}
 if(!ant)mem.trLin=sel.value;
 const id=$('rg-model').value,tr=sel.value,{pts,bad}=points();mem.model=id;mem.tr=tr;$('rg-form').textContent=R.form(id,tr);
 $('rg-trnote').textContent=R.MODELS[id].interp&&tr!=='none'?'Le interpolazioni passano per i punti: la scala di y cambia solo l’asse del grafico.':tr!=='none'?`Scala logaritmica: il modello è adattato su ${tr==='ln'?'ln(y)':'log₁₀(y)'}, quindi formula e coefficienti cambiano; il grafico ha l’asse y logaritmico.`:'';save();cur=null;
 const out=$('rg-out'),xs=pts.map(p=>p[0]),ys=pts.map(p=>p[1]);
 if(bad.length){out.innerHTML=`<p class="muted">Controlla le righe ${bad.join(', ')}: servono numeri.</p>`;chart(pts,null,xn,yn);cmp(xs,ys,id);pred();return;}
 if(pts.length<2){out.innerHTML='<p class="muted">Inserisci almeno due punti.</p>';chart(pts,null,xn,yn);cmp(xs,ys,id);pred();return;}
 const r=R.fit(id,xs,ys,tr);
 if(r.err){out.innerHTML=`<div class="spec-verdict bad"><b>✗ ${esc(r.model?r.model.name:R.MODELS[id].name)}:</b> ${esc(r.err)}</div>`;chart(pts,null,xn,yn);cmp(xs,ys,id);pred();return;}
 cur=r;const M=R.MODELS[id],s=r.stats;nd=R.digits(r,xs);
 const eq=r.coef.length?(R.OWN[id]&&tr!=='none'?ownEq(id,r.coef,tr):equation(id,r.coef,id==='ant'?'none':tr)):M.eq;
 out.innerHTML=(r.coef.length?`<div class="hv-cards reg-coef">${r.coef.map(([k,v])=>`<div class="state-card"><span>${k}</span><div class="big"><strong>${fmt(v,Math.max(7,nd))}</strong></div></div>`).join('')}</div><div class="reg-eq"><span>Equazione con i coefficienti</span><b>${eq}</b></div>`:'')
 +(M.interp?'<p class="muted">La curva passa esattamente per tutti i punti: è un’interpolazione, non una regressione.</p>':`<table class="units plain"><tbody><tr><th scope="row">R²</th><td>${fmt(s.r2,6)}</td></tr>${Number.isFinite(s.adj)?`<tr><th scope="row">R² corretto</th><td>${fmt(s.adj,6)}</td></tr>`:''}<tr><th scope="row">Scarto quadratico medio</th><td>${fmt(s.rmse,4)}</td></tr><tr><th scope="row">Scarto massimo</th><td>${fmt(s.maxe,4)}${s.maxr?` <small>(${fmt(s.maxr*100,3)}%)</small>`:''}</td></tr></tbody></table>`)
 +(['exp','pow','arr'].includes(id)?`<p class="muted">Adattata sui logaritmi di y (linearizzazione): pesa allo stesso modo gli errori relativi.${tr!=='none'?' È la stessa curva della scala lineare, scritta in forma logaritmica.':''}</p>`:id==='ant'?`<p class="muted">Adattata su ${tr==='ln'?'ln':'log₁₀'}(y): x nelle unità che hai inserito (per Antoine di solito °C), y nelle tue unità di pressione.</p>`:tr!=='none'&&!M.interp?'<p class="muted">R² e scarti sono calcolati sui valori di y, non sul logaritmo.</p>':'')
 +(Number.isNaN(s.r2)?'<p class="muted">I valori di y sono tutti uguali: R² non è definito e nessuna curva dice più di una costante.</p>':'')
 +(M.deg&&pts.length<=M.deg+1?'<p class="muted">Con tanti coefficienti quanti punti la curva li attraversa tutti: R² = 1 non indica una buona previsione.</p>':'')
 +(nd>7?`<p class="muted">Servono ${nd} cifre per coefficiente: con meno, l’equazione ricopiata si scosta di oltre lo 0,01% dalla curva. Usa “Copia coefficienti”.</p>`:'')
 +(r.coef.length?`<button type="button" class="ghost" id="rg-copy">Copia coefficienti</button>`:'');
 const cb=$('rg-copy');if(cb)cb.onclick=async()=>{try{await navigator.clipboard.writeText(r.coef.map(([k,v])=>`${k}\t${plain(v)}`).join('\n'));cb.textContent='Copiati';}catch{cb.textContent='Non riuscito';}setTimeout(()=>cb.textContent='Copia coefficienti',1500);};
 chart(pts,r,xn,yn);cmp(xs,ys,id);pred();
}
function ownEq(id,c,tr){const L=tr==='ln'?'ln':'log₁₀',a=fmt(c[0][1],nd),b=c[1][1],sb=`${b<0?' − ':' + '}${fmt(Math.abs(b),nd)}`;return `${L}(y) = ${a}${sb}${id==='exp'?'·x':id==='pow'?`·${L}(x)`:'/x'}`;}
function equation(id,c,tr='none'){
 const e=equation0(id,c);if(id==='ant')return $('rg-tr').value==='ln'?e.replace('log₁₀','ln'):e;return tr==='none'?e:e.replace(/^y =/,R.TR[tr].lab+' =');
}
function equation0(id,c){
 const v=k=>fmt(c.find(p=>p[0]===k)[1],nd),sg=(k,t)=>{const x=c.find(p=>p[0]===k)[1];return `${x<0?' − ':' + '}${fmt(Math.abs(x),nd)}${t}`;};
 if(id==='lin'||/^p\d$/.test(id))return 'y = '+v('a')+c.slice(1).map(([k],j)=>sg(k,j?`·x${'²³⁴⁵⁶'[j-1]}`:'·x')).join('');
 if(id==='exp')return `y = ${v('a')}·e^(${v('b')}·x)`;
 if(id==='pow')return `y = ${v('a')}·x^${v('b')}`;
 if(id==='log')return `y = ${v('a')}${sg('b','·ln(x)')}`;
 if(id==='inv')return `y = ${v('a')}${sg('b','/x')}`;
 if(id==='arr')return `y = ${v('a')}·e^(${v('b')}/x)`;
 if(id==='ant')return `log₁₀(y) = ${v('A')} − ${v('B')}/(${v('C')} + x)`;
 return '';
}
// Suggerimento: la curva con l'R² corretto più alto tra quelle con meno coefficienti dei punti.
function cmp(xs,ys,sel){
 const el=$('rg-cmp');if(xs.length<3){el.innerHTML='';return;}
 const tr=$('rg-tr').value,rows=ids.filter(k=>!R.MODELS[k].interp&&R.MODELS[k].need<xs.length).map(k=>{const r=R.fit(k,xs,ys,tr);return r.err?null:[k,r.stats];}).filter(Boolean);
 if(!rows.length||rows.every(r=>Number.isNaN(r[1].r2))){el.innerHTML='';return;}
 // A parità (entro 0,0005) vince la curva con meno coefficienti.
 const sc=s=>Number.isFinite(s.adj)?s.adj:s.r2;rows.sort((p,q)=>sc(q[1])-sc(p[1]));
 const top=sc(rows[0][1]),best=rows.filter(r=>sc(r[1])>=top-5e-4).sort((p,q)=>R.MODELS[p[0]].need-R.MODELS[q[0]].need)[0],[k,s]=best;
 el.innerHTML=`<div class="reg-tip"><span>Curva consigliata per questi dati</span><b>${esc(R.MODELS[k].name)}</b><small>${esc(R.form(k,tr))} · R² corretto ${fmt(sc(s),5)}</small>${k===sel?'<small>È quella che hai scelto.</small>':`<button type="button" class="ghost" data-use="${k}">Usa questa curva</button>`}</div><p class="muted">Scelta in base all’R² corretto; preferisci comunque una curva con senso fisico e che non oscilli fuori dai dati.</p>`;
}
function pred(){
 const o=$('rg-pred'),tx=$('rg-px').value.trim(),ty=$('rg-py').value.trim();
 if(!cur){o.innerHTML='';return;}
 const {pts}=points(),xs=pts.map(p=>p[0]),a=Math.min(...xs),b=Math.max(...xs),w=b-a,res=[];
 if(tx){const x=parse(tx);if(Number.isFinite(x)){const y=cur.f(x);res.push(`y(${fmt(x)}) = <b>${fmt(y,7)}</b>${x<a||x>b?' · fuori dai dati: estrapolazione':''}`);}}
 if(ty){const y=parse(ty);if(Number.isFinite(y)){const all=R.solveAll(cur.f,y,a-0.2*w,b+0.2*w),out=x=>x<a||x>b?' · fuori dai dati: estrapolazione':'';res.push(!all.length?`Nessuna x tra ${fmt(a-0.2*w)} e ${fmt(b+0.2*w)} dà y = ${fmt(y)}.`:`x per y = ${fmt(y)}: ${all.slice(0,4).map(x=>`<b>${fmt(x,7)}</b>${out(x)}`).join('; ')}${all.length>1?'. La curva passa più volte per questo valore: scegli la soluzione con senso fisico.':''}`);}}
 o.innerHTML=res.map(r=>`<p>${r}</p>`).join('');
}
function chart(pts,r,xn,yn){
 const el=$('rg-chart');if(pts.length<1){el.innerHTML='<p class="muted">Il grafico appare con i punti.</p>';return;}
 const W=innerWidth<700?460:620,H=innerWidth<700?360:400,L=62,Rr=18,T=30,B=56,logy=$('rg-tr').value!=='none';
 const xs=pts.map(p=>p[0]),ys=pts.map(p=>p[1]);let x0=Math.min(...xs),x1=Math.max(...xs);if(x1===x0){x0-=1;x1+=1;}const pad=(x1-x0)*.05;x0-=pad;x1+=pad;
 const curve=[];if(r)for(let i=0;i<=240;i++){const x=x0+(x1-x0)*i/240,y=r.f(x);if(Number.isFinite(y))curve.push([x,y]);}
 const all=[...ys,...curve.map(c=>c[1])].filter(v=>!logy||v>0);
 if(logy&&!all.length){el.innerHTML='<p class="muted">Scala logaritmica: servono y positivi.</p>';return;}
 let y0=Math.min(...ys.filter(v=>!logy||v>0)),y1=Math.max(...ys.filter(v=>!logy||v>0));
 if(curve.length){const cy=curve.map(c=>c[1]).filter(v=>!logy||v>0);const span=Math.max(y1-y0,Math.abs(y1)*1e-6,1e-12);y0=Math.max(Math.min(y0,...cy),y0-span*.5);y1=Math.min(Math.max(y1,...cy),y1+span*.5);}
 if(logy){y0=Math.log10(y0);y1=Math.log10(y1);}if(y1===y0){y0-=1;y1+=1;}const yp=(y1-y0)*.06;y0-=yp;y1+=yp;
 const X=x=>L+(x-x0)/(x1-x0)*(W-L-Rr),Y=v=>{const y=logy?Math.log10(v):v;return T+(y1-y)/(y1-y0)*(H-T-B);};
 const tx=(x,y,s,c='')=>`<text x="${x.toFixed(1)}" y="${y.toFixed(1)}" class="${c}">${s}</text>`;
 let g='';
 for(const t of nice(x0,x1))g+=`<line x1="${X(t)}" x2="${X(t)}" y1="${T}" y2="${H-B}" class="ts-grid"/>${tx(X(t),H-B+22,fmt(t,4),'sk-center')}`;
 const yt=logy?Array.from({length:Math.floor(y1)-Math.ceil(y0)+1},(_,i)=>10**(Math.ceil(y0)+i)):nice(y0,y1);
 for(const t of yt)g+=`<line x1="${L}" x2="${W-Rr}" y1="${Y(t)}" y2="${Y(t)}" class="ts-grid"/>${tx(L-8,Y(t)+5,fmt(t,3),'sk-end')}`;
 if(curve.length){let d='',on=false;for(const [x,y] of curve){const yy=Y(y);if(!Number.isFinite(yy)||yy<T-40||yy>H-B+40){on=false;continue;}d+=`${on?'L':'M'}${X(x).toFixed(1)} ${yy.toFixed(1)}`;on=true;}g+=`<path d="${d}" class="md-own reg-curve"/>`;}
 for(const [x,y] of pts)if(!logy||y>0)g+=`<circle cx="${X(x)}" cy="${Y(y)}" r="6" class="reg-pt"/>`;
 el.innerHTML=`<svg class="vessel-sketch moody" viewBox="0 0 ${W} ${H}" role="img" aria-label="Punti inseriti e curva ${r?esc(r.model.name):''}"><clipPath id="rg-clip"><rect x="${L}" y="${T}" width="${W-L-Rr}" height="${H-T-B}"/></clipPath>${g.replace(/<path d="([^"]*)" class="md-own reg-curve"\/>/,'<path d="$1" class="md-own reg-curve" clip-path="url(#rg-clip)"/>')}${tx(W-Rr,H-6,esc(xn),'sk-end ts-axis')}${tx(4,T-6,esc(yn),'ts-axis')}</svg><p class="muted">Punti: i tuoi dati. Linea: la curva scelta${logy?', asse y logaritmico':''}.</p>`;
}
const S=$('s-reg');
S.addEventListener('input',e=>{if(e.target.id==='rg-px'||e.target.id==='rg-py')pred();else run();});
S.addEventListener('change',e=>{if(e.target.matches('select'))run();});
S.addEventListener('click',e=>{const b=e.target.closest('[data-use]');if(!b)return;$('rg-model').value=b.dataset.use;run();});
S.addEventListener('submit',e=>e.preventDefault());
function show(){const on=location.hash==='#reg';S.hidden=!on;const a=document.querySelector('.sub a[href="#reg"]');if(a)a.toggleAttribute('aria-current',on);}
addEventListener('hashchange',show);show();run();
})();
