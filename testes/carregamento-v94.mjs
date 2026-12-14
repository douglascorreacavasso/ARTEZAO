import fs from 'node:fs';
import assert from 'node:assert/strict';
const paths=['../index.html','../web/index.html'];
function harness(source,cssReady=false){
 const handlers={},timers=new Map();let seq=0;const el={};
 for(const id of ['splash-v35','az-boot-msg','splash-pular','az-boot-progress','az-css'])el[id]={hidden:false,classList:{add(){}},sheet:id==='az-css'&&cssReady};
 const doc={getElementById:id=>el[id],addEventListener:(n,f)=>handlers[n]=f,removeEventListener:(n,f)=>{if(handlers[n]===f)delete handlers[n]}};
 const win={addEventListener:doc.addEventListener,removeEventListener:doc.removeEventListener};
 const run=(ms)=>{for(const [id,t] of [...timers])if(t.ms===ms){timers.delete(id);t.fn()}};
 Function('document','window','setTimeout','clearTimeout','matchMedia','location',source)(doc,win,(fn,ms)=>{timers.set(++seq,{fn,ms});return seq},id=>timers.delete(id),()=>({matches:true}),{reload(){}});
 return {el,load:id=>handlers.load?.({target:{id}}),error:id=>handlers.error?.({target:{id}}),run};
}
export function verify(source){
 let h=harness(source,true);h.load('az-app-entry');assert.equal(h.el['az-boot-progress'].value,.5);h.load('az-tour');h.load('az-tour');assert.equal(h.el['az-boot-progress'].value,.75);h.load('az-padrao');h.run(0);assert(h.el['splash-v35'].hidden);
 h=harness(source);h.load('az-tour');h.load('az-padrao');h.load('az-app-entry');assert(!h.el['splash-v35'].hidden);h.load('az-css');h.run(0);assert(h.el['splash-v35'].hidden);
 h=harness(source);h.error('az-css');h.load('az-app-entry');assert(h.el['az-boot-progress'].hidden);assert(!h.el['splash-v35'].hidden);
 h=harness(source);h.run(12000);assert(!h.el['splash-pular'].hidden);h.run(120000);assert(h.el['az-boot-progress'].hidden);
}
for(const p of paths){const html=fs.readFileSync(new URL(p,import.meta.url),'utf8');const m=html.match(/<script>\s*(\(\(\)=>\{const splash=document\.getElementById\('splash-v35'\)[\s\S]*?)<\/script>/);assert(m);verify(m[1]);}
console.log('8 cenários de carregamento aprovados');
