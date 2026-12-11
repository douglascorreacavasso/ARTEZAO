// V84: medida só é válida para uma trajetória densa, finita e não vazia.
export function medirTrajetoV84(p,rest){
 if(!Array.isArray(p)||p.length<2||p.length>100001||!Number.isFinite(rest)||rest<=0||rest>1e6)throw Error('Trajetória ou comprimento de referência inválido');
 let total=0,erro=0;const ds=rest/(p.length-1);
 if(!Number.isFinite(ds)||ds<=0)throw Error('Discretização inválida');
 for(let i=0;i<p.length;i++){
  const q=p[i];if(!Array.isArray(q)||q.length!==3||![0,1,2].every(k=>Number.isFinite(q[k])&&Math.abs(q[k])<=1e6))throw Error('Coordenada de trajetória inválida');
  if(i){const prev=p[i-1],l=Math.hypot(q[0]-prev[0],q[1]-prev[1],q[2]-prev[2]);const e=Math.abs(l-ds)/ds;total+=l;erro=Math.max(erro,e);if(!Number.isFinite(total)||!Number.isFinite(erro))throw Error('Medida fora do intervalo numérico');}
 }
 return {comprimento_poligonal_cm:total,erro_max_segmento:erro};
}
