import {analisarMultivista} from './reversa-v21.mjs';
self.onmessage=({data})=>{try{self.postMessage({ok:true,r:analisarMultivista(data.fotos,data.opcoes)});}catch(e){self.postMessage({ok:false,erro:e.message});}};
