// La versione deve coincidere in version.json e in ogni pagina, altrimenti l'aggiornamento automatico non funziona.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const read=f=>fs.readFileSync(path.join(__dirname,f),'utf8'),v=JSON.parse(read('version.json')).version;
for(const f of ['index','unita','volumi','vapore','ammoniaca','co2','calcoli','potere','tubi','aria']){const h=read(f+'.html');assert.ok(h.includes(`<small>v${v}</small>`),f);assert.ok(h.includes(`update.js?v=${v}"`),f);assert.ok([...h.matchAll(/\.(?:js|css)\?v=([\d.]+)"/g)].every(m=>m[1]===v),f);}
console.log('Test versione superato.');
// Ogni modulo deve accettare 1.234,5 togliendo davvero il punto delle migliaia.
for(const f of require('fs').readdirSync(__dirname).filter(f=>f.endsWith('-app.js'))){
 const t=require('fs').readFileSync(__dirname+'/'+f,'utf8');
 if(/\)s\.replace\(\/\\\.\/g/.test(t))throw new Error(f+': punto delle migliaia non tolto');
}
