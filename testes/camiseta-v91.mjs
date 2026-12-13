import fs from 'node:fs';
import assert from 'node:assert/strict';
import {malhaDensa,enrolarRolo,auditarTriangulos,auditarCortesRolo} from '../web/js/enrolar-v39.mjs';
const shirt=JSON.parse(fs.readFileSync(new URL('../web/imagens/roupas/garments.json',import.meta.url))).items[0],out=[];
for(const nivel of [1,2]){const s=malhaDensa(shirt,1,nivel);for(const fold of [0,.5,1]){const p=enrolarRolo(s,fold,1),a=auditarTriangulos(s,p,{maxPares:nivel===1?250000:1000000});assert.equal(a.status,'livre');assert(auditarCortesRolo(s,p).ok);out.push({nivel,fold,vertices:p.length/3,pares:a.pares});}}
assert.equal(auditarTriangulos({idx:[0,1,2,0,1,3]},[0,0,0,2,0,0,0,2,0,.4,.4,0]).status,'colisao');
console.log(JSON.stringify(out,null,2));
