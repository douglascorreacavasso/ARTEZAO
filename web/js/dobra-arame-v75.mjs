// V75: cinemática de dobra plana por comprimento de arco, em cm.
// Retorno elástico é um parâmetro ilustrativo, não uma propriedade medida.
const norm=p=>Math.hypot(...p);
const mix=(a,b,t)=>a.map((x,i)=>x+(b[i]-x)*t);
export function configurarDobraV75(c={}){
 const {diametro_mm=.8,mandril_mm=18,angulo_graus=270,retorno_pct=5,cauda_cm=1,modo='mandril',nos=128}=c;
 if(![diametro_mm,mandril_mm,angulo_graus,retorno_pct,cauda_cm,nos].every(Number.isFinite)||diametro_mm<.4||diametro_mm>1.2||mandril_mm<4||mandril_mm>80||angulo_graus<30||angulo_graus>330||retorno_pct<0||retorno_pct>15||cauda_cm<.25||cauda_cm>3||!['mandril','alicate'].includes(modo)||!Number.isInteger(nos)||nos<32||nos>256)throw Error('Parâmetros de dobra inválidos');
 return {diametro_mm,mandril_mm,angulo_graus,retorno_pct,cauda_cm,modo,nos};
}
export function dobraV75(entrada={}){
 const c=configurarDobraV75(entrada),r=c.diametro_mm/20,R=c.mandril_mm/20+r,theta=c.angulo_graus*Math.PI/180,L=R*theta,total=L+c.cauda_cm,ret=c.retorno_pct/100;
 // Material permanece identificado por distância ao ponto de ancoragem.
 // Para cada estado, um trecho de comprimento b*L é curvado e o resto segue tangente.
 const ss=Array.from({length:c.nos+1},(_,i)=>total*i/c.nos);
 const pose=(b=0,soltar=0)=>{
  if(!Number.isFinite(b)||!Number.isFinite(soltar)||b<0||b>1||soltar<0||soltar>1)throw Error('Pose inválida');
  const curvature=(1-ret*soltar)/R,arc=b*L;
  const point=u=>{const v=Math.min(u,arc),a=v*curvature,d=u-v;return [Math.sin(a)/curvature+d*Math.cos(a), (1-Math.cos(a))/curvature+d*Math.sin(a),0];};
  return ss.map(point);
 };
 // Mandril fixo, tangente ao material inicial; centro no lado interno da curva.
 const obstaculo={id:'mandril',tipo:'cilindro',a:[0,R,-.5],b:[0,R,.5],r:c.mandril_mm/20};
 return {config:c,raio_fio_cm:r,raio_eixo_cm:R,comprimento_dobra_cm:L,comprimento_total_cm:total,angulo_carregado_graus:c.angulo_graus,angulo_liberado_graus:c.angulo_graus*(1-ret),obstaculo,pose};
}
export function medirDobraV75(p,rest){
 const lengths=p.slice(1).map((q,i)=>norm(q.map((x,k)=>x-p[i][k]))),L=lengths.reduce((a,b)=>a+b,0),ds=rest/(p.length-1);
 return {comprimento_poligonal_cm:L,erro_max_segmento:Math.max(...lengths.map(v=>Math.abs(v-ds)/ds))};
}
