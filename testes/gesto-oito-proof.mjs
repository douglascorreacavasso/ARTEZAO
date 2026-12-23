import assert from 'node:assert/strict';
import fs from 'node:fs';
import {pathToFileURL} from 'node:url';
import {medirOito,aplicarOito} from '../web/js/gesto-oito.mjs';
const path=process.argv[2],out=process.argv[3];
const native=await import(pathToFileURL(path+'/web/js/enrolar-v39.mjs'));
const shirt=JSON.parse(fs.readFileSync(path+'/web/imagens/roupas/garments.json')).items[0],src=native.malhaDensa(shirt,1,1);
const points=Array.from({length:121},(_,i)=>{const a=i/120*Math.PI*2;return [Math.sin(a),Math.sin(a)*Math.cos(a)*.8]});
const circle=Array.from({length:121},(_,i)=>[Math.cos(i/120*Math.PI*2),Math.sin(i/120*Math.PI*2)]);
const line=points.map(([x])=>[x,0]);assert(medirOito(points).accepted);assert(medirOito(points.slice().reverse()).accepted);assert(!medirOito(circle).accepted);assert(!medirOito(line).accepted);assert(!medirOito(points.slice(0,60)).accepted);let fold=0;for(let i=0;i<4;i++)fold=aplicarOito(fold,points).fold;assert.equal(fold,1);assert.equal(aplicarOito(fold,points,'unfold').fold,.75);
const poses=[0,.25,.5,.75,1].map(f=>{const p=native.enrolarEspiralV43(src,[0,0],f,1);assert(p.every(Number.isFinite));const a=native.auditarTriangulos(src,p,{maxPares:250000});return {fold:f,vertices:p.length/3,audit:a,p}});
const result={gesture:{valid:medirOito(points),circle:medirOito(circle),line:medirOito(line),final:fold},poses:poses.map(({p,...rest})=>rest),limitation:'Pose V43 procedural; no proof of cloth physical safety or exact visual match.'};
fs.writeFileSync(out+'/artezao-proof.json',JSON.stringify(result,null,2));
const svg=['<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="290"><rect width="1200" height="290" fill="#142235"/>'];
for(let j=0;j<poses.length;j++){let {p,fold}=poses[j];let scale=80,offs=120+j*240;svg.push('<rect x="'+(j*240+10)+'" y="10" width="220" height="230" rx="12" fill="#f0b53b"/>');let faces=[];for(let i=0;i<src.idx.length;i+=3){let ids=src.idx.slice(i,i+3),vs=ids.map(k=>p.slice(k*3,k*3+3));if(vs.some(v=>v.length!==3))continue;faces.push({vs,y:vs.reduce((a,v)=>a+v[1],0)/3})}faces.sort((a,b)=>a.y-b.y);for(const {vs,y} of faces){const q=vs.map(v=>(offs+v[0]*scale)+','+(125+v[2]*scale-v[1]*24)).join(' '),g=Math.min(255,Math.max(125,Math.round(215+y*100)));svg.push('<polygon points="'+q+'" fill="rgb('+g+','+g+','+Math.min(255,g+7)+')" stroke="#b3b5bd" stroke-width=".15"/>')}svg.push('<text x="'+offs+'" y="268" fill="white" text-anchor="middle">Dobrar '+Math.round(fold*100)+'%</text>')}
svg.push('</svg>');fs.writeFileSync(out+'/artezao-proof.svg',svg.join(''));console.log(JSON.stringify(result));

