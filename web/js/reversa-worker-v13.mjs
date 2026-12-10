import {analisarFoto} from './reversa-v20.mjs';
self.onmessage=({data:d})=>{try{self.postMessage({ok:true,r:analisarFoto(d.im,d)});}catch(e){self.postMessage({ok:false,erro:e.message});}};
