import {catalogo,criarModelo,exercicios} from './academia-v24.mjs';
import {construir,validarReceita} from './validacao-v17.mjs';
import {orcamento} from './jogo-v22.mjs';
import {auditarMandala} from './fisica-v16.mjs';
import {tecnicas,manual} from './receitas.mjs';

// Planning uses the existing catalogue, not invented physical recipes.
export function planejarOrcamento({tipo='',limite=100,criterio='material',alvo=8,ajustes={}}={}){
 if(tipo&&!tecnicas.includes(tipo)||!Number.isFinite(limite)||limite<0||limite>1e6||!['material','custo','preco'].includes(criterio)||!Number.isInteger(alvo)||alvo<3||alvo>24)throw Error('Meta inválida');
 let out=[],rejeitados=0,avaliados=0;
 for(let c of catalogo.filter(c=>!tipo||c.tipo===tipo)){
  try{let {receita:r,config}=criarModelo(c.id);avaliados++;let v=validarReceita(r);if(!v.ok){rejeitados++;continue;}let q=orcamento(r,ajustes),valor=q[criterio];out.push({id:c.id,nome:c.nome,tipo:c.tipo,config,etapas:v.etapas,valor,orcamento:q,dentro:valor<=limite,distancia:Math.abs(r.n-alvo),escopo:'Estimativas editáveis; reconstrução digital, não validação física.'});}catch(e){rejeitados++;}
 }
 out.sort((a,b)=>Number(b.dentro)-Number(a.dentro)|| (a.dentro?a.distancia-b.distancia:a.valor-b.valor)||a.valor-b.valor||a.id.localeCompare(b.id));
 return {avaliados,rejeitados,criterio,limite,candidatos:out};
}
export function recomendarPratica(jogo,tipo='',grafo=null){
 if(tipo&&!tecnicas.includes(tipo))throw Error('Ateliê inválido');
 let out=[];
 for(let c of catalogo.filter(c=>!tipo||c.tipo===tipo))for(let e of exercicios(c.id)){
  let p=jogo?.v24?.praticas?.[e.id],g=grafo?.conhecimento?.nos?.['aula-v24:'+e.id];if(!p&&g?.origem==='pratica_virtual_v24')p={melhor:g.fatos?.melhor,tentativas:g.fatos?.sessoes};let prec=Number.isFinite(p?.melhor)?Math.max(0,Math.min(1,p.melhor)):null;
  let tent=Number.isInteger(p?.tentativas)?Math.max(0,p.tentativas):0;
  let prioridade=prec===null?0.6:1-prec;
  // Introductory unpractised exercises before advanced ones at equal score.
  out.push({id:e.id,modelo:e.modelo,tipo:e.tipo,titulo:e.titulo,precisao:prec,tentativas:tent,nivel:c.nivel,prioridade,motivo:prec===null?'Ainda não praticado':prec<.8?'Reforçar precisão virtual':'Revisão opcional'});
 }
 return out.sort((a,b)=>b.prioridade-a.prioridade||a.nivel-b.nivel||a.id.localeCompare(b.id));
}
// Sample ideal linkage in angle coordinates. For any point of a bar the
// speed norm is <= L per radian; pairwise distances are 2L-Lipschitz.
export function faixaMandala({n=12,L=3,R=2,raio=.04,amostras=65}={}){
 if(!Number.isInteger(amostras)||amostras<9||amostras>257)throw Error('Amostras inválidas');
 const a0=.01,a1=Math.PI/2-.01,delta=(a1-a0)/(amostras-1),pontos=[],intervalos=[];
 for(let i=0;i<amostras;i++){let ang=a0+i*delta,h=2*L*Math.sin(ang),m=auditarMandala(n,L,R,h,raio);pontos.push({ang,h,folga:m.folga_min_cm,contatos:m.contatos});}
 for(let i=1;i<pontos.length;i++){let a=pontos[i-1],b=pontos[i],min=Math.min(a.folga,b.folga)-L*delta;intervalos.push({inicio:a.h,fim:b.h,limiteFolga:min,estado:min>1e-6?'livre_entre_petalas':a.contatos||b.contatos?'contato_amostrado':'indeterminado'});}
 return {pontos,intervalos,escopo:'Limite conservador entre barras de pétalas distintas; não valida juntas, olhais, aros ou auto-interseção da mesma pétala.'};
}
