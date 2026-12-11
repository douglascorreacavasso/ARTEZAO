import assert from 'node:assert/strict';
import {dobraV75,medirDobraV75} from '../web/js/dobra-arame-v75.mjs';
let configs=0,frames=0,nos=0,maxErro=0,minFolga=Infinity;
for(const diametro_mm of [.4,.8,1.2])for(const mandril_mm of [4,18,60])for(const angulo_graus of [60,180,300])for(const retorno_pct of [0,5,15]){
 const m=dobraV75({diametro_mm,mandril_mm,angulo_graus,retorno_pct,cauda_cm:.5,nos:256});
 const f=m.pose(0,0);assert(f.every(p=>p[1]===0&&p[2]===0));assert(Math.abs(f.at(-1)[0]-m.comprimento_total_cm)<1e-10);
 for(const [b,q] of [...Array.from({length:21},(_,i)=>[i/20,0]),...Array.from({length:10},(_,i)=>[1,(i+1)/10])]){
  const p=m.pose(b,q);assert.deepEqual(p[0],[0,0,0]);assert(p.every(v=>v.every(Number.isFinite)));
  const e=medirDobraV75(p,m.comprimento_total_cm);maxErro=Math.max(maxErro,e.erro_max_segmento);assert(e.erro_max_segmento<.002);
  for(const v of p){const gap=Math.hypot(v[0],v[1]-m.raio_eixo_cm)-m.obstaculo.r-m.raio_fio_cm;minFolga=Math.min(minFolga,gap);assert(gap>=-1e-9);}
  frames++;nos+=p.length;
 }
 assert(Math.abs(m.angulo_liberado_graus-angulo_graus*(1-retorno_pct/100))<1e-9);
 configs++;
}
assert.throws(()=>dobraV75({mandril_mm:0}));assert.throws(()=>dobraV75({retorno_pct:80}));assert.throws(()=>dobraV75().pose(-1,0));
console.log(JSON.stringify({configs,frames,nos,maxErro,minFolga,scope:'conservação de comprimento analítico, erro de discretização e folga nos nós; não certifica segmentos, autocontato ou deformação plástica'}));
