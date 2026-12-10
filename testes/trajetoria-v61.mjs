import fs from 'node:fs/promises';import assert from 'node:assert/strict';
globalThis.fetch=async u=>{try{const b=await fs.readFile(u);return new Response(b,{status:200})}catch{return new Response('',{status:404})}};
const {MOTORES_V61,carregarTrajetoria,poseTrajetoria,checarPose}=await import('../web/js/trajetoria-v61.mjs');
for(const id of MOTORES_V61){const m=await carregarTrajetoria(id);for(let i=0;i<20;i++){const p=poseTrajetoria(m,i/19);assert.equal(p.length,50640*3);assert(p.every(Number.isFinite));}let a=poseTrajetoria(m,.37);poseTrajetoria(m,1);assert.deepEqual(poseTrajetoria(m,.37),a);console.log(id,'20 poses e retorno determinístico OK');}
