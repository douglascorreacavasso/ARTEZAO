import {Worker} from 'node:worker_threads';
import assert from 'node:assert/strict';
import {projetarReceita} from '../web/js/reversa-v20.mjs';
const url=new URL('../web/js/reversa-worker-v13.mjs',import.meta.url).href;
const src=`import {parentPort} from 'node:worker_threads';globalThis.self={postMessage:v=>parentPort.postMessage(v)};await import(${JSON.stringify(url)});parentPort.on('message',data=>self.onmessage({data}));`;
let w=new Worker(new URL('data:text/javascript,'+encodeURIComponent(src)),{type:'module'});try{let im=projetarReceita('Macramê',{n:5,escala:1,cores:['#885522'],motorVersao:12});let result=await new Promise((resolve,reject)=>{let timer=setTimeout(()=>reject(Error('Timeout')),30000);w.once('error',e=>{clearTimeout(timer);reject(e)});w.once('message',v=>{clearTimeout(timer);resolve(v)});w.postMessage({im,tipo:'Macramê',max:8,k:2});});assert(result.ok,result.erro);assert(result.r.length>0);console.log('Worker isolado: '+result.r.length+' candidatos retornados sem import map.');}finally{await w.terminate();}
