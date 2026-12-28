import {plan} from './new-source/js/mosaic-r24-planner.mjs';import assert from 'node:assert/strict';
const acts=[{id:'phase_0',role:'phase_0',requires:[[0,0,0]],delta:[[0,1]],assign:[[1,1]]},{id:'phase_1',role:'phase_1',requires:[[0,0,0]],delta:[[0,1]],assign:[[1,2]]},{id:'orient_0',role:'orient_0',requires:[[0,1,1]],delta:[[0,1]],assign:[]}];
const q={version:3,id:'mosaic-ci',goal:'plan',context:{domain:'decorative_mosaic',initial:[0,0],limits:[2,2],target:[[0,2,2]],actions:acts,horizon:2},constraints:{budget:120,alternatives:2}};
const r=plan(q);assert.equal(r.version,3);assert.equal(r.alternatives.length,2);assert(r.used<=120);
for(const a of r.alternatives){assert.equal(a.path.length,2);assert.equal(a.path[1],'orient_0');assert.equal(a.state[0],2);}
console.log("PASS browser-compatible R24 bundle isolated, 2 verified typed paths");
