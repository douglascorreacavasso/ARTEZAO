import assert from 'node:assert/strict';
import {Estado,Motor} from '../web/js/motor.js';
import {simularReceita,pesoInducao,certificarConjunto,prepararFios} from '../web/js/fisica-v32.mjs';
let prepares=0;
const receita={fios:[],formas:[],objetos:[],passos:[
 {antes:e=>{prepares++;e.addFio({id:'f',pontos:[[0,0,0]],raio:.05});},acoes:[{tipo:'corda',alvo:'f',guia:[[0,0,0],[1,0,0]]}]},
 {antes:e=>{prepares++;e.addForma({id:'base',tipo:'caixa',c:[0,0,0],s:[1,1,1]});},acoes:[]}
]};
const e=new Estado(receita);
assert(e.prepararPasso());assert(!e.prepararPasso());e.aplicarPasso(0);assert.equal(prepares,1);
assert(e.prepararPasso());assert(!e.prepararPasso());e.aplicarPasso(1);assert.equal(e.formas.length,1);assert.equal(prepares,2);
const fake={est:new Estado(receita),controls:{},_sync(){},_guia(){},g:{}};
Motor.prototype.irPara.call(fake,1);assert.equal(fake.est.formas.length,1);assert.deepEqual(fake.est.fio('f').pontos,[[0,0,0],[1,0,0]]);
assert(!fake.est.prepararPasso());fake.est.aplicarPasso(1);assert.equal(fake.est.formas.length,1);
let simulations=0,frames=0,fixedChecks=0,maxError=0,moved=0;
for(const n of [17,33,65])for(const centro of [.25,.5,.75])for(const meiaLargura of [.15,.3])for(const amplitude of [.02,.06]){
 const fios=[{id:'a',raio:.035,pontos:Array.from({length:n},(_,i)=>[i*8/(n-1),.2*Math.sin(i*Math.PI/(n-1)),0])},{id:'b',raio:.035,pontos:Array.from({length:n},(_,i)=>[i*8/(n-1),.2*Math.sin(i*Math.PI/(n-1)),1])}];
 const regiao={centro,meiaLargura},r=simularReceita(fios,{regiao,amplitude,quadros:8,iteracoes:24});
 assert(r.completo,r.status);assert(r.erroMax<=.05);assert.equal(r.frames.at(-1).t,1);assert(r.aceitos>=8);maxError=Math.max(maxError,r.erroMax);simulations++;
 for(const f of r.frames){frames++;for(let k=0;k<f.eixos.length;k++)for(const i of r.fixos[k]){assert.deepEqual(f.eixos[k][i],r.frames[0].eixos[k][i]);fixedChecks++;}}
 const peak=r.frames.find(f=>f.t===.5);
 if(peak.eixos.some((p,k)=>p.some((v,i)=>Math.abs(v[1]-fios[k].pontos[i][1])>1e-6)))moved++;
 const fs=prepararFios(fios);
 for(let i=1;i<r.frames.length;i++)assert(certificarConjunto(fs,r.frames[i-1].eixos,r.frames[i].eixos).ok);
}
assert.equal(moved,simulations);
assert.equal(pesoInducao(.1,{centro:.5,meiaLargura:.2}),0);
assert.equal(pesoInducao(.5,{centro:.5,meiaLargura:.2}),1);
assert.throws(()=>simularReceita([],{regiao:{centro:2,meiaLargura:.2}}));
const collision=prepararFios([{id:'a',raio:.1,pontos:[[-1,0,0],[1,0,0]]},{id:'b',raio:.1,pontos:[[0,-1,1],[0,1,1]]}]);
const A=collision.map(f=>f.pontos),B=structuredClone(A);B[1].forEach(p=>p[2]=-1);
assert(!certificarConjunto(collision,A,B).ok,'cruzamento no meio do movimento deve ser recusado');
console.log(JSON.stringify({simulations,frames,fixedChecks,maxError,moved,prepares,scope:'fios sintéticos, núcleo capsular e preparação de etapa; não certifica tecido/objeto ou interface visual'}));
