import assert from 'node:assert/strict';
import * as A from './creative-mosaico-r24.mjs';
import * as B from './creative-mosaico-r19.mjs';
const p={tipo:'Mosaico',cores:['#000000','#ffaa00','#11aaff'],grade:Array.from({length:8},(_,y)=>Array.from({length:6},(_,x)=>(x*2+y)%3))},original=JSON.stringify(p);
const storage={data:new Map(),getItem(k){return this.data.get(k)},setItem(k,v){this.data.set(k,v)}};
const r=await A.criarMosaicos(p,{decorative:true,storage}),old=await B.criarMosaicos(p,{decorative:true});
assert.equal(r.engine,'CAIN R24');assert.equal(r.status,'proposals');assert.equal(r.baseline.length,6);assert.equal(r.creative_budget,6);assert.equal(r.planning.length,3);assert(r.planning.every(x=>x.verified===2));assert.equal(r.proposals.length,3);assert.equal(JSON.stringify(p),original);
for(const q of r.proposals){assert(q.checks.every(Boolean));assert.equal(q.steps,48);}
assert.equal((await A.criarMosaicos(p)).status,'abstain');
assert.equal((await A.criarMosaicos({...p,tipo:'Contas'},{decorative:true})).status,'abstain');
const r0=r.proposals[0],r1=r.proposals[1];assert.equal(await A.registrarMosaico(r,p,r0.candidate,false,storage),null);
assert(await A.registrarMosaico(r,p,r1.candidate,true,storage));assert.equal(storage.data.size,1);
await assert.rejects(()=>A.registrarMosaico(r,p,r1.candidate,true,storage));
const p2={...p,grade:structuredClone(p.grade)};p2.grade[0][0]=1;await assert.rejects(()=>A.registrarMosaico(r,p2,r.proposals[2].candidate,true,storage));
const result={status:'PASS',originalUnchanged:JSON.stringify(p)===original,oldNovel:old.proposals.map(q=>[q.family,q.novel]),r24Novel:r.proposals.map(q=>[q.family,q.novel]),sameRenderedBudget:6,planning:r.planning,feedbackScopes:storage.data.size,training:false};
console.log(JSON.stringify(result));
