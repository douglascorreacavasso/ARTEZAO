import fs from 'node:fs';
import {pathToFileURL} from 'node:url';

const repo=process.argv[2],out=process.argv[3];
const source=fs.readFileSync(repo+'/web/js/tecido-rigido-v44.mjs','utf8');
const needle='  if(finais>1)for(let i=0;i<n;i++)';
if(!source.includes(needle))throw Error('Patch target missing');
const baseline=await import(pathToFileURL(repo+'/web/js/tecido-rigido-v44.mjs'));
const alternate=await import('data:text/javascript;base64,'+Buffer.from(source.replace(needle,'  if(finais>1&&!T.semColisao)autocolisao(T);\n'+needle)).toString('base64'));
const M=await import(pathToFileURL(repo+'/web/js/enrolar-v39.mjs'));
const shirt=JSON.parse(fs.readFileSync(repo+'/web/imagens/roupas/garments.json')).items[0];
const src=M.malhaDensa(shirt,1,1),results=[];
for(const [label,solver] of [['V47-as-is',baseline],['V47-final-reproject',alternate]]){
 const T=solver.criarTecido(src,{espessura:.06,raioGarfo:.05,centro:[0,0],ruido:0});T.rigidezDobra=.1;T.arrasto=0;
 solver.guiar(T,{K:8,curva:.9,voltasTot:2.2,final:.5,fecha:.9,deita:.35,alcance:.25,ritmo:.6,redondo:.7,kg:.55,ky:.25,rampa:2,refinoFinal:8});
 for(let i=1;i<=24;i++){solver.passo(T,.025,{iter:24,empurra:0,atrito:.5,amort:.5});if([1,4,8,16,24].includes(i)){const geometry=solver.malhaSolida(T),m=solver.medir(T),audit=M.auditarTriangulos(src,geometry,{maxPares:250000});const row={label,step:i,vertices:geometry.length/3,metrics:m,audit};results.push(row);console.log(JSON.stringify(row));fs.writeFileSync(out+'/v47-ab.json',JSON.stringify(results,null,2))}}
}

