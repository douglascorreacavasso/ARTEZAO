import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
globalThis.fetch=async u=>{try{return new Response(await fs.readFile(u),{status:200})}catch{return new Response('',{status:404})}};
const m=await import('../web/js/trajetoria-v61.mjs');
const ids=await m.listarMotores();
assert.equal(ids.length,14);
for(const id of ids){const t=await m.carregarTrajetoria(id);for(let i=0;i<20;i++)assert(m.checarPose(m.poseTrajetoria(t,i/19)),id);const a=m.poseTrajetoria(t,.37);m.poseTrajetoria(t,1);assert.deepEqual(m.poseTrajetoria(t,.37),a);}
console.log('14 motores; 280 poses verificadas. Não certifica colisão ou tecido real.');
