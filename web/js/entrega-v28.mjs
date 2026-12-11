import {validarPecaTie} from './tiedye-dados-v35.mjs';
import {construir} from './validacao-v17.mjs';
import {tecnicas} from './receitas.mjs';
const mapa=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
export function lerBackup(texto){
 if(typeof texto!=='string'||texto.length>12_000_000)throw Error('Backup ausente ou acima de 12 milhões de caracteres.');
 const b=JSON.parse(texto,(k,v)=>{if(['__proto__','prototype','constructor'].includes(k))throw Error('Chave de backup proibida.');return v});
 if(!mapa(b)||b.formato!==undefined&&b.formato!=='artezao-backup'||b.versao!==undefined&&b.versao!==1||!Array.isArray(b.projetos)||!mapa(b.grafo)||!mapa(b.jogo))throw Error('Formato de backup incompatível.');
 if(b.projetos.length>300||!Number.isSafeInteger(b.jogo.xp)||b.jogo.xp<0||!mapa(b.jogo.feitos)||!mapa(b.jogo.premios))throw Error('Projetos ou pontuação inválidos.');
 // Mapas de progresso opcionais em backups antigos, mas nunca tipos incompatíveis.
 const schemas={v22:['creditos','conclusoes','criativas','aulas','ferramentas'],v23:['capitulos','conquistas','praticas','criatividade'],v27:['guia']};
 for(const [v,keys] of Object.entries(schemas))if(b.jogo[v]!==undefined){if(!mapa(b.jogo[v]))throw Error('Estado de jogo inválido: '+v);for(const k of keys)if(b.jogo[v][k]!==undefined&&!mapa(b.jogo[v][k]))throw Error('Mapa de jogo inválido: '+v+'.'+k);for(const k of keys)if(k!=='criatividade'&&b.jogo[v][k]===undefined)b.jogo[v][k]={};}
 for(const k of ['nos','arestas','calibracao'])if(b.grafo[k]!==undefined&&!mapa(b.grafo[k]))throw Error('Grafo inválido: '+k);
 if(b.grafo.episodios!==undefined&&!Array.isArray(b.grafo.episodios))throw Error('Episódios inválidos.');
 const g=b.grafo.conhecimento;
 if(g!==undefined){if(!mapa(g)||!mapa(g.nos)||!mapa(g.arestas)||!mapa(g.eventos))throw Error('Conhecimento inválido.');for(const [id,n] of Object.entries(g.nos))if(!mapa(n)||n.id!==id||typeof n.nome!=='string'||typeof n.camada!=='string')throw Error('Nó inválido.');for(const a of Object.values(g.arestas))if(!mapa(a)||!Object.hasOwn(g.nos,a.a)||!Object.hasOwn(g.nos,a.b)||!Number.isFinite(a.peso))throw Error('Relação inválida.');}
 const ids=new Set(),sessoes=new Set();for(const p of b.projetos){if(!mapa(p)||!tecnicas.includes(p.tipo)||!mapa(p.config)||!['string','number'].includes(typeof p.id)||ids.has(String(p.id))||!Number.isInteger(p.passo)||p.passo<0)throw Error('Projeto inválido ou ID duplicado.');ids.add(String(p.id));if(p.config.sessao!==undefined){const sessao=p.config.sessao;if(typeof sessao!=='string'||!sessao||sessao.length>150||sessoes.has(sessao))throw Error('Sessão de projeto inválida ou duplicada');sessoes.add(sessao);}if(p.config.v35){if(p.tipo!=='Tie-dye'||p.passo!==1)throw Error('Projeto V35 inválido');validarPecaTie(p.config.v35);continue;}const r=construir(p.tipo,p.config);if(p.passo>r.passos.length)throw Error('Etapa fora da receita: '+p.tipo);if(p.config.registros!==undefined){const h=p.config.registros;if(!Array.isArray(h)||h.length>r.passos.length||h.some(x=>!mapa(x)||!Number.isInteger(x.passo)||x.passo<1||x.passo>r.passos.length||!['manual','assistido'].includes(x.origem))||new Set(h.map(x=>x.passo)).size!==h.length)throw Error('Histórico inválido: etapas, origem ou duplicidade.');}}
 return {projetos:b.projetos,grafo:b.grafo,jogo:b.jogo};
}
export const empacotarBackup=(projetos,grafo,jogo)=>({formato:'artezao-backup',versao:1,exportado:new Date().toISOString(),projetos,grafo,jogo});
// A restauração entre três armazenamentos não é uma transação distribuída.
// Compensa escritas anteriores caso alguma falhe; comunica se compensação também falhar.
export async function restaurarBackup(b,{api,storage}){
 const anterior={projetos:await api('projetos'),grafo:await api('grafo'),jogo:storage.getItem('az-jogo')};
 const feitas=[];try{feitas.push('projetos');await api('projetos',b.projetos);feitas.push('grafo');await api('grafo',b.grafo);feitas.push('jogo');storage.setItem('az-jogo',JSON.stringify(b.jogo));}
 catch(e){const falhas=[];for(const k of feitas.reverse())try{if(k==='jogo'){if(storage.getItem('az-jogo')!==anterior.jogo){if(anterior.jogo===null)storage.removeItem('az-jogo');else storage.setItem('az-jogo',anterior.jogo);}}else await api(k,anterior[k])}catch{falhas.push(k)};throw Error('Restauração interrompida: '+e.message+(falhas.length?' | Reversão falhou em '+falhas.join(', ')+'. Preserve o backup anterior.':' | Escritas anteriores revertidas.'));}
}
export function iniciarOffline(status){
 if(!('serviceWorker' in navigator)||!window.isSecureContext){status('Modo offline indisponível neste endereço. Use HTTPS ou localhost.');return;}
 navigator.serviceWorker.register('./sw.js').then(()=>navigator.serviceWorker.ready).then(()=>status('Recursos locais preparados para uso offline. OCR/GEP requerem servidor.')).catch(e=>status('Não foi possível preparar modo offline: '+e.message));
}
export function manualPortatil({nome,tipo,passos,itens,orcamento,registros=[],aviso}){
 const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const brl=x=>Number(x).toLocaleString('pt-BR',{style:'currency',currency:'BRL'});
 const executadas=new Map(registros.map(x=>[x.passo,x.origem]));
 return `<!doctype html><html lang="pt-BR"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(nome)} — Artezão</title><style>body{font:16px/1.55 system-ui,sans-serif;max-width:850px;margin:auto;padding:18px;color:#222}h1,h2,h3{line-height:1.25}h3{break-after:avoid}article{break-inside:avoid;border-bottom:1px solid #ddd;padding-bottom:12px}table{width:100%;border-collapse:collapse}td,th{border-bottom:1px solid #ddd;text-align:left;padding:7px;overflow-wrap:anywhere}button{font:inherit;padding:10px}small{color:#555}@media print{button{display:none}body{padding:0}}</style><body><h1>${esc(nome)}</h1><p>Artezão · ${esc(tipo)} · desenvolvido por Douglas</p><p><strong>Receita virtual experimental.</strong> Confirme medidas, materiais e segurança na fabricação real. As etapas previstas podem não ter sido executadas.</p><button onclick="window.print()">Imprimir / salvar PDF</button><h2>Materiais</h2><table><thead><tr><th>Material</th><th>Quantidade</th><th>Subtotal</th></tr></thead><tbody>${itens.map(i=>`<tr><td>${esc(i.nome)}<br><small>${esc(i.origem)}</small></td><td>${esc(Number(i.q).toFixed(2))} ${esc(i.un)}</td><td>${esc(brl(i.total))}</td></tr>`).join('')}</tbody></table><p>Custo de materiais: ${esc(brl(orcamento.material))} · Fabricação: ${esc(brl(orcamento.custo))} · Venda sugerida: ${esc(brl(orcamento.preco))}.</p><p>${esc(aviso)}</p><h2>Passo a passo</h2>${passos.map((p,i)=>`<article><h3>${i+1}. ${esc(p.titulo)}</h3><p>${esc(p.texto)}</p>${Array.isArray(p.topologia?.micro)?'<ol>'+p.topologia.micro.map(x=>'<li>'+esc(x)+'</li>').join('')+'</ol>':''}<small>Material: ${esc(p.material||'conforme receita')} · Trajeto: ${esc(Number(p.consumo||0).toFixed(2))} cm · ${esc(executadas.get(i+1)||'previsto, não executado')}</small></article>`).join('')}</body></html>`;
}
