// V85: contratos numéricos comuns para eixos discretizados em cm.
export const pontoV85=p=>Array.isArray(p)&&p.length===3&&[0,1,2].every(i=>Number.isFinite(p[i])&&Math.abs(p[i])<=1e4);
export function eixoV85(p,min=2,max=16000){if(!Array.isArray(p)||p.length<min||p.length>max)throw Error('Quantidade de pontos inválida');for(let i=0;i<p.length;i++)if(!pontoV85(p[i]))throw Error('Coordenada de eixo inválida');return p;}
export function limparEixoV85(p,eps){
 eixoV85(p,1);const out=[];for(const q of p)if(!out.length||Math.hypot(q[0]-out.at(-1)[0],q[1]-out.at(-1)[1],q[2]-out.at(-1)[2])>eps)out.push(q.slice());return out;
}
