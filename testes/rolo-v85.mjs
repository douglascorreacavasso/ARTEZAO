import assert from 'node:assert/strict';
import {enrolarRolo,auditarEnrolado} from '../web/js/enrolar-v39.mjs';
import {malhaSolida} from '../web/js/tecido-rigido-v44.mjs';
const p=[],n=303;for(let side=0;side<2;side++)for(let i=0;i<101;i++)for(let j=0;j<3;j++)p.push((j-1)*.2,.1+(side?-.018:.018),(i-50)*.02);
const src={n,p,idx:[]};
for(const sign of [-1,1])for(let i=0;i<=100;i++){const q=enrolarRolo(src,i/100,sign);assert.equal(q.length,p.length);assert(auditarEnrolado(src,q).ok);assert(q.every((v,j)=>j%3!==0||v===p[j]));if(i===0)assert.deepEqual(q,p)}
const T={n:3,P:new Float32Array([0,.1,0,1,.1,0,0,.1,1]),tri:[0,1,2],h:.06};const q=malhaSolida(T);assert(q[1]<q[10]);console.log('202 quadros do rolo e orientação invertida: OK (sem certificação de colisões entre triângulos)');
