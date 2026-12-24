(() => {
'use strict';
const U=aiutoUnits,K=aiutoCalc,$=id=>document.getElementById(id),KEY='aiuto-calcoli';
const {esc,parse}=aiutoNum;
let mem={};try{const o=JSON.parse(localStorage.getItem(KEY));if(o&&typeof o==='object'&&!Array.isArray(o))mem=o;}catch{}
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(mem));}catch{}};
const SUP={'-':'⁻',0:'⁰',1:'¹',2:'²',3:'³',4:'⁴',5:'⁵',6:'⁶',7:'⁷',8:'⁸',9:'⁹'};
function fmt(n,d=6){
 if(!Number.isFinite(n))return '—';if(n===0)return '0';
 const a=Math.abs(n);
 if(a<1e-4||a>=1e9){const [m,e]=n.toExponential(d-1).split('e');return `${String(Number(m)).replace('.',',')}·10${[...String(Number(e))].map(c=>SUP[c]).join('')}`.replace(/^-/,'−');}
 return new Intl.NumberFormat('it-IT',{maximumSignificantDigits:d,useGrouping:false}).format(n).replace('-','−');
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
  else if(F[id].any?false:F[id].cat==='temperature'?v<=0:F[id].zero?v<0:!(v>0))e=F[id].cat==='temperature'?'Sotto lo zero assoluto.':F[id].cat==='pressure'?'La pressione assoluta deve essere maggiore di zero.':F[id].zero?'Non può essere negativo.':'Deve essere maggiore di zero.';
  if(e){el.setAttribute('aria-invalid','true');m.textContent=e;m.hidden=false;ok=false;}else q[id]=v;
 }
 return ok?q:null;
}
const setHidden=(id,h)=>{$(id+'-box').hidden=h;};
const EMPTY='<p class="muted">Inserisci i valori: il risultato compare subito.</p>';
const card=(value,unit,sub='')=>`<div class="state-card"><div class="big"><strong>${value}</strong> <span>${esc(unit)}</span></div>${sub?`<span>${sub}</span>`:''}</div><button type="button" class="copy" data-copy="${esc((value+' '+unit).trim())}">Copia risultato</button>`;
const table=rows=>`<table class="units plain"><tbody>${rows.map(([k,v,u])=>`<tr><th scope="row">${k}</th><td>${v}${u?` <small>${esc(u)}</small>`:''}</td></tr>`).join('')}</tbody></table>`;
const alert=list=>list.length?`<div class="alert alert-standard"><strong>Attenzione</strong><ul>${list.map(x=>`<li>${x}</li>`).join('')}</ul></div>`:'';
const panels=(title,form,out)=>`<div class="layout"><section class="panel"><h2>${title}</h2><form autocomplete="off">${form}</form></section><section class="panel"><h2>Risultato</h2><div id="${out}" aria-live="polite"></div></section></div>`;

/* 6.1 Costante dei gas */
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

/* 6.2 Portata di gas */
const BASIS={actual:'Effettivo, a T e P di esercizio',normal:'Normale: 0 °C, 1 atm (Nm³)',standard:'Standard: 15 °C, 1 atm (Sm³)',standardUS:'Standard US: 60 °F, 14,696 psia (scf)'};
const tag=(u,b)=>b==='actual'?u:/^m³/.test(u)?(b==='normal'?'N':'S')+u:/^(MM)?ft³/.test(u)?u.replace('ft³','scf'):`${u} (${b==='normal'?'N':'S'})`;
$('s-gas').innerHTML=panels('Portata di gas: volume ⇄ massa',
 select('g-dir','Converti',[['vm','Da volumetrica a massica'],['mv','Da massica a volumetrica']],'vm')
 +select('g-method','Densità del gas',[['gas','Gas dall’elenco'],['pr','Massa molare e costanti critiche (Peng-Robinson)'],['ideal','Massa molare, gas ideale (Z = 1)'],['z','Massa molare e Z noti'],['rho','Densità nota']],'gas')
 +select('g-gas','Gas',K.GASES.map(g=>g[0]),'Aria (secca)')+select('g-basis','Volume riferito a',Object.entries(BASIS),'actual')
 +qty('g-rho','ρ','Densità','density','kg/m³','Alle stesse condizioni del volume.')+qty('g-m','M','Massa molare · kg/kmol','','')+qty('g-tc','Tc','Temperatura critica','temperature','K')+qty('g-pc','Pc','Pressione critica','pressure','bara')+qty('g-w','ω','Fattore acentrico','','').replace('inputmode="decimal"','inputmode="text"')+qty('g-z','Z','Fattore di compressibilità','','','A T e P di esercizio.')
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
 let z,rho,nearCrit=false;
 // H₂O, NH₃ e CO₂: equazioni di riferimento dei moduli 3, 4 e 5 al posto di Peng-Robinson.
 const REFEOS=m==='gas'?(globalThis.aiutoFluids||{})[/H₂O/.test(g[0])?'h2o':/NH₃/.test(g[0])?'nh3':/CO₂/.test(g[0])?'co2':'']:null;
 if(rhoOnly)rho=q['g-rho'];
 else if(T&&p){
  if(m==='ideal')z=1;else if(m==='z')z=q['g-z'];
  else if(REFEOS&&T>=REFEOS.TMIN&&T<=REFEOS.TMAX&&p/1e6<=Math.min(100,REFEOS.ui.pmax(T))){
   const P=p/1e6;if(T<REFEOS.TC&&P>REFEOS.psat(T)*(1+1e-9))warn.push('A queste condizioni il fluido è liquido, non gas: la densità effettiva non è valida. Controlla T e P.');
   else{const o=REFEOS.single(T,P);z=o.z;rho=o.rho;}
  }
  else{const c=m==='gas'?[g[2],g[3]*1e6,g[4]]:[q['g-tc'],q['g-pc'],w];if(c.every(Number.isFinite)){const r=K.pengRobinson(T,p,...c);z=r.z;nearCrit=T>.9*c[0]&&T<1.3*c[0]&&p>.7*c[1];if(r.liquid){warn.push('A queste condizioni il fluido è liquido, non gas: la densità effettiva non è valida. Controlla T e P.');z=undefined;}}}
  if(z&&!rho)rho=K.density(T,p,M,z);
  if(m==='ideal'&&p>1e6)warn.push('Sopra circa 10 bar il gas ideale può sbagliare di diversi punti percentuali: usa Peng-Robinson o inserisci Z.');
  if(z&&nearCrit)warn.push('Sei vicino al punto critico: qui Peng-Robinson può sbagliare la densità di oltre il 10%. Usa una densità da un’equazione di riferimento o dal fornitore.');
  else if(z&&(m==='gas'&&!REFEOS||m==='pr')&&p>5e6)warn.push('Sopra 50 bar Peng-Robinson può scostarsi del 3–5%, e di più vicino al punto critico. Per un calcolo contrattuale usa la densità da un’equazione di riferimento.');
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

/* 6.3 Viscosità */
$('s-visc').innerHTML=panels('Viscosità cinematica ⇄ dinamica',select('v-dir','Converti',[['kd','Da cinematica a dinamica'],['dk','Da dinamica a cinematica']],'kd')+qty('v-nu','ν','Viscosità cinematica','visckin','cSt')+qty('v-mu','μ','Viscosità dinamica','viscdyn','cP')+qty('v-rho','ρ','Densità del fluido','density','kg/m³','Alla stessa temperatura della viscosità.')+select('v-outd','Risultato in',names('viscdyn'),'cP')+select('v-outk','Risultato in',names('visckin'),'cSt'),'v-out');
function runVisc(){
 const kd=$('v-dir').value==='kd';setHidden('v-nu',!kd);setHidden('v-mu',kd);setHidden('v-outd',!kd);setHidden('v-outk',kd);
 const q=read(['v-nu','v-mu','v-rho']);if(!q){$('v-out').innerHTML=EMPTY;return;}
 const r=kd?q['v-nu']*q['v-rho']:q['v-mu']/q['v-rho'],cat=kd?'viscdyn':'visckin',u=$(kd?'v-outd':'v-outk').value;
 $('v-out').innerHTML=card(fmt(U.fromSI(cat,u,r)),u,kd?'μ = ν · ρ':'ν = μ / ρ')+'<h3>In tutte le unità</h3>'+table(names(cat).map(n=>[esc(n),fmt(U.fromSI(cat,n,r))]));
}

/* 6.4 Reynolds e diagramma di Moody */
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
 +table([['Fattore di attrito f (Darcy)',fmt(r.f,5),''],['Fattore di attrito (Fanning = f/4)',fmt(r.f/4,5),''],['Velocità media',fmt(v,5),'m/s'],['ρv²',known?fmt(rho*v*v,5):'—','Pa'],['Numero di Froude v/√(g·D)',fmt(v/Math.sqrt(9.80665*D),4),''],['Scabrezza relativa ε/D',fmt(r.rel,4),''],['Perdita di carico distribuita',known?fmt(r.gradient*100/1e5,5):'—','bar ogni 100 m'],['Perdita di carico in altezza',fmt(r.f*v*v/2/D/9.80665*100,5),'m di fluido ogni 100 m']])
 +'<p class="muted">Tubo circolare pieno. Solo perdite distribuite nel tratto rettilineo, senza curve, valvole o dislivelli. Per gas e vapore la densità è considerata costante: il risultato vale se la perdita totale è sotto circa il 10% della pressione assoluta d’ingresso.</p>';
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
 ${r?`<line x1="${X(r.Re)}" x2="${X(r.Re)}" y1="${Y(r.f)}" y2="${H-B}" class="md-drop"/><line x1="${L}" x2="${X(r.Re)}" y1="${Y(r.f)}" y2="${Y(r.f)}" class="md-drop"/><circle cx="${X(r.Re)}" cy="${Y(r.f)}" r="9" class="ts-point"/>`:''}</svg><p class="muted">${r?`Punto arancio: Re ${fmt(r.Re,4)}, f ${fmt(r.f,4)}. ${r.regime==='laminar'?'Sta sulla retta laminare 64/Re.':`Curva blu: il tuo tubo, ε/D ${fmt(r.rel,3)}.`} `:'Inserisci i dati per vedere il punto operativo. '}Fascia colorata: transizione, Re 2300–4000.</p>`;
}

/* 6.5 Composizione: tabella unica, i risultati sono colonne aggiunte a quelle di input */
const pretty=f=>f.replace(/(?<=[A-Za-z)\]}])\d+/g,m=>[...m].map(c=>'₀₁₂₃₄₅₆₇₈₉'[c]).join('')).replace(/\*/g,'·');
$('s-mix').innerHTML=`<section class="panel"><h2>Composizione: molare ⇄ massa</h2><form autocomplete="off"><div class="mix-top">${select('x-basis','Quantità inserite come',[['pmol','% molare'],['pmass','% in massa'],['fmol','Portata molare (kmol/h)'],['fmass','Portata massica (kg/h)']],'pmol')}<div id="x-tot-box" class="field qty"><label for="x-tot"><span class="field-name"><span class="name">Portata totale <i>facoltativa</i></span></span></label><div class="qty-row"><input id="x-tot" inputmode="decimal"><select id="x-tot-u" data-mem aria-label="Unità della portata totale">${options(['kg/h','kmol/h'],mem['x-tot-u']||'kg/h')}</select></div><small class="msg" id="x-tot-msg" hidden>Deve essere un numero maggiore di zero.</small></div></div>
<p class="muted">Scrivi formula (CO2, CO(NH2)2) o nome comune: M si calcola da sola. Le colonne arancio sono i risultati.</p>
<div class="table-scroll"><table class="mix"><thead id="x-head"></thead><tbody id="x-rows"></tbody><tfoot id="x-foot"></tfoot></table></div>
<div class="mix-actions"><button type="button" id="x-add">+ Aggiungi riga</button><button type="button" id="x-copy" class="ghost">Copia tabella</button></div><div id="x-out" aria-live="polite"></div></form></section>`;
let mixText='';
function addRow(focus){
 const r=document.createElement('tr');
 r.innerHTML='<th scope="row"><input data-k="name" aria-label="Formula o nome" autocapitalize="off" autocorrect="off" spellcheck="false"><small class="mix-note"></small></th><td><input data-k="M" aria-label="Massa molare" inputmode="decimal"></td><td><input data-k="x" aria-label="Quantità" inputmode="decimal"></td><td class="del"><button type="button" class="mix-del" aria-label="Elimina riga">×</button></td>';
 $('x-rows').append(r);if(focus)r.querySelector('input').focus();return r;
}
for(let i=0;i<4;i++)addRow();
$('x-rows').querySelector('input').placeholder='es. CO2';
$('x-add').addEventListener('click',()=>{addRow(true);runMix();});
$('x-rows').addEventListener('click',e=>{if(!e.target.matches('.mix-del'))return;e.target.closest('tr').remove();if(!$('x-rows').children.length)addRow();runMix();});
// La massa molare segue il nome; se la scrivi tu, vale la tua finché non cambi il nome.
function autoMass(r){
 const c=K.identify(r.querySelector('[data-k=name]').value),M=r.querySelector('[data-k=M]');
 if(c){M.value=String(Number(c.M.toFixed(4))).replace('.',',');r.dataset.manual='';}else if(r.dataset.manual!=='1')M.value='';
}
$('x-rows').addEventListener('input',e=>{const r=e.target.closest('tr'),k=e.target.dataset.k;if(k==='M')r.dataset.manual=e.target.value.trim()?'1':'';if(k==='name')autoMass(r);},true);
// Incolla da Excel: nome e quantità, oppure nome, M e quantità; o una sola colonna.
$('x-rows').addEventListener('paste',e=>{
 const t=e.clipboardData?.getData('text')||'';if(!/[\t\n]/.test(t.trim()))return;
 e.preventDefault();const start=e.target.dataset.k;let r=e.target.closest('tr');
 for(const l of t.replace(/\r/g,'').split('\n').filter(l=>l.trim())){
  const c=l.split('\t').map(s=>s.trim()),keys=start==='name'?(c.length===2?['name','x']:['name','M','x']):start==='M'?['M','x']:['x'];
  r=r||addRow();const set=(k,v)=>{r.querySelector(`[data-k=${k}]`).value=v;};
  keys.forEach((k,i)=>{if(k==='name'&&c[i]!==undefined){set(k,c[i]);autoMass(r);}});
  keys.forEach((k,i)=>{if(k!=='name'&&c[i]){set(k,k==='x'?c[i].replace('%',''):c[i]);if(k==='M')r.dataset.manual='1';}});
  r=r.nextElementSibling;
 }
 runMix();
});
$('x-copy').addEventListener('click',async e=>{const b=e.currentTarget;try{await navigator.clipboard.writeText(mixText);b.textContent='Copiata';}catch{b.textContent='Non riuscito';}setTimeout(()=>b.textContent='Copia tabella',1500);});
function runMix(){
 const basis=$('x-basis').value,pct=basis[0]==='p',mol=/mol$/.test(basis),inName=pct?(mol?'% molare':'% massa'):mol?'kmol/h':'kg/h',rows=[],msg=[],open=[];let bad=false;
 $('x-tot-box').hidden=!pct;
 [...$('x-rows').children].forEach((r,i)=>{
  const g=k=>r.querySelector(`[data-k=${k}]`),name=g('name').value.trim(),Mt=g('M').value.trim(),xt=g('x').value.trim(),note=r.querySelector('.mix-note'),at=`Riga ${i+1}: `;
  note.textContent='';for(const k of ['name','M','x'])g(k).removeAttribute('aria-invalid');
  for(const c of r.querySelectorAll('.res'))c.remove();
  if(!name&&!Mt&&!xt)return;
  const c=K.identify(name),Mv=parse(Mt),xv=parse(xt),fail=(k,t)=>{g(k).setAttribute('aria-invalid','true');msg.push([at+t,true]);bad=true;};
  if(c?.formula&&c.formula!==name&&pretty(c.formula)!==name)note.textContent=pretty(c.formula);
  if(c?.changed)msg.push([`${at}“${esc(name)}” letto come ${pretty(c.formula)}.`]);
  if(c?.twin)msg.push([`${at}${c.formula} è letto come elemento. Per ${pretty(c.twin)} scrivi ${c.twin}.`]);
  if(!Mt){if(name&&!c)fail('M','formula o nome non riconosciuto, inserisci M.');else bad=true;return;}
  if(!(Mv>0)){fail('M','M deve essere un numero maggiore di zero.');return;}
  const row={r,name:c?.formula?pretty(c.formula):name||`Riga ${i+1}`,M:Mv,x:xv};
  if(!xt){open.push(row);rows.push(row);return;}
  if(!(xv>=0)){fail('x','la quantità deve essere un numero, zero o più.');return;}
  rows.push(row);
 });
 const tt=$('x-tot').value.trim(),tot=parse(tt),totBad=pct&&tt&&!(tot>0);$('x-tot-msg').hidden=!totBad;
 let sum=rows.reduce((s,r)=>s+(open.includes(r)?0:r.x),0),rest=null;
 // Con le percentuali, un solo valore vuoto è il resto a 100.
 if(pct&&open.length===1&&rows.length>1&&sum>0&&sum<100&&!bad){rest=open.pop();rest.x=100-sum;sum=100;msg.push([`${esc(rest.name)}: quantità vuota, uso il resto a 100, cioè ${fmt(rest.x)}%.`]);}
 const ok=!bad&&!open.length&&rows.length&&sum>0;let cols=[],res=null,kg=null;$('x-tot').dataset.m='';
 // Prima dei risultati mostro già la colonna che verrà calcolata.
 const other=pct?(mol?'% massa':'% molare'):mol?'kg/h':'kmol/h';
 if(ok){
  res=K.composition(rows,mol?'mol':'mass');
  if(!pct)kg=mol?sum*res.M:sum;else if(tt&&!totBad)kg=$('x-tot-u').value==='kg/h'?tot:tot*res.M;
  $('x-tot').dataset.m=res.M;
  const off=pct&&Math.abs(sum-100)>.005;if(off)msg.push([`La somma è ${fmt(sum)}%, non 100%: i risultati sono normalizzati a 100.`]);
  const P={'% molare':i=>res.mol[i]*100,'% massa':i=>res.mass[i]*100,'kmol/h':i=>kg/res.M*res.mol[i],'kg/h':i=>kg*res.mass[i]};
  const T={'% molare':100,'% massa':100,'kmol/h':kg/res.M,'kg/h':kg};
  const add=(n,t=n)=>cols.push({t,f:P[n],tot:T[n],pct:n[0]==='%'});
  if(off)add(inName,inName+' a 100');add(other);
  if(pct&&kg!==null){add('kmol/h');add('kg/h');}
  if(!pct){add('% molare');add('% massa');}
 }else cols=[{t:other}];
 const ppm=v=>v>0&&v<.1?`<small>${fmt(v*1e4,4)} ppm</small>`:'';
 $('x-head').innerHTML=`<tr><th scope="col">Componente</th><th scope="col">M</th><th scope="col">${inName}</th>${cols.map(c=>`<th scope="col" class="res">${c.t}</th>`).join('')}<td class="del"></td></tr>`;
 for(const r of $('x-rows').children){
  const i=rows.findIndex(x=>x.r===r);r.querySelector('[data-k=x]').placeholder=rest?.r===r?fmt(rest.x,5):'';
  r.querySelector('.del').insertAdjacentHTML('beforebegin',cols.map(c=>`<td class="res">${ok&&i>=0?fmt(c.f(i),5)+(c.pct?ppm(c.f(i)):''):''}</td>`).join(''));
 }
 $('x-foot').innerHTML=ok?`<tr><th scope="row">Miscela</th><td>${fmt(res.M,5)}</td><td>${fmt(sum,6)}</td>${cols.map(c=>`<td class="res">${fmt(c.tot,6)}</td>`).join('')}<td class="del"></td></tr>`:'';
 $('x-out').innerHTML=(cols.length>1?'<p class="muted swipe">Scorri la tabella verso sinistra per vedere tutte le colonne.</p>':'')+(msg.length?`<div class="note-box">${msg.map(([t,b])=>`<p${b?' class="bad"':''}>${t}</p>`).join('')}</div>`:'')+(ok?`<div class="state-card"><div class="big"><strong>${fmt(res.M)}</strong> <span>kg/kmol</span></div><span>Massa molare media della miscela</span></div>`:'<p class="muted">Per ogni riga servono M e quantità. Con le percentuali puoi lasciarne una vuota: sarà il resto a 100.</p>');
 $('x-copy').disabled=!ok;
 const n=v=>String(Number(v.toPrecision(7))).replace('.',',');
 mixText=ok?[['Componente','M (kg/kmol)',inName,...cols.map(c=>c.t)],...rows.map((r,i)=>[r.name,n(r.M),n(r.x),...cols.map(c=>n(c.f(i)))]),['Miscela',n(res.M),n(sum),...cols.map(c=>n(c.tot))]].map(r=>r.join('\t')).join('\n'):'';
}

/* 6.6 Interpolazione */
const num=(id,sym,label)=>{const h=qty(id,sym,label,'','');F[id].any=true;return h.replace('inputmode="decimal"','inputmode="text"');};
$('s-int').innerHTML=panels('Interpolazione',
 select('i-type','Tipo',[['one','Semplice: due punti'],['two','Doppia: tabella a due ingressi']],'one')
 +'<div id="i-one-box">'+select('i-find','Trova',[['y','y, noto x'],['x','x, noto y']],'y')+select('i-scale','Andamento tra i punti',[['lin','Lineare'],['ly','Logaritmico in y (es. tensione di vapore)'],['ll','Logaritmico in x e y']],'lin')
 +`<div class="pair">${num('i-x1','x₁','Punto 1 · x')}${num('i-y1','y₁','Punto 1 · y')}${num('i-x2','x₂','Punto 2 · x')}${num('i-y2','y₂','Punto 2 · y')}</div>${num('i-x','x','Valore noto di x')}${num('i-y','y','Valore noto di y')}</div>`
 +`<div id="i-two-box"><p class="muted">Riempi la tabella come nel libro: x sulle righe, y sulle colonne.</p><div class="grid2">${['','y₁','y₂','x₁','f₁₁','f₁₂','x₂','f₂₁','f₂₂'].map((s,i)=>s?`<label class="${i<3||i%3===0?'edge':''}"><b class="sym">${s}</b><input id="d${i}" inputmode="text" aria-label="${s}"></label>`:'<span></span>').join('')}</div><div class="pair">${num('i-dx','x','Valore cercato di x')}${num('i-dy','y','Valore cercato di y')}</div></div>`,'i-out');
function runInt(){
 const two=$('i-type').value==='two',out=$('i-out');setHidden('i-one',two);setHidden('i-two',!two);
 if(two){
  const v=[1,2,3,4,5,6,7,8].map(i=>{const el=$('d'+i),x=parse(el.value);el.toggleAttribute('aria-invalid',false);if(el.value.trim()&&!Number.isFinite(x))el.setAttribute('aria-invalid','true');return x;}),q=read(['i-dx','i-dy']);
  if(!q||!v.every(Number.isFinite)){out.innerHTML='<p class="muted">Inserisci i sei valori di bordo e di tabella e il punto cercato: il risultato compare subito.</p>';return;}
  const [y1,y2,x1,f11,f12,x2,f21,f22]=v,x=q['i-dx'],y=q['i-dy'];
  if(x1===x2||y1===y2){out.innerHTML=alert([`${x1===x2?'x₁ e x₂':'y₁ e y₂'} sono uguali: servono due valori diversi.`]);return;}
  const r=K.bilinear(x1,x2,y1,y2,f11,f12,f21,f22,x,y),w=[];
  if((x-x1)*(x-x2)>0)w.push('x è fuori dai due valori dati: è un’estrapolazione, meno affidabile.');if((y-y1)*(y-y2)>0)w.push('y è fuori dai due valori dati: è un’estrapolazione, meno affidabile.');
  out.innerHTML=alert(w)+card(fmt(r.f,7),'','Valore interpolato f(x, y)')+'<h3>Passaggi</h3>'+table([[`A x = ${fmt(x)} nella colonna y₁ = ${fmt(y1)}`,fmt(r.a,7),''],[`A x = ${fmt(x)} nella colonna y₂ = ${fmt(y2)}`,fmt(r.b,7),''],[`Tra i due, a y = ${fmt(y)}`,fmt(r.f,7),'']]);return;
 }
 const inv=$('i-find').value==='x',sc=$('i-scale').value,lx=sc==='ll',ly=sc!=='lin';setHidden('i-x',inv);setHidden('i-y',!inv);
 const q=read(['i-x1','i-y1','i-x2','i-y2','i-x','i-y']);if(!q){out.innerHTML=EMPTY;return;}
 const {'i-x1':x1,'i-y1':y1,'i-x2':x2,'i-y2':y2}=q,k=inv?q['i-y']:q['i-x'],w=[];
 if(x1===x2)w.push('x₁ e x₂ sono uguali: servono due punti diversi.');else if(inv&&y1===y2)w.push('y₁ e y₂ sono uguali: x non è determinabile.');
 else if((ly&&!(y1>0&&y2>0&&(!inv||k>0)))||(lx&&!(x1>0&&x2>0&&(inv||k>0))))w.push('Con l’andamento logaritmico i valori devono essere maggiori di zero.');
 if(w.length){out.innerHTML=alert(w);return;}
 const r=inv?K.interpolate(y1,x1,y2,x2,k,ly,lx):K.interpolate(x1,y1,x2,y2,k,lx,ly),px=inv?r:k,py=inv?k:r;
 if((px-x1)*(px-x2)>0)w.push('Il valore è fuori dai due punti: è un’estrapolazione, meno affidabile.');
 // Grafico: due punti noti e punto trovato.
 const W=620,H=300,L=96,B=46,span=(a,b,c)=>{const lo=Math.min(a,b,c),hi=Math.max(a,b,c),d=(hi-lo)*.12||Math.abs(hi)*.1||1;return [lo-d,hi+d];};
 let [ax,bx]=span(x1,x2,px),[ay,by]=span(y1,y2,py);
 const X=v=>L+(v-ax)/(bx-ax)*(W-L-24),Y=v=>H-B-(v-ay)/(by-ay)*(H-B-20),a=Math.min(x1,x2,px),b=Math.max(x1,x2,px);
 const path=Array.from({length:61},(_,i)=>{const v=a+(b-a)*i/60;return `${i?'L':'M'}${X(v).toFixed(1)} ${Y(K.interpolate(x1,y1,x2,y2,v,lx,ly)).toFixed(1)}`;}).join('');
 const lab=(vals,f)=>vals.map((v,i)=>[v,i]).filter(([v],i)=>!vals.slice(0,i).some(u=>Math.abs(f(u)-f(v))<(f===X?95:22)));
 out.innerHTML=alert(w)+card(fmt(r,7),'',inv?`x per y = ${fmt(k,8)}`:`y per x = ${fmt(k,8)}`)
 +`<figure class="int-fig"><svg class="vessel-sketch int-plot" viewBox="0 0 ${W} ${H}" role="img" aria-label="I due punti noti e il punto trovato: x ${fmt(px)}, y ${fmt(py)}"><path d="M${L} 14V${H-B}H${W-14}" class="int-axis"/>${lab([px,x1,x2],X).map(([v])=>`<text x="${X(v)}" y="${H-B+24}" class="sk-center">${fmt(v,5)}</text>`).join('')}${lab([py,y1,y2],Y).map(([v])=>`<text x="${L-8}" y="${Y(v)+6}" class="sk-end">${fmt(v,5)}</text>`).join('')}<path d="${path}" class="md-own"/><path d="M${L} ${Y(py)}H${X(px)}V${H-B}" fill="none" class="md-drop"/>${[[x1,y1],[x2,y2]].map(p=>`<circle cx="${X(p[0])}" cy="${Y(p[1])}" r="7" class="ts-dot"/>`).join('')}<circle cx="${X(px)}" cy="${Y(py)}" r="9" class="ts-point"/></svg></figure><p class="muted">Punti scuri: valori noti. Punto arancio: risultato.</p>`;
}

const RUN={mix:runMix,int:runInt,r:runR,gas:runGas,visc:runVisc,re:runRe};
document.addEventListener('submit',e=>e.preventDefault());
document.addEventListener('input',e=>{const s=e.target.closest('.calc');if(s&&RUN[s.id.slice(2)]&&e.target.matches('input')){delete si[e.target.id];RUN[s.id.slice(2)]();}});
const units={};for(const s of document.querySelectorAll('[data-unit]'))units[s.dataset.unit]=s.value;
document.addEventListener('change',e=>{
 const el=e.target,s=el.closest('.calc');if(!s||!RUN[s.id.slice(2)]||!el.matches('select'))return;
 const id=el.dataset.unit;
 if(id){
  const x=parse($(id).value),old=si[id]?.text===$(id).value?si[id].v:U.toSI(F[id].cat,units[id],x);
  if(Number.isFinite(x)&&Number.isFinite(old)){$(id).value=String(Number(U.fromSI(F[id].cat,el.value,old).toPrecision(7))).replace('.',',');si[id]={v:old,text:$(id).value};}
  units[id]=el.value;
 }
 mem[el.id]=el.value;save();RUN[s.id.slice(2)]();
});
document.addEventListener('click',async e=>{const b=e.target.closest('[data-copy]');if(!b)return;try{await navigator.clipboard.writeText(b.dataset.copy);b.textContent='Copiato';}catch{b.textContent='Non riuscito';}setTimeout(()=>b.textContent='Copia risultato',1500);});
// Una sezione alla volta, con indirizzo proprio (#r, #gas, #visc, #re, #mix, #int).
function go(){
 const h=location.hash.slice(1),k=RUN[h]?h:h==='reg'?null:'r';
 for(const x in RUN){$('s-'+x).hidden=x!==k;}
 for(const a of document.querySelectorAll('.sub a'))a.toggleAttribute('aria-current',a.hash==='#'+k);
}
addEventListener('hashchange',go);go();for(const k in RUN)RUN[k]();
document.querySelector('.mods [aria-current]')?.scrollIntoView({inline:'nearest',block:'nearest'});
})();
