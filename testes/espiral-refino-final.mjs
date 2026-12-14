import fs from 'node:fs';
import assert from 'node:assert/strict';
import {malhaDensa,auditarTriangulos} from '../web/js/enrolar-v39.mjs';
import {criarTecido,passo,guiar,medir,malhaSolida} from '../web/js/tecido-rigido-v44.mjs';
const shirt=JSON.parse(fs.readFileSync(new URL('../web/imagens/roupas/garments.json',import.meta.url))).items[0],src=malhaDensa(shirt,1,1),out=[];
for(const sign of [-1,1]){const T=criarTecido(src,{espessura:.06,raioGarfo:.05,ruido:0});T.rigidezDobra=.1;T.arrasto=0;guiar(T,{K:8,curva:.9,voltasTot:2.2,final:.5,fecha:.9,deita:.35,alcance:.25,ritmo:.6,redondo:.7,kg:.55,ky:.25,rampa:2,refinoFinal:8});
let floor=Infinity,ok=0;
for(let i=1;i<=24;i++){passo(T,sign*.025,{iter:24,empurra:0,atrito:.5,amort:.5});assert(T.P.every(Number.isFinite));for(let j=1;j<T.P.length;j+=3)floor=Math.min(floor,T.P[j]);assert(floor>=.03-1e-7);if([1,4,8,16,24].includes(i))ok+=+(auditarTriangulos(src,malhaSolida(T),{maxPares:250000}).status==='livre');}
const m=medir(T);assert(m.estiramentoPonderado<.01);assert(m.estiramentoMax<(sign>0?.983:.655));assert(ok>=(sign>0?2:1));out.push({sign,floor,ok,mean:m.estiramentoPonderado,max:m.estiramentoMax,compact:m.compacto});}
console.log(JSON.stringify({out,limite:'24 passos, ainda há colisões'},null,2));
