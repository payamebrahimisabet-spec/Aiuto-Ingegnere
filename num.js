/* Lettura dei numeri e testo sicuro per l'HTML, uguali in tutti i moduli. */
(function(root){
'use strict';
// "1.500" può voler dire 1500 oppure 1,5: non si interpreta.
const ambiguous=t=>/^[+\-−]?[1-9]\d{0,2}\.\d{3}$/.test(t.trim());
// Accetta 1234,5 · 1234.5 · 1.234,5 · 1.234.567 · 1 234,5 · 1,2e3, anche con il segno meno tipografico. NaN se non è un numero.
function parse(t){
 let s=String(t).replace(/−/g,'-').replace(/\s/g,'');
 if(ambiguous(s))return NaN;
 if(/^[+-]?\d{1,3}(\.\d{3})+,\d+$/.test(s)||/^[+-]?\d{1,3}(\.\d{3}){2,}$/.test(s))s=s.replace(/\./g,'');
 s=s.replace(',','.');
 return /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i.test(s)?Number(s):NaN;
}
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
const api={parse,ambiguous,esc};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.aiutoNum=api;
})(globalThis);
