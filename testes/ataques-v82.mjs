import assert from 'node:assert/strict';
import {writeFileSync,renameSync} from 'node:fs';
import {criarAPI} from '../web/js/publicacao-v27.mjs';
import {criarRascunhosV81} from '../web/js/rascunhos-v81.mjs';
import {criarFilaV80,criarNavegacaoV80} from '../web/js/sessao-v80.mjs';
import {perfilRender} from '../web/js/mobile-v19.mjs';
import {novoAdaptativo,qualidadeAdaptativa} from '../web/js/mobile-v26.mjs';
import {ateliers} from '../web/js/jogo.mjs';
const args=Object.fromEntries(process.argv.slice(2).map(s=>s.split('=')));
const ciclos=Number(args['--ciclos']||50000),saida=args['--saida']||'resultado-v82.json';
assert(Number.isSafeInteger(ciclos)&&ciclos>0&&ciclos<=50000);
const rel={versao:82,ciclos:0,avaliacoes:0,falhas:0,porFamilia:{},achados:{},porAtelie:{}};
function storage(){const m=new Map();return {m,quota:false,get length(){return m.size},key:i=>[...m.keys()][i],getItem:k=>m.get(k)??null,setItem(k,v){if(this.quota)throw Error('quota');m.set(k,v);},removeItem:k=>m.delete(k)};}
let seed=0x726282;function random(){seed^=seed<<13;seed^=seed>>>17;seed^=seed<<5;return seed>>>0;}
function persistir(){writeFileSync(saida+'.tmp',JSON.stringify(rel));renameSync(saida+'.tmp',saida);}
for(let c=0;c<ciclos;c++){
 const n=random(),tipo=ateliers[c%ateliers.length],p={id:'p',tipo,config:{sessao:'s'+n,modo:false,aula:false,nome:'Peça '+n},passo:n%99};
 const s=storage(),a=criarRascunhosV81(s,'a'),b=criarRascunhosV81(s,'b');
 const familias={
  isolamento:()=>{const k=a.salvar(p);b.salvar({...p,passo:p.passo+1});assert.equal(a.obter(k).projeto.passo,p.passo);assert.equal(a.listar().itens.length,2);},
  quota:()=>{const k=a.salvar(p);s.quota=true;try{assert.throws(()=>a.salvar({...p,passo:p.passo+2}),/quota/);assert.equal(a.obter(k).projeto.passo,p.passo);}finally{s.quota=false;}},
  corrupcao:()=>{const k=a.salvar(p);const old=s.getItem(k);s.m.set(k,n%2?'{"__proto__":{}}':'{');assert.throws(()=>a.obter(k));assert.throws(()=>a.salvar(p));assert(a.listar().invalidos.includes(k));s.m.set(k,old);},
  descarte:()=>{const k=a.salvar(p),kb=b.salvar(p);a.remover(k);assert.equal(b.obter(kb).projeto.tipo,tipo);assert.equal(a.listar().itens.length,1);},
  modos:()=>{assert.throws(()=>a.salvar({...p,config:{...p.config,[n%2?'modo':'aula']:true}}));},
  concorrencia:async()=>{const mem=storage(),opts={hostname:'teste',storage:mem,fetcher:()=>{},locks:{request:async(_,fn)=>fn()}};const x=criarAPI(opts).api,y=criarAPI(opts).api;await x('projetos');await y('projetos');await x('projetos',[p]);await assert.rejects(()=>y('projetos',[]),/Conflito/);assert.deepEqual(await x('projetos'),[p]);await x('projetos',[]);await assert.rejects(()=>y('projetos',[p]),/Conflito/);},
  navegacao:()=>{const x=criarNavegacaoV80(),t=x.avancar();for(let j=0;j<1+n%9;j++)x.avancar();assert(!x.valido(t));assert(x.valido(x.atual()));},
  fila:async()=>{const f=criarFilaV80(),ord=[];const x=f.enfileirar(()=>{ord.push(1);if(n%2)throw Error('falha');}).catch(()=>{});const y=f.enfileirar(()=>ord.push(2));await Promise.all([x,y]);assert.deepEqual(ord,[1,2]);assert.equal(f.estado().pendentes,0);},
  render:()=>{const d=perfilRender(['economia','equilibrado','qualidade'][n%3],(n%300)/100);assert(d.dpr>=.5&&d.dpr<=2);const st=novoAdaptativo();for(let j=0;j<18;j++)qualidadeAdaptativa(st,60);assert.equal(st.nivel,0);for(let j=0;j<150;j++)qualidadeAdaptativa(st,16);assert.equal(st.nivel,1);},
  cooperacao:()=>{const k=a.salvar(p);b.salvar({...p,passo:p.passo+1});s.quota=true;try{assert.throws(()=>a.salvar({...p,passo:p.passo+2}));assert.equal(a.obter(k).projeto.passo,p.passo);assert.equal(a.listar().itens.length,2);}finally{s.quota=false;}}
 };
 for(const [nome,fn] of Object.entries(familias)){try{await fn();}catch(e){rel.falhas++;const a=rel.achados[nome]??={total:0,primeiro:{c,n,tipo,erro:e.message}};a.total++;}rel.avaliacoes++;rel.porFamilia[nome]=(rel.porFamilia[nome]||0)+1;rel.porAtelie[tipo]=(rel.porAtelie[tipo]||0)+1;}
 rel.ciclos++;if(rel.ciclos%1000===0)persistir();
 if(rel.falhas){persistir();console.log(JSON.stringify(rel));process.exit(1);}
}
persistir();console.log(JSON.stringify(rel));
