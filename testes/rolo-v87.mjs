import fs from 'node:fs';
import {malhaDensa,enrolarRolo,auditarEnrolado,auditarCortesRolo} from '../web/js/enrolar-v39.mjs';
const shirt=JSON.parse(fs.readFileSync(new URL('../web/imagens/roupas/garments.json',import.meta.url))).items[0];
console.log(JSON.stringify((()=>{let poses=0,cortes=0,segmentos=0,vertices=0;
for(const nivel of [1,2])for(const size of [.85,1,1.15]){
 const src=malhaDensa(shirt,size,nivel);
 for(const sign of [-1,1])for(let i=0;i<=10;i++){
  const p=enrolarRolo(src,i/10,sign),local=auditarEnrolado(src,p),sec=auditarCortesRolo(src,p);
  if(!local.ok||!sec.ok||p.length!==src.p.length||i===0&&p.some((v,j)=>v!==src.p[j]))throw Error(JSON.stringify({nivel,size,sign,i,local,sec}));
  poses++;cortes+=sec.cortes;segmentos+=sec.segmentos;vertices+=2*src.n;
 }
}
const cruzado=[-1,-1,-1,-1,1,1,1,0,0,-1,-1,1,-1,1,-1,1,0,0];
const bad=auditarCortesRolo({p:cruzado,idx:[0,1,2,3,4,5]},cruzado,{cortes:1});if(bad.ok||!bad.cruzamentos)throw Error('Controle positivo falhou');
for(const invalida of [null,{}, {idx:[0,1,2]}, {p:cruzado,idx:[0,1,99]}])if(auditarCortesRolo(invalida,cruzado).ok)throw Error('Entrada inválida aprovada');
return {poses,cortes,segmentos,vertices,controlePositivo:bad.cruzamentos};})()));
