(() => {
'use strict';
const U=aiutoUnits,K=aiutoCalc,$=id=>document.getElementById(id),KEY='aiuto-calcoli';
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
let mem={};try{mem=JSON.parse(localStorage.getItem(KEY))||{};}catch{}
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(mem));}catch{}};
const SUP={'-':'⁻',0:'⁰',1:'¹',2:'²',3:'³',4:'⁴',5:'⁵',6:'⁶',7:'⁷',8:'⁸',9:'⁹'};
function fmt(n,d=6){
 if(!Number.isFinite(n))return '—';if(n===0)return '0';
 const a=Math.abs(n);
 if(a<1e-4||a>=1e9){const [m,e]=n.toExponential(d-1).split('e');return `${String(Number(m)).replace('.',',')}·10${[...String(Number(e))].map(c=>SUP[c]).join('')}`.replace(/^-/,'−');}
 return new Intl.NumberFormat('it-IT',{maximumSignificantDigits:d,useGrouping:false}).format(n).replace('-','−');
}
function parse(t){
 let s=t.trim().replace('−','-').replace(/\s/g,'');
 if(/^[+-]?\d{1,3}(\.\d{3})+,\d+$/.test(s))s=s.replace(/\./g,'');
 s=s.replace(',','.');return /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i.test(s)?Number(s):NaN;
}
const names=(cat,filter)=>U.categories[cat][1].map(u=>u[0]).filter(filter||(()=>true));
const options=(list,sel)=>list.map(o=>{const [v,t]=Array.isArray(o)?o:[o,o];return `<option value="${esc(v)}"${v===sel?' selected':''}>${esc(t)}</option>`;}).join('');
const select=(id,label,list,def)=>{const v=list.some(o=>(Array.isArray(o)?o[0]:o)===mem[id])?mem[id]:def;return `<label id="${id}-box">${label}<select id="${id}" data-mem>${options(list,v)}</select></label>`;};
// Grandezza con unità; cat vuota = numero puro.
const F={};
function qty(id,sym,label,cat,unit,hint='',opt=false){
 F[id]={cat,opt,sym,min:cat==='temperature'?0:undefined};
 const list=cat?names(cat):[],u=list.includes(mem[id+'-u'])?mem[id+'-u']:unit;
 return `<div class="field qty" id="${id}-box"><label for="${id}"><span class="field-name">${sym?`<b class="sym">${sym}</b>`:''}<span class="name">${label}${opt?' <i>facoltativo</i>':''}</span></span>${hint?`<small class="hint">${hint}</small>`:''}</label><div class="qty-row"><input id="${id}" inputmode="${cat==='temperature'||cat==='pressure'?'text':'decimal'}" aria-describedby="${id}-msg">${cat?`<select id="${id}-u" data-unit="${id}" aria-label="Unità di ${esc(label.toLowerCase())}">${options(list,u)}</select>`:''}</div><small class="msg" id="${id}-msg" hidden></small></div>`;
}
const unitOf=id=>$(id+'-u').value;
const si={}; // valore SI esatto con il testo mostrato, per non perdere cifre cambiando unità
function raw(id){const x=parse($(id).value);if(!F[id].cat)return x;const s=si[id];return s&&s.text===$(id).value?s.v:U.toSI(F[id].cat,unitOf(id),x);}
const visible=id=>!$(id+'-box').hidden;
// Legge i campi visibili. Ritorna null se manca qualcosa di obbligatorio o c'è un errore.
function read(ids){
 const q={};let ok=true;
 for(const id of ids){
  const el=$(id),m=$(id+'-msg');el.removeAttribute('aria-invalid');m.hidden=true;
  if(!visible(id))continue;
  if(!el.value.trim()){if(!F[id].opt)ok=false;continue;}
  const v=raw(id);let e='';
  if(!Number.isFinite(parse(el.value)))e='Non è un numero valido. Esempio: 1234,5.';
  else if(F[id].cat==='temperature'?v<=0:F[id].zero?v<0:!(v>0))e=F[id].cat==='temperature'?'Sotto lo zero assoluto.':F[id].cat==='pressure'?'La pressione assoluta deve essere maggiore di zero.':F[id].zero?'Non può essere negativo.':'Deve essere maggiore di zero.';
  if(e){el.setAttribute('aria-invalid','true');m.textContent=e;m.hidden=false;ok=false;}else q[id]=v;
 }
 return ok?q:null;
}
const setHidden=(id,h)=>{$(id+'-box').hidden=h;};
const EMPTY='<p class="muted">Inserisci i valori: il risultato compare subito.</p>';
const card=(value,unit,sub='')=>`<div class="state-card"><div class="big"><strong>${value}</strong> <span>${esc(unit)}</span></div>${sub?`<span>${sub}</span>`:''}</div><button type="button" class="copy" data-copy="${esc(value+' '+unit)}">Copia risultato</button>`;
const table=rows=>`<table class="units plain"><tbody>${rows.map(([k,v,u])=>`<tr><th scope="row">${k}</th><td>${v}${u?` <small>${esc(u)}</small>`:''}</td></tr>`).join('')}</tbody></table>`;
const alert=list=>list.length?`<div class="alert alert-standard"><strong>⚠ Attenzione</strong><ul>${list.map(x=>`<li>${x}</li>`).join('')}</ul></div>`:'';
const panels=(title,form,out)=>`<div class="layout"><section class="panel"><h2>${title}</h2><form autocomplete="off">${form}</form></section><section class="panel"><h2>Risultato</h2><div id="${out}" aria-live="polite"></div></section></div>`;

/* 5.1 Costante dei gas */
const absP=names('pressure',n=>!U.isGauge(n)).map(n=>[n,n==='bara'?'bar':n==='psia'?'psi':n]);
$('s-r').innerHTML=panels('Costante universale dei gas R',
 select('r-basis','Base energetica',[['pv','Pressione × volume'],['en','Energia diretta']],'pv')+select('r-mole','Base molare',[['kmol','kmol'],['mol','mol'],['lbmol','lbmol']],'kmol')+select('r-temp','Temperatura assoluta',[['K','Kelvin (K)'],['°R','Rankine (°R)']],'K')
 +select('r-p','Unità di pressione',absP,'bara')+select('r-v','Unità di volume',names('volume'),'m³')+select('r-e','Unità di energia',names('energy'),'kJ'),'r-out');
function runR(){
 const pv=$('r-basis').value==='pv',mole=$('r-mole').value,t=$('r-temp').value;
 setHidden('r-p',!pv);setHidden('r-v',!pv);setHidden('r-e',pv);
 const P=$('r-p'),work=pv?U.toSI('pressure',P.value,1)*U.toSI('volume',$('r-v').value,1):U.toSI('energy',$('r-e').value,1);
 const unit=`${pv?`${P.selectedOptions[0].textContent}·${$('r-v').value}`:$('r-e').value}/(${mole}·${t})`,v=K.gasConstant(work,mole,t);
 const w=(c,u)=>U.toSI(c,u,1),common=[['kJ/(kmol·K)',w('energy','kJ'),'kmol','K'],['bar·m³/(kmol·K)',1e5,'kmol','K'],['atm·L/(mol·K)',101.325,'mol','K'],['kcal/(kmol·K)',w('energy','kcal'),'kmol','K'],['psi·ft³/(lbmol·°R)',w('pressure','psia')*w('volume','ft³'),'lbmol','°R'],['Btu/(lbmol·°R)',w('energy','Btu'),'lbmol','°R'],['ft·lbf/(lbmol·°R)',w('energy','ft·lbf'),'lbmol','°R']];
 $('r-out').innerHTML=card(fmt(v,8),unit,'P·V = n·R·T, con P e T assolute.')+'<h3>Valori più usati</h3>'+table(common.map(([u,k,m,x])=>[u,fmt(K.gasConstant(k,m,x),7)]));
}

/* 5.2 Portata di gas */
const BASIS={actual:'Effettivo, a T e P di esercizio',normal:'Normale: 0 °C, 1 atm (Nm³)',standard:'Standard: 15 °C, 1 atm (Sm³)',standardUS:'Standard US: 60 °F, 14,696 psia (scf)'};
const tag=(u,b)=>b==='actual'?u:/^m³/.test(u)?(b==='normal'?'N':'S')+u:/^(MM)?ft³/.test(u)?u.replace('ft³','scf'):`${u} (${b==='normal'?'N':'S'})`;
$('s-gas').innerHTML=panels('Portata di gas: volume ⇄ massa',
 select('g-dir','Converti',[['vm','Da volumetrica a massica'],['mv','Da massica a volumetrica']],'vm')
 +select('g-method','Densità del gas',[['gas','Gas dall’elenco (Peng-Robinson)'],['pr','Massa molare e costanti critiche (Peng-Robinson)'],['ideal','Massa molare, gas ideale (Z = 1)'],['z','Massa molare e Z noti'],['rho','Densità nota']],'gas')
 +select('g-gas','Gas',K.GASES.map(g=>g[0]),'Aria (secca)')+select('g-basis','Volume riferito a',Object.entries(BASIS),'actual')
 +qty('g-rho','ρ','Densità','density','kg/m³','Alle stesse condizioni del volume.')+qty('g-m','M','Massa molare · kg/kmol','','')+qty('g-tc','Tc','Temperatura critica','temperature','K')+qty('g-pc','Pc','Pressione critica','pressure','bara')+qty('g-w','ω','Fattore acentrico','','')+qty('g-z','Z','Fattore di compressibilità','','','A T e P di esercizio.')
 +qty('g-t','T','Temperatura di esercizio','temperature','°C')+qty('g-p','P','Pressione di esercizio','pressure','barg')
 +qty('g-qv','Q','Portata volumetrica','volflow','m³/h')+qty('g-qm','ṁ','Portata massica','massflow','kg/h')+select('g-outv','Risultato in',names('volflow'),'m³/h')+select('g-outm','Risultato in',names('massflow'),'kg/h'),'g-out');
F['g-w'].any=true;
function runGas(){
 const m=$('g-method').value,rhoOnly=m==='rho',basis=rhoOnly?'actual':$('g-basis').value,vm=$('g-dir').value==='vm',ref=basis!=='actual';
 const show={'g-gas':m==='gas','g-basis':!rhoOnly,'g-rho':rhoOnly,'g-m':m==='pr'||m==='ideal'||m==='z','g-tc':m==='pr','g-pc':m==='pr','g-w':m==='pr','g-z':m==='z'&&!ref,'g-t':!rhoOnly&&!(m==='z'&&ref),'g-p':!rhoOnly&&!(m==='z'&&ref),'g-qv':vm,'g-qm':!vm,'g-outv':!vm,'g-outm':vm};
 for(const k in show)setHidden(k,!show[k]);
 for(const k of ['g-t','g-p'])F[k].opt=ref;
 for(const k of ['g-tc','g-pc','g-w'])F[k].opt=ref;
 for(const [s,b] of [['g-qv-u',basis],['g-outv',basis]])for(const o of $(s).options)o.textContent=tag(o.value,b);
 const q=read(['g-rho','g-m','g-tc','g-pc','g-z','g-t','g-p','g-qv','g-qm']);
 // Il fattore acentrico può essere negativo (H₂, He).
 const wEl=$('g-w'),wm=$('g-w-msg'),w=parse(wEl.value);wm.hidden=true;wEl.removeAttribute('aria-invalid');let wOk=true;
 if(m==='pr'&&(wEl.value.trim()?!(w>-1&&w<2):!ref)){wOk=false;if(wEl.value.trim()){wEl.setAttribute('aria-invalid','true');wm.textContent='Valore atteso tra −0,4 e 1.';wm.hidden=false;}}
 const out=$('g-out');if(!q||!wOk){out.innerHTML=EMPTY;return;}
 const g=K.GASES.find(x=>x[0]===$('g-gas').value),M=m==='gas'?g[1]:q['g-m'],T=q['g-t'],p=q['g-p'],warn=[];
 let z,rho;
 if(rhoOnly)rho=q['g-rho'];
 else if(T&&p){
  if(m==='ideal')z=1;else if(m==='z')z=q['g-z'];
  else{const c=m==='gas'?[g[2],g[3]*1e6,g[4]]:[q['g-tc'],q['g-pc'],w];if(c.every(Number.isFinite)){const r=K.pengRobinson(T,p,...c);z=r.z;if(r.liquid){warn.push('A queste condizioni il fluido è liquido, non gas: la densità effettiva non è valida. Controlla T e P.');z=undefined;}}}
  if(z)rho=K.density(T,p,M,z);
  if(m==='ideal'&&p>1e6)warn.push('Sopra circa 10 bar il gas ideale può sbagliare di diversi punti percentuali: usa Peng-Robinson o inserisci Z.');
  if(m==='gas'&&/NH₃|H₂O/.test(g[0]))warn.push(`Peng-Robinson qui è approssimata (fino al 4% circa). Per la densità precisa usa il <a href="./${/NH₃/.test(g[0])?'ammoniaca':'vapore'}.html">modulo ${/NH₃/.test(g[0])?4:3}</a> e la voce “Densità nota”.`);
 }
 const refRho=b=>K.density(K.REF[b].T,K.REF[b].p,M),base=ref?refRho(basis):rho;
 if(!base){out.innerHTML=alert(warn)+(warn.length?'':EMPTY);return;}
 const mass=vm?q['g-qv']*base:q['g-qm'],uo=vm?$('g-outm').value:$('g-outv').value;
 const res=vm?U.fromSI('massflow',uo,mass):U.fromSI('volflow',uo,mass/base),name=vm?uo:tag(uo,basis);
 const rows=[['Portata massica',fmt(mass*3600),'kg/h']];
 if(M)rows.push(['Portata molare',fmt(mass*3600/M),'kmol/h'],['Portata normale (0 °C)',fmt(mass*3600/refRho('normal')),'Nm³/h'],['Portata standard (15 °C)',fmt(mass*3600/refRho('standard')),'Sm³/h'],['Portata standard US (60 °F)',fmt(U.fromSI('volflow','MMft³/d',mass/refRho('standardUS'))),'MMscf/d']);
 rows.push(['Portata effettiva',rho?fmt(mass*3600/rho):'—','m³/h'],['Densità effettiva',rho?fmt(rho):'—','kg/m³']);
 if(!rhoOnly)rows.push(['Z',z?fmt(z,5):'—',''],['Massa molare',fmt(M),'kg/kmol']);
 out.innerHTML=alert(warn)+card(fmt(res),name,ref?`Volume riferito a ${BASIS[basis].split(': ')[1].replace(/ \(.*/,'')}.`:`Densità usata: ${fmt(rho)} kg/m³.`)+table(rows)+(rhoOnly?'':'<p class="muted">Nm³, Sm³ e scf seguono la convenzione del gas ideale (Z = 1): 22,414 Nm³/kmol. Z vale solo per il volume effettivo.</p>');
}

/* 5.3 Viscosità */
$('s-visc').innerHTML=panels('Viscosità cinematica ⇄ dinamica',select('v-dir','Converti',[['kd','Da cinematica a dinamica'],['dk','Da dinamica a cinematica']],'kd')+qty('v-nu','ν','Viscosità cinematica','visckin','cSt')+qty('v-mu','μ','Viscosità dinamica','viscdyn','cP')+qty('v-rho','ρ','Densità del fluido','density','kg/m³','Alla stessa temperatura della viscosità.')+select('v-outd','Risultato in',names('viscdyn'),'cP')+select('v-outk','Risultato in',names('visckin'),'cSt'),'v-out');
function runVisc(){
 const kd=$('v-dir').value==='kd';setHidden('v-nu',!kd);setHidden('v-mu',kd);setHidden('v-outd',!kd);setHidden('v-outk',kd);
 const q=read(['v-nu','v-mu','v-rho']);if(!q){$('v-out').innerHTML=EMPTY;return;}
 const r=kd?q['v-nu']*q['v-rho']:q['v-mu']/q['v-rho'],cat=kd?'viscdyn':'visckin',u=$(kd?'v-outd':'v-outk').value;
 $('v-out').innerHTML=card(fmt(U.fromSI(cat,u,r)),u,kd?'μ = ν · ρ':'ν = μ / ρ')+'<h3>In tutte le unità</h3>'+table(names(cat).map(n=>[esc(n),fmt(U.fromSI(cat,n,r))]));
}

/* 5.4 Reynolds e diagramma di Moody */
$('s-re').innerHTML=panels('Reynolds e regime di moto',
 qty('e-rho','ρ','Densità','density','kg/m³')+select('e-vt','Viscosità nota',[['dyn','Dinamica (μ)'],['kin','Cinematica (ν)']],'dyn')+qty('e-mu','μ','Viscosità dinamica','viscdyn','cP')+qty('e-nu','ν','Viscosità cinematica','visckin','cSt')
 +qty('e-d','D','Diametro interno del tubo','length','mm')+select('e-ft','Moto noto da',[['v','Velocità'],['q','Portata volumetrica'],['m','Portata massica']],'q')+qty('e-v','v','Velocità media','velocity','m/s')+qty('e-q','Q','Portata volumetrica','volflow','m³/h','Alle condizioni nel tubo.')+qty('e-m','ṁ','Portata massica','massflow','kg/h')
 +select('e-mat','Materiale del tubo',[...K.ROUGH.map(([n,e])=>[n,`${n} · ε ${fmt(e)} mm`]),['custom','Altro: inserisci ε']],K.ROUGH[0][0])+qty('e-eps','ε','Scabrezza assoluta','length','mm'),'e-out')
 +'<section class="panel moody-panel"><h2>Diagramma di Moody</h2><figure id="moody"></figure></section>';
F['e-eps'].zero=true;
const REG={laminar:'Regime laminare',transition:'Regime di transizione',turbulent:'Regime turbolento'};
const ZONE={smooth:'Tubo idraulicamente liscio: conta solo Re',mixed:'Zona intermedia: contano Re e scabrezza',rough:'Pienamente rugoso: conta solo la scabrezza'};
function runRe(){
 const kin=$('e-vt').value==='kin',ft=$('e-ft').value;
 for(const [k,s] of [['e-mu',!kin],['e-nu',kin],['e-v',ft==='v'],['e-q',ft==='q'],['e-m',ft==='m'],['e-eps',$('e-mat').value==='custom']])setHidden(k,!s);
 F['e-rho'].opt=kin&&ft!=='m';
 const q=read(['e-rho','e-mu','e-nu','e-d','e-v','e-q','e-m','e-eps']),mat=K.ROUGH.find(x=>x[0]===$('e-mat').value);
 if(!q){$('e-out').innerHTML=EMPTY;moody();return;}
 const known=q['e-rho'],rho=known||1,D=q['e-d'],A=Math.PI*D*D/4,v=ft==='v'?q['e-v']:ft==='q'?q['e-q']/A:q['e-m']/rho/A,mu=kin?q['e-nu']*rho:q['e-mu'],eps=mat?mat[1]/1000:q['e-eps'];
 const r=K.pipe({rho,mu,D,v,eps}),warn=[];
 if(r.regime==='transition')warn.push('Tra Re 2300 e 4000 il moto è instabile: f può oscillare tra il valore laminare e quello turbolento. Qui uso il valore turbolento (Colebrook), più prudente per le perdite.');
 if(r.rel>.05)warn.push('ε/D supera 0,05: sei fuori dal campo del diagramma di Moody. Controlla diametro e scabrezza.');
 $('e-out').innerHTML=alert(warn)+`<div class="state-card regime-${r.regime}"><div class="big"><strong>Re = ${fmt(r.Re,5)}</strong></div><span><b>${REG[r.regime]}</b>${r.zone?`. ${ZONE[r.zone]}.`:r.regime==='laminar'?'. La scabrezza non conta: f = 64/Re.':'.'}</span></div>`
 +table([['Fattore di attrito f (Darcy)',fmt(r.f,5),''],['Fattore di attrito (Fanning = f/4)',fmt(r.f/4,5),''],['Velocità media',fmt(v,5),'m/s'],['Scabrezza relativa ε/D',fmt(r.rel,4),''],['Perdita di carico distribuita',known?fmt(r.gradient*100/1e5,5):'—','bar ogni 100 m'],['Perdita di carico in altezza',fmt(r.f*v*v/2/D/9.80665*100,5),'m di fluido ogni 100 m']])
 +'<p class="muted">Tubo circolare pieno. Solo perdite distribuite nel tratto rettilineo, senza curve, valvole o dislivelli.</p>';
 moody(r);
}
const CURVES=[0,1e-5,1e-4,5e-4,2e-3,5e-3,.01,.02,.05];
function moody(r){
 const W=620,H=430,L=62,Rr=78,top=18,B=52;
 const lo=r?Math.min(600,10**Math.floor(Math.log10(r.Re))):600,hi=r?Math.max(1e8,r.Re*2):1e8,fl=.0055,fh=Math.max(.11,r?r.f*1.25:0,Math.min(64/lo,r&&r.Re<600?Infinity:.11));
 const X=x=>L+Math.log10(x/lo)/Math.log10(hi/lo)*(W-L-Rr),Y=f=>top+Math.log10(fh/f)/Math.log10(fh/fl)*(H-top-B);
 const path=(fn,a,b)=>Array.from({length:81},(_,i)=>{const x=a*(b/a)**(i/80);return `${i?'L':'M'}${X(x).toFixed(1)} ${Y(Math.max(fl,fn(x))).toFixed(1)}`;}).join('');
 const t=(x,y,s,c='')=>`<text x="${x}" y="${y}" class="${c}">${s}</text>`;
 let g='';
 for(let e=Math.ceil(Math.log10(lo)-1e-9);e<=Math.floor(Math.log10(hi)+1e-9);e++)g+=`<line x1="${X(10**e)}" x2="${X(10**e)}" y1="${top}" y2="${H-B}" class="ts-grid"/>${t(X(10**e),H-B+22,`10${[...String(e)].map(c=>SUP[c]).join('')}`,'sk-center')}`;
 const wide=fh>.6;
 for(const f of (wide?[.01,.1,1,10,100,1000]:[.01,.02,.04,.1,.2,.4]).filter(f=>f<=fh))g+=`<line x1="${L}" x2="${W-Rr}" y1="${Y(f)}" y2="${Y(f)}" class="ts-grid"/>${t(L-8,Y(f)+6,fmt(f),'sk-end')}`;
 const xl=X(2300),xt=X(4000),curves=(wide?[0,.002,.05]:CURVES).map(e=>`<path d="${path(x=>K.colebrook(x,e),4000,hi)}" class="md-curve"/>${t(W-Rr+6,Math.min(H-B,Y(Math.max(fl,K.colebrook(hi,e))))+5,e?fmt(e):'liscio','md-label')}`).join('');
 const own=r&&r.regime!=='laminar'&&r.rel<=.2?`<path d="${path(x=>K.colebrook(x,r.rel),r.regime==='transition'?2300:4000,hi)}" class="md-own"/>`:'';
 $('moody').innerHTML=`<svg class="vessel-sketch moody" viewBox="0 0 ${W} ${H}" role="img" aria-label="Diagramma di Moody${r?`: punto operativo a Re ${fmt(r.Re,3)} e fattore di attrito ${fmt(r.f,3)}, ${REG[r.regime].toLowerCase()}`:''}">${g}<rect x="${xl}" y="${top}" width="${xt-xl}" height="${H-top-B}" class="md-band"/>${curves}<path d="${path(x=>64/x,lo,2300)}" class="md-lam${r?.regime==='laminar'?' md-own':''}"/>${own}
 ${t(xt+8,top+14,'f (Darcy)','ts-axis')}${t(W-Rr,H-8,'Reynolds','sk-end ts-axis')}${t(W-4,top+10,'ε/D','sk-end ts-axis')}${t((X(lo)+xl)/2,H-B-10,'laminare','sk-center ts-axis')}${t((xt+X(hi))/2,H-B-10,'turbolento','sk-center ts-axis')}
 ${r?`<line x1="${X(r.Re)}" x2="${X(r.Re)}" y1="${Y(r.f)}" y2="${H-B}" class="md-drop"/><line x1="${L}" x2="${X(r.Re)}" y1="${Y(r.f)}" y2="${Y(r.f)}" class="md-drop"/><circle cx="${X(r.Re)}" cy="${Y(r.f)}" r="9" class="ts-point"/>`:''}</svg><p class="muted">${r?`Punto rosa: Re ${fmt(r.Re,4)}, f ${fmt(r.f,4)}. ${r.regime==='laminar'?'Sta sulla retta laminare 64/Re.':`Curva blu: il tuo tubo, ε/D ${fmt(r.rel,3)}.`} `:'Inserisci i dati per vedere il punto operativo. '}Fascia colorata: transizione, Re 2300–4000.</p>`;
}

const RUN={r:runR,gas:runGas,visc:runVisc,re:runRe};
document.addEventListener('submit',e=>e.preventDefault());
document.addEventListener('input',e=>{const s=e.target.closest('.calc');if(s&&e.target.matches('input')){delete si[e.target.id];RUN[s.id.slice(2)]();}});
const units={};for(const s of document.querySelectorAll('[data-unit]'))units[s.dataset.unit]=s.value;
document.addEventListener('change',e=>{
 const el=e.target,s=el.closest('.calc');if(!s||!el.matches('select'))return;
 const id=el.dataset.unit;
 if(id){
  const x=parse($(id).value),old=si[id]?.text===$(id).value?si[id].v:U.toSI(F[id].cat,units[id],x);
  if(Number.isFinite(x)&&Number.isFinite(old)){$(id).value=String(Number(U.fromSI(F[id].cat,el.value,old).toPrecision(7))).replace('.',',');si[id]={v:old,text:$(id).value};}
  units[id]=el.value;
 }
 mem[el.id]=el.value;save();RUN[s.id.slice(2)]();
});
document.addEventListener('click',async e=>{const b=e.target.closest('[data-copy]');if(!b)return;try{await navigator.clipboard.writeText(b.dataset.copy);b.textContent='Copiato';}catch{b.textContent='Non riuscito';}setTimeout(()=>b.textContent='Copia risultato',1500);});
// Una sezione alla volta, con indirizzo proprio (#r, #gas, #visc, #re).
function go(){
 const h=location.hash.slice(1),k=RUN[h]?h:'r';
 for(const x in RUN){$('s-'+x).hidden=x!==k;}
 for(const a of document.querySelectorAll('.sub a'))a.toggleAttribute('aria-current',a.hash==='#'+k);
}
addEventListener('hashchange',go);go();for(const k in RUN)RUN[k]();
document.querySelector('.mods [aria-current]')?.scrollIntoView({inline:'nearest',block:'nearest'});
})();
