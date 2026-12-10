// Test the actual site script with synthetic browser objects, not a Unity runtime.
import vm from 'node:vm';import fs from 'node:fs';import assert from 'node:assert/strict';
const src=fs.readFileSync(new URL('../site/site.js',import.meta.url),'utf8');
const release={status:'preview',tag:'v33.0.0-preview.1',windows:'https://github.com/owner/repo/releases/download/v33.0.0-preview.1/Artezao-Instalador-Windows-x64.exe',web:'./jogar/',release:'https://github.com/owner/repo/releases/tag/v33.0.0-preview.1'};
for(const [ua,data,expected] of [['Windows NT 10.0',release,'Baixar instalador Windows x64'],['Android',release,'Jogar prévia no navegador'],['iPhone',release,'Jogar prévia no navegador'],['Windows',{status:'source-only'},null],['Android',{...release,windows:'https://evil.example/file.exe'},null]]){
 const els=Object.fromEntries(['status','primary','other','releases'].map(x=>[x,{hidden:true,textContent:''}]));
 await vm.runInNewContext(src,{document:{getElementById:id=>els[id]},fetch:async()=>({ok:true,json:async()=>data}),navigator:{userAgent:ua},URL});
 if(expected){assert.equal(els.primary.textContent,expected);assert.equal(els.primary.hidden,false);assert.equal(els.other.hidden,false)}else{assert.equal(els.primary.hidden,true);assert.equal(els.other.hidden,true)}
}
console.log('5 cenários sintéticos da vitrine aprovados');
