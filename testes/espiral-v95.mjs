import assert from 'node:assert/strict';
import {criarTecido,passo,guiar,alvoGuia} from '../web/js/tecido-rigido-v44.mjs';
function grid(m=5){let p=[],idx=[],n=m*m;for(let side=0;side<2;side++)for(let i=0;i<m;i++)for(let j=0;j<m;j++)p.push((i-(m-1)/2)*.1,.08+(side?-.018:.018),(j-(m-1)/2)*.1);for(let i=0;i<m-1;i++)for(let j=0;j<m-1;j++){let a=i*m+j,b=a+m;idx.push(a,a+1,b,a+1,b+1,b)}return {n,p,idx}}
let max=0,checks=0;for(const sign of [-1,1]){let T=criarTecido(grid(),{raioGarfo:.115});guiar(T,{kg:.12});T.semColisao=true;const original=T.fixo.slice();
for(let k=0;k<200;k++){passo(T,sign*.025,{iter:3,empurra:0,atrito:.5,amort:.5});for(let i=0;i<T.n;i++)if(original[i]){const x=T.P0[3*i],z=T.P0[3*i+2],a=T.angulo,ex=x*Math.cos(a)-z*Math.sin(a),ez=x*Math.sin(a)+z*Math.cos(a);max=Math.max(max,Math.hypot(T.P[3*i]-ex,T.P[3*i+2]-ez));assert.equal(T.fixo[i],original[i]);checks++}assert(T.P.every(Number.isFinite));}}
assert(max<1e-7);assert.equal(criarTecido(grid(4),{raioGarfo:.001}).fixo.reduce((a,b)=>a+b,0),1);
let mirrorMax=0,mirrorChecks=0;for(const tipo of ['espiral','estrela']){let P=criarTecido(grid()),N=criarTecido(grid());guiar(P,{tipo,redondo:0});guiar(N,{tipo,redondo:0});for(let k=1;k<=20;k++){P.angulo=k*.3;N.angulo=-P.angulo;for(let i=0;i<25;i++){let j=Math.floor(i/5)*5+4-i%5,a=alvoGuia(P,i).slice(),b=alvoGuia(N,j).slice();mirrorMax=Math.max(mirrorMax,Math.hypot(a[0]-b[0],a[1]-b[1],a[2]+b[2]));mirrorChecks++;}}}
assert(mirrorMax<1e-5);console.log({checks,max,mirrorChecks,mirrorMax,fallback:1,limite:'teste isolado de ancoragem e guia; não certifica colisões'});
