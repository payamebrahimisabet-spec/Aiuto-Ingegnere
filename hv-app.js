(() => {
'use strict';
const H=aiutoHV,$=id=>document.getElementById(id),KEY='aiuto-lhv';
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
let mem={};try{mem=JSON.parse(localStorage.getItem(KEY))||{};}catch{}
const SUP={'-':'⁻',0:'⁰',1:'¹',2:'²',3:'³',4:'⁴',5:'⁵',6:'⁶',7:'⁷',8:'⁸',9:'⁹'};
function fmt(n,d=5){
 if(!Number.isFinite(n))return '—';if(Math.abs(n)<1e-12)return '0';const a=Math.abs(n);
 if(a<1e-4||a>=1e9){const [m,e]=n.toExponential(d-1).split('e');return `${String(Number(m)).replace('.',',')}·10${[...String(Number(e))].map(c=>SUP[c]).join('')}`;}
 return new Intl.NumberFormat('it-IT',{maximumSignificantDigits:d,useGrouping:false}).format(n).replace('-','−');
}
function parse(t){let s=t.trim().replace(/\s/g,'').replace('%','');if(/^\d{1,3}(\.\d{3})+,\d+$/.test(s))s=s.replace(/\./g,'');s=s.replace(',','.');return /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i.test(s)?Number(s):NaN;}
const options=(l,s)=>l.map(o=>{const [v,t]=Array.isArray(o)?o:[o,o];return `<option value="${esc(v)}"${v===s?' selected':''}>${esc(t)}</option>`;}).join('');
const select=(id,label,l,def)=>`<label id="${id}-box">${label}<select id="${id}" data-mem>${options(l,l.some(o=>(Array.isArray(o)?o[0]:o)===mem[id])?mem[id]:def)}</select></label>`;
const pretty=f=>f.replace(/\d+/g,m=>[...m].map(c=>'₀₁₂₃₄₅₆₇₈₉'[c]).join(''));
const table=rows=>`<table class="units plain hv"><thead><tr><th scope="col">Unità</th><th scope="col">LHV (PCI)</th><th scope="col">HHV (PCS)</th></tr></thead><tbody>${rows.map(([k,a,b])=>`<tr><th scope="row">${k}</th><td>${a}</td><td>${b}</td></tr>`).join('')}</tbody></table>`;
const list=rows=>`<table class="units plain"><tbody>${rows.map(([k,v,u])=>`<tr><th scope="row">${k}</th><td>${v}${u?` <small>${u}</small>`:''}</td></tr>`).join('')}</tbody></table>`;
const notes=msg=>msg.length?`<div class="note-box">${msg.map(([t,b])=>`<p${b?' class="bad"':''}>${t}</p>`).join('')}</div>`:'';
const cards=(l,h,u)=>`<div class="hv-cards"><div class="state-card"><span>LHV · PCI, inferiore</span><div class="big"><strong>${l}</strong> <span>${u}</span></div></div><div class="state-card"><span>HHV · PCS, superiore</span><div class="big"><strong>${h}</strong> <span>${u}</span></div></div></div>`;
const KC=4.1868,BTU=1.05505585262,LB=.45359237;
// Da MJ/kg alle altre unità di massa.
const MASS=[['MJ/kg',1],['kJ/kg',1000],['kcal/kg',1000/KC],['kWh/kg',1/3.6],['Btu/lb',1000*LB/BTU]];
// Da MJ/kmol (= kJ/mol) alle unità di volume.
const VOL=[['MJ/Nm³',1/H.V.normal/1000],['kcal/Nm³',1/H.V.normal/KC],['kWh/Nm³',1/H.V.normal/3600],['MJ/Sm³',1/H.V.standard/1000],['kcal/Sm³',1/H.V.standard/KC],['kWh/Sm³',1/H.V.standard/3600],['Btu/scf',1/H.V.scf*.3048**3/BTU]];
const unitFactor=(u,M)=>{const m=MASS.find(x=>x[0]===u);if(m)return m[1]/M;const v=VOL.find(x=>x[0]===u);return v?v[1]:1;};
// kg/s → potenza con MJ/kg
const power=(kgs,l,h)=>`<h3>Potenza termica</h3>${table([['MW',fmt(kgs*l),fmt(kgs*h)],['kW',fmt(kgs*l*1000),fmt(kgs*h*1000)],['Gcal/h',fmt(kgs*l*3.6/KC),fmt(kgs*h*3.6/KC)],['MMBtu/h',fmt(kgs*l*3.6/BTU),fmt(kgs*h*3.6/BTU)]])}`;
const flowBox=(id,units,def)=>`<div class="field qty"><label for="${id}"><span class="field-name"><span class="name">Portata di combustibile <i>facoltativa</i></span></span></label><div class="qty-row"><input id="${id}" inputmode="decimal"><select id="${id}-u" data-mem aria-label="Unità della portata">${options(units,units.includes(mem[id+'-u'])?mem[id+'-u']:def)}</select></div><small class="msg" id="${id}-msg" hidden>Deve essere un numero maggiore di zero.</small></div>`;
function flow(id){const t=$(id).value.trim(),v=parse(t),bad=t&&!(v>0);$(id+'-msg').hidden=!bad;return t&&!bad?v:null;}

/* 6.1 Gas */
$('s-gas').innerHTML=`<section class="panel"><h2>Miscela gassosa</h2><form autocomplete="off"><div class="mix-top">${select('g-basis','Composizione in',[['mol','% molare (= % volume)'],['mass','% in massa']],'mol')}${select('g-unit','Unità del potere calorifico',['MJ/kg','kcal/kg','Btu/lb',...VOL.map(v=>v[0]),'MJ/kmol'],'MJ/Nm³')}${select('g-t','Temperatura di combustione',[['25','25 °C'],['15','15 °C (contratti gas)']],'25')}${flowBox('g-q',['Nm³/h','Sm³/h','kg/h','kmol/h'],'Nm³/h')}</div>
<p class="muted">Scrivi formula o nome: CH4, etano, i-C4, H2, CO, NH3, N2… Le colonne verdi sono i risultati.</p>
<div class="table-scroll"><table class="mix"><thead id="g-head"></thead><tbody id="g-rows"></tbody><tfoot id="g-foot"></tfoot></table></div>
<div class="mix-actions"><button type="button" id="g-add">+ Aggiungi riga</button><button type="button" id="g-copy" class="ghost">Copia risultati</button></div><div id="g-out" aria-live="polite"></div>
<details><summary>Componenti disponibili</summary><p class="muted">${H.FUELS.map(f=>`${f[0]} (${pretty(f[1])})`).join(', ')}. Inerti: ${H.INERT.map(f=>`${f[0].toLowerCase()} (${pretty(f[1])})`).join(', ')}, vapore d’acqua, aria.</p></details></form></section>`;
let copyText='';
function addRow(focus){
 const r=document.createElement('tr');
 r.innerHTML='<th scope="row"><input data-k="name" aria-label="Componente" autocapitalize="off" autocorrect="off" spellcheck="false"><small class="mix-note"></small></th><td><input data-k="x" aria-label="Quantità %" inputmode="decimal"></td><td class="del"><button type="button" class="mix-del" aria-label="Elimina riga">×</button></td>';
 $('g-rows').append(r);if(focus)r.querySelector('input').focus();return r;
}
for(let i=0;i<4;i++)addRow();
$('g-rows').querySelector('input').placeholder='es. CH4';
$('g-add').addEventListener('click',()=>{addRow(true);runGas();});
$('g-rows').addEventListener('click',e=>{if(!e.target.matches('.mix-del'))return;e.target.closest('tr').remove();if(!$('g-rows').children.length)addRow();runGas();});
$('g-rows').addEventListener('paste',e=>{
 const t=e.clipboardData?.getData('text')||'';if(!/[\t\n]/.test(t.trim()))return;e.preventDefault();
 const only=e.target.dataset.k==='x';let r=e.target.closest('tr');
 for(const l of t.replace(/\r/g,'').split('\n').filter(l=>l.trim())){const c=l.split('\t').map(s=>s.trim());r=r||addRow();if(!only)r.querySelector('[data-k=name]').value=c[0];const x=only?c[0]:c[c.length-1];if(only||c.length>1)r.querySelector('[data-k=x]').value=x.replace('%','').trim();r=r.nextElementSibling;}
 runGas();
});
$('g-copy').addEventListener('click',async e=>{const b=e.currentTarget;try{await navigator.clipboard.writeText(copyText);b.textContent='Copiati';}catch{b.textContent='Non riuscito';}setTimeout(()=>b.textContent='Copia risultati',1500);});
function runGas(){
 const basis=$('g-basis').value,u=$('g-unit').value,t=Number($('g-t').value),rows=[],open=[],msg=[];let bad=false,wet=false;
 [...$('g-rows').children].forEach((r,i)=>{
  const g=k=>r.querySelector(`[data-k=${k}]`),name=g('name').value.trim(),xt=g('x').value.trim(),note=r.querySelector('.mix-note'),at=`Riga ${i+1}: `;
  note.textContent='';for(const k of ['name','x'])g(k).removeAttribute('aria-invalid');for(const c of r.querySelectorAll('.res'))c.remove();
  if(!name&&!xt)return;
  const fail=(k,m)=>{g(k).setAttribute('aria-invalid','true');msg.push([at+m,true]);bad=true;};
  if(!name){bad=true;return;}
  const f=H.find(name);if(!f){fail('name','componente non in elenco. Vedi “Componenti disponibili”.');return;}
  if(f.formula!==name&&f.name.toLowerCase()!==name.toLowerCase())note.textContent=f.formula?`${f.name}`:f.name;
  if(/^C[45]H1[02]$/i.test(name))msg.push([`${at}${pretty(f.formula)} letto come ${f.name}. Per l’isomero scrivi ${f.formula==='C4H10'?'i-C4':'i-C5'}.`]);
  if(f.formula==='H2O')wet=true;
  const row={r,f,x:parse(xt)};
  if(!xt){open.push(row);rows.push(row);return;}
  if(!(row.x>=0)){fail('x','la quantità deve essere un numero, zero o più.');return;}
  rows.push(row);
 });
 let sum=rows.reduce((s,r)=>s+(open.includes(r)?0:r.x),0),rest=null;
 if(open.length===1&&rows.length>1&&sum>0&&sum<100&&!bad){rest=open.pop();rest.x=100-sum;sum=100;msg.push([`${rest.f.name}: quantità vuota, uso il resto a 100, cioè ${fmt(rest.x)}%.`]);}
 const single=open.length===1&&rows.length===1&&!bad;if(single){open.pop().x=100;sum=100;}
 const ok=!bad&&!open.length&&rows.length&&sum>0,q=flow('g-q'),colName=basis==='mol'?'% molare':'% massa';
 $('g-head').innerHTML=`<tr><th scope="col">Componente</th><th scope="col">${colName}</th><th scope="col" class="res">LHV</th><th scope="col" class="res">HHV</th><td class="del"></td></tr>`;
 for(const r of $('g-rows').children){
  const w=rows.find(x=>x.r===r);r.querySelector('[data-k=x]').placeholder=w&&(rest===w||single)?fmt(w.x):'';
  const k=w?unitFactor(u,w.f.M):0;
  r.querySelector('.del').insertAdjacentHTML('beforebegin',w?`<td class="res">${fmt(H.lower(w.f,t)*k)}</td><td class="res">${fmt(w.f.h[t]*k)}</td>`:'<td class="res"></td><td class="res"></td>');
 }
 $('g-copy').disabled=!ok;
 if(!ok){$('g-foot').innerHTML='';$('g-out').innerHTML=notes(msg)+'<p class="muted">Per ogni riga servono componente e quantità. Puoi lasciarne una vuota: sarà il resto a 100.</p>';return;}
 if(Math.abs(sum-100)>.005)msg.push([`La somma è ${fmt(sum)}%, non 100%: i risultati sono normalizzati a 100.`]);
 if(wet)msg.push(['L’HHV comprende la condensazione del vapore d’acqua già presente nel gas, come da ISO 6976.']);
 const m=H.mixture(rows,basis,t),k=unitFactor(u,m.M),L=m.lhv/m.M,S=m.hhv/m.M;
 if(m.hhv===0)msg.push(['La miscela non contiene componenti combustibili.']);
 $('g-foot').innerHTML=`<tr><th scope="row">Miscela</th><td>${fmt(sum)}</td><td class="res">${fmt(m.lhv*k)}</td><td class="res">${fmt(m.hhv*k)}</td><td class="del"></td></tr>`;
 const all=[...MASS.map(([n,f])=>[n,L*f,S*f]),...VOL.map(([n,f])=>[n,m.lhv*f,m.hhv*f]),['MJ/kmol',m.lhv,m.hhv]];
 const kgs=q===null?null:q/3600*({'kg/h':1,'kmol/h':m.M,'Nm³/h':m.M/1000/H.V.normal,'Sm³/h':m.M/1000/H.V.standard})[$('g-q-u').value];
 $('g-out').innerHTML=notes(msg)+cards(fmt(m.lhv*k),fmt(m.hhv*k),u)+(kgs!==null?power(kgs,L,S):'')
 +'<h3>In tutte le unità</h3>'+table(all.map(([n,a,b])=>[n,fmt(a),fmt(b)]))
 +'<h3>Altre proprietà</h3>'+list([['Massa molare media',fmt(m.M),'kg/kmol'],['Densità a 0 °C',fmt(m.M/1000/H.V.normal),'kg/Nm³'],['Densità relativa all’aria',fmt(m.rel),''],['Indice di Wobbe superiore',fmt(m.hhv/H.V.standard/1000/Math.sqrt(m.rel)),'MJ/Sm³'],['Indice di Wobbe inferiore',fmt(m.lhv/H.V.standard/1000/Math.sqrt(m.rel)),'MJ/Sm³']]);
 const n=v=>String(Number(v.toPrecision(7))).replace('.',',');
 copyText=[['Componente',colName],...rows.map(r=>[r.f.name,n(r.x)]),[''],['Unità','LHV','HHV'],...all.map(([a,b,c])=>[a,n(b),n(c)]),['Massa molare kg/kmol',n(m.M)],[`Combustione a ${t} °C, gas ideale`]].map(r=>r.join('\t')).join('\n');
}

/* 6.2 Liquidi e solidi */
const EL=[['C','Carbonio'],['H','Idrogeno'],['O','Ossigeno'],['N','Azoto'],['S','Zolfo'],['A','Ceneri'],['W','Umidità']];
$('s-liq').innerHTML=`<section class="panel"><h2>Combustibile liquido o solido</h2><form autocomplete="off"><div class="mix-top">${select('l-mode','Cosa conosci',[['el','Analisi elementare (stima HHV)'],['hhv','HHV misurato: calcola LHV'],['lhv','LHV: calcola HHV']],'el')}<div class="field qty" id="l-v-box"><label for="l-v"><span class="field-name"><span class="name" id="l-v-name"></span></span></label><div class="qty-row"><input id="l-v" inputmode="decimal"><select id="l-v-u" data-mem aria-label="Unità">${options(MASS.map(m=>m[0]),MASS.some(m=>m[0]===mem['l-v-u'])?mem['l-v-u']:'MJ/kg')}</select></div></div>${flowBox('l-q',['kg/h','t/h'],'kg/h')}</div>
<p class="muted" id="l-help"></p><div class="table-scroll"><table class="mix el"><thead><tr><th scope="col">Costituente</th><th scope="col">% massa</th></tr></thead><tbody>${EL.map(([k,n])=>`<tr id="el-${k}"><th scope="row"><b class="sym">${k==='A'?'cen':k==='W'?'H₂O':k}</b> ${n}</th><td><input data-e="${k}" aria-label="${n}, % in massa" inputmode="decimal"></td></tr>`).join('')}</tbody><tfoot id="l-foot"></tfoot></table></div><div id="l-out" aria-live="polite"></div></form></section>`;
function runLiq(){
 const mode=$('l-mode').value,el=mode==='el',e={},msg=[];let bad=false;
 $('l-v-box').hidden=el;$('l-v-name').textContent=mode==='hhv'?'HHV (PCS)':'LHV (PCI)';
 $('l-help').textContent=el?'Percentuali in massa sul tal quale, umidità compresa. In H conta solo l’idrogeno del combustibile secco, non quello dell’acqua. I campi vuoti valgono 0.':'Per passare tra HHV e LHV bastano idrogeno (del secco) e umidità, in % sul tal quale.';
 for(const [k] of EL){
  const tr=$('el-'+k),i=tr.querySelector('input'),show=el||k==='H'||k==='W',v=parse(i.value);tr.hidden=!show;i.removeAttribute('aria-invalid');e[k]=0;
  if(!show||!i.value.trim())continue;
  if(!(v>=0&&v<=100)){i.setAttribute('aria-invalid','true');msg.push([`${EL.find(x=>x[0]===k)[1]}: serve un valore tra 0 e 100.`,true]);bad=true;}else e[k]=v;
 }
 const sum=EL.reduce((s,[k])=>s+e[k],0),has=el?e.C+e.H+e.S>0:$('el-H').querySelector('input').value.trim()!=='';
 $('l-foot').innerHTML=el&&sum>0?`<tr><th scope="row">Somma</th><td>${fmt(sum)}</td></tr>`:'';
 if(sum>100.5){msg.push([`La somma è ${fmt(sum)}%: supera 100%.`,true]);bad=true;}
 const q=flow('l-q'),vt=$('l-v').value.trim(),given=parse(vt)/MASS.find(m=>m[0]===$('l-v-u').value)[1];
 if(!el&&vt&&!(given>0)){msg.push(['Il potere calorifico deve essere un numero maggiore di zero.',true]);bad=true;}
 if(bad||!has||(!el&&!vt)){$('l-out').innerHTML=notes(msg)+`<p class="muted">${el?'Inserisci almeno carbonio e idrogeno.':'Inserisci il potere calorifico e l’idrogeno (0 se assente).'}</p>`;return;}
 const gap=H.gap(e.H,e.W);let S,L;
 if(el){S=H.channiwala(e);L=S-gap;
  if(sum<99)msg.push([`La somma è ${fmt(sum)}%: manca ${fmt(100-sum)}%. Il calcolo usa i valori così come sono, senza normalizzare.`]);
  const d=100/(100-e.W),R={C:[0,92.25],H:[.43,25.15],O:[0,50],N:[0,5.6],S:[0,94.08],A:[0,71.4]},out=e.W<100?Object.keys(R).filter(k=>e[k]*d<R[k][0]-1e-9||e[k]*d>R[k][1]+1e-9):[];
  if(out.length)msg.push([`Fuori dal campo della correlazione (sul secco): ${out.map(k=>EL.find(x=>x[0]===k)[1].toLowerCase()).join(', ')}. La stima è meno affidabile.`]);
 }else if(mode==='hhv'){S=given;L=S-gap;}else{L=given;S=L+gap;}
 if(L<=0)msg.push(['LHV nullo o negativo: il combustibile non sostiene la combustione da solo, oppure i dati non sono coerenti.']);
 const u=el?'MJ/kg':$('l-v-u').value,f=MASS.find(m=>m[0]===u)[1],kgs=q===null?null:q/3600*($('l-q-u').value==='t/h'?1000:1);
 $('l-out').innerHTML=notes(msg)+cards(fmt(L*f),fmt(S*f),u)+(kgs!==null&&L>0?power(kgs,L,S):'')+'<h3>In tutte le unità</h3>'+table(MASS.map(([n,k])=>[n,fmt(L*k),fmt(S*k)]))+`<p class="muted">Differenza HHV − LHV: ${fmt(gap)} MJ/kg, il calore di condensazione di ${fmt((H.HW*e.H+e.W)/100,4)} kg d’acqua per kg di combustibile.${el?' HHV stimato con Channiwala-Parikh: errore medio 1,45%. Se hai un valore misurato, usa quello.':''}</p>`;
}

const RUN={gas:runGas,liq:runLiq};
document.addEventListener('submit',e=>e.preventDefault());
document.addEventListener('input',e=>{const s=e.target.closest('.calc');if(s&&e.target.matches('input'))RUN[s.id.slice(2)]();});
document.addEventListener('change',e=>{const s=e.target.closest('.calc');if(!s||!e.target.matches('select'))return;mem[e.target.id]=e.target.value;try{localStorage.setItem(KEY,JSON.stringify(mem));}catch{}RUN[s.id.slice(2)]();});
function go(){const h=location.hash.slice(1),k=RUN[h]?h:'gas';for(const x in RUN)$('s-'+x).hidden=x!==k;for(const a of document.querySelectorAll('.sub a'))a.toggleAttribute('aria-current',a.hash==='#'+k);}
addEventListener('hashchange',go);go();for(const k in RUN)RUN[k]();
})();
