import assert from 'node:assert/strict';
import {interpolarPoseEspiral} from '../web/js/tecido-rigido-v44.mjs';
let samples=0;
for(const ang of [0,Math.PI/2,Math.PI-1e-8,Math.PI]){
 const P=new Float32Array([0,1.05,0,0,.95,0]),Q=new Float32Array([.05*Math.sin(ang),1+.05*Math.cos(ang),0,-.05*Math.sin(ang),1-.05*Math.cos(ang),0]);
 let last=null,max=0,min=Infinity;
 for(let k=0;k<=100;k++){const p=interpolarPoseEspiral(P,Q,k/100,.1),v=[p[0]-p[3],p[1]-p[4],p[2]-p[5]],L=Math.hypot(...v);min=Math.min(min,L);const w=v.map(x=>x/L);if(last)max=Math.max(max,Math.acos(Math.max(-1,Math.min(1,w.reduce((s,x,i)=>s+x*last[i],0)))));last=w;samples++;}
 assert(max<.032);assert(min>.0999999);
 assert.deepEqual(interpolarPoseEspiral(P,Q,0,.1),P);assert.deepEqual(interpolarPoseEspiral(P,Q,1,.1),Q);
}
console.log({samples,limite:'orientação local da espessura, não certifica colisões'});
