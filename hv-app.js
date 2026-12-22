(() => {
'use strict';
const H=aiutoHV,$=id=>document.getElementById(id),KEY='aiuto-lhv';
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
let mem={};try{const o=JSON.parse(localStorage.getItem(KEY));if(o&&typeof o==='object'&&!Array.isArray(o))mem=o;}catch{}
const SUP={'-':'⁻',0:'⁰',1:'¹',2:'²',3:'³',4:'⁴',5:'⁵',6:'⁶',7:'⁷',8:'⁸',9:'⁹'};
function fmt(n,d=5){
 if(!Number.isFinite(n))return '—';if(Math.abs(n)<1e-12)return '0';const a=Math.abs(n);
 if(a<1e-4||a>=1e9){const [m,e]=n.toExponential(d-1).split('e');return `${String(Number(m)).replace('.',',')}·10${[...String(Number(e))].map(c=>SUP[c]).join('')}`;}
 return new Intl.NumberFormat('it-IT',{maximumSignificantDigits:d,useGrouping:false}).format(n).replace('-','−');
}
function parse(t){let s=t.trim().replace(/\s/g,'').replace('%','');if(/^[+-]?[1-9]\d{0,2}\.\d{3}$/.test(s))return NaN;if(/^\d{1,3}(\.\d{3})+,\d+$/.test(s))s=s.replace(/\./g,'');s=s.replace(',','.');return /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i.test(s)?Number(s):NaN;}
const options=(l,s)=>l.map(o=>{const [v,t]=Array.isArray(o)?o:[o,o];return `<option value="${esc(v)}"${v===s?' selected':''}>${esc(t)}</option>`;}).join('');
const select=(id,label,l,def)=>`<label id="${id}-box">${label}<select id="${id}" data-mem>${options(l,l.some(o=>(Array.isArray(o)?o[0]:o)===mem[id])?mem[id]:def)}</select></label>`;
const pretty=f=>f.replace(/\d+/g,m=>[...m].map(c=>'₀₁₂₃₄₅₆₇₈₉'[c]).join(''));
const table=rows=>`<table class="units plain hv"><thead><tr><th scope="col">Unità</th><th scope="col">LHV (PCI)</th><th scope="col">HHV (PCS)</th></tr></thead><tbody>${rows.map(([k,a,b])=>`<tr><th scope="row">${k}</th><td>${a}</td><td>${b}</td></tr>`).join('')}</tbody></table>`;
const list=rows=>`<table class="units plain"><tbody>${rows.map(([k,v,u])=>`<tr><th scope="row">${k}</th><td>${v}${u?` <small>${u}</small>`:''}</td></tr>`).join('')}</tbody></table>`;
const notes=msg=>msg.length?`<div class="note-box">${msg.map(([t,b])=>`<p${b?' class="bad"':''}>${t}</p>`).join('')}</div>`:'';
const cards=(l,h,u)=>`<div class="hv-cards"><div class="state-card"><span>LHV · PCI, inferiore</span><div class="big"><strong>${l}</strong> <span>${u}</span></div></div><div class="state-card"><span>HHV · PCS, superiore</span><div class="big"><strong>${h}</strong> <span>${u}</span></div></div></div>`;
// Valori di accettabilità per la rete italiana di trasporto: DM 18/05/2018 e modifiche (Wobbe max 53,00),
// come nei Codici di rete. PCS, Wobbe e Sm³ a 15 °C / 15 °C, 101,325 kPa.
const SPEC={it:{name:'Italia, rete di trasporto',W:[47.31,53],PCS:[34.95,45.28],d:[.555,.7],comp:[['CO2',2.5],['O2',.6],['H2',2],['CO',.1]]}};
const LIM=[['W','Indice di Wobbe, MJ/Sm³'],['PCS','PCS, MJ/Sm³'],['d','Densità relativa']];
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

/* 7.1 Gas */
$('s-gas').innerHTML=`<section class="panel"><h2>Miscela gassosa</h2><form autocomplete="off"><div class="mix-top">${select('g-basis','Composizione in',[['mol','% molare (= % volume)'],['mass','% in massa']],'mol')}${select('g-unit','Unità del potere calorifico',['MJ/kg','kcal/kg','Btu/lb',...VOL.map(v=>v[0]),'MJ/kmol'],'MJ/Nm³')}${select('g-t','Temperatura di combustione',[['25','25 °C'],['15','15 °C (contratti gas)']],'25')}${flowBox('g-q',['Nm³/h','Sm³/h','kg/h','kmol/h'],'Nm³/h')}</div>
<p class="muted">Scegli i componenti dall’elenco. Puoi anche incollare due colonne da Excel (nome o formula e %). Le colonne arancio sono i risultati.</p>
<div class="table-scroll"><table class="mix"><thead id="g-head"></thead><tbody id="g-rows"></tbody><tfoot id="g-foot"></tfoot></table></div>
<div class="mix-actions"><button type="button" id="g-add">+ Aggiungi riga</button><button type="button" id="g-copy" class="ghost">Copia risultati</button></div><div id="g-out" aria-live="polite"></div>
<h3>Specifica di rete</h3><div class="mix-top">${select('g-spec','Confronta con',[['no','Nessuna'],['it','Italia · rete di trasporto'],['custom','Limiti personalizzati']],'it')}</div>
<div id="g-lim" class="lim-grid" hidden>${LIM.map(([k,l])=>`<span>${l}</span><input data-l="${k}0" inputmode="decimal" aria-label="${l} minimo" placeholder="min"><input data-l="${k}1" inputmode="decimal" aria-label="${l} massimo" placeholder="max">`).join('')}</div>
<div id="g-spec-out" aria-live="polite"></div>
<details><summary>Componenti disponibili</summary><p class="muted">${H.FUELS.map(f=>`${f[0]} (${pretty(f[1])})`).join(', ')}. Inerti: ${H.INERT.map(f=>`${f[0].toLowerCase()} (${pretty(f[1])})`).join(', ')}, vapore d’acqua, aria.</p></details></form></section>`;
let copyText='',G=null,Lq=null;
// Elenco a tendina dei componenti: idrocarburi, altri combustibili, inerti.
const HC=H.FUELS.filter(f=>/^C\d*H\d*$/.test(f[1])),OTH=H.FUELS.filter(f=>!HC.includes(f));
const opt=([n,f])=>`<option value="${esc(n)}">${f?pretty(f)+' · ':''}${esc(n.toLowerCase()===n?n:n[0]+n.slice(1).toLowerCase())}</option>`;
const COMP=`<option value="">Scegli…</option><optgroup label="Idrocarburi">${HC.map(opt).join('')}</optgroup><optgroup label="Altri combustibili">${OTH.map(opt).join('')}</optgroup><optgroup label="Inerti">${[...H.INERT,['Vapore d’acqua','H2O'],['Aria','']].map(opt).join('')}</optgroup>`;
function spec(){
 const sel=$('g-spec').value,out=$('g-spec-out');$('g-lim').hidden=sel!=='custom';
 if(sel==='no'||!G){out.innerHTML=sel==='no'?'':'<p class="muted">Compila la tabella per il confronto.</p>';return;}
 let S=SPEC[sel];
 if(sel==='custom'){
  S={name:'limiti personalizzati',comp:[]};let bad=false;
  for(const [k] of LIM)S[k]=[0,1].map(j=>{const el=document.querySelector(`[data-l=${k}${j}]`),t=el.value.trim(),v=parse(t);el.removeAttribute('aria-invalid');if(!t)return null;if(!(v>=0)){el.setAttribute('aria-invalid','true');bad=true;}return v;});
  if(bad){out.innerHTML='<p class="muted">Correggi i limiti in rosso.</p>';return;}
  mem.lim=Object.fromEntries(LIM.map(([k])=>[k,S[k]]));try{localStorage.setItem(KEY,JSON.stringify(mem));}catch{}
 }
 // Sempre a 15 °C di combustione, come richiesto dalla specifica, qualunque sia la scelta sopra.
 const m=H.mixture(G.rows,$('g-basis').value,15),{Z,missing}=H.z15(G.rows,m.mol),pcs=m.hhv/H.V.standard/1000/Z,d=m.rel*H.ZAIR15/Z,val={PCS:pcs,W:pcs/Math.sqrt(d),d};
 const tot=m.mol.reduce((s,x)=>s+x,0),pct=f=>100*G.rows.reduce((s,r,i)=>s+(r.f.formula===f?m.mol[i]:0),0)/tot;
 const rows=[],near=[];let fail=0;
 for(const [k,l] of LIM){const [a,b]=S[k]||[];if(a==null&&b==null)continue;const v=val[k],ok=(a==null||v>=a)&&(b==null||v<=b);if(!ok)fail++;
  if(ok&&[a,b].some(x=>x!=null&&Math.abs(v-x)/x<.003))near.push(l.split(',')[0]);
  rows.push([l,fmt(v),a!=null&&b!=null?`${fmt(a)} – ${fmt(b)}`:a!=null?`≥ ${fmt(a)}`:`≤ ${fmt(b)}`,ok]);}
 for(const [f,max] of S.comp){const v=pct(f),ok=v<=max;if(!ok)fail++;rows.push([`${pretty(f)}, % mol`,fmt(v),`≤ ${fmt(max)}`,ok]);}
 if(!rows.length){out.innerHTML='<p class="muted">Inserisci almeno un limite.</p>';return;}
 out.innerHTML=`<div class="spec-verdict ${fail?'bad':'good'}"><b>${fail?'✗ Fuori specifica':'✓ In specifica'}</b> ${esc(S.name[0].toUpperCase()+S.name.slice(1))}${fail?`: ${fail} parametr${fail>1?'i':'o'} fuori limite.`:'.'}</div>`
 +`<table class="units plain spec"><thead><tr><th scope="col">Parametro</th><th scope="col">Valore</th><th scope="col">Limite</th><th scope="col">Esito</th></tr></thead><tbody>${rows.map(([l,v,lim,ok])=>`<tr${ok?'':' class="bad"'}><th scope="row">${l}</th><td>${v}</td><td>${lim}</td><td>${ok?'✓ OK':'✗ Fuori'}</td></tr>`).join('')}</tbody></table>`
 +(near.length?notes([[`${near.join(' e ')} entro lo 0,3% da un limite: verifica con l’analisi e il calcolo ufficiali.`]]):'')+(missing.length?notes([[`Senza fattore di somma ISO 6976 per ${missing.map(esc).join(', ')}: per questi componenti uso il gas ideale.`]]):'')
 +`<p class="muted">Gas reale come ISO 6976:2016 (Z = ${fmt(Z,6)}). Calcolo a 15 °C di combustione e su Sm³ a 15 °C, come nella specifica${$('g-t').value==='15'?'':', anche se sopra hai scelto 25 °C'}. Punti di rugiada, zolfo e composti in tracce non si ricavano da questa tabella.</p>`;
}
function addRow(focus){
 const r=document.createElement('tr');
 r.innerHTML='<th scope="row"><div class="comp-pick"><span class="comp-show" aria-hidden="true">Scegli…</span><select data-k="name" aria-label="Componente">'+COMP+'</select></div><small class="mix-note"></small></th><td><input data-k="x" aria-label="Quantità %" inputmode="decimal"></td><td class="del"><button type="button" class="mix-del" aria-label="Elimina riga">×</button></td>';
 $('g-rows').append(r);if(focus)r.querySelector('input').focus();return r;
}
for(let i=0;i<4;i++)addRow();
if(mem.lim)for(const [k,v] of Object.entries(mem.lim))if(Array.isArray(v))v.forEach((x,j)=>{const el=document.querySelector(`[data-l=${k}${j}]`);if(el&&x!=null)el.value=String(x).replace('.',',');});
document.getElementById('g-lim').addEventListener('input',e=>{e.stopPropagation();spec();});
$('g-add').addEventListener('click',()=>{addRow(true);runGas();});
$('g-rows').addEventListener('click',e=>{if(!e.target.matches('.mix-del'))return;e.target.closest('tr').remove();if(!$('g-rows').children.length)addRow();runGas();});
$('g-rows').addEventListener('paste',e=>{
 const t=e.clipboardData?.getData('text')||'';if(!/[\t\n]/.test(t.trim()))return;e.preventDefault();
 const only=e.target.dataset.k==='x';let r=e.target.closest('tr');
 for(const l of t.replace(/\r/g,'').split('\n').filter(l=>l.trim())){const c=l.split('\t').map(s=>s.trim());r=r||addRow();if(!only){const f=H.find(c[0]);r.querySelector('[data-k=name]').value=f?f.name:'';}const x=only?c[0]:c[c.length-1];if(only||c.length>1)r.querySelector('[data-k=x]').value=x.replace('%','').trim();r=r.nextElementSibling;}
 runGas();
});
$('g-copy').addEventListener('click',async e=>{const b=e.currentTarget;try{await navigator.clipboard.writeText(copyText);b.textContent='Copiati';}catch{b.textContent='Non riuscito';}setTimeout(()=>b.textContent='Copia risultati',1500);});
function runGas(){
 const basis=$('g-basis').value,u=$('g-unit').value,t=Number($('g-t').value),rows=[],open=[],msg=[];let bad=false,wet=false;
 [...$('g-rows').children].forEach((r,i)=>{
  const g=k=>r.querySelector(`[data-k=${k}]`),name=g('name').value.trim(),xt=g('x').value.trim(),note=r.querySelector('.mix-note'),at=`Riga ${i+1}: `;
  note.textContent='';{const fx=name&&H.find(name);r.querySelector('.comp-show').textContent=fx?(fx.formula?pretty(fx.formula):fx.name):'Scegli…';r.querySelector('.comp-pick').classList.toggle('empty',!fx);}for(const k of ['name','x'])g(k).removeAttribute('aria-invalid');for(const c of r.querySelectorAll('.res'))c.remove();
  if(!name&&!xt)return;
  const fail=(k,m)=>{g(k).setAttribute('aria-invalid','true');msg.push([at+m,true]);bad=true;};
  if(!name){bad=true;return;}
  const f=H.find(name);if(!f){fail('name','componente non in elenco. Vedi “Componenti disponibili”.');return;}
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
 G=null;$('g-q').dataset.m='';
 if(!ok){spec();$('g-foot').innerHTML='';$('g-out').innerHTML=notes(msg)+'<p class="muted">Per ogni riga servono componente e quantità. Puoi lasciarne una vuota: sarà il resto a 100.</p>';return;}
 if(Math.abs(sum-100)>.005)msg.push([`La somma è ${fmt(sum)}%, non 100%: i risultati sono normalizzati a 100.`]);
 if(wet)msg.push(['L’HHV comprende la condensazione del vapore d’acqua già presente nel gas, come da ISO 6976.']);
 const m=H.mixture(rows,basis,t),k=unitFactor(u,m.M),L=m.lhv/m.M,S=m.hhv/m.M;
 if(m.hhv===0)msg.push(['La miscela non contiene componenti combustibili.']);
 $('g-foot').innerHTML=`<tr><th scope="row">Miscela</th><td>${fmt(sum)}</td><td class="res">${fmt(m.lhv*k)}</td><td class="res">${fmt(m.hhv*k)}</td><td class="del"></td></tr>`;
 const all=[...MASS.map(([n,f])=>[n,L*f,S*f]),...VOL.map(([n,f])=>[n,m.lhv*f,m.hhv*f]),['MJ/kmol',m.lhv,m.hhv]];
 const kgs=q===null?null:q/3600*({'kg/h':1,'kmol/h':m.M,'Nm³/h':m.M/1000/H.V.normal,'Sm³/h':m.M/1000/H.V.standard})[$('g-q-u').value];
 const w15=H.wobbe(rows,basis,t,15),w0=H.wobbe(rows,basis,t,0);
 // Wobbe nell'unità scelta; per le unità di massa o molari, che non hanno senso per il Wobbe, MJ/Sm³.
 const WU={'MJ/Sm³':[w15,1],'kcal/Sm³':[w15,1000/KC],'kWh/Sm³':[w15,1/3.6],'MJ/Nm³':[w0,1],'kcal/Nm³':[w0,1000/KC],'kWh/Nm³':[w0,1/3.6],'Btu/scf':[w15,H.V.standard*1000/H.V.scf*.3048**3/BTU]};
 const [wu,[wv,wf]]=WU[u]?[u,WU[u]]:['MJ/Sm³',WU['MJ/Sm³']];
 const card=(l,v,un)=>`<div class="state-card"><span>${l}</span><div class="big"><strong>${v}</strong> <span>${un}</span></div></div>`;
 const wob=`<div class="hv-cards">${card('LHV · PCI, inferiore',fmt(m.lhv*k),u)}${card('HHV · PCS, superiore',fmt(m.hhv*k),u)}${card('Wobbe inferiore',fmt(wv.wi*wf),wu)}${card('Wobbe superiore',fmt(wv.ws*wf),wu)}</div>`;
 $('g-out').innerHTML=notes(msg)+wob+(kgs!==null?power(kgs,L,S):'')
 +'<h3>Altre proprietà</h3>'+list([['Massa molare media',fmt(m.M),'kg/kmol'],['Densità a 0 °C',fmt(m.M/1000/H.V.normal),'kg/Nm³'],['Densità relativa all’aria',fmt(m.rel),''],['Fattore di compressibilità Z, 15 °C',fmt(w15.Z,6),'']]);
 const n=v=>String(Number(v.toPrecision(7))).replace('.',',');
 G={rows,m,kgs,t};$('g-q').dataset.m=m.M;
 spec();
 copyText=[['Componente',colName],...rows.map(r=>[r.f.name,n(r.x)]),[''],['Unità','LHV','HHV'],...all.map(([a,b,c])=>[a,n(b),n(c)]),['Massa molare kg/kmol',n(m.M)],[`Combustione a ${t} °C, gas ideale`]].map(r=>r.join('\t')).join('\n');
}

/* 7.2 Liquidi e solidi */
const EL=[['C','Carbonio'],['H','Idrogeno'],['O','Ossigeno'],['N','Azoto'],['S','Zolfo'],['A','Ceneri'],['W','Umidità']];
$('s-liq').innerHTML=`<section class="panel"><h2>Combustibile liquido o solido</h2><form autocomplete="off"><div class="mix-top">${select('l-mode','Cosa conosci',[['el','Analisi elementare (stima HHV)'],['hhv','HHV misurato: calcola LHV'],['lhv','LHV: calcola HHV']],'el')}<div class="field qty" id="l-v-box"><label for="l-v"><span class="field-name"><span class="name" id="l-v-name"></span></span></label><div class="qty-row"><input id="l-v" inputmode="decimal"><select id="l-v-u" data-mem aria-label="Unità">${options(MASS.map(m=>m[0]),MASS.some(m=>m[0]===mem['l-v-u'])?mem['l-v-u']:'MJ/kg')}</select></div></div>${flowBox('l-q',['kg/h','t/h'],'kg/h')}</div>
<p class="muted" id="l-help"></p><div class="table-scroll"><table class="mix el"><thead><tr><th scope="col">Costituente</th><th scope="col">% massa</th></tr></thead><tbody>${EL.map(([k,n])=>`<tr id="el-${k}"><th scope="row"><b class="sym">${k==='A'?'cen':k==='W'?'H₂O':k}</b> ${n}</th><td><input data-e="${k}" aria-label="${n}, % in massa" inputmode="decimal"></td></tr>`).join('')}</tbody><tfoot id="l-foot"></tfoot></table></div><div id="l-out" aria-live="polite"></div></form></section>`;
function runLiq(){
 const mode=$('l-mode').value,el=mode==='el',e={},msg=[];let bad=false;Lq=null;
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
 if(el)Lq={e,L,kgs};
 $('l-out').innerHTML=notes(msg)+cards(fmt(L*f),fmt(S*f),u)+(kgs!==null&&L>0?power(kgs,L,S):'')+`<p class="muted">Differenza HHV − LHV: ${fmt(gap)} MJ/kg, il calore di condensazione di ${fmt((H.HW*e.H+e.W)/100,4)} kg d’acqua per kg di combustibile.${el?' HHV stimato con Channiwala-Parikh: errore medio 1,45%. Se hai un valore misurato, usa quello.':''}</p>`;
}

/* 7.3 Combustione, CO2 e NOx */
const inp=(id,label,hint='',value='',opt=false)=>`<div class="field qty" id="${id}-box"><label for="${id}"><span class="field-name"><span class="name">${label}${opt?' <i>facoltativo</i>':''}</span></span>${hint?`<small class="hint">${hint}</small>`:''}</label><input id="${id}" inputmode="decimal" value="${value}" aria-describedby="${id}-msg"><small class="msg" id="${id}-msg" hidden></small></div>`;
$('s-comb').innerHTML=`<section class="panel"><h2>Aria, fumi, CO₂ e NOx</h2><form autocomplete="off">
<div class="mix-top">${select('c-src','Combustibile',[['gas','Gas della sezione 7.1'],['liq','Liquido o solido della sezione 7.2']],'gas')}${select('c-mode','Aria di combustione da',[['o2','O₂ nei fumi secchi'],['ex','Eccesso d’aria']],'o2')}</div>
<p class="note-box" id="c-fuel"></p>
<div class="mix-top">${inp('c-o2','O₂ nei fumi secchi · % vol')}${inp('c-ex','Eccesso d’aria · %','0 = combustione stechiometrica.')}${inp('c-p','Pressione dei fumi · bara','Per il punto di rugiada.','1,01325')}${inp('c-h','Ore di funzionamento all’anno','Per le emissioni annue.','',true)}</div>
<h3>NOx</h3><p class="muted">Inserisci un valore misurato o un limite di legge: lo riporto all’O₂ di riferimento e nelle altre unità, come NO₂.</p>
<div class="mix-top"><div class="field qty" id="c-nox-box"><label for="c-nox"><span class="field-name"><span class="name">Concentrazione di NOx <i>facoltativa</i></span></span></label><div class="qty-row"><input id="c-nox" inputmode="decimal" aria-describedby="c-nox-msg"><select id="c-nox-u" data-mem aria-label="Unità">${options(['mg/Nm³','ppmv'],mem['c-nox-u']||'mg/Nm³')}</select></div><small class="msg" id="c-nox-msg" hidden></small></div>
${inp('c-o2m','O₂ a cui è riferita · % secco','Vuoto = O₂ dei fumi calcolati.','',true)}${select('c-ref','O₂ di riferimento',[['3','3% · caldaie a gas o liquidi'],['6','6% · combustibili solidi'],['15','15% · turbine a gas e motori'],['x','Altro valore']],'3')}${inp('c-refx','O₂ di riferimento · %')}</div>
<div id="c-out" aria-live="polite"></div></form></section>`;
function num(id,lo,hi,opt,msg){
 const el=$(id),m=$(id+'-msg'),t=el.value.trim(),v=parse(t);el.removeAttribute('aria-invalid');m.hidden=true;
 if(!t)return opt?null:undefined;
 if(v>=lo&&v<hi)return v;
 el.setAttribute('aria-invalid','true');m.textContent=msg;m.hidden=false;return NaN;
}
function runComb(){
 const gas=$('c-src').value==='gas',byO2=$('c-mode').value==='o2',custom=$('c-ref').value==='x';
 $('c-o2-box').hidden=!byO2;$('c-ex-box').hidden=byO2;$('c-refx-box').hidden=!custom;
 const src=gas?G:Lq,out=$('c-out'),fuel=$('c-fuel');
 fuel.innerHTML=src?(gas?`Gas della 7.1: ${src.rows.map(r=>`${esc(r.f.name)} ${fmt(r.x,4)}%`).join(', ')}. PCI ${fmt(src.m.lhv/src.m.M)} MJ/kg.`:`Combustibile della 7.2: C ${fmt(src.e.C,4)}%, H ${fmt(src.e.H,4)}%, umidità ${fmt(src.e.W,4)}%. PCI ${fmt(src.L)} MJ/kg.`)+(src.kgs!==null?` Portata ${fmt(src.kgs*3600)} kg/h.`:' Portata non inserita.')
  :gas?'Compila prima la tabella della <a href="#gas">sezione 7.1</a>.':'Compila prima la <a href="#liq">sezione 7.2</a> con l’analisi elementare (C, H, …).';
 const o2=byO2?num('c-o2',0,20.9,false,'Serve un valore da 0 a meno di 20,9%.'):undefined,ex=byO2?undefined:num('c-ex',0,1e4,false,'Serve un valore di 0 o più.');
 const p=num('c-p',.5,100,false,'Serve una pressione assoluta tra 0,5 e 100 bara.'),hrs=num('c-h',1e-9,8784.0001,true,'Le ore in un anno sono al massimo 8784.');
 const nox=num('c-nox',1e-12,1e9,true,'Deve essere un numero maggiore di zero.'),o2m=num('c-o2m',0,20.5,true,'Serve un valore da 0 a 20,5%.'),ref=custom?num('c-refx',0,20.5,false,'Serve un valore da 0 a 20,5%.'):Number($('c-ref').value);
 if(!src){out.innerHTML='';return;}
 if([o2,ex,p,hrs,nox,o2m,ref].some(v=>Number.isNaN(v))){out.innerHTML='<p class="muted">Correggi i campi in rosso.</p>';return;}
 if(o2===undefined&&ex===undefined||p===undefined||ref===undefined){out.innerHTML=`<p class="muted">Inserisci ${byO2?'l’O₂ nei fumi secchi':'l’eccesso d’aria'} per calcolare aria e fumi.</p>`;return;}
 const A=gas?H.gasAtoms(src.rows,src.m.mol):H.solidAtoms(src.e),c=H.combustion(A.a,byO2?{o2}:{excess:ex});
 if(!c){out.innerHTML=notes([['Il combustibile non richiede ossigeno: non c’è niente da bruciare.',true]]);return;}
 const VN=22.414,Mf=gas?src.m.M:1,LHV=gas?src.m.lhv:src.L,kgs=src.kgs,unit=gas?'Nm³/Nm³':'Nm³/kg',perKg=x=>x/Mf;
 const rows=[['Aria stechiometrica',c.air,c.air*H.AIRM],['Aria effettiva',c.airUsed,c.airUsed*H.AIRM],['Fumi umidi',c.wet,c.mass],['Fumi secchi',c.dry,c.mass-c.flue.H2O*H.MM.H2O]];
 const comp=Object.entries(c.flue).filter(([,x])=>x>1e-12),NAME={CO2:'CO₂',H2O:'H₂O',SO2:'SO₂',O2:'O₂',N2:'N₂',Ar:'Ar',He:'He'};
 const pw=c.flue.H2O/c.wet*p/10,dew=pw>=6.117e-4?aiutoFluid.tsat(pw)-273.15:null;
 const co2kg=perKg(c.co2),co2GJ=c.co2/LHV*1000,msg=[];
 if(byO2&&o2>15)msg.push(['Con così tanto O₂ nei fumi l’aria è molto in eccesso: controlla il valore.']);
 let h=notes(msg)+`<div class="hv-cards"><div class="state-card"><span>Aria stechiometrica</span><div class="big"><strong>${fmt(gas?c.air:c.air*VN)}</strong> <span>${unit}</span></div></div><div class="state-card"><span>Eccesso d’aria</span><div class="big"><strong>${fmt((c.lambda-1)*100,4)}</strong> <span>%</span></div><span>λ = ${fmt(c.lambda,4)}</span></div></div>`
 +`<h3>Per unità di combustibile</h3><table class="units plain hv"><thead><tr><th scope="col"></th><th scope="col">${unit}</th><th scope="col">kg/kg</th></tr></thead><tbody>${rows.map(([k,n,m])=>`<tr><th scope="row">${k}</th><td>${fmt(gas?n:n*VN)}</td><td>${fmt(perKg(m))}</td></tr>`).join('')}</tbody></table>`
 +`<h3>Composizione dei fumi</h3><table class="units plain hv"><thead><tr><th scope="col"></th><th scope="col">% vol umido</th><th scope="col">% vol secco</th></tr></thead><tbody>${comp.map(([k,x])=>`<tr><th scope="row">${NAME[k]}</th><td>${fmt(100*x/c.wet)}</td><td>${k==='H2O'?'—':fmt(100*x/c.dry)}</td></tr>`).join('')}</tbody></table>`
 +`<p class="muted">Punto di rugiada dell’acqua: <b>${dew===null?'sotto 0 °C':fmt(dew,4)+' °C'}</b>, con aria di combustione secca. Con aria umida (30 °C, 50–80%) sale di 2–3 °C e i fumi umidi aumentano del 2–3%: tienine conto contro la condensa.${c.flue.SO2>0?' Con lo zolfo il punto di rugiada acido (SO₃) è più alto e non è calcolato qui.':''}</p>`
 +`<h3>CO₂</h3><table class="units plain"><tbody>${[['kg CO₂ per kg di combustibile',fmt(co2kg)],...(gas?[['kg CO₂ per Nm³ di combustibile',fmt(c.co2/VN)]]:[]),['kg CO₂ per GJ (PCI)',fmt(co2GJ)],['kg CO₂ per MWh (PCI)',fmt(co2GJ*3.6)],...(kgs!==null?[['t CO₂ all’ora',fmt(kgs*3.6*co2kg)]]:[]),...(kgs!==null&&hrs?[['t CO₂ all’anno',fmt(kgs*3.6*co2kg*hrs)]]:[])].map(([k,v])=>`<tr><th scope="row">${k}</th><td>${v}</td></tr>`).join('')}</tbody></table>`;
 if(kgs!==null){const kmol=kgs*3600/Mf;h+=`<h3>Portate</h3><table class="units plain hv"><thead><tr><th scope="col"></th><th scope="col">Nm³/h</th><th scope="col">kg/h</th></tr></thead><tbody>${rows.slice(1).map(([k,n,m])=>`<tr><th scope="row">${k}</th><td>${fmt(n*kmol*VN)}</td><td>${fmt(m*kmol)}</td></tr>`).join('')}</tbody></table>`;}
 // NOx: concentrazione all'O2 di riferimento, poi massa con i fumi secchi a quell'O2.
 const vref=c.dryAt(ref)*VN,ppm2mg=H.NO2/VN;
 if(nox!==null){
  const mg0=$('c-nox-u').value==='ppmv'?nox*ppm2mg:nox,o2s=o2m??100*c.flue.O2/c.dry,mg=H.o2correct(mg0,o2s,ref),gGJ=mg*vref/LHV,kgh=kgs!==null?mg*1e-6*vref*kgs*3600/Mf:null;
  h+=`<h3>NOx a ${fmt(ref,3)}% O₂, secco, come NO₂</h3><table class="units plain"><tbody>${[['mg/Nm³',fmt(mg)],['ppmv',fmt(mg/ppm2mg)],['g/GJ (PCI)',fmt(gGJ)],...(kgh!==null?[['kg/h',fmt(kgh)]]:[]),...(kgh!==null&&hrs?[['t/anno',fmt(kgh*hrs/1000)]]:[])].map(([k,v])=>`<tr><th scope="row">${k}</th><td>${v}</td></tr>`).join('')}</tbody></table><p class="muted">Valore di partenza riferito a ${fmt(o2s,4)}% O₂${o2m===null?' (O₂ dei fumi calcolati)':''}. 1 ppmv di NO₂ = ${fmt(ppm2mg,5)} mg/Nm³.</p>`;
 }
 if(A.fuelN>1e-12){const mx=A.fuelN*H.NO2*1e6/(c.dryAt(ref)*VN);h+=`<div class="note-box"><p><b>NOx dall’azoto del combustibile, massimo teorico:</b> ${fmt(mx)} mg/Nm³ a ${fmt(ref,3)}% O₂ (${fmt(mx/ppm2mg)} ppmv), se tutto l’azoto legato diventasse NO. La conversione reale dipende dal bruciatore e dalla combustione.</p></div>`;}
 h+='<p class="muted">I NOx termici, formati dall’azoto dell’aria, non si calcolano dalla composizione: dipendono da bruciatore, temperatura di fiamma ed eccesso d’aria. Usa il dato del fornitore o una misura.</p>';
 out.innerHTML=h;
}

/* 7.4 Acqua nel gas naturale */
const fix=(n,k)=>Number.isFinite(n)?n.toFixed(k).replace('.',',').replace('-','−'):'—';
const card=(l,v,u)=>`<div class="state-card"><span>${l}</span><div class="big"><strong>${v}</strong> <span>${u}</span></div></div>`;
const WU={'mg/Sm³':1,'mg/Nm³':273.15/288.15,'lb/MMscf':H.MG_PER_LBMM,'ppmv':18015.28*(101325/(8.314462618*288.15))/1e6};
const PG={bara:[1,0],barg:[1,1.01325],psia:[0.0689475729,0],psig:[0.0689475729,1.01325],MPa:[10,0]};
$('s-h2o').innerHTML=`<section class="panel"><h2>Acqua nel gas naturale</h2><form autocomplete="off"><div class="mix-top">
${select('w-mode','Calcolo richiesto',[['w','Contenuto d’acqua dal punto di rugiada'],['td','Punto di rugiada dal contenuto d’acqua']],'w')}
<div class="field qty"><label for="w-p"><span class="field-name"><span class="name">Pressione del gas</span></span></label><div class="qty-row"><input id="w-p" inputmode="decimal" aria-describedby="w-p-msg"><select id="w-p-u" data-mem aria-label="Unità">${options(Object.keys(PG),mem['w-p-u']||'barg')}</select></div><small class="msg" id="w-p-msg" hidden></small></div>
<div class="field qty" id="w-t-box"><label for="w-t"><span class="field-name"><span class="name">Punto di rugiada dell’acqua</span></span></label><div class="qty-row"><input id="w-t" inputmode="decimal" aria-describedby="w-t-msg"><span class="unit-tag">°C</span></div><small class="msg" id="w-t-msg" hidden></small></div>
<div class="field qty" id="w-w-box"><label for="w-w"><span class="field-name"><span class="name">Contenuto d’acqua</span></span></label><div class="qty-row"><input id="w-w" inputmode="decimal" aria-describedby="w-w-msg"><select id="w-w-u" data-mem aria-label="Unità">${options(Object.keys(WU),mem['w-w-u']||'mg/Sm³')}</select></div><small class="msg" id="w-w-msg" hidden></small></div></div>
<div id="w-out" aria-live="polite"></div></form></section>`;
function wnum(id,check){const el=$(id),m=$(id+'-msg'),t=el.value.trim();el.removeAttribute('aria-invalid');m.hidden=true;if(!t)return null;const v=parse(t),e=Number.isFinite(v)?check(v):'Non è un numero.';if(e){el.setAttribute('aria-invalid','true');m.textContent=e;m.hidden=false;return NaN;}return v;}
function runH2o(){
 const md=$('w-mode').value,out=$('w-out');$('w-t-box').hidden=md!=='w';$('w-w-box').hidden=md!=='td';
 const pu=PG[$('w-p-u').value],pv=wnum('w-p',v=>{const b=v*pu[0]+pu[1];return b<1||b>200?'Serve una pressione tra 1 e 200 bara.':'';});
 const tv=md==='w'?wnum('w-t',v=>v<-40||v>100?'Serve un valore tra −40 e 100 °C.':''):0,wu=$('w-w-u').value,wv=md==='td'?wnum('w-w',v=>v<=0?'Deve essere maggiore di zero.':''):0;
 if([pv,tv,wv].some(x=>Number.isNaN(x))){out.innerHTML='<p class="muted">Correggi i campi in rosso.</p>';return;}
 if(pv==null||tv==null||wv==null){out.innerHTML='<p class="muted">Inserisci la pressione e '+(md==='w'?'il punto di rugiada.':'il contenuto d’acqua.')+'</p>';return;}
 const p=pv*pu[0]+pu[1],lim=H.waterContent(-5,71.01325);
 let w,td;
 if(md==='w'){td=tv;w=H.waterContent(td,p);}else{w=wv*WU[wu];td=H.waterDew(w,p);if(td==null){out.innerHTML='<p class="muted">Contenuto troppo basso: rugiada sotto −60 °C.</p>';return;}}
 const d70=H.waterDew(w,71.01325),ok=w<=lim*(1+1e-9);
 out.innerHTML=`<div class="hv-cards">${md==='w'?Object.keys(WU).slice(0,4).map(u=>card(`Contenuto d’acqua`,fmt(w/WU[u],4),u)).join(''):card('Punto di rugiada dell’acqua',fix(td,2),'°C')+card('A 70 barg',d70==null?'< −60':fix(d70,2),'°C')}</div>`
 +`<div class="spec-verdict ${ok?'good':'bad'}"><b>${ok?'✓ Entro':'✗ Oltre'} la specifica di rete</b> Rugiada ≤ −5 °C a 70 barg, cioè al massimo ${fmt(lim,4)} mg/Sm³ con questa correlazione${md==='w'?`; questo gas a 70 barg ha la rugiada a ${d70==null?'meno di −60':fix(d70,2)} °C`:''}.</div>`
 +'<p class="muted">Correlazione di Bukacek per gas naturale dolce, incertezza circa ±5% sopra 0 °C. Sotto 0 °C e ad alta pressione può scostarsi di oltre il 10% dalla ISO 18453 (GERG-water), che è il metodo dei Codici di rete: usala per verifiche rapide. Non considera CO₂ e H₂S elevati né la formazione di idrati.</p>';
}

const RUN={gas:runGas,liq:runLiq,comb:runComb,h2o:runH2o};
document.addEventListener('submit',e=>e.preventDefault());
document.addEventListener('input',e=>{const s=e.target.closest('.calc');if(s&&e.target.matches('input'))RUN[s.id.slice(2)]();if(s&&s.id!=='s-comb')runComb();});
document.addEventListener('change',e=>{const s=e.target.closest('.calc');if(!s||!e.target.matches('select'))return;if(e.target.id)mem[e.target.id]=e.target.value;try{localStorage.setItem(KEY,JSON.stringify(mem));}catch{}RUN[s.id.slice(2)]();if(s.id!=='s-comb')runComb();});
function go(){const h=location.hash.slice(1),k=RUN[h]?h:'gas';for(const x in RUN)$('s-'+x).hidden=x!==k;for(const a of document.querySelectorAll('.sub a'))a.toggleAttribute('aria-current',a.hash==='#'+k);}
addEventListener('hashchange',go);go();runGas();runLiq();runComb();runH2o();
})();
