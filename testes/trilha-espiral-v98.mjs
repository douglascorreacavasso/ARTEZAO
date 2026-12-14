import fs from 'node:fs';
import assert from 'node:assert/strict';
import {malhaDensa,auditarEnrolado} from '../web/js/enrolar-v39.mjs';
import {criarTecido,passo,guiar,malhaSolida,criarTrilhaEspiral,guardarPoseEspiral,trechoTrilhaEspiral,interpolarPoseEspiral} from '../web/js/tecido-rigido-v44.mjs';
let checks=0;
for(const n of [1,3825,14817]){const len=n*6,limit=4*1024*1024,tr=criarTrilhaEspiral(600,len,limit),p=new Float32Array(len);for(let k=1;k<=600;k++){if(k%tr.intervalo===0){p[0]=k;assert(guardarPoseEspiral(tr,k,p));p[0]=-1;}}assert(tr.bytes<=limit);const start=new Float32Array(len),end=new Float32Array(len);end[0]=600;
for(const q of tr.poses){assert.equal(q.p[0],q.k);const v=trechoTrilhaEspiral(tr,q.k,start,end,600);assert.equal(interpolarPoseEspiral(v.a,v.b,v.t,.036)[0],q.k);checks++;}}
const shirt=JSON.parse(fs.readFileSync(new URL('../web/imagens/roupas/garments.json',import.meta.url))).items[0],src=malhaDensa(shirt,1,1),rows=[];
for(const dir of [-1,1]){const T=criarTecido(src,{espessura:.06,raioGarfo:.05,ruido:0});T.rigidezDobra=.1;T.arrasto=0;guiar(T,{K:8,curva:.9,voltasTot:2.2,final:.5,fecha:.9,deita:.35,alcance:.25,ritmo:.6,redondo:.7,kg:.55,ky:.25,rampa:2,refinoFinal:8});
const tr=criarTrilhaEspiral(24,src.p.length,8*src.p.length*4),poses=new Map();
for(let k=1;k<=24;k++){passo(T,dir*.025,{iter:24,empurra:0,atrito:.5,amort:.5});if(k%tr.intervalo===0){const p=malhaSolida(T);assert(guardarPoseEspiral(tr,k,p));poses.set(k,p);}}
const end=malhaSolida(T);let exact=0,local=0;for(let k=24;k>=0;k--){const v=trechoTrilhaEspiral(tr,k,src.p,end,24),p=interpolarPoseEspiral(v.a,v.b,v.t,.036*1.02);assert(auditarEnrolado(src,p).ok);local++;if(poses.has(k)||k===0){const ref=k===0?src.p:poses.get(k);assert(p.every((x,i)=>x===ref[i]));exact++;}}rows.push({dir,exact,local,bytes:tr.bytes});}
console.log({checks,rows,limite:'espessura e piso locais; não certifica autocolisões'});
