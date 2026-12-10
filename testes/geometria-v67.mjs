import assert from 'node:assert/strict';
import {receita,manual} from '../web/js/receitas.mjs';
import {validarReceita} from '../web/js/validacao-v17.mjs';
const dist=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i]));
const length=p=>p.slice(1).reduce((a,v,i)=>a+dist(v,p[i]),0);
const close=(a,b,eps=1e-6)=>assert(Math.abs(a-b)<eps,`${a} != ${b}`);
let configs=0,turns=0,returns=0,closures=0,crossings=0,halves=0;
for(const n of [3,8,12,24])for(const s of [.5,1,2]){
 for(const tipo of ['Tricô','Crochê','Amigurumi','Tecelagem','Tranças','Macramê']){
  const custom=tipo==='Crochê'?{carreiras:['B','H','A','B'].map(c=>c.repeat(n))}:null;
  const r=receita(tipo,n,undefined,s,null,12,null,custom);
  const cfg=manual(r).config;
  const copy=receita(tipo,cfg.n,cfg.cores,cfg.escala,cfg.perfil,cfg.motorVersao,cfg.opcoes,cfg.custom);
  assert.deepEqual(manual(copy),manual(r),tipo+' round trip');
  let tail=new Map(r.fios.map(f=>[f.id,f.pontos.at(-1)]));
  for(const p of r.passos){
   const a=p.acoes||[],meta=p.topologia;
   let total=0;
   for(const g of a.filter(g=>g.tipo==='corda')){
    assert(dist(tail.get(g.alvo),g.guia[0])<1e-6,tipo+' descontinuidade');
    total+=length(g.guia);tail.set(g.alvo,g.guia.at(-1));
   }
   if(a.length&&a.every(g=>g.tipo==='corda'))close(total,p.consumo);
   if(tipo==='Crochê'&&meta?.virada){
    const g=a[0].guia,x=(meta.carreira%2?1:-1)*(n-1)*.36*s;
    assert(g.every(v=>Math.abs(v[0]-x)<=.161*s), 'virada fora da borda');
    turns++;
   }
   if(tipo==='Tecelagem'&&meta?.tipo==='trama'){
    const g=a[0].guia,w=(n-1)*.72*s/2;
    const row=p.fileira-1,side=row%2?1:-1;
    if(row>0){assert(g.length>=n+18);assert(g.slice(0,17).every(v=>side*v[0]>=(w+.5*s)-1e-8));returns++;}
    for(const c of meta.cruzamentos){const i=Number(c.urdume.slice(1)),x=-w+i*.72*s;const point=g.find(v=>Math.abs(v[0]-x)<1e-6);assert(point&&Math.sign(point[2])===(c.sobre?1:-1));close(Math.abs(point[2]),.26*s);}
   }
   if(tipo==='Amigurumi'&&meta?.tipo==='fechar'){
    const g=a[0].guia,radii=g.map(v=>Math.hypot(v[0],v[2]));assert(radii.every((v,i)=>!i||v<=radii[i-1]+1e-6));close(radii.at(-1),0);closures++;
   }
   if(tipo==='Tranças'&&meta?.tipo==='cruzamento'){
    const above=a.find(g=>g.alvo===meta.sobre),below=a.find(g=>g.alvo===meta.sob);
    assert(above.guia[10][2]>0&&below.guia[10][2]<0);crossings++;
   }
   if(tipo==='Macramê'&&meta?.tipo==='meio-no'){
    assert.equal(meta.espelho,halves%2===1);halves++;
   }
  }
  if(['Tricô','Crochê','Amigurumi','Tecelagem'].includes(tipo)){
   assert.equal(cfg.motorVersao,67);
   const old=receita(tipo,n,undefined,s,null,tipo==='Tecelagem'?9:11,null,custom);
   assert.notEqual(manual(old).config.motorVersao,67);
  }
  const v=validarReceita(r);assert(v.ok,JSON.stringify({tipo,erros:v.erros}));configs++;
 }
}
console.log(JSON.stringify({configs,turns,returns,closures,crossings,halves,escopo:'trajetória, consumo, cruzamentos declarados e reconstrução; não certifica contato físico'}));
