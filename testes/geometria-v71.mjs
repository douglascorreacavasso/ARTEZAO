import assert from 'node:assert/strict';
import {simularReceita,prepararFios,certificarConjunto} from '../web/js/fisica-v32.mjs';
let sims=0,frames=0,fixedChecks=0,accepted=0,maxError=0,minComp=Infinity,maxComp=0;
const build=(n,eixo,gap=.8,raio=.035)=>{
 const along=(eixo+1)%3,other=(eixo+2)%3;
 return [0,1].map(k=>({id:'f'+k,raio,pontos:Array.from({length:n},(_,i)=>{
  const t=i/(n-1),p=[0,0,0];p[along]=8*t;p[eixo]=(k-.5)*gap;p[other]=.2*Math.sin(Math.PI*t);return p;
 })}));
};
for(const n of [17,33,65])for(const eixo of [0,1,2])for(const amplitude of [.02,.08])for(const modo of ['compactar','compactar-soltar']){
 const fios=build(n,eixo),snapshot=JSON.stringify(fios),regiao={centro:.5,meiaLargura:.3};
 const r=simularReceita(fios,{modo,eixo,regiao,amplitude,quadros:8,iteracoes:24});
 assert(r.completo,r.status);assert.equal(JSON.stringify(fios),snapshot);
 assert(r.compactacaoMax>.015);assert(r.erroMax<=.05);assert.equal(r.frames.at(-1).t,1);
 if(modo==='compactar')assert(r.compactacaoFinal>.015);else assert(Math.abs(r.compactacaoFinal)<.03);
 sims++;accepted+=r.aceitos;minComp=Math.min(minComp,r.compactacaoMax);maxComp=Math.max(maxComp,r.compactacaoMax);maxError=Math.max(maxError,r.erroMax);
 const fs=prepararFios(fios);
 for(let j=0;j<r.frames.length;j++){
  const f=r.frames[j];frames++;
  for(let k=0;k<f.eixos.length;k++)for(const i of r.fixos[k]){assert.deepEqual(f.eixos[k][i],r.frames[0].eixos[k][i]);fixedChecks++;}
  if(j)assert(certificarConjunto(fs,r.frames[j-1].eixos,f.eixos).ok);
  assert(f.raios.every((p,k)=>p.every(v=>v>=fs[k].nucleo&&v<=fs[k].raio)));
 }
}
const crowded=build(33,2,.14,.05),r=simularReceita(crowded,{modo:'compactar',eixo:2,regiao:{centro:.5,meiaLargura:.3},amplitude:.3,quadros:8,iteracoes:24});
assert(r.rejeitados>0);assert(!r.completo);assert(r.frames.length>1);assert(r.frames.at(-1).t<1);
const fs=prepararFios(crowded);for(let j=1;j<r.frames.length;j++)assert(certificarConjunto(fs,r.frames[j-1].eixos,r.frames[j].eixos).ok);
assert.throws(()=>simularReceita([],{modo:'invalido'}));assert.throws(()=>simularReceita([],{eixo:3}));
console.log(JSON.stringify({sims,frames,fixedChecks,accepted,minComp,maxComp,maxError,overloadRejected:r.rejeitados,overloadLast:r.frames.at(-1).t,scope:'fios sintéticos; aproximação ao plano e folga capsular; não mede força física'}));
