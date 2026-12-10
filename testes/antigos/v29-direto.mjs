import assert from 'node:assert/strict';
import fs from 'node:fs';
import {receita,manual} from '../web/js/receitas.mjs';
import {Estado} from '../web/js/motor.js';
import {iniciarDireto,pintarDireto,compilarDireto,diretoTipos} from '../web/js/mimetismo-v29.mjs';
import {pinos} from '../web/js/oficina-v15.mjs';
let configs=0,gestos=0,etapas=0;
for(let t of diretoTipos)for(let n of [3,6,8,12,24])for(let s of [.5,1,2]){
 let r=receita(t,n,['#ff6633','#00aacc','#ffeedd'],s),d=iniciarDireto(r);
 const original=structuredClone(d);let coords=[];
 if(d.perfil)coords=[[.3*s,-2*s],[2.5*s,2*s],[.7*s,0],[0,3*s],[1*s,1*s]];
 if(d.grade)coords=[[0,0],[.2,.2],[-.1,-.1],[.3,-.3]];
 if(d.ordem){d.cor=2;const R=t==='Contas'?4*s:1.4*s;coords=Array.from({length:n},(_,i)=>[R*Math.cos((i+.3)*2*Math.PI/n),R*Math.sin((i+.3)*2*Math.PI/n)]);}
 if(d.rota)coords=pinos(n,s).slice(0,3).map(p=>p.slice(0,2));
 if(d.pontos)coords=[[0,0],[s,0],[s,s],[-s,s]];
 for(let p of coords){pintarDireto(r,d,...p);gestos++}
 let before=JSON.stringify(d);assert.equal(pintarDireto(r,d,NaN,0),false);assert.equal(pintarDireto(r,d,1e8,1e8),false);assert.equal(JSON.stringify(d),before);
 if(t==='Torno')assert.ok(d.perfil.every((v,i)=>v<=original.perfil[i]));
 let q=compilarDireto(r,d),e=new Estado(q);assert.ok(q.passos.length>0);e.irPara(q.passos.length);assert.equal(e.passo,q.passos.length);assert.ok(Number.isFinite(manual(q).consumo_cm));configs++;etapas+=e.passo;
}
let acabamentos=0;for(let t of ['Torno','Cerâmica'])for(let n of [3,8,24]){let r=receita(t,n,['#ff6633','#00aacc','#ffeedd']),d=iniciarDireto(r);d.tool='lixar';pintarDireto(r,d,1,0);d.tool='pintar';d.cor=2;pintarDireto(r,d,1,-3);d.acabamento??={faixas:Array(n).fill(0),estampa:'nenhuma',polido:false};d.acabamento.estampa='diamantes';let q=compilarDireto(r,d),m=manual(q),e=new Estado(q);e.irPara(q.passos.length);assert.equal(q.custom.acabamento.estampa,'diamantes');assert.equal(m.config.custom.acabamento.estampa,'diamantes');assert.ok(q.passos.at(-1).titulo.includes(t==='Torno'?'Pintar':'Decorar'));assert.ok(e.formas.every(f=>f.cor&&f.pts.every(p=>p.every(Number.isFinite))));acabamentos++;}
let report={configs,gestos,etapas,acabamentos,escopo:'Edição direta em estado geométrico; não valida física ou navegador.',falhas:0};fs.writeFileSync('testes/resultado_v29_direto.json',JSON.stringify(report,null,2));console.log(report);
