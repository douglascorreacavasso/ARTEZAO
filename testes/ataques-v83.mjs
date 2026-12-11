import assert from 'node:assert/strict';
import {writeFileSync,renameSync} from 'node:fs';
import {criarProgressoV83} from '../web/js/progresso-v83.mjs';
import {criarRascunhosV81} from '../web/js/rascunhos-v81.mjs';
import {restaurarBackup} from '../web/js/entrega-v28.mjs';
import {criarAPI} from '../web/js/publicacao-v27.mjs';
import {ateliers,novo} from '../web/js/jogo.mjs';
const args=Object.fromEntries(process.argv.slice(2).map(x=>x.split('='))),lim=Number(args['--ciclos']||100000),out=args['--saida']||'resultado-v83.json';assert(Number.isSafeInteger(lim)&&lim>0&&lim<=100000);
const report={versao:83,ciclos:0,avaliacoes:0,falhas:0,porFamilia:{},porAtelie:{},achados:{}};
function mem(){const m=new Map();return {m,quota:false,get length(){return m.size},key:i=>[...m.keys()][i],getItem:k=>m.get(k)??null,setItem(k,v){if(this.quota)throw Error('quota');m.set(k,v);},removeItem:k=>m.delete(k)};}
let seed=0x83af931;function random(){seed^=seed<<13;seed^=seed>>>17;seed^=seed<<5;return seed>>>0;}
function checkpoint(){writeFileSync(out+'.tmp',JSON.stringify(report));renameSync(out+'.tmp',out);}
for(let c=0;c<lim;c++){
 const n=random(),tipo=ateliers[c%ateliers.length],j={...novo(),xp:n%100000},j2={...novo(),xp:j.xp+1},p={id:'p',tipo,config:{sessao:'s'+n,modo:false,aula:false},passo:n%80};
 const cenarios={
  xpConcorrente:()=>{const s=mem(),a=criarProgressoV83(s,novo),b=criarProgressoV83(s,novo);a.iniciar();b.iniciar();a.salvar(j);assert.throws(()=>b.salvar(j2),/Conflito/);assert.equal(JSON.parse(s.getItem('az-jogo')).xp,j.xp);},
  xpQuota:()=>{const s=mem(),a=criarProgressoV83(s,novo);a.iniciar();a.salvar(j);s.quota=true;assert.throws(()=>a.salvar(j2),/quota/);assert.equal(JSON.parse(s.getItem('az-jogo')).xp,j.xp);s.quota=false;a.salvar(j2);},
  xpCorrompido:()=>{const s=mem(),raw=n%2?'{"xp":-1}':'{';s.setItem('az-jogo',raw);const a=criarProgressoV83(s,novo);assert.equal(a.iniciar().xp,0);assert.throws(()=>a.salvar(j));assert.equal(s.getItem('az-jogo'),raw);},
  xpValores:()=>{const s=mem(),a=criarProgressoV83(s,novo);a.iniciar();assert.throws(()=>a.salvar({...j,xp:[NaN,-1,Infinity,1.5][n%4]}));assert.equal(s.getItem('az-jogo'),null);},
  xpAdocao:()=>{const s=mem(),a=criarProgressoV83(s,novo);a.iniciar();s.setItem('az-jogo',JSON.stringify(j));a.adotar(j);a.salvar(j2);assert.equal(JSON.parse(s.getItem('az-jogo')).xp,j2.xp);},
  xpAdocaoObsoleta:()=>{const s=mem(),a=criarProgressoV83(s,novo);a.iniciar();s.setItem('az-jogo',JSON.stringify(j2));assert.throws(()=>a.adotar(j));assert.throws(()=>a.salvar(j));},
  descarteObsoleto:()=>{const s=mem(),a=criarRascunhosV81(s,'a'),k=a.salvar(p),old=a.obter(k);a.salvar({...p,passo:p.passo+1});assert.throws(()=>a.remover(k,old),/alterado/);assert.equal(a.obter(k).projeto.passo,p.passo+1);},
  chaveForjada:()=>{const s=mem(),a=criarRascunhosV81(s,'a'),k=a.salvar(p),other=a.salvar({...p,config:{...p.config,sessao:'outra'}});s.setItem(k,JSON.stringify({...a.obter(k),chave:other}));assert.equal(a.obter(k).chave,k);a.remover(k,a.obter(k));assert.equal(a.obter(other).chave,other);},
  restauracaoObsoleta:async()=>{const s=mem();s.setItem('az-jogo',JSON.stringify(j));let writes=0;const api=async(k,v)=>{if(v!==undefined)writes++;return k==='projetos'?[]:{};};await assert.rejects(()=>restaurarBackup({projetos:[p],grafo:{},jogo:j2},{api,storage:s,esperadoJogo:null}),/Conflito/);assert.equal(writes,0);},
  restauracaoIntercalada:async()=>{const s=mem();const db={projetos:[],grafo:{}};let alterou=false;const api=async(k,v)=>{if(v===undefined)return structuredClone(db[k]);db[k]=structuredClone(v);if(k==='grafo'&&!alterou){alterou=true;s.setItem('az-jogo',JSON.stringify(j));}};await assert.rejects(()=>restaurarBackup({projetos:[p],grafo:{n:1},jogo:j2},{api,storage:s,esperadoJogo:null}),/Conflito/);assert.deepEqual(db,{projetos:[],grafo:{}});assert.equal(JSON.parse(s.getItem('az-jogo')).xp,j.xp);},
  apiSemLeitura:async()=>{const s=mem(),a=criarAPI({hostname:'teste',storage:s,fetcher:()=>{}}).api;s.setItem('az-local-projetos',JSON.stringify([p]));await assert.rejects(()=>a('projetos',[]),/Leia/);assert.deepEqual(await a('projetos'),[p]);},
  cooperacao:()=>{const s=mem(),a=criarRascunhosV81(s,'a'),xp=criarProgressoV83(s,novo);xp.iniciar();const k=a.salvar(p);xp.salvar(j);s.quota=true;assert.throws(()=>xp.salvar(j2));assert.throws(()=>a.salvar({...p,passo:p.passo+1}));assert.equal(a.obter(k).projeto.passo,p.passo);assert.equal(JSON.parse(s.getItem('az-jogo')).xp,j.xp);}
 };
 for(const [nome,fn] of Object.entries(cenarios)){try{await fn();}catch(e){report.falhas++;const f=report.achados[nome]??={total:0,primeiro:{c,n,tipo,erro:e.message}};f.total++;}report.avaliacoes++;report.porFamilia[nome]=(report.porFamilia[nome]||0)+1;report.porAtelie[tipo]=(report.porAtelie[tipo]||0)+1;}
 report.ciclos++;if(report.ciclos%1000===0)checkpoint();if(report.falhas){checkpoint();console.log(JSON.stringify(report));process.exit(1);}
}
checkpoint();console.log(JSON.stringify(report));
