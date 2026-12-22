(() => {
'use strict';
// 5.7 Regressione: tabella x, y → curva scelta, coefficienti, bontà e grafico.
const R=aiutoReg,$=id=>document.getElementById(id),KEY='aiuto-reg';
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
let mem={};try{mem=JSON.parse(localStorage.getItem(KEY))||{};}catch{}
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(mem));}catch{}};
function fmt(n,d=6){if(!Number.isFinite(n))return '—';if(Math.abs(n)<1e-300)return '0';const a=Math.abs(n);if(a>=1e7||a<1e-4)return n.toExponential(d-1).replace('.',',').replace('e+','·10^').replace('e-','·10^−').replace('-','−');return new Intl.NumberFormat('it-IT',{maximumSignificantDigits:d,useGrouping:false}).format(n).replace('-','−');}
const plain=n=>String(Number(n.toPrecision(10))).replace('.',',');
function parse(t){let s=t.trim().replace('−','-').replace(/\s/g,'');if(/^[+-]?\d{1,3}(\.\d{3})+,\d+$/.test(s))s=s.replace(/\./g,'');s=s.replace(',','.');return /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i.test(s)?Number(s):NaN;}
const options=(l,s)=>l.map(([v,t])=>`<option value="${esc(v)}"${v===s?' selected':''}>${esc(t)}</option>`).join('');
const ids=Object.keys(R.MODELS);
$('s-reg').innerHTML=`<section class="panel"><h2>Regressione e curve</h2><form autocomplete="off">
<p class="muted">Inserisci i punti (anche incollando due colonne da Excel), scegli il tipo di curva e leggi equazione, coefficienti e qualità dell’adattamento.</p>
<div class="mix-top"><label>Nome di x <input id="g-xn" value="${esc(mem.xn??'x')}" autocapitalize="off"></label><label>Nome di y <input id="g-yn" value="${esc(mem.yn??'y')}" autocapitalize="off"></label></div>
<div class="table-scroll"><table class="mix reg"><thead><tr><th scope="col">#</th><th scope="col" id="g-hx">x</th><th scope="col" id="g-hy">y</th><th scope="col"></th></tr></thead><tbody id="g-rows"></tbody></table></div>
<div class="mix-actions"><button type="button" id="g-add">+ Aggiungi riga</button><button type="button" id="g-clear" class="ghost">Svuota</button></div>
<div class="mix-top"><label>Tipo di curva<select id="g-model">${options(ids.map(k=>[k,R.MODELS[k].name]),mem.model||'lin')}</select></label>
<label>Scala dell’asse y<select id="g-scale">${options([['lin','Lineare'],['log','Logaritmica']],mem.scale||'lin')}</select></label></div>
<div id="g-out" aria-live="polite"></div>
<h3>Calcola con la curva</h3><div class="mix-top"><label>x <input id="g-px" inputmode="decimal"></label><label>y <input id="g-py" inputmode="decimal"></label></div><div id="g-pred" aria-live="polite"></div>
</form></section>
<section class="panel moody-panel"><h2>Grafico</h2><figure id="g-chart"></figure></section>
<section class="panel"><h2>Confronto tra le curve</h2><div id="g-cmp"></div></section>`;
function addRow(x='',y='',focus){
 const r=document.createElement('tr'),n=$('g-rows').children.length+1;
 r.innerHTML=`<th scope="row" class="num">${n}</th><td><input data-k="x" inputmode="decimal" aria-label="x del punto ${n}" value="${esc(x)}"></td><td><input data-k="y" inputmode="decimal" aria-label="y del punto ${n}" value="${esc(y)}"></td><td class="del"><button type="button" class="mix-del" aria-label="Elimina riga">×</button></td>`;
 $('g-rows').append(r);if(focus)r.querySelector('input').focus();return r;
}
const renumber=()=>[...$('g-rows').children].forEach((r,i)=>r.querySelector('.num').textContent=i+1);
(mem.pts&&mem.pts.length?mem.pts:[]).forEach(([x,y])=>addRow(x,y));while($('g-rows').children.length<5)addRow();
$('g-add').addEventListener('click',()=>{addRow('','',true);});
$('g-clear').addEventListener('click',()=>{$('g-rows').innerHTML='';for(let i=0;i<5;i++)addRow();run();});
$('g-rows').addEventListener('click',e=>{if(!e.target.matches('.mix-del'))return;e.target.closest('tr').remove();if(!$('g-rows').children.length)addRow();renumber();run();});
$('g-rows').addEventListener('paste',e=>{
 const t=e.clipboardData?.getData('text')||'';if(!/[\t\n]/.test(t.trim()))return;e.preventDefault();
 let r=e.target.closest('tr');const k=e.target.dataset.k;
 for(const l of t.replace(/\r/g,'').split('\n').filter(l=>l.trim())){const c=l.split(/\t|;/).map(s=>s.trim());r=r||addRow();
  if(k==='x'){r.querySelector('[data-k=x]').value=c[0]||'';if(c[1]!==undefined)r.querySelector('[data-k=y]').value=c[1];}else r.querySelector('[data-k=y]').value=c[0]||'';r=r.nextElementSibling;}
 run();
});
function points(){
 const pts=[],bad=[];mem.pts=[];
 [...$('g-rows').children].forEach((r,i)=>{const a=r.querySelector('[data-k=x]'),b=r.querySelector('[data-k=y]'),tx=a.value.trim(),ty=b.value.trim();mem.pts.push([tx,ty]);a.removeAttribute('aria-invalid');b.removeAttribute('aria-invalid');
  if(!tx&&!ty)return;const x=parse(tx),y=parse(ty);if(!Number.isFinite(x)){a.setAttribute('aria-invalid','true');bad.push(i+1);return;}if(!Number.isFinite(y)){b.setAttribute('aria-invalid','true');bad.push(i+1);return;}pts.push([x,y]);});
 return {pts,bad};
}
function nice(a,b,n=5){const s=(b-a)/n,p=10**Math.floor(Math.log10(s)),m=s/p,st=(m<1.5?1:m<3?2:m<7?5:10)*p,t=[];for(let v=Math.ceil(a/st)*st;v<=b+st*1e-9;v+=st)t.push(Math.abs(v)<st*1e-9?0:v);return t;}
let cur=null;
function run(){
 const xn=$('g-xn').value.trim()||'x',yn=$('g-yn').value.trim()||'y';mem.xn=xn;mem.yn=yn;$('g-hx').textContent=xn;$('g-hy').textContent=yn;
 const id=$('g-model').value,{pts,bad}=points();mem.model=id;mem.scale=$('g-scale').value;save();cur=null;
 const out=$('g-out'),xs=pts.map(p=>p[0]),ys=pts.map(p=>p[1]);
 if(bad.length){out.innerHTML=`<p class="muted">Controlla le righe ${bad.join(', ')}: servono numeri.</p>`;chart(pts,null,xn,yn);cmp(xs,ys,id);pred();return;}
 if(pts.length<2){out.innerHTML='<p class="muted">Inserisci almeno due punti.</p>';chart(pts,null,xn,yn);cmp(xs,ys,id);pred();return;}
 const r=R.fit(id,xs,ys);
 if(r.err){out.innerHTML=`<div class="spec-verdict bad"><b>✗ ${esc(r.model?r.model.name:R.MODELS[id].name)}:</b> ${esc(r.err)}</div>`;chart(pts,null,xn,yn);cmp(xs,ys,id);pred();return;}
 cur=r;const M=R.MODELS[id],s=r.stats;
 const eq=r.coef.length?equation(id,r.coef):M.eq;
 out.innerHTML=`<div class="reg-eq"><span>${esc(M.name)}</span><b>${eq}</b></div>`
 +(r.coef.length?`<table class="units plain"><tbody>${r.coef.map(([k,v])=>`<tr><th scope="row">${k}</th><td>${fmt(v,8)}</td></tr>`).join('')}</tbody></table>`:'')
 +(M.interp?'<p class="muted">La curva passa esattamente per tutti i punti: è un’interpolazione, non una regressione.</p>':`<table class="units plain"><tbody><tr><th scope="row">R²</th><td>${fmt(s.r2,6)}</td></tr>${Number.isFinite(s.adj)?`<tr><th scope="row">R² corretto</th><td>${fmt(s.adj,6)}</td></tr>`:''}<tr><th scope="row">Scarto quadratico medio</th><td>${fmt(s.rmse,4)}</td></tr><tr><th scope="row">Scarto massimo</th><td>${fmt(s.maxe,4)}${s.maxr?` <small>(${fmt(s.maxr*100,3)}%)</small>`:''}</td></tr></tbody></table>`)
 +(['exp','pow','arr'].includes(id)?'<p class="muted">Adattata sui logaritmi di y (linearizzazione): pesa allo stesso modo gli errori relativi.</p>':id==='ant'?'<p class="muted">Adattata su log₁₀(y): x nelle unità che hai inserito (per Antoine di solito °C), y nelle tue unità di pressione.</p>':'')
 +(M.deg&&pts.length<=M.deg+1?'<p class="muted">Con tanti coefficienti quanti punti la curva li attraversa tutti: R² = 1 non indica una buona previsione.</p>':'')
 +(r.coef.length?`<button type="button" class="ghost" id="g-copy">Copia coefficienti</button>`:'');
 const cb=$('g-copy');if(cb)cb.onclick=async()=>{try{await navigator.clipboard.writeText(r.coef.map(([k,v])=>`${k}\t${plain(v)}`).join('\n'));cb.textContent='Copiati';}catch{cb.textContent='Non riuscito';}setTimeout(()=>cb.textContent='Copia coefficienti',1500);};
 chart(pts,r,xn,yn);cmp(xs,ys,id);pred();
}
function equation(id,c){
 const v=k=>fmt(c.find(p=>p[0]===k)[1],6),sg=(k,t)=>{const x=c.find(p=>p[0]===k)[1];return `${x<0?' − ':' + '}${fmt(Math.abs(x),6)}${t}`;};
 if(id==='lin'||/^p\d$/.test(id))return 'y = '+v('a')+c.slice(1).map(([k],j)=>sg(k,j?`·x${'²³⁴⁵⁶'[j-1]}`:'·x')).join('');
 if(id==='exp')return `y = ${v('a')}·e^(${v('b')}·x)`;
 if(id==='pow')return `y = ${v('a')}·x^${v('b')}`;
 if(id==='log')return `y = ${v('a')}${sg('b','·ln(x)')}`;
 if(id==='inv')return `y = ${v('a')}${sg('b','/x')}`;
 if(id==='arr')return `y = ${v('a')}·e^(${v('b')}/x)`;
 if(id==='ant')return `log₁₀(y) = ${v('A')} − ${v('B')}/(${v('C')} + x)`;
 return '';
}
function cmp(xs,ys,sel){
 if(xs.length<2){$('g-cmp').innerHTML='<p class="muted">Servono almeno due punti.</p>';return;}
 const rows=ids.filter(k=>!R.MODELS[k].interp).map(k=>{const r=R.fit(k,xs,ys);return [k,r.err?null:r.stats];});
 const best=rows.filter(r=>r[1]&&R.MODELS[r[0]].need<xs.length).sort((a,b)=>(b[1].adj??b[1].r2)-(a[1].adj??a[1].r2))[0];
 $('g-cmp').innerHTML=`<table class="units plain spec reg-cmp"><thead><tr><th scope="col">Curva</th><th scope="col">R²</th><th scope="col">R² corr.</th></tr></thead><tbody>${rows.map(([k,s])=>`<tr data-m="${k}"${k===sel?' class="sel"':''}><th scope="row">${esc(R.MODELS[k].name)}${best&&k===best[0]?' ★':''}</th><td>${s?fmt(s.r2,5):'—'}</td><td>${s&&Number.isFinite(s.adj)?fmt(s.adj,5):'—'}</td></tr>`).join('')}</tbody></table><p class="muted">Tocca una riga per sceglierla. ★ = R² corretto più alto con meno coefficienti dei punti; scegli comunque una curva che abbia senso fisico e non oscilli fuori dai dati.</p>`;
}
function pred(){
 const o=$('g-pred'),tx=$('g-px').value.trim(),ty=$('g-py').value.trim();
 if(!cur){o.innerHTML='';return;}
 const {pts}=points(),xs=pts.map(p=>p[0]),a=Math.min(...xs),b=Math.max(...xs),w=b-a,res=[];
 if(tx){const x=parse(tx);if(Number.isFinite(x)){const y=cur.f(x);res.push(`y(${fmt(x)}) = <b>${fmt(y,7)}</b>${x<a||x>b?' · fuori dai dati: estrapolazione':''}`);}}
 if(ty){const y=parse(ty);if(Number.isFinite(y)){const x=R.solveX(cur.f,y,a-0.2*w,b+0.2*w);res.push(x==null?`Nessuna x tra ${fmt(a-0.2*w)} e ${fmt(b+0.2*w)} dà y = ${fmt(y)}.`:`x per y = ${fmt(y)}: <b>${fmt(x,7)}</b>`);}}
 o.innerHTML=res.map(r=>`<p>${r}</p>`).join('');
}
function chart(pts,r,xn,yn){
 const el=$('g-chart');if(pts.length<1){el.innerHTML='<p class="muted">Il grafico appare con i punti.</p>';return;}
 const W=innerWidth<700?460:620,H=innerWidth<700?360:400,L=62,Rr=18,T=30,B=56,logy=$('g-scale').value==='log';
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
 el.innerHTML=`<svg class="vessel-sketch moody" viewBox="0 0 ${W} ${H}" role="img" aria-label="Punti inseriti e curva ${r?esc(r.model.name):''}"><clipPath id="g-clip"><rect x="${L}" y="${T}" width="${W-L-Rr}" height="${H-T-B}"/></clipPath>${g.replace(/<path d="([^"]*)" class="md-own reg-curve"\/>/,'<path d="$1" class="md-own reg-curve" clip-path="url(#g-clip)"/>')}${tx(W-Rr,H-6,esc(xn),'sk-end ts-axis')}${tx(4,T-6,esc(yn),'ts-axis')}</svg><p class="muted">Punti: i tuoi dati. Linea: la curva scelta${logy?', asse y logaritmico':''}.</p>`;
}
const S=$('s-reg');
S.addEventListener('input',e=>{if(e.target.id==='g-px'||e.target.id==='g-py')pred();else run();});
S.addEventListener('change',e=>{if(e.target.matches('select'))run();});
S.addEventListener('click',e=>{const tr=e.target.closest('.reg-cmp tbody tr');if(!tr)return;$('g-model').value=tr.dataset.m;run();});
S.addEventListener('submit',e=>e.preventDefault());
function show(){const on=location.hash==='#reg';S.hidden=!on;const a=document.querySelector('.sub a[href="#reg"]');if(a)a.toggleAttribute('aria-current',on);}
addEventListener('hashchange',show);show();run();
})();
