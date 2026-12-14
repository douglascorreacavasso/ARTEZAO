import {planoPassosEspiral} from '../web/js/tiedye-v35.mjs';
const casos=[[null,.5,1,300,true],[{k:100,dir:1},.5,1,300,false],[{k:400,dir:1},.5,1,300,true],[{k:300,dir:1},.5,-1,300,true],[{k:300,dir:-1},.5,-1,300,false],[{k:1,dir:1},0,1,0,true],[{k:600,dir:1},1.5,1,600,false]];
for(const [rig,f,s,alvo,recriar] of casos){const r=planoPassosEspiral(rig,f,s,600);if(r.alvo!==alvo||r.recriar!==recriar||r.dir!==(s<0?-1:1))throw Error(JSON.stringify(r));}console.log(casos.length+' cenários de progresso aprovados');
