// GitHub Pages/LAN usam armazenamento por origem. Só o servidor local real usa API.
export function criarAPI({hostname,storage,fetcher,base='./api/',locks=globalThis.navigator?.locks}){
  let backend;const bloqueados=new Set(),lidos=new Map();
  const local=['localhost','127.0.0.1','[::1]'].includes(hostname);
  async function detectar(){
    if(backend!==undefined)return backend;
    if(!local)return backend=false;
    try{const r=await fetcher(base+'saude',{cache:'no-store'}); if(r.ok&&(r.headers.get('content-type')||'').includes('application/json')){const v=await r.json();return backend=v.ok===true&&typeof v.gep==='boolean';}}catch{}
    return backend=false;
  }
  const padrao=p=>p==='projetos'?[]:{nos:{},arestas:{},episodios:[],calibracao:{}};
  async function api(path,data){
    if(!['projetos','grafo','gep','saude'].includes(path))throw Error('Rota desconhecida');
    if(await detectar()){
      const r=await fetcher(base+path,data===undefined?{}:{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)});
      if(!r.ok)throw Error('Falha ao acessar '+path+' ('+r.status+')');return r.json();
    }
    if(path==='gep')return {ok:false,motivo:'GEP opcional disponível apenas no servidor local'};
    if(path==='saude')return {ok:true,gep:false,local:true};
    const key='az-local-'+path;
    if(data!==undefined){const gravar=()=>{if(bloqueados.has(path))throw Error('Dados locais de '+path+' não puderam ser lidos; exporte e preserve o conteúdo antes de sobrescrever.');const raw=storage.getItem(key);if(lidos.has(path)&&raw!==lidos.get(path))throw Error('Conflito de '+path+' em outra aba. Exporte uma cópia e recarregue antes de gravar.');if(!lidos.has(path)&&raw!==null)throw Error('Leia '+path+' antes de sobrescrever os dados existentes.');const novo=JSON.stringify(data);try{storage.setItem(key,novo);}catch{throw Error('Armazenamento do navegador indisponível ou cheio. Exporte um backup em Configurações.');}lidos.set(path,novo);return {ok:true};};return locks?.request?locks.request('artezao:'+key,gravar):gravar();}
    try{const raw=storage.getItem(key);if(raw===null){lidos.set(path,null);return padrao(path);}const v=JSON.parse(raw);if(path==='projetos'?!Array.isArray(v):!v||typeof v!=='object'||Array.isArray(v))throw Error();lidos.set(path,raw);return v;}catch{bloqueados.add(path);throw Error('Não foi possível ler os dados locais de '+path+'. Preserve o backup antes de limpar o navegador.');}
  }
  return {api,detectar};
}
