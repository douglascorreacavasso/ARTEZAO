import assert from 'node:assert/strict';
import {ateliers,novo} from '../web/js/jogo.mjs';
import {receita,manual} from '../web/js/receitas.mjs';
import {criarFilaV80,criarNavegacaoV80,snapshotV80} from '../web/js/sessao-v80.mjs';
import {restaurarBackup,lerBackup,empacotarBackup} from '../web/js/entrega-v28.mjs';
import {writeFileSync,renameSync} from 'node:fs';
const args=Object.fromEntries(process.argv.slice(2).map(x=>x.split('='))),cycles=Number(args['--ciclos']||1),out=args['--saida']||'resultado-v80.json';
assert(Number.isInteger(cycles)&&cycles>0&&cycles<=1000);
const report={versao:args['--versao']||'local',ciclos:0,avaliacoes:0,falhas:0,porAtelie:{},familias:{},achados:{}};
const graph=()=>({nos:{},arestas:{},episodios:[],calibracao:{}});
for(let c=0;c<cycles;c++){
 for(const [ti,tipo] of ateliers.entries())for(let i=0;i<50;i++){
  const family=['fila','snapshot','restauracao-parcial','exclusividade','navegacao'][Math.floor(i/10)],v=i%10,n=3+(c+ti+v)%22;
  try{
   const r=receita(tipo,n),p={id:'p',tipo,passo:1,config:{...manual(r).config,sessao:'s',registros:[]}},b=lerBackup(JSON.stringify(empacotarBackup([p],graph(),novo())));
   if(family==='fila'){
    const f=criarFilaV80(),ord=[];let release;const gate=new Promise(ok=>release=ok);
    const a=f.enfileirar(async()=>{ord.push(1);await gate;ord.push(2);if(v%2)throw Error('simulado');});
    const caught=a.catch(()=>{}),z=f.enfileirar(()=>{ord.push(3);});await Promise.resolve();assert.deepEqual(ord,[1]);release();await Promise.all([caught,z]);assert.deepEqual(ord,[1,2,3]);assert.equal(f.estado().pendentes,0);
   }
   if(family==='snapshot'){const p2=structuredClone(b.projetos),g=graph(),a=snapshotV80(p2,g);p2[0].passo=2;g.nos.n={id:'n'};assert.equal(a.projetos[0].passo,1);assert.deepEqual(a.grafo.nos,{});}
   if(family==='restauracao-parcial'){
    const old={projetos:[],grafo:graph()},db=structuredClone(old);let raw='anterior',failed=false;
    const fail=['projetos','grafo','jogo'][v%3];
    const api=async(k,val)=>{if(val===undefined)return structuredClone(db[k]);db[k]=structuredClone(val);if(k===fail&&!failed){failed=true;throw Error('gravou antes da falha');}};
    const storage={getItem:()=>raw,setItem:(k,val)=>{raw=val;if(fail==='jogo'&&!failed){failed=true;throw Error('gravou antes da falha');}},removeItem:()=>{raw=null;}};
    await assert.rejects(()=>restaurarBackup(b,{api,storage}));assert.deepEqual(db,old);assert.equal(raw,'anterior');
   }
   if(family==='exclusividade'){const f=criarFilaV80();let release;const gate=new Promise(ok=>release=ok);const a=f.enfileirar(()=>gate,{exclusivo:true});assert.throws(()=>f.enfileirar(()=>{}));assert(f.estado().restaurando);release();await a;assert(!f.estado().restaurando);await f.enfileirar(()=>42);}
   if(family==='navegacao'){const nav=criarNavegacaoV80(),a=nav.avancar();for(let j=0;j<=v;j++)nav.avancar();assert(!nav.valido(a));assert(nav.valido(nav.atual()));}
  }catch(e){report.falhas++;const k=tipo+'|'+family;const x=report.achados[k]??={contagem:0,primeiro:{c,i,n,erro:e.message.slice(0,180)}};x.contagem++;}
  report.avaliacoes++;report.porAtelie[tipo]=(report.porAtelie[tipo]||0)+1;report.familias[family]=(report.familias[family]||0)+1;
 }
 report.ciclos++;writeFileSync(out+'.tmp',JSON.stringify(report));renameSync(out+'.tmp',out);console.log(JSON.stringify({ciclos:report.ciclos,avaliacoes:report.avaliacoes,falhas:report.falhas}));
}
console.log(JSON.stringify(report));if(report.falhas)process.exitCode=1;
