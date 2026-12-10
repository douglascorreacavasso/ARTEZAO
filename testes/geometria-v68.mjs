import assert from 'node:assert/strict';
import {receita,manual} from '../web/js/receitas.mjs';
import {validarReceita} from '../web/js/validacao-v17.mjs';
import {Estado} from '../web/js/motor.js';
import {malhaArgila,volumeArgila,ajustarArgila} from '../web/js/fisica-v30.mjs';
import {distanciaSegmentos} from '../web/js/fisica-v10.mjs';
const TAU=2*Math.PI,dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0);
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const volume=fs=>Math.abs(fs.reduce((v,f)=>v+f.pts.slice(2).reduce((s,p,i)=>s+dot(f.pts[0],cross(f.pts[i+1],p))/6,0),0));
let configs=0,links=0,beadSamples=0,wireSegments=0,webAnchors=0,minBead=Infinity,minWire=Infinity,volumeErrors=[];
for(const n of [3,8,24])for(const s of [.5,1,2])for(const tipo of ['Contas','Arame','Filtro dos sonhos','Wire wrapping','Cerâmica','Torno']){
 const custom=['Cerâmica','Torno'].includes(tipo)?{realismoV36:true}:null;
 const r=receita(tipo,n,undefined,s,null,12,null,custom),cfg=manual(r).config;
 assert.deepEqual(manual(receita(tipo,cfg.n,cfg.cores,cfg.escala,cfg.perfil,cfg.motorVersao,cfg.opcoes,cfg.custom)),manual(r));
 const val=validarReceita(r);assert(val.ok,JSON.stringify({tipo,erros:val.erros}));configs++;links+=val.ligacoes.length;
 const e=new Estado(r);e.irPara(r.passos.length);
 if(tipo==='Contas'){
  const p=e.fios.get('Linha').pontos,rf=r.modelo.raio_fio,toros=e.formas.filter(f=>f.tipo==='toro');
  for(let i=0;i<p.length-1;i++)for(let j=0;j<=8;j++){
   const q=p[i].map((v,k)=>v+(p[i+1][k]-v)*j/8);
   for(let k=0;k<n;k++){
    const f=toros[k],a=TAU*k/n,u=[-Math.sin(a),Math.cos(a),0],v=q.map((x,l)=>x-f.c[l]),h=dot(v,u),rad=Math.sqrt(Math.max(0,dot(v,v)-h*h));
    const clearance=Math.hypot(rad-f.R,h)-f.r-rf;assert(clearance>0,'linha atravessa conta');minBead=Math.min(minBead,clearance/s);beadSamples++;
   }
  }
 }
 if(tipo==='Wire wrapping'){
  const verify=(r)=>{const en=new Estado(r);en.irPara(r.passos.length);const p=en.fios.get('Arame').pontos;
   for(let i=0;i<p.length-1;i++){const clearance=distanciaSegmentos(p[i],p[i+1],[0,0,0],[0,0,0]).d-2.06*s;assert(clearance>0,'arame atravessa pedra');minWire=Math.min(minWire,clearance/s);wireSegments++;}
  };
  verify(r);verify(receita(tipo,n,r.cores,s,null,68,null,{ajustesV31:Array.from({length:n},(_,i)=>i%2?1.2:.8)}));
 }
 if(tipo==='Filtro dos sonhos'){
  const check=r=>{const v=r.modelo.voltas;for(let i=1;i<v.length;i++){assert.deepEqual(v[i].ancoras,v[i-1].meios);webAnchors+=n;}};
  check(r);check(receita(tipo,n,r.cores,s,null,68,null,{ajustesV31:[.8,1.2,.8,1.2,1]}));
  assert(Math.hypot(...r.modelo.voltas.at(-1).meios[0])<1.1*s);
 }
 if(['Cerâmica','Torno'].includes(tipo)){
  assert.equal(e.formas.length,(n+2)*64);const old=receita(tipo,n,r.cores,s,r.perfil,8,null,custom),eo=new Estado(old);eo.irPara(old.passos.length);assert.equal(eo.formas.length,(n+2)*32);
  const p=r.perfil,t=.1*s,v=volumeArgila(p,s,t),a=ajustarArgila(p,s,v.argila);assert(a.ok);assert(a.erro<1e-10);
  const er32=Math.abs(volume(malhaArgila(p,s,t,r.cores,32))/v.argila-1),er64=Math.abs(volume(malhaArgila(p,s,t,r.cores,64))/v.argila-1);
  assert(er64<er32*.26&&er64<.002);volumeErrors.push(er64);
 }
}
console.log(JSON.stringify({configs,links,beadSamples,wireSegments,webAnchors,minBead,minWire,maxVolumeError:Math.max(...volumeErrors),scope:'folga amostral contas, distância de segmentos à pedra, ancoragem e volume poligonal; sem certificação física'}));
