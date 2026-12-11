import assert from 'node:assert/strict';
import {criarRascunhosV81} from '../web/js/rascunhos-v81.mjs';
import {ateliers} from '../web/js/jogo.mjs';
import {receita,manual} from '../web/js/receitas.mjs';
import {lerBackup,empacotarBackup} from '../web/js/entrega-v28.mjs';
import {novo} from '../web/js/jogo.mjs';
let total=0;
for(const [ti,tipo] of ateliers.entries())for(let i=0;i<50;i++){
 const m=new Map();let quota=false;const storage={get length(){return m.size},key:i=>[...m.keys()][i],getItem:k=>m.get(k)??null,setItem:(k,v)=>{if(quota)throw Error('quota');m.set(k,v)},removeItem:k=>m.delete(k)};
 const a=criarRascunhosV81(storage,'aba-a'),b=criarRascunhosV81(storage,'aba-b');
 const r=receita(tipo,3+(i+ti)%22),p={id:'p',tipo,config:{...manual(r).config,sessao:'s',modo:false,aula:false,registros:[]},passo:Math.min(1,r.passos.length)};
 const k=a.salvar(p),family=i%5;
 if(family===0){b.salvar({...p,passo:0});assert.equal(a.listar().itens.length,2);assert.equal(a.obter(k).projeto.passo,p.passo);}
 if(family===1){quota=true;assert.throws(()=>a.salvar({...p,passo:0}),/quota/);assert.deepEqual(a.obter(k).projeto,JSON.parse(JSON.stringify(p)));}
 if(family===2){m.set(k,'{');assert.equal(a.listar().invalidos.length,1);assert.throws(()=>a.salvar(p));assert.equal(m.get(k),'{');}
 if(family===3){const q=a.obter(k).projeto;assert.equal(lerBackup(JSON.stringify(empacotarBackup([q],{},novo()))).projetos[0].tipo,tipo);assert.throws(()=>a.salvar({...p,config:{...p.config,modo:true}}));}
 if(family===4){const k2=b.salvar(p);a.remover(k);assert.equal(a.listar().itens.length,1);assert.equal(a.obter(k2).projeto.tipo,tipo);}
 total++;
}
console.log(JSON.stringify({perfis:total,atelies:ateliers.length,falhas:0,escopo:'rascunhos V81'}));
