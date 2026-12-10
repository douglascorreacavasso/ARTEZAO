// GitHub Pages/LAN usam armazenamento por origem. Só o servidor local real usa API.
export function criarAPI({hostname,storage,fetcher,base='./api/'}){
  let backend;const bloqueados=new Set();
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
    if(data!==undefined){if(bloqueados.has(path))throw Error('Dados locais de '+path+' não puderam ser lidos; exporte e preserve o conteúdo antes de sobrescrever.');try{storage.setItem(key,JSON.stringify(data));}catch{throw Error('Armazenamento do navegador indisponível ou cheio. Exporte um backup em Configurações.');}return {ok:true};}
    try{const raw=storage.getItem(key);if(raw===null)return padrao(path);const v=JSON.parse(raw);if(path==='projetos'?!Array.isArray(v):!v||typeof v!=='object'||Array.isArray(v))throw Error();return v;}catch{bloqueados.add(path);throw Error('Não foi possível ler os dados locais de '+path+'. Preserve o backup antes de limpar o navegador.');}
  }
  return {api,detectar};
}
