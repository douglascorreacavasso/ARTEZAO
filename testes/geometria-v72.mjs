import assert from 'node:assert/strict';
import {certificarRigidosV72,distanciaRigidoV72,extrairRigidosV72,prepararFios,simularReceita} from '../web/js/fisica-v32.mjs';
import {receita} from '../web/js/receitas.mjs';
import {Estado} from '../web/js/motor.js';
const obs=[{id:'pedra',tipo:'esfera',c:[0,0,0],r:.5},{id:'pino',tipo:'cilindro',a:[0,0,-.5],b:[0,0,.5],r:.3},{id:'base',tipo:'caixa',c:[0,0,0],s:[.7,.8,.9],rot:[.3,.5,.7]},{id:'conta',tipo:'toro',c:[0,0,0],R:.5,r:.12,rot:[0,0,0]}];
let checks=0,evals=0,blocked=0,clear=0;
const check=(A,B,o,ok,limit=200000)=>{
 const f=prepararFios([{id:'fio',raio:.04,pontos:A}]);const r=certificarRigidosV72(f,[A],[B],[o],{limite:limit});
 assert.equal(r.ok,ok,JSON.stringify({o,r}));checks++;evals+=r.avaliacoes;ok?clear++:blocked++;return r;
};
for(const o of obs)for(const y of [-.1,0,.1]){
 check([[-2,y,1.5],[2,y,1.5]],[[-2,y,-1.5],[2,y,-1.5]],o,false);
 check([[-2,y,1.5],[2,y,1.5]],[[-2,y,1.8],[2,y,1.8]],o,true);
}
check([[0,0,-1],[0,0,1]],[[0,0,-1],[0,0,1]],obs[3],true);
assert(distanciaRigidoV72([0,0,0],obs[3])>0);
assert(distanciaRigidoV72([0,0,1],obs[1])>.49);
assert(distanciaRigidoV72([0,0,0],obs[2])<0);
const trunc=check([[-2,0,.51],[2,0,.51]],[[-2,0,.51],[2,0,.51]],obs[0],false,1);assert(trunc.truncado||trunc.conflitos);
const input=[{id:'fio',raio:.04,pontos:Array.from({length:33},(_,i)=>[-2+i/8,.65,0])}];
const r=simularReceita(input,{amplitude:.4,quadros:8,iteracoes:24,obstaculos:[obs[0]]});assert(!r.completo&&r.rigidos.recusas>0);assert(r.frames.length>1);
const f=prepararFios(input);for(let i=1;i<r.frames.length;i++)assert(certificarRigidosV72(f,r.frames[i-1].eixos,r.frames[i].eixos,[obs[0]]).ok);
let scenes=0,objects=0,sceneEvaluations=0;
for(const tipo of ['Wire wrapping','String art','Contas'])for(const n of [3,8,24]){
 const rec=receita(tipo,n);const e=new Estado(rec);e.irPara(rec.passos.length);const {obstaculos,ignorados}=extrairRigidosV72(e);
 const fs=prepararFios([...e.fios.values()].filter(f=>f.pontos.length>1).map(f=>({id:f.def.id,raio:f.raio,pontos:f.pontos})));
 const A=fs.map(f=>f.pontos);const q=certificarRigidosV72(fs,A,A,obstaculos);
 assert(q.ok,JSON.stringify({tipo,n,q}));scenes++;objects+=obstaculos.length;sceneEvaluations+=q.avaliacoes;
}
const ext=extrairRigidosV72({formas:[{tipo:'poligono',mat:'tecido'},{tipo:'esfera',r:1,c:[0,0,0],escala:[1,2,1]}],objetos:new Map()});assert.equal(ext.ignorados.length,2);
console.log(JSON.stringify({checks,evals,blocked,clear,scenes,objects,sceneEvaluations,simulationRefusals:r.rigidos.recusas,scope:'primitivas analíticas estáticas e cápsulas; sem contato intencional ou ferramentas móveis'}));
