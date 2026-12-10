import assert from 'node:assert/strict';
import { receita, tecnicas } from '../web/js/receitas.mjs';
import { aplicarMimetismo } from '../web/js/mimetismo-v40.mjs';
import { envelopeBancada } from '../web/js/bancadas-v36.mjs';
const finite=p=>Array.isArray(p)&&p.length===3&&p.every(Number.isFinite);
let count=0, actions=0;
for(const tipo of tecnicas){
 const fixture={tipo,escala:1,cores:['#ffffff'],fios:[{id:'x',raio:.12,pontos:[[0,0,0]],cor:'#ffffff'}],formas:[],passos:[],camera:{pos:[4,6,18],alvo:[1,2,3]}};
 aplicarMimetismo(fixture);assert.equal(fixture.fios[0].raio,.12,tipo);assert.deepEqual(fixture.camera.pos,[4,6,18],tipo);assert.deepEqual(fixture.camera.alvo,[1,2,3],tipo);
 for(const n of [3,8,24])for(const escala of [.5,1,2]){
  const r=receita(tipo,n,undefined,escala);assert(r.passos.length>0,tipo);assert(finite(r.camera.pos)&&finite(r.camera.alvo),tipo);
  const tail=new Map(r.fios.map(f=>{assert(Number.isFinite(f.raio)&&f.raio>0,tipo);assert(f.pontos.every(finite),tipo);return [f.id,f.pontos.at(-1)]}));
  for(const p of r.passos)for(const a of p.acoes||[]){if(!a.guia?.length)continue;assert(a.guia.every(finite),tipo);actions++;if(a.tipo==='corda'){assert(tail.has(a.alvo),tipo);assert(Math.hypot(...a.guia[0].map((v,k)=>v-tail.get(a.alvo)[k]))<1e-4,tipo+': guia descontínua');tail.set(a.alvo,a.guia.at(-1));}}
  const box=envelopeBancada(r);assert(box.min.toArray().every(Number.isFinite)&&box.max.toArray().every(Number.isFinite),tipo);count++;
 }
}
const box=envelopeBancada({fios:[{id:'x',raio:.25,pontos:[[0,0,0]]}],passos:[{acoes:[{tipo:'corda',alvo:'x',guia:[[0,0,0],[2,0,0]]}]}]});assert.deepEqual(box.min.toArray(),[-.25,-.25,-.25]);assert.deepEqual(box.max.toArray(),[2.25,.25,.25]);
console.log(tecnicas.length+' ateliês; '+count+' receitas; '+actions+' guias verificadas. Geometria e câmera preservadas. Sem homologação física/visual.');
