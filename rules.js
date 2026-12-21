/* Controlli su quote impossibili (error) e fuori standard o buona pratica (standard).
   Lavora anche con dati parziali: le quote mancanti sono undefined o NaN. Lunghezze in m. */
(function(root){
'use strict';
const ok=Number.isFinite;
const nf=new Intl.NumberFormat('it-IT',{maximumFractionDigits:2});
const LD=[2.5,5];
// ASME VIII-1 UG-36(b)(1): limite delle aperture coperte dalle regole ordinarie UG-36…UG-43.
const openingLimit=D=>D<=1.52?Math.min(D/2,0.508):Math.min(D/3,1);
function rules(g,q=x=>nf.format(x)+' m'){
 const out=[], add=(level,field,text)=>out.push({level,field,text});
 const D=g.diameter,L=g.length,vessel=g.kind==='horizontal'||g.kind==='vertical';
 for(const [field,x] of [['diam',D],['l',L],['w',g.width],['z',g.height],['boot-diam',g.boot?.diameter],['boot-len',g.boot?.length]])
  if(ok(x)&&x<=0)add('error',field,'Deve essere maggiore di zero.');
 const head=(H,id,dia,big)=>{
  if(!H)return;
  if(H.type==='cone'){
   const d=H.tipDiameter;
   if(ok(H.depth)&&H.depth<=0)add('error',id+'-d','Deve essere maggiore di zero.');
   if(ok(d)&&d<0)add('error',id+'-tip','Non può essere negativo.');
   if(ok(d)&&ok(dia)&&dia>0&&d>=dia)add('error',id+'-tip',`Impossibile: deve essere minore di ${big} (${q(dia)}).`);
   else if(ok(d)&&d>=0&&ok(dia)&&H.depth>0){
    const angle=Math.atan((dia-d)/2/H.depth)*180/Math.PI;
    if(angle>30+1e-9)add('standard',id+'-d',`Semiangolo del cono ${nf.format(angle)}°, oltre 30°: per ASME VIII-1 serve un raccordo toroidale o una verifica speciale. Aumenta la profondità.`);
   }
  }else if(H.type!=='flat'){
   if(H.flange<0)add('error',id+'-flange','Non può essere negativo.');
   if(H.thickness<0)add('error',id+'-t','Non può essere negativo.');
   if(H.type==='din'&&H.flange>0&&H.thickness>0&&H.flange<3*H.thickness-1e-9)add('standard',id+'-flange',`Bordo dritto troppo corto: DIN 28013 chiede almeno 3 volte lo spessore, cioè ${q(3*H.thickness)}.`);
  }
 };
 if(vessel){head(g.a,'a',D,'Ø D');head(g.b,'b',D,'Ø D');}
 if(vessel&&D>0&&L>0){
  // Lunghezza tra le linee di tangenza: comprende i bordi dritti inseriti a parte.
  const tt=L+[g.a,g.b].reduce((s,H)=>s+(H&&!['flat','cone'].includes(H.type)&&H.flange>0?H.flange:0),0), ratio=tt/D;
  if(ratio<LD[0]-1e-9)add('standard','l',`L/D = ${nf.format(ratio)}: troppo tozzo. Per separatori e accumulatori l’intervallo usuale è 2,5–5, quindi L da ${q(LD[0]*D)} a ${q(LD[1]*D)}.`);
  else if(ratio>LD[1]+1e-9)add('standard','l',`L/D = ${nf.format(ratio)}: oltre l’intervallo usuale 2,5–5 di separatori e accumulatori.${g.kind==='vertical'?' È normale solo per una colonna.':''} L massima usuale: ${q(LD[1]*D)}.`);
 }
 const b=g.kind==='horizontal'?g.boot:null;
 if(b){
  const d=b.diameter;head(b.head,'boot-head',d,'Ø Db');
  if(d>0&&D>0){
   if(d>=D)add('error','boot-diam',`Impossibile: il boot deve essere più stretto del vessel (Ø D = ${q(D)}).`);
   else if(d>openingLimit(D)*(1+1e-9))add('standard','boot-diam',`Boot troppo largo per Ø D = ${q(D)}: massimo ${q(openingLimit(D))} con le regole ordinarie ASME VIII-1 UG-36. Oltre serve la verifica per grandi aperture (App. 1-7).`);
  }
  if(d>0&&L>0&&!(d>=D)){
   const tol=1e-9*L;
   if(d>L+tol)add('error','boot-diam',`Impossibile: il boot è più largo della lunghezza del mantello (L = ${q(L)}).`);
   else if(ok(b.position)&&(b.position<d/2-tol||b.position>L-d/2+tol))add('error','boot-pos',`Il boot esce dal mantello: X deve stare tra ${q(d/2)} e ${q(L-d/2)}.`);
  }
 }
 return out;
}
rules.openingLimit=openingLimit;
if(typeof module!=='undefined'&&module.exports)module.exports=rules;else root.aiutoRules=rules;
})(globalThis);
