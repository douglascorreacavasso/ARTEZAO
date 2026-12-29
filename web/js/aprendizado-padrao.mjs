// Copia cada avaliação para o grafo de aprendizado padrão do portfólio, ao lado do grafo próprio do Artezão.
// Nota 4 ou 5 = acerto, 1 ou 2 = erro. Nota 3 é neutra e não ensina nada.
export function aprendizadoPadrao(Grafo,armazenamento){
 const g=new Grafo('ARTEZAO',armazenamento===undefined?{}:{armazenamento});
 return {
  avaliar(tipo,nota){if(nota===3)return;try{g.registrar('atelie','tecnica:'+tipo,nota>3?'gostou':'nao_gostou',nota>3)}catch(e){}},
  sugerir:(n=3)=>g.sugerir('atelie',n).filter(s=>s.acertos>0).map(s=>({tecnica:s.acao.slice(8),acertos:s.acertos,erros:s.erros})),
  exportarMnemos:()=>g.exportarMnemos()
 };
}
