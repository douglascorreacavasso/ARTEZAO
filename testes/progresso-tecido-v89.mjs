import assert from 'node:assert/strict';
import {prontoParaAmarrar,auditarCortesRolo} from '../web/js/enrolar-v39.mjs';
let cases=0;for(let i=0;i<=100;i++)for(let j=0;j<=100;j++)for(const seguro of [true,false]){assert.equal(prontoParaAmarrar({pedido:i/100,real:j/100,seguro}),seguro&&i>=90&&j>=i);cases++}
assert(!prontoParaAmarrar({pedido:1,real:NaN,seguro:true}));
const p=[],idx=[],n=8;for(let side=0;side<2;side++)for(let i=0;i<4;i++)for(let j=0;j<2;j++)p.push(j,.1+(side?-.018:.018),i/3);
for(let side=0;side<2;side++)for(let i=0;i<3;i++){const a=side*n+i*2;idx.push(a,a+1,a+2,a+1,a+3,a+2)}
const src={n,p,idx};assert(auditarCortesRolo(src,p).ok);assert(!auditarCortesRolo({...src,idx:[0,1,999]},p).ok);assert(!auditarCortesRolo(src,p,{cortes:0}).ok);
console.log({cases,cutChecks:3});
