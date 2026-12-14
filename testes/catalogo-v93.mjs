import fs from 'node:fs';
import assert from 'node:assert/strict';
import {malhaDensa,enrolarRolo,auditarTriangulos,auditarCortesRolo} from '../web/js/enrolar-v39.mjs';
const idx=[0,1,2,3,4,5];
assert.equal(auditarTriangulos({idx},[-1,-1,0,1,-1,0,0,1,0,-1,0,-1,1,0,-1,0,0,1]).status,'colisao');
assert.equal(auditarTriangulos({idx},[-1,0,0,1,0,0,0,2,0,-1,0,0,1,0,0,0,0,2]).status,'livre');
const catalogo=JSON.parse(fs.readFileSync(new URL('../web/imagens/roupas/garments.json',import.meta.url))).items;
let poses=0,maxPares=0;
for(const g of catalogo){const src=malhaDensa(g,1,1),original=src.p.slice();
for(const sinal of [-1,1])for(const f of [0,.25,.5,.75,1]){
 const p=enrolarRolo(src,f,sinal),a=auditarTriangulos(src,p,{maxPares:250000}),c=auditarCortesRolo(src,p);
 assert.equal(a.status,'livre',g.name+' '+f+' '+sinal);assert(c.ok,g.name);maxPares=Math.max(maxPares,a.pares);poses++;
}assert.deepEqual(src.p,original);}
console.log({roupas:catalogo.length,poses,maxPares});
