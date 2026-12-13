import fs from 'node:fs';
import assert from 'node:assert/strict';
import {malhaDensa,enrolarRolo,auditarEnrolado} from '../web/js/enrolar-v39.mjs';
const shirt=JSON.parse(fs.readFileSync(new URL('../web/imagens/roupas/garments.json',import.meta.url))).items[0];
let poses=0,vertices=0;
for(const nivel of [1,2])for(const size of [.85,1,1.15]){
 const src=malhaDensa(shirt,size,nivel);
 const baseline=src.p.slice();
 for(const sign of [-1,1])for(const f of [0,.01,.1,.3,.6,.9,1,.3,0,1]){
  const cached=enrolarRolo(src,f,sign);
  const fresh=enrolarRolo({n:src.n,p:src.p.slice(),idx:src.idx},f,sign);
  assert.deepEqual(cached,fresh);assert(auditarEnrolado(src,cached).ok);
  poses++;vertices+=2*src.n;
 }
 assert.deepEqual(src.p,baseline);
}
console.log(JSON.stringify({poses,vertices,cache:'equivalente ao cálculo sem reaproveitamento'}));
