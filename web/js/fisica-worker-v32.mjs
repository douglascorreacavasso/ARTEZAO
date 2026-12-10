import {simularReceita} from './fisica-v32.mjs';
self.onmessage=({data})=>{try{self.postMessage({ok:true,r:simularReceita(data.fios,data.config)});}catch(e){self.postMessage({ok:false,erro:String(e.message)});}};
