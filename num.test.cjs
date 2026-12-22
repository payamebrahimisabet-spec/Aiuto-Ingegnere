const assert=require('node:assert/strict'),{parse,ambiguous,esc}=require('./num.js');
for(const [t,v] of [['1234,5',1234.5],['1234.5',1234.5],['1.234,5',1234.5],['1.234.567',1234567],['1 234,5',1234.5],['1\u00a0234,5',1234.5],['−5',-5],['-5,25',-5.25],['1,2e3',1200],['2e−3',.002],['0.500',.5],[',5',.5],['+7',7]])assert.equal(parse(t),v,t);
for(const t of ['','abc','1.500','-1.500','1,234.5','1,2,3','5 bar','--5','1e'])assert.ok(Number.isNaN(parse(t)),t);
assert.ok(ambiguous('1.500')&&!ambiguous('0.500')&&!ambiguous('1.50'));
assert.equal(esc('<a b="c">&\''),'&lt;a b=&quot;c&quot;&gt;&amp;&#39;');
// Le pagine che leggono numeri devono caricare num.js prima degli altri script.
const fs=require('node:fs');for(const f of fs.readdirSync(__dirname).filter(f=>f.endsWith('.html')&&f!=='index.html')){const s=[...fs.readFileSync(__dirname+'/'+f,'utf8').matchAll(/<script defer src="([\w.-]+)\?/g)].map(m=>m[1]);assert.equal(s[0],'num.js',f);}
console.log('Test numeri superato.');
