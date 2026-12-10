import assert from 'node:assert/strict';
import {planejarOrcamento,recomendarPratica,faixaMandala} from '../web/js/planejamento-v25.mjs';
import {girarFoto,novoAdaptativo,qualidadeAdaptativa} from '../web/js/mobile-v26.mjs';
import {projetarReceita,novosModos,modeloProjecoes} from '../web/js/reversa-v20.mjs';
import {analisarMultivista} from '../web/js/reversa-v21.mjs';
import {auditarMandala} from '../web/js/fisica-v16.mjs';
import {tecnicas} from '../web/js/receitas.mjs';
let report={orcamentos:0,modelos:0,exercicios:0,rotacoes:0,comparacoes:0,intervalos:0,amostrasInteriores:0,frames:0};
for(let tipo of tecnicas)for(let criterio of ['material','custo','preco']){
 let p=planejarOrcamento({tipo,criterio,limite:50});assert.equal(p.avaliados,3);assert.equal(p.rejeitados,0);assert.equal(p.candidatos.length,3);for(let c of p.candidatos){assert.equal(c.dentro,c.valor<=50);assert.equal(c.valor,c.orcamento[criterio]);report.modelos++;} report.orcamentos++;
}
assert.throws(()=>planejarOrcamento({limite:-1}));
let todos=recomendarPratica({});assert.equal(todos.length,153);report.exercicios=todos.length;let e=todos.at(-1);let ranked=recomendarPratica({v24:{praticas:{[e.id]:{melhor:.1,tentativas:2}}}});assert.equal(ranked[0].id,e.id);let learned={conhecimento:{nos:{['aula-v24:'+e.id]:{origem:'pratica_virtual_v24',fatos:{melhor:.12,sessoes:2}}}}};assert.equal(recomendarPratica({},'',learned)[0].id,e.id);
for(let w=2;w<10;w++)for(let h=2;h<10;h++){
 let im={w,h,p:Uint8ClampedArray.from({length:w*h*4},(_,i)=>i%251)};for(let a=0;a<4;a++){let v=girarFoto(girarFoto(im,a),(4-a)%4);assert.equal(v.w,w);assert.equal(v.h,h);assert.deepEqual(v.p,im.p);report.rotacoes++;}
}
for(let tipo of novosModos){let cfg={n:6,escala:1,cores:['#df35aa','#25b8e9'],motorVersao:12};let foto=projetarReceita(tipo,cfg,0);let r=analisarMultivista([{im:foto,view:0}],{tipo,max:8,k:2,rotacao:true});let q=analisarMultivista([{im:girarFoto(foto,1),view:0}],{tipo,max:8,k:2,rotacao:true});assert.ok(Math.abs(r.candidatos[0].erro-q.candidatos[0].erro)<1e-10);assert.equal(r.candidatos[0].config.n,q.candidatos[0].config.n);report.comparacoes++;}
let m=modeloProjecoes('Tricô',{n:6,escala:1,cores:['#df35aa','#25b8e9'],motorVersao:12},[0])[0];
let medida=analisarMultivista([{im:girarFoto(m,1),view:0}],{tipo:'Tricô',max:8,k:2,rotacao:true,medida:{cm:m.medidas[1],eixo:0}});
assert.equal(medida.candidatos[0].medida.eixoModelo,1);assert.ok(medida.candidatos[0].medida.erro_relativo<.02);
for(let n of [3,8,12,18,24]){let z=faixaMandala({n,amostras:33});for(let [i,v] of z.intervalos.entries()){report.intervalos++;if(v.estado!=='livre_entre_petalas')continue;for(let j=1;j<=3;j++){let a=z.pontos[i].ang,b=z.pontos[i+1].ang,h=6*Math.sin(a+(b-a)*j/4);assert.ok(auditarMandala(n,3,2,h,.04).folga_min_cm>=v.limiteFolga-1e-8);report.amostrasInteriores++;}}}
let st=novoAdaptativo();for(let i=0;i<18;i++){qualidadeAdaptativa(st,60,30);report.frames++;}assert.equal(st.nivel,0);for(let i=0;i<150;i++){qualidadeAdaptativa(st,42,24);report.frames++;}assert.equal(st.nivel,1);for(let i=0;i<200;i++){qualidadeAdaptativa(st,33,30);report.frames++;}assert.equal(st.nivel,1);assert.equal(qualidadeAdaptativa(st,1000),'equilibrado');
console.log(JSON.stringify(report));
