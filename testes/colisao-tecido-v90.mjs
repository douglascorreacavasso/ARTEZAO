import assert from 'node:assert/strict';
import {auditarTriangulos,enrolarRolo} from '../web/js/enrolar-v39.mjs';
const A=[0,0,0,2,0,0,0,2,0],I=[0,1,2,3,4,5];
const check=(p,idx,expected,opts)=>assert.equal(auditarTriangulos({idx},p,opts).status,expected);
check(A.concat([.4,.4,-1,.4,.4,1,1,.4,0]),I,'colisao');
check(A.concat([.2,.2,0,.5,.2,0,.2,.5,0]),I,'colisao');
check(A.concat([0,0,.05,2,0,.05,0,2,.05]),I,'livre');
check(A.concat([2,2,0]),[0,1,2,1,3,2],'livre');
check(A.concat([2,2,0,3,2,0,2,3,0]),I,'livre');
check(A,[0,1,8],'invalida');check(A,[0,1,2],'invalida',{maxPares:0});
check(A.concat(A,A),I.concat([6,7,8]),'colisao');
for(let i=1;i<=500;i++){const z=i*.0001;check(A.concat([0,0,z,2,0,z,0,2,z]),I,'livre');check(A.concat([.4,.4,-z,.4,.4,z,1,.4,0]),I,'colisao')}
const p=[],idx=[],n=202;for(let side=0;side<2;side++)for(let i=0;i<101;i++)for(let j=0;j<2;j++)p.push(j*.5,.1+(side?-.018:.018),i*.01);
for(let side=0;side<2;side++)for(let i=0;i<100;i++){const a=side*n+i*2;idx.push(a,a+1,a+2,a+1,a+3,a+2)}
const src={n,p,idx};for(let sign of [-1,1])for(let i=0;i<=30;i++)assert.equal(auditarTriangulos(src,enrolarRolo(src,i/30,sign)).status,'livre');
console.log('1008 casos de auditoria e 62 poses de rolo sintético aprovados');
