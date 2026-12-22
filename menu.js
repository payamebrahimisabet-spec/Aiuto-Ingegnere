/* Indice dei moduli: ricerca tra i calcoli e ultimi risultati (salvati solo in questo browser). */
(()=>{
'use strict';
const $=id=>document.getElementById(id),esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
// [numero, nome, indirizzo, parole per la ricerca]
const LIST=[
 ['1','Unità di misura','unita.html','conversione convertire pressione temperatura portata viscosità energia potenza coefficiente scambio'],
 ['2','Volumi e superfici','volumi.html','tank vessel serbatoio boot livello area bagnata fondi ellittico inventario'],
 ['3.1','Acqua e vapore: proprietà','vapore.html#prop','h2o steam entalpia entropia densità saturazione if97 iapws viscosità conducibilità'],
 ['3.2','Acqua e vapore: PQ e TQ','vapore.html#pq','duty flash laminazione scambiatore titolo'],['3.3','Miscela acqua e vapore','vapore.html#mix','desurriscaldatore attemperamento miscelazione'],
 ['4.1','Ammoniaca: proprietà','ammoniaca.html#prop','nh3 entalpia densità saturazione z compressibilità r717'],['4.2','Ammoniaca: PQ e TQ','ammoniaca.html#pq','nh3 duty condensatore preheater flash laminazione'],
 ['5.1','CO₂: proprietà','co2.html#prop','anidride carbonica co2 supercritica densità entalpia r744'],['5.2','CO₂: PQ e TQ','co2.html#pq','anidride carbonica co2 duty flash laminazione'],
 ['6.1','Costante dei gas R','calcoli.html#r','r universale'],['6.2','Portata di gas','calcoli.html#gas','nm3 sm3 scf volume massa densità mmscfd z'],['6.3','Viscosità','calcoli.html#visc','cinematica dinamica cst cp'],
 ['6.4','Reynolds e perdite di carico','calcoli.html#re','moody attrito colebrook regime velocità scabrezza'],['6.5','Composizione molare e massa','calcoli.html#mix','frazioni miscela massa molare peso molecolare ppm'],['6.6','Interpolazione','calcoli.html#int','lineare logaritmica doppia tabella'],['6.7','Regressione','calcoli.html#reg','curva fit antoine polinomio r2 esponenziale'],
 ['7.1','Potere calorifico di un gas','potere.html#gas','lhv hhv pci pcs wobbe metano gas naturale specifica rete'],['7.2','Potere calorifico di liquidi e solidi','potere.html#liq','lhv hhv analisi elementare olio carbone'],['7.3','Aria, fumi, CO₂ e NOx','potere.html#comb','combustione eccesso ossigeno emissioni rugiada nox'],['7.4','Acqua nel gas naturale','potere.html#h2o','rugiada bukacek disidratazione umidità'],
 ['8.1','Dimensioni dei tubi','tubi.html#tubo','schedule dn nps diametro peso en 10220'],['8.2','Rating delle flange','tubi.html#rating','b16.5 classe pressione temperatura a105 316'],['8.3','Spessore minimo','tubi.html#spess','b31.3 tensione ammissibile corrosione'],['8.4','Dilatazione termica','tubi.html#dil','allungamento loop compensatore'],
 ['9','Aria umida','aria.html','psicrometria bulbo umido rugiada umidità relativa rh']
];
const fold=s=>s.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g,'');
const row=(href,a,b)=>`<a href="./${esc(href)}"><span>${esc(a)}</span><b>${esc(b)}</b></a>`;
$('find').addEventListener('input',()=>{
 const q=fold($('find').value).split(/\s+/).filter(Boolean),hit=q.length?LIST.filter(x=>{const t=fold(x[0]+' '+x[1]+' '+x[3]);return q.every(w=>t.includes(w));}):[];
 $('hits').hidden=!q.length;$('all').hidden=!!q.length;
 $('hits').innerHTML=hit.map(x=>`<a href="./${x[2]}"><span>${x[1]}</span><small>${x[0]}</small></a>`).join('')||'<p class="muted">Nessun calcolo trovato. Prova con “duty”, “Wobbe” o “schedule”.</p>';
});
$('find').addEventListener('keydown',e=>{if(e.key==='Enter'){const a=$('hits').querySelector('a');if(a)a.click();}});
let l=[];try{l=JSON.parse(localStorage.getItem('farnsworth-ultimi'));}catch{}
l=Array.isArray(l)?l.filter(x=>x&&/^[a-z0-9]+\.html(#[a-z0-9]*)?$/.test(x.href)&&x.name&&x.value):[];
if(l.length){$('last').innerHTML=l.map(x=>row(x.href,x.name,x.value)).join('');$('last-box').hidden=false;}
})();
