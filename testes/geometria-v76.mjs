import assert from 'node:assert/strict';
import {criarArameV76,poseArameV76,medirArameV76,auditarDobraV76,normalizarDobraV76} from '../web/js/dobra-arame-v76.mjs';
import {prepararFios,certificarConjunto} from '../web/js/fisica-v32.mjs';
let configs=0,dobras=0,frames=0,fixos=0,comparacoes=0,erroMax=0;
for(const diametro_mm of [.4,.8,1.2])for(const plano_graus of [0,90,-90])for(const sinal of [-1,1]){
 let wire=criarArameV76({comprimento_cm:6,diametro_mm,nos:256});
 for(let j=0;j<2;j++){
  const inicio_cm=j?wire.dobras.at(-1).fim_cm+.4:.8;
  const before=poseArameV76(wire),old=JSON.stringify(wire);
  const r=auditarDobraV76(wire,{inicio_cm,mandril_mm:12,angulo_graus:sinal*(j?-60:75),plano_graus:j?plano_graus:0,retorno_pct:5},{quadros:12});
  assert(r.ok,JSON.stringify({diametro_mm,plano_graus,sinal,j,motivo:r.motivo,ultimo:r.ultimo?.slice(0,1)}));assert.equal(JSON.stringify(wire),old);
  const fs=prepararFios([{id:'arame',raio:diametro_mm/20,pontos:before}],{fracao:1});
  for(let k=0;k<r.frames.length;k++){
   const p=r.frames[k].pontos;frames++;
   for(let i=0;i<p.length&&i*wire.comprimento_cm/wire.nos<=inicio_cm;i++){assert.deepEqual(p[i],before[i]);fixos++;}
   if(k)assert(certificarConjunto(fs,[r.frames[k-1].pontos],[p],{limite:300000}).ok);
   const err=medirArameV76(wire,p).erro_max_segmento;erroMax=Math.max(erroMax,err);assert(err<.02);
  }
  comparacoes+=r.comparacoes;wire=r.wire;dobras++;assert.equal(wire.dobras.length,j+1);assert.deepEqual(poseArameV76(wire),r.frames.at(-1).pontos);
 }
 assert.throws(()=>normalizarDobraV76({inicio_cm:0},wire));
 assert.throws(()=>normalizarDobraV76({inicio_cm:5.9,angulo_graus:90},wire));
 configs++;
}
const w=criarArameV76({comprimento_cm:6,diametro_mm:.8});
const bad=auditarDobraV76(w,{inicio_cm:1.4,mandril_mm:8,angulo_graus:300,plano_graus:0,retorno_pct:0});
assert(!bad.ok);assert(bad.recusas>0);assert(bad.frames.length>1);assert.equal(w.dobras.length,0);
console.log(JSON.stringify({configs,dobras,frames,fixos,comparacoes,erroMax,bloqueio:bad.motivo,recusas:bad.recusas,scope:'eixo 3D discretizado, comprimento e prefixo fixo; não certifica ferramentas ou dinâmica física'}));
