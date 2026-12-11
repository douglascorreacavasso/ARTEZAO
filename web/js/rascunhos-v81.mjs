// V81: um rascunho por escritor e sessão, sem sobrescrever a galeria.
export function criarRascunhosV81(storage, escritor, agora=()=>new Date().toISOString()){
 if(typeof escritor!=='string'||!escritor||escritor.length>150)throw Error('Escritor inválido');
 const prefixo='az-rascunho-v81:';
 const chave=s=>prefixo+encodeURIComponent(escritor)+':'+encodeURIComponent(s);
 const valido=p=>p&&typeof p.tipo==='string'&&p.config&&typeof p.config.sessao==='string'&&p.config.sessao.length>0&&p.config.sessao.length<=150&&Number.isSafeInteger(p.passo)&&p.passo>=0&&p.config.modo===false&&p.config.aula===false&&!p.config.v35&&!p.config.somenteVer;
 const ler=(k,raw)=>{if(typeof raw!=='string'||raw.length>2_000_000)throw Error('Rascunho ausente ou acima do limite');const d=JSON.parse(raw,(k,v)=>{if(['__proto__','prototype','constructor'].includes(k))throw Error('Chave proibida');return v;});if(!d||d.versao!==1||typeof d.escritor!=='string'||typeof d.atualizado!=='string'||!Number.isFinite(Date.parse(d.atualizado))||!valido(d.projeto)||k!==prefixo+encodeURIComponent(d.escritor)+':'+encodeURIComponent(d.projeto.config.sessao))throw Error('Rascunho inválido');return {versao:d.versao,escritor:d.escritor,atualizado:d.atualizado,projeto:d.projeto,chave:k};};
 function salvar(p){
  if(!valido(p))throw Error('Projeto de rascunho inválido');
  const k=chave(p.config.sessao), anterior=storage.getItem(k), dados=JSON.stringify(p);
  if(anterior!==null){try{if(JSON.stringify(ler(k,anterior).projeto)===dados)return k;}catch{throw Error('Rascunho anterior ilegível; preserve os dados.');}}
  const raw=JSON.stringify({versao:1,escritor,atualizado:agora(),projeto:p});ler(k,raw);
  if(raw.length>2_000_000)throw Error('Rascunho acima de 2 milhões de caracteres.');
  // setItem é atômico em caso de falha de quota: mantém o valor anterior.
  storage.setItem(k,raw);return k;
 }
 function listar(){
  const itens=[],invalidos=[],keys=new Set();for(let i=0;i<storage.length;i++){const k=storage.key(i);if(!k?.startsWith(prefixo)||keys.has(k))continue;keys.add(k);try{itens.push(ler(k,storage.getItem(k)));}catch{invalidos.push(k);}}
  itens.sort((a,b)=>b.atualizado.localeCompare(a.atualizado));return {itens,invalidos};
 }
 function obter(k){if(typeof k!=='string'||!k.startsWith(prefixo))throw Error('Chave inválida');return ler(k,storage.getItem(k));}
 function remover(k,esperado){const atual=obter(k);if(esperado!==undefined&&JSON.stringify(atual)!==JSON.stringify(esperado))throw Error('Rascunho alterado em outra aba. Atualize a lista antes de descartar.');storage.removeItem(k);}
 return {salvar,listar,obter,remover};
}
