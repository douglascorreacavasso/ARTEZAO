import fs from 'node:fs';
import {malhaDensa,enrolarRolo,criarGradeTinta,tingirCamadas} from '../web/js/enrolar-v39.mjs';
import {alvosGota} from '../web/js/tiedye-v35.mjs';
const shirt=JSON.parse(fs.readFileSync(new URL('../web/imagens/roupas/garments.json',import.meta.url))).items[0];
let poses=0,consultas=0,visitas=0,bruto=0,acertos=0;for(const nivel of [1,2]){const src=malhaDensa(shirt,1,nivel);for(const sinal of [-1,1])for(const f of [.25,.5,1]){const p=Float32Array.from(enrolarRolo(src,f,sinal)),g=criarGradeTinta(p);poses++;for(let k=0;k<20;k++){const j=Math.floor((p.length/3-1)*k/19),x=p[j*3],z=p[j*3+2],a=tingirCamadas(src,p,x,z),b=tingirCamadas(src,p,x,z,.085,g);if(JSON.stringify(a)!==JSON.stringify(b)||!a.length)throw Error('pintura da camiseta divergente');consultas++;visitas+=g.buscar(x,z,.085).length;bruto+=p.length/3;acertos+=a.length}}}
const a=[{u:.4,v:.4,forca:.5}];if(alvosGota(a,0,0)!==a||alvosGota([],.5,.5)[0]?.forca!==1||alvosGota([],NaN,0).length||alvosGota([],1.1,0).length)throw Error('fallback UV');console.log(JSON.stringify({poses,consultas,visitas,bruto,acertos,controlesUV:4}));
