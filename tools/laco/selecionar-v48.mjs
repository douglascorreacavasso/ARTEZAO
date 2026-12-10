// Escolhe, entre as melhores combinações da varredura V48, as MAIS DIFERENTES entre si (para o douglas avaliar).
// Uso: node tools/laco/selecionar-v48.mjs [--quantas 12] [--topo 0.15] [--fotos]  (com --fotos re-simula e grava BMP + VARREDURA.html)
import fs from 'node:fs';import path from 'node:path';import {fileURLToPath} from 'node:url';
const AQUI=path.dirname(fileURLToPath(import.meta.url)),DIR=path.join(AQUI,'varredura');
const arg=k=>{const i=process.argv.indexOf('--'+k);return i>0?process.argv[i+1]:null};
const Q=+(arg('quantas')||12),TOPO=+(arg('topo')||.15);
const todos=[];for(const f of fs.readdirSync(DIR).filter(f=>/^parte-\d+\.jsonl$/.test(f)))for(const l of fs.readFileSync(path.join(DIR,f),'utf8').split('\n'))if(l)try{todos.push(JSON.parse(l))}catch{}
todos.sort((a,b)=>a.nota-b.nota);const bons=todos.slice(0,Math.max(Q*3,Math.round(todos.length*TOPO)));
const {ESPACO_V48}=await import('./laco-v48.mjs').catch(()=>({ESPACO_V48:null}));
const vet=r=>[...r.desc,...Object.entries(r.o).map(([k,v])=>ESPACO_V48?3*(v-ESPACO_V48[k][0])/(ESPACO_V48[k][1]-ESPACO_V48[k][0]):0)];
const dist=(a,b)=>{let s=0;for(let i=0;i<a.length;i++)s+=(a[i]-b[i])**2;return Math.sqrt(s)};
const V=bons.map(vet),esc=[0];const dmin=V.map(v=>dist(v,V[0]));
while(esc.length<Math.min(Q,bons.length)){let k=0;for(let i=1;i<V.length;i++)if(dmin[i]>dmin[k])k=i;esc.push(k);V.forEach((v,i)=>dmin[i]=Math.min(dmin[i],dist(v,V[k])))}
const sel=esc.map((k,j)=>({letra:String.fromCharCode(65+j),...bons[k],posicao:todos.indexOf(bons[k])+1}));
fs.writeFileSync(path.join(DIR,'selecao.json'),JSON.stringify({total:todos.length,melhor:todos[0]?.nota,sel},null,1));
console.log(`${todos.length} simulações lidas; melhor nota ${todos[0]?.nota}. Escolhidas ${sel.length} diferentes:`);
for(const s of sel)console.log(`${s.letra}: nota ${s.nota} (lugar ${s.posicao}) estica ${(s.estica*100).toFixed(1)}% · K ${s.o.K} banda ${s.o.banda} pregas ${s.o.dens} solto ${s.o.bolha} giro ${s.o.voltasTot}`);
if(process.argv.includes('--fotos')){const m=await import('./laco-v48.mjs');const G=128;let html=`<!doctype html><meta charset=utf-8><title>Varredura V48</title><body style="background:#222;color:#eee;font:15px sans-serif"><h2>Varredura V48 — ${todos.length} simulações · as ${sel.length} mais diferentes entre as melhores</h2><div>${[0,1,2,3,4,5,6].map(i=>`<img src="../../lab/ref_jogo/q${i}.png" height=150>`).join('')}</div>`;
 for(const s of sel){const r=m.simular(s.o),W=G*7,row=(W*3+3)&~3,buf=Buffer.alloc(54+row*G);buf.write('BM');buf.writeUInt32LE(54+row*G,2);buf.writeUInt32LE(54,10);buf.writeUInt32LE(40,14);buf.writeInt32LE(W,18);buf.writeInt32LE(-G,22);buf.writeUInt16LE(1,26);buf.writeUInt16LE(24,28);
  r.fotos.forEach((f,k)=>{for(let i=0;i<G*G;i++){const x=i%G,y=Math.floor(i/G),o=54+y*row+(k*G+x)*3;if(f.H[i]>=0){const v=Math.round(f.Y[i]*255);buf[o]=buf[o+1]=buf[o+2]=v}else{buf[o]=26;buf[o+1]=194;buf[o+2]=255}}});
  fs.writeFileSync(path.join(DIR,`opcao_${s.letra}.bmp`),buf);html+=`<h3>Opção ${s.letra} — nota ${s.nota} (lugar ${s.posicao}), estica ${(s.estica*100).toFixed(1)}%</h3><img src="varredura/opcao_${s.letra}.bmp" width=1400 style="image-rendering:pixelated"><pre>${JSON.stringify(s.o)}</pre>`}
 fs.writeFileSync(path.join(AQUI,'VARREDURA.html'),html);console.log('Fotos em tools/laco/VARREDURA.html')}
