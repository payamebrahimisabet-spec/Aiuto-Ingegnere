/* Numeri ambigui: "1.500" può essere 1500 o 1,5. I moduli li rifiutano, qui si spiega perché. */
(()=>{
'use strict';
const RE=/^[+\-−]?[1-9]\d{0,2}\.\d{3}%?$/;let box;
function check(){
 const el=[...document.querySelectorAll('main input')].find(e=>e.offsetParent&&e.type!=='checkbox'&&RE.test(e.value.trim()));
 if(!el){if(box)box.hidden=true;return;}
 if(!box){box=document.createElement('div');box.className='num-guard';box.setAttribute('role','alert');document.body.append(box);}
 const s=el.value.trim();box.textContent=`“${s}” è ambiguo: scrivi ${s.replace('.','')} oppure ${s.replace('.',',')}.`;box.hidden=false;
}
for(const t of ['input','change','click'])document.addEventListener(t,()=>setTimeout(check));addEventListener('hashchange',()=>setTimeout(check));setTimeout(check,300);
})();
