import fs from 'node:fs';import {malhaDensa} from '../web/js/enrolar-v39.mjs';import {criarTecido,passo,medir} from '../web/js/tecido-rigido-v44.mjs';
const items=JSON.parse(fs.readFileSync('web/imagens/roupas/garments.json')).items;
const s=malhaDensa(items[0],1,+(process.argv[2]||1));const T=criarTecido(s,{espessura:+(process.argv[3]||.05)});console.log('n',s.n,'arestas',T.L.length,'Lm',T.Lm.toFixed(4));
const t0=performance.now();for(let k=0;k<=+(process.argv[4]||600);k++){passo(T,.025,{iter:+(process.argv[5]||12)});if(k%150===0)console.log(k,JSON.stringify(medir(T)),((performance.now()-t0)/1000).toFixed(1)+'s')}
