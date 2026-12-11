import assert from 'node:assert/strict';
import {modelosJoiasV74} from '../web/js/joias-v74.mjs';
import {receita,manual} from '../web/js/receitas.mjs';
import {Estado} from '../web/js/motor.js';
import {validarReceita} from '../web/js/validacao-v17.mjs';
import {prepararFios,certificarConjunto,certificarRigidosV72,extrairRigidosV72} from '../web/js/fisica-v32.mjs';
const d=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i]));
let configs=0,guias=0,segmentos=0,rigidos=0,comparacoes=0,maxErro=0;
for(const [tipo,models] of Object.entries(modelosJoiasV74))for(const [modelo] of models)for(const n of [3,8,24])for(const s of [.5,1,2])for(const diametro_mm of [.4,.8,1.2]){
 const r=receita(tipo,n,undefined,s,null,74,null,{joiaV74:{modelo,diametro_mm}}),m=manual(r),c=m.config;
 assert.equal(c.motorVersao,74);assert.deepEqual(manual(receita(tipo,c.n,c.cores,c.escala,c.perfil,c.motorVersao,c.opcoes,c.custom)),m);
 const val=validarReceita(r);assert(val.ok,JSON.stringify(val.erros));configs++;guias+=val.acoes;
 const e=new Estado(r);e.irPara(r.passos.length);
 const fs=prepararFios([...e.fios.values()].map(f=>({id:f.def.id,raio:f.raio,pontos:f.pontos})),{fracao:1}),A=fs.map(f=>f.pontos);
 const L=A.reduce((sum,p)=>sum+p.slice(1).reduce((q,v,i)=>q+d(v,p[i]),0),0);
 const err=Math.abs(L-m.consumo_cm);maxErro=Math.max(maxErro,err);assert(err<1e-7);assert(Math.abs(L-r.modelo.comprimento_cm)<1e-7);
 assert(fs.every(f=>f.raio===diametro_mm/20));segmentos+=A.reduce((a,p)=>a+p.length-1,0);
 const q=certificarConjunto(fs,A,A);comparacoes+=q.comparacoes;
 assert(q.ok,JSON.stringify({modelo,n,s,diametro_mm,contatos:q.contatos.slice(0,3),truncado:q.truncado}));
 const o=extrairRigidosV72(e);if(o.obstaculos.length){const z=certificarRigidosV72(fs,A,A,o.obstaculos);assert(z.ok,JSON.stringify({modelo,n,s,diametro_mm,z}));rigidos+=z.avaliacoes;}
 assert(r.modelo.acessorios_pendentes.length>0);
 if(modelo==='arvore')assert.equal(fs.length,6);
 if(modelo==='torcido'){assert.equal(fs.length,2);assert(r.modelo.voltas>=3);}
 if(modelo==='garras'||modelo==='anel-pedra'){assert.equal(r.modelo.garras,4);assert(r.modelo.abertura_armacao_cm>0);}
}
console.log(JSON.stringify({configs,guias,segmentos,rigidos,comparacoes,maxErro,scope:'geometria estática de montagem; sem certificação de solda, retenção ou fabricação'}));
