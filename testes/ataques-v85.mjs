import assert from 'node:assert/strict';
import {writeFileSync,renameSync} from 'node:fs';
import {distanciaSegmentos} from '../web/js/fisica-v10.mjs';
import {prepararFios,certificarConjunto,certificarRigidosV72} from '../web/js/fisica-v32.mjs';
import {verificarElos} from '../web/js/fisica-v16.mjs';
import {tecnicas,receita} from '../web/js/receitas.mjs';
import {Estado} from '../web/js/motor.js';
const args=Object.fromEntries(process.argv.slice(2).map(x=>x.split('='))),lim=Number(args['--ciclos']||100000),out=args['--saida']||'resultado-v85.json';assert(Number.isSafeInteger(lim)&&lim>0&&lim<=100000);
const report={versao:85,ciclos:0,avaliacoes:0,falhas:0,receitas:0,transicoes:0,porFamilia:{},porAtelie:{},achados:{},seed:0x85ade1};
let seed=report.seed;function random(){seed^=seed<<13;seed^=seed>>>17;seed^=seed<<5;return seed>>>0;}
function checkpoint(){report.seedAtual=seed;writeFileSync(out+'.tmp',JSON.stringify(report));renameSync(out+'.tmp',out);}
const near=(a,b,t=1e-8)=>assert(Math.abs(a-b)<=t,JSON.stringify({a,b,t}));
for(let c=0;c<lim;c++){
 const n=random(),tipo=tecnicas[c%tecnicas.length],z=(n%1000)/1000,k=.01+(n%200)/1000,eps=1e-9*(1+n%50);
 const p=[[-1,0,z],[1,0,z]],q=[[-1,1,z],[1,1,z]],f=prepararFios([{id:'a',raio:.04,pontos:p},{id:'b',raio:.04,pontos:q}],{fracao:1}),A=[p,q];
 const tests={
  quaseParalelo:()=>{const a=[0,0,z],b=[1,0,z],d=[0,-eps,z],e=[1,eps,z];const v=distanciaSegmentos(a,b,d,e);near(v.d,0,1e-10);near(v.t,.5,1e-7);},
  simetria:()=>{const a=[0,0,z],b=[1,k,z],d=[k,-1,z+.2],e=[1,1,z+.2];const x=distanciaSegmentos(a,b,d,e).d;near(x,distanciaSegmentos(d,e,a,b).d);near(x,distanciaSegmentos(b,a,e,d).d);},
  degenerado:()=>{near(distanciaSegmentos([0,0,0],[0,0,0],[k,0,0],[k,0,0]).d,k);assert.throws(()=>distanciaSegmentos([0,,0],[1,0,0],[0,0,0],[1,0,0]));},
  continuidade:()=>{const pts=Array.from({length:11},(_,i)=>[i*.4e-6,0,0]),fs=prepararFios([{id:'a',raio:.01,pontos:pts}]);assert(fs[0].pontos.length>=3);assert(fs[0].arc.at(-1)>2e-6);assert.throws(()=>prepararFios([{id:'a',raio:.01,pontos:[[0,0,0],,[1,0,0]]}]));},
  topologia:()=>{const o={id:'s',tipo:'esfera',c:[0,0,0],r:.2};assert.throws(()=>certificarRigidosV72(f,A,[p],[o]));assert.throws(()=>certificarConjunto(f,A,[p,[[0,,0],[1,1,1]]]));const bad=structuredClone(f);bad[0].arc[1]=NaN;assert.throws(()=>certificarConjunto(bad,A,A));},
  cruzamentoTemporal:()=>{const B=[p,q.map(x=>[x[0],-1,x[2]])];assert(certificarConjunto(f,A,A).ok);assert(certificarConjunto(f,B,B).ok);assert(!certificarConjunto(f,A,B).ok);report.transicoes+=3;},
  obstaculoTemporal:()=>{const pts=[[-1,0,.8],[1,0,.8]],b=pts.map(x=>[x[0],x[1],-.8]),fs=prepararFios([{id:'a',raio:.04,pontos:pts}]),obs=[{id:'s',tipo:'esfera',c:[0,0,0],r:.2}];assert(certificarRigidosV72(fs,[pts],[pts],obs).ok);assert(!certificarRigidosV72(fs,[pts],[b],obs).ok);assert(!certificarRigidosV72(fs,[pts],[b],obs,{limite:1}).ok);report.transicoes+=3;},
  seam:()=>{const pts=[[0,0,0],[1,0,0],[1,1,0],[0,0,0]],fs=prepararFios([{id:'a',raio:.04,pontos:pts}]);assert(fs[0].fechado);assert.throws(()=>certificarConjunto(fs,[pts],[[...pts.slice(0,-1),[0,0,.1]]]));assert.throws(()=>verificarElos([[0,0,0],,[1,1,0],[0,0,0]],pts));}
 };
 if(c%200===0)tests.estadosReais=()=>{const r=receita(tipo,3+n%22),e=new Estado(r);e.irPara(Math.floor(r.passos.length*(n%101)/100));const fios=[...e.fios.values()].filter(f=>f.pontos.length>1).map(f=>({id:f.def.id,raio:f.raio,pontos:f.pontos}));if(fios.length){const fs=prepararFios(fios),a=fs.map(f=>f.pontos);const res=certificarConjunto(fs,a,a,{limite:10000});assert(Number.isSafeInteger(res.comparacoes));assert(res.raios.every((rr,i)=>rr.length===a[i].length&&rr.every(x=>Number.isFinite(x)&&x>0)));}report.receitas++;};
 for(const [nome,fn] of Object.entries(tests)){try{fn();}catch(e){report.falhas++;const f=report.achados[nome]??={total:0,primeiro:{c,n,tipo,erro:e.message}};f.total++;}report.avaliacoes++;report.porFamilia[nome]=(report.porFamilia[nome]||0)+1;report.porAtelie[tipo]=(report.porAtelie[tipo]||0)+1;}
 report.ciclos++;if(report.ciclos%1000===0)checkpoint();if(report.falhas){checkpoint();console.log(JSON.stringify(report));process.exit(1);}
}
checkpoint();console.log(JSON.stringify(report));
