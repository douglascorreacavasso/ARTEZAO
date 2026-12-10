import assert from 'node:assert/strict';import fs from 'node:fs';import {malhaRoupa} from '../web/js/tiedye-v35.mjs';import {dobrarSeguro,fronteira} from '../web/js/tecido-seguro-v37.mjs';import {malhaDensa,enrolarEspiralV43 as enrolarEspiral,auditarEnrolado,caminhoFaixa} from '../web/js/enrolar-v39.mjs';
const items=JSON.parse(fs.readFileSync('web/imagens/roupas/garments.json')).items;
// "redondez": raio médio / raio máximo da pegada vista de cima (1 = círculo perfeito); "compacto": raio máx enrolado / raio máx plano
function medir(p,n,c){let rs=[];for(let i=0;i<n;i++)rs.push(Math.hypot(p[3*i]-c[0],p[3*i+2]-c[1]));rs.sort((a,b)=>a-b);let max=rs[Math.floor(rs.length*.98)];let ang=new Array(36).fill(0);for(let i=0;i<n;i++){let a=Math.floor(((Math.atan2(p[3*i+2]-c[1],p[3*i]-c[0])+Math.PI)/(2*Math.PI))*36)%36,r=Math.hypot(p[3*i]-c[0],p[3*i+2]-c[1]);ang[a]=Math.max(ang[a],r)}let mean=ang.reduce((a,b)=>a+b)/36;return {max,redondez:Math.min(...ang)/Math.max(...ang)}}
let novo={ok:0,tot:0,comp:[],red:[],faixas:0,ms:0},velho={ok:0,tot:0,comp:[],red:[]};
for(let d of items)for(let size of [.85,1,1.15])for(let c of [[0,0],[.2,-.15]]){
 let s=malhaDensa(d,size),o=malhaRoupa(d,size),base=medir(s.p,s.n,c).max,baseO=medir(o.p,o.n,c).max;
 let t0=performance.now(),p=enrolarEspiral(s,c,1,1);novo.ms+=performance.now()-t0;let a=auditarEnrolado(s,p),m=medir(p,s.n,c);novo.tot++;if(a.ok)novo.ok++;novo.comp.push(m.max/base);novo.red.push(m.redondez);
 for(let k=0;k<3;k++){let ang=k*Math.PI/3;if(caminhoFaixa(s,p,[c[0]-Math.cos(ang),c[1]-Math.sin(ang)],[c[0]+Math.cos(ang),c[1]+Math.sin(ang)],k))novo.faixas++}
 let z=enrolarEspiral(s,c,0,1);assert(z.every((v,i)=>Math.abs(v-s.p[i])<1e-9),'f=0 deve devolver a peça plana');
 let r=dobrarSeguro(o,c,1,fronteira(o.idx,o.n)),mo=medir(r.p,o.n,c);velho.tot++;velho.comp.push(mo.max/baseO);velho.red.push(mo.redondez);velho.ok+=r.fold;
}
const med=a=>(a.reduce((x,y)=>x+y,0)/a.length).toFixed(3);
const out={configuracoes:novo.tot,v39:{auditoria_ok:novo.ok,compactacao_media:med(novo.comp),redondez_media:med(novo.red),faixas_ok:`${novo.faixas}/${novo.tot*3}`,ms_por_quadro:(novo.ms/novo.tot).toFixed(1)},v38:{fold_alcancado_medio:(velho.ok/velho.tot).toFixed(3),compactacao_media:med(velho.comp),redondez_media:med(velho.red)}};
console.log(JSON.stringify(out,null,1));fs.writeFileSync('tests/resultado_v43_enrolar.json',JSON.stringify(out,null,1));
