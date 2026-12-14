import {criarSetoresTinta} from '../web/js/enrolar-v39.mjs';
function referencia(pos,uv,center,ties,x,z){const N=pos.length/3,cx=center[0],cz=center[1],ang=(a,b)=>Math.atan2(b,a);
 let lin=ties.map(t=>((ang(t.b[0]-t.a[0],t.b[1]-t.a[1])%Math.PI)+Math.PI)%Math.PI);if(!lin.length)lin=[0,Math.PI/3,2*Math.PI/3];
 const bordas=[...lin,...lin.map(a=>a+Math.PI)].sort((a,b)=>a-b),fat=a=>{a=((a%(2*Math.PI))+2*Math.PI)%(2*Math.PI);let k=0;while(k<bordas.length&&bordas[k]<=a)k++;return k%bordas.length};
 const fd=fat(ang(x-cx,z-cz)),rd=Math.hypot(x-cx,z-cz),res=[];
 for(let j=0;j<N;j++){const px=pos[3*j]-cx,pz=pos[3*j+2]-cz;if(fat(ang(px,pz))!==fd)continue;const dr=Math.abs(Math.hypot(px,pz)-rd);if(dr>.16)continue;res.push({u:uv[2*j],v:uv[2*j+1],forca:Math.max(.25,1-dr/.16)})}
 return res}
const n=20000,p=new Float32Array(n*3),uv=new Float32Array(n*2);let seed=793;function rnd(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}for(let i=0;i<n;i++){p[i*3]=rnd()*2-1;p[i*3+1]=rnd();p[i*3+2]=rnd()*2-1;uv[i*2]=rnd();uv[i*2+1]=rnd()}let checks=0,visitas=0;for(const center of [[0,0],[.1,-.2]])for(const ties of [[],[{a:[-1,0],b:[1,0]},{a:[0,-1],b:[0,1]}],[{a:[-1,-1],b:[1,1]},{a:[-1,1],b:[1,-1]},{a:[0,-1],b:[0,1]}]]){const g=criarSetoresTinta(p,uv,center,ties);for(let i=0;i<100;i++){const x=rnd()*2-1,z=rnd()*2-1;if(JSON.stringify(g.buscar(x,z))!==JSON.stringify(referencia(p,uv,center,ties,x,z)))throw Error('divergência setores');checks++;visitas+=g.quantidade(x,z)}}console.log(JSON.stringify({checks,visitas,bruto:checks*n}));
