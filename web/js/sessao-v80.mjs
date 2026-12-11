// Fila única por página, sem sincronização entre abas.
export function criarFilaV80(){
 let tail=Promise.resolve(),pendentes=0,restaurando=false;
 const enfileirar=(fn,{exclusivo=false}={})=>{
  if(restaurando)throw Error('Restauração em andamento.');
  if(typeof fn!=='function')throw Error('Operação inválida');
  if(exclusivo)restaurando=true;
  pendentes++;
  const p=tail.then(fn).finally(()=>{pendentes--;if(exclusivo)restaurando=false;});
  tail=p.catch(()=>{});return p;
 };
 return {enfileirar,aguardar:()=>tail,estado:()=>({pendentes,restaurando})};
}
export function criarNavegacaoV80(){let token=0;return {avancar:()=>++token,atual:()=>token,valido:t=>t===token};}
export function snapshotV80(projetos,grafo){return {projetos:structuredClone(projetos),grafo:structuredClone(grafo)};}
