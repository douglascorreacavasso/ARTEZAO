import assert from 'node:assert/strict';
import {receita,manual} from '../web/js/receitas.mjs';
import {Estado} from '../web/js/motor.js';
import {validarReceita} from '../web/js/validacao-v17.mjs';
import {distanciaSegmentos} from '../web/js/fisica-v10.mjs';
const d=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i]));
let configs=0,pinChecks=0,minPin=Infinity,holes=0,tiles=0,stitches=0;
for(const n of [3,8,24])for(const s of [.5,1,2])for(const tipo of ['Costura','Bordado','Mosaico','String art']){
 const opt=tipo==='Costura'?{ponto:'retorno',sobreposicao:.8}:null;
 const r=receita(tipo,n,undefined,s,null,12,opt),cfg=manual(r).config;
 assert.equal(cfg.motorVersao,69);
 assert.deepEqual(manual(receita(tipo,cfg.n,cfg.cores,cfg.escala,cfg.perfil,cfg.motorVersao,cfg.opcoes,cfg.custom)),manual(r));
 const v=validarReceita(r);assert(v.ok,JSON.stringify({tipo,erros:v.erros}));configs++;
 const e=new Estado(r);e.irPara(r.passos.length);
 if(tipo==='String art'){
  for(const p of r.passos)for(const g of p.acoes)for(let i=1;i<g.guia.length;i++)for(const c of r.modelo.pontos){
   const gap=distanciaSegmentos(g.guia[i-1],g.guia[i],[c[0],c[1],-.12*s],[c[0],c[1],.45*s]).d-.11*s;
   assert(gap>0,'fio penetra pino');minPin=Math.min(minPin,gap/s);pinChecks++;
  }
  const old=receita(tipo,n,r.cores,s,null,15,null,r.custom);assert.equal(manual(old).config.motorVersao,15);
 }
 if(tipo==='Costura'){
  assert.equal(r.modelo.perfuracoes_unicas.length,n+1);
  for(const p of r.passos.filter(p=>p.topologia?.tipo==='costura')){
   const g=p.acoes[0].guia;assert(g[1][0]<g[0][0]&&g[3][0]>g[2][0]);assert.equal(g[1][0],g[2][0]);assert.equal(g[3][0],g[4][0]);holes+=2;
  }
  const custom=receita(tipo,n,r.cores,s,null,69,{ponto:'alinhavo',sobreposicao:.8,rota:[[-3,0],[-1,.1],[1,-.1],[3,0]]});
  assert.equal(custom.modelo.perfuracoes_unicas.length,4);
 }
 if(tipo==='Bordado'){
  assert.equal(r.modelo.tipo,'bordado-livre');
  for(const p of r.passos){const g=p.acoes[0].guia;assert(g[1][2]*g[2][2]>0&&g[2][2]*g[3][2]<0);assert(d(g[2].slice(0,2),g[3].slice(0,2))===0);stitches++;}
 }
 if(tipo==='Mosaico'){
  assert.equal(e.formas.length,n*n+1);
  for(let i=0;i<r.passos.length;i++){
   const p=r.passos[i],g=p.acoes[0].guia;assert.deepEqual(g[0].slice(0,2),g[1].slice(0,2));assert(g[0][2]>g[1][2]);
   const f=e.formas[i+1];assert(Math.abs(f.c[2]-f.s[2]/2)<1e-9);assert(Math.abs(r.modelo.passo-f.s[0]-r.modelo.junta)<1e-9);tiles++;
  }
 }
}
console.log(JSON.stringify({configs,pinChecks,minPin,holes,tiles,stitches,scope:'geometria discreta, continuidade e restauração; sem certificação de fabricação física'}));
