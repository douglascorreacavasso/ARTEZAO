import assert from 'node:assert/strict';
import {receita,tecnicas,manual} from '../web/js/receitas.mjs';
import {aplicarMimetismo,referenciasAtelie} from '../web/js/mimetismo-v40.mjs';
import {envelopeBancada} from '../web/js/bancadas-v36.mjs';
import {validarReceita} from '../web/js/validacao-v17.mjs';
const cores=['#112233','#abcdef','#f0e1d2'];
let total=0,passos=0;
for(const tipo of tecnicas){
 const defaultR=receita(tipo,8);
 assert.deepEqual(defaultR.cores,referenciasAtelie()[tipo].cores,tipo+' paleta padrão');
 for(const n of [3,8,24])for(const escala of [.5,1,2]){
  const r=receita(tipo,n,cores,escala);
  assert.deepEqual(r.cores,cores,tipo+' paleta escolhida');
  const geometry=JSON.stringify([r.fios,r.formas,r.objetos]);
  const m=JSON.stringify(manual(r));
  aplicarMimetismo(r);
  assert.equal(JSON.stringify([r.fios,r.formas,r.objetos]),geometry,tipo+' alteração visual indevida');
  assert.equal(JSON.stringify(manual(r)),m,tipo+' mimetismo não idempotente');
  const c=manual(r).config;
  const copy=receita(tipo,c.n,c.cores,c.escala,c.perfil,c.motorVersao,c.opcoes,c.custom);
  assert.deepEqual(copy.cores,cores,tipo+' paleta na restauração');
  if(tipo==='String art'){
   assert.equal(r.modelo.tipo,'string-art-livre');
   assert.equal(r.modelo.pontos.length,n);
   assert(r.modelo.rota.every((v,i,a)=>!i||v!==a[i-1]));
   assert.equal(r.formas.length,n+1);
   assert.deepEqual(copy.modelo.rota,r.modelo.rota);
   const v=validarReceita(r);assert(v.ok,JSON.stringify(v.erros));passos+=v.etapas;
  }
  total++;
 }
}
const b=envelopeBancada({objetos:[{pos:[2,3,4],rot:[.61,.73,.42],formas:[{tipo:'esfera',c:[0,0,0],r:1.25}]}]});
assert.deepEqual(b.min.toArray(),[.75,1.75,2.75]);assert.deepEqual(b.max.toArray(),[3.25,4.25,5.25]);
const s=receita('String art',8,cores,1,null,8);assert.notEqual(s.modelo?.tipo,'string-art-livre','compatibilidade histórica');
const c=receita('Contas',3,cores,1,null,12,{ordem:[2,0,1]});
assert.deepEqual(c.contasConfig.ordem,[2,0,1]);
const old={tipo:'Tranças',cores:cores.slice(),escala:1,fios:[{id:'a',raio:.12,cor:'#112233',pontos:[[0,0,0]]}],formas:[{tipo:'caixa',cor:'#987450'}],passos:[],camera:{pos:[1,2,3],alvo:[0,0,0]}};
aplicarMimetismo(old);assert.equal(old.formas[0].cor,'#987450');
console.log('V66: '+total+' configurações de paleta; '+passos+' passos String art com reconstrução determinística; envelope rotacionado e compatibilidade histórica.');
