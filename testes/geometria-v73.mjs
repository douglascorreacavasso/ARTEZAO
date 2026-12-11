import assert from 'node:assert/strict';
import {modelosJoiasV73} from '../web/js/joias-v73.mjs';
import {receita,manual} from '../web/js/receitas.mjs';
import {Estado} from '../web/js/motor.js';
import {validarReceita} from '../web/js/validacao-v17.mjs';
import {prepararFios,certificarRigidosV72,extrairRigidosV72,certificarConjunto} from '../web/js/fisica-v32.mjs';
const dist=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i]));
let configs=0,guias=0,segmentos=0,rigidos=0,pares=0,comprimentoErro=0,fixacao=0;
for(const [tipo,models] of Object.entries(modelosJoiasV73))for(const [modelo] of models)for(const n of [3,8,24])for(const s of [.5,1,2])for(const diametro_mm of [.4,.8,1.2]){
 const r=receita(tipo,n,undefined,s,null,73,null,{joiaV73:{modelo,diametro_mm}}),m=manual(r),c=m.config;
 assert.equal(c.motorVersao,73);assert.deepEqual(manual(receita(tipo,c.n,c.cores,c.escala,c.perfil,c.motorVersao,c.opcoes,c.custom)),m);
 const v=validarReceita(r);assert(v.ok,JSON.stringify(v.erros));configs++;
 const e=new Estado(r);e.irPara(r.passos.length);
 let total=0;
 for(const f of e.fios.values()){
  assert.equal(f.raio,diametro_mm/20);
  const p=f.pontos,L=p.slice(1).reduce((s,x,i)=>s+dist(x,p[i]),0);total+=L;segmentos+=p.length-1;
 }
 for(const p of r.passos)for(const a of p.acoes||[]){assert(a.guia.length>=2);guias++;}
 const err=Math.abs(total-r.modelo.comprimento_cm);comprimentoErro=Math.max(comprimentoErro,err);assert(err<1e-7);assert(Math.abs(total-m.consumo_cm)<1e-7);
 assert(r.modelo.corte_sugerido_cm>total);
 const fs=prepararFios([...e.fios.values()].map(f=>({id:f.def.id,raio:f.raio,pontos:f.pontos})),{fracao:1}),A=fs.map(f=>f.pontos);
 const self=certificarConjunto(fs,A,A);assert(self.ok,JSON.stringify({modelo,n,s,diametro_mm,contatos:self.contatos.slice(0,3),truncado:self.truncado}));pares+=self.pares;
 const o=extrairRigidosV72(e);if(o.obstaculos.length){const q=certificarRigidosV72(fs,A,A,o.obstaculos);assert(q.ok,JSON.stringify({modelo,n,s,diametro_mm,q}));rigidos+=q.avaliacoes;}
 if(r.modelo.acessorios_pendentes)fixacao++;
 if(modelo==='anel'||modelo==='bracelete'){assert(r.modelo.abertura_cm>0);assert(r.modelo.interior_cm.every(x=>x>0));}
 if(modelo==='brincos'){assert.equal(r.fios.length,2);assert(Math.abs(r.modelo.partes[0].comprimento_cm-r.modelo.partes[1].comprimento_cm)<1e-7);}
}
assert.equal(receita('Arame',8).modelo.tipo,'cadeia-v10');assert.equal(receita('Wire wrapping',8).modelo.tipo,'helice-esferica-v68');
assert.throws(()=>receita('Arame',8,undefined,1,null,73,null,{joiaV73:{modelo:'anel',diametro_mm:5}}));
console.log(JSON.stringify({configs,guias,segmentos,rigidos,pares,comprimentoErro,fixacao,scope:'eixos finais, folga estática, consumo e restauração; não valida conformação ou fixação física'}));
