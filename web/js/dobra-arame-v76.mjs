import {medirTrajetoV84} from './medidas-v84.mjs';
// V76: dobras sequenciais em planos 3D; comprimento material em cm.
// Modelo cinemático: sem força, atrito, plasticidade ou geometria articulada de ferramenta.
import {prepararFios,certificarConjunto} from './fisica-v32.mjs';
const sum=(a,b)=>a.map((x,i)=>x+b[i]),mul=(a,s)=>a.map(x=>x*s);
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const dist=(a,b)=>Math.hypot(...a.map((x,i)=>x-b[i]));
const rad=x=>x*Math.PI/180,EPS=1e-8;
export function criarArameV76({comprimento_cm=8,diametro_mm=.8,nos=256}={}){
 if(!Number.isFinite(comprimento_cm)||comprimento_cm<2||comprimento_cm>16||!Number.isFinite(diametro_mm)||diametro_mm<.4||diametro_mm>1.2||!Number.isInteger(nos)||nos<128||nos>512)throw Error('Dimensões do arame inválidas');
 return {comprimento_cm,diametro_mm,nos,dobras:[]};
}
export function normalizarDobraV76(a,wire){
 const {inicio_cm,mandril_mm=12,angulo_graus=90,plano_graus=0,retorno_pct=5}=a;
 if(![inicio_cm,mandril_mm,angulo_graus,plano_graus,retorno_pct].every(Number.isFinite)||inicio_cm<0||mandril_mm<4||mandril_mm>80||Math.abs(angulo_graus)<15||Math.abs(angulo_graus)>330||Math.abs(plano_graus)>180||retorno_pct<0||retorno_pct>15)throw Error('Parâmetros de dobra inválidos');
 const R=mandril_mm/20+wire.diametro_mm/20,L=R*Math.abs(rad(angulo_graus)),fim_cm=inicio_cm+L;
 if(fim_cm>wire.comprimento_cm+EPS)throw Error('Arame insuficiente');
 const prev=wire.dobras.at(-1);if(prev&&inicio_cm<prev.fim_cm-EPS)throw Error('A nova dobra deve começar depois do trecho já dobrado');
 return {inicio_cm,mandril_mm,angulo_graus,plano_graus,retorno_pct,fim_cm,comprimento_dobra_cm:L};
}
export function poseArameV76(wire,ativa=null,progresso=1,liberacao=1){
 const base=criarArameV76(wire);if(!Array.isArray(wire.dobras)||wire.dobras.length>128)throw Error('Histórico do arame inválido');for(const d of wire.dobras){const canon=normalizarDobraV76(d,base);if(!Number.isFinite(d.fim_cm)||!Number.isFinite(d.comprimento_dobra_cm)||Math.abs(d.fim_cm-canon.fim_cm)>EPS||Math.abs(d.comprimento_dobra_cm-canon.comprimento_dobra_cm)>EPS)throw Error('Histórico de dobra inconsistente');base.dobras.push(canon);}wire=base;
 if(!Number.isFinite(progresso)||!Number.isFinite(liberacao)||progresso<0||progresso>1||liberacao<0||liberacao>1)throw Error('Progresso inválido');
 const ops=wire.dobras.map(d=>({...d,b:1,q:1}));if(ativa)ops.push({...normalizarDobraV76(ativa,wire),b:progresso,q:liberacao});
 function at(u){
  let p=[0,0,0],T=[1,0,0],N=[0,1,0],B=[0,0,1],s=0;
  for(const d of ops){
   if(u<=d.inicio_cm)return sum(p,mul(T,u-s));
   p=sum(p,mul(T,d.inicio_cm-s));s=d.inicio_cm;
   const roll=rad(d.plano_graus),V=sum(mul(N,Math.cos(roll)),mul(B,Math.sin(roll)));
   const k=Math.sign(d.angulo_graus)*(1-d.retorno_pct*d.q/100)/(d.mandril_mm/20+wire.diametro_mm/20);
   const L=d.comprimento_dobra_cm*d.b,v=Math.min(u-s,L),a=k*v;
   p=sum(p,sum(mul(T,Math.sin(a)/k),mul(V,(1-Math.cos(a))/k)));
   if(u<=s+L)return p;
   const t=sum(mul(T,Math.cos(a)),mul(V,Math.sin(a))),n=sum(mul(T,-Math.sin(a)),mul(V,Math.cos(a)));
   T=t;N=n;B=cross(T,N);s+=L;
  }
  return sum(p,mul(T,u-s));
 }
 return Array.from({length:wire.nos+1},(_,i)=>at(wire.comprimento_cm*i/wire.nos));
}
export function medirArameV76(wire,p){
 if(!Number.isInteger(wire?.nos)||wire.nos<128||wire.nos>512||p?.length!==wire.nos+1)throw Error('Discretização do arame incompatível');
 return medirTrajetoV84(p,wire.comprimento_cm);
}
export function auditarDobraV76(wire,entrada,{quadros=20,limite=300000}={}){
 if(!Number.isInteger(quadros)||quadros<4||quadros>40)throw Error('Quadros inválidos');
 const op=normalizarDobraV76(entrada,wire),A0=poseArameV76(wire),fs=prepararFios([{id:'arame',raio:wire.diametro_mm/20,pontos:A0}],{fracao:1});
 let A=A0,frames=[{progresso:0,liberacao:0,pontos:A}],recusas=0,comparacoes=0,motivo=null,ultimo=null;
 const initial=certificarConjunto(fs,[A],[A],{limite});
 if(!initial.ok)return {ok:false,motivo:'geometria inicial inválida/incerta',frames,recusas,comparacoes:initial.comparacoes,ultimo:initial.contatos};
 function tentar(a,b,depth,release){
  const progress=release?1:b,q=release?b:0,P=poseArameV76(wire,op,progress,q),v=certificarConjunto(fs,[A],[P],{limite});comparacoes+=v.comparacoes;
  const err=medirArameV76(wire,P).erro_max_segmento;
  if(v.ok&&err<=.02&&frames.length<512&&comparacoes<10000000){A=P;frames.push({progresso:progress,liberacao:q,pontos:P});return true;}
  recusas++;ultimo=v.contatos;
  if(v.truncado||frames.length>=512||comparacoes>=10000000){motivo='limite de auditoria';return false;}
  if(depth>=6){motivo=v.ok?'discretização insuficiente':'autocontato ou transição incerta';return false;}
  const m=(a+b)/2;return tentar(a,m,depth+1,release)&&tentar(m,b,depth+1,release);
 }
 for(let i=1;i<=quadros;i++)if(!tentar((i-1)/quadros,i/quadros,0,false))return {ok:false,motivo,frames,recusas,comparacoes,ultimo};
 for(let i=1;i<=10;i++)if(!tentar((i-1)/10,i/10,0,true))return {ok:false,motivo,frames,recusas,comparacoes,ultimo};
 return {ok:true,frames,recusas,comparacoes,wire:{...wire,dobras:[...wire.dobras,op]},ultimo:null,escopo:'transições lineares de eixos discretos, raio completo; vizinhança material excluída; não verifica ferramenta ou dinâmica física'};
}
