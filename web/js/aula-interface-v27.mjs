// Guia de interface: reconhece apenas a utilização de controles, não habilidade física.
export const menus=[
 ['atelies','#bt-atelies','Ateliês','Abra as 17 bancadas: escolha criação livre, aula prática, catálogo ou desafio.'],
 ['academia','#bt-aula','Academia','Abra as aulas, capítulos e exercícios. A prática rende XP próprio.'],
 ['desenho','#bt-desenho','Desenho → padrão','Abra o editor para importar uma imagem ou pintar uma grade de contas e mosaicos.'],
 ['livro','#bt-livro','Foto do livro','Importe a página, revise a transcrição e compile os campos reconhecidos. OCR requer servidor local.'],
 ['laboratorio','#bt-lab','Laboratório','Compare receitas candidatas, imagens, medidas e orçamento.'],
 ['grafo','#bt-grafo','Grafo','Consulte técnicas, relações, histórico de prática e recomendações.'],
 ['galeria','#bt-projetos','Galeria','Abra peças salvas, exposição 3D e manual imprimível.'],
 ['config','#bt-config','Configurações','Ajuste a velocidade e exporte um backup de seus projetos, XP e aprendizado.'],
 ['inicio','#bt-casa','Voltar ao jogo','Volte à seleção de ateliês.']
].map(([id,alvo,titulo,texto])=>({id,alvo,titulo,texto,acao:true,menu:true}));
menus.unshift({id:'menu-celular',alvo:'#bt-menu',titulo:'Menu do celular',texto:'No celular os botões do topo ficam guardados aqui. Toque em ☰ Menu para abrir ou fechar a lista. O guia abre o menu sozinho nos próximos passos.',acao:false,soMobile:true});
export const oficina=[
 {id:'materiais',alvo:'#of-toggle-op',alternativo:'#of-opcoes',titulo:'Materiais',texto:'No celular, toque para abrir a gaveta de opções. No computador ela fica à esquerda.',acao:true,soMobile:true},
 {id:'nome',alvo:'#of-opcoes input[aria-label="Nome da peça"]',titulo:'Identificação e dimensões',texto:'Aqui ficam o nome, a quantidade, a escala e as cores. Alterações de receita podem iniciar uma nova peça.',acao:false,gaveta:'op'},
 {id:'custo',alvo:'#of-opcoes .custo-v22',titulo:'Custo e venda',texto:'Edite os custos unitários, o tempo, as taxas e a margem. São estimativas, não cotações em tempo real.',acao:false,gaveta:'op'},
 {id:'fechar-materiais',alvo:'#of-opcoes .fechar-gaveta',titulo:'Fechar materiais',texto:'Feche a gaveta para liberar a bancada tridimensional.',acao:true,soMobile:true,gaveta:'op'},
 {id:'orbita',alvo:'#of-orbita',titulo:'Câmera ou fabricação',texto:'Toque para alternar. Em câmera ativa, arraste para girar e use dois dedos para aproximar. Volte a manipular para seguir a guia.',acao:true},
 {id:'zoom',alvo:'#of-zoom-in',titulo:'Zoom',texto:'Toque no botão para aproximar a peça. O botão de menos afasta.',acao:true},
 {id:'manipular',alvo:'#of-orbita',titulo:'Voltar à fabricação',texto:'Toque para voltar ao modo de manipulação antes de seguir a guia na bancada.',acao:true},
 {id:'centralizar',alvo:'#of-camera',titulo:'Centralizar câmera',texto:'Toque para restaurar o enquadramento de trabalho.',acao:true},
 {id:'camera',alvo:'#of-cena',titulo:'Bancada 3D',texto:'No modo manipular, segure a alça laranja e acompanhe a trajetória. Um movimento real será validado pelo motor e poderá render XP de prática.',acao:false},
 {id:'instrucoes',alvo:'#of-toggle-lado',alternativo:'#of-lado',titulo:'Instruções',texto:'Abra o painel com a demonstração animada e a descrição do passo atual.',acao:true,soMobile:true},
 {id:'passo',alvo:'#of-passo',titulo:'Receita e instrução',texto:'Leia a ação atual, material, progresso e histórico de execução. Cada técnica tem operações próprias.',acao:false,gaveta:'lado'},
 {id:'gif',alvo:'#of-gif',titulo:'Demonstração',texto:'Observe a animação e a ordem do movimento. Assistir não equivale a executar manualmente.',acao:false,gaveta:'lado'},
 {id:'avaliar',alvo:'#of-gostei',titulo:'Avaliação da peça',texto:'Depois de concluir, avalie o resultado com gostei ou não gostei; informe uma medida real somente se tiver fabricado a peça. O grafo usa esse feedback.',acao:false,gaveta:'lado'},
 {id:'fechar-instrucoes',alvo:'#of-lado .fechar-gaveta',titulo:'Fechar instruções',texto:'Toque para liberar novamente a bancada.',acao:true,soMobile:true,gaveta:'lado'},
 {id:'ajuda',alvo:'#of-sozinho',titulo:'Execução assistida',texto:'Este botão demonstra e executa o passo atual. A execução assistida recebe menos XP que a manual.',acao:false},
 {id:'proximo',alvo:'#of-proximo',titulo:'Próximo passo',texto:'Avance uma etapa quando precisar de ajuda. Para praticar manualmente, use a alça na cena.',acao:false},
 {id:'fileira',alvo:'#of-fileira',titulo:'Executar uma fileira',texto:'Peça ao simulador para executar as etapas restantes da fileira, volta ou carreira. É ajuda, não prática manual.',acao:false},
 {id:'progresso',alvo:'#of-progresso',titulo:'Progresso da receita',texto:'A barra acompanha a etapa atual. Na linha numerada, reveja etapas; em desafios, avanços indevidos são bloqueados.',acao:false},
 {id:'voltar',alvo:'#of-voltar',titulo:'Desfazer etapa',texto:'Volte a uma etapa anterior para corrigir ou repetir. Repetições não duplicam a recompensa.',acao:false},
 {id:'qualidade',alvo:'#of-qualidade',titulo:'Qualidade gráfica',texto:'Automático adapta o desempenho; Leve economiza recursos; Alto favorece detalhes.',acao:false},
 {id:'foco',alvo:'#of-foco',titulo:'Foco 3D',texto:'O foco reduz distrações. Tela cheia depende do suporte do navegador.',acao:false},
 {id:'tela-cheia',alvo:'#of-fullscreen',titulo:'Tela cheia',texto:'Amplie a oficina. Se o navegador não oferecer tela cheia nativa, o modo ampliado mantém a bancada maior. Use Sair tela cheia para voltar.',acao:false},
 {id:'salvar',alvo:'#of-save-fast',alternativo:'#of-salvar',titulo:'Salvar projeto',texto:'Salve a peça e seu histórico. No GitHub Pages e no celular os dados ficam neste navegador.',acao:false},
 {id:'manual',alvo:'#of-manual-fast',alternativo:'#of-pdf',titulo:'Manual de fabricação',texto:'Abra o manual com materiais, custos e etapas. Na galeria existe a opção leve, ideal para imprimir pelo celular.',acao:false}
];
const escopos={menus,oficina};
export function premiarGuia(jogo,escopo,id,acaoReal){
 const p=escopos[escopo]?.find(x=>x.id===id);if(!p||!p.acao||acaoReal!==true)return 0;
 const d=jogo.v27??={guia:{}};d.guia??={};const k=escopo+':'+id;
 if(Object.hasOwn(d.guia,k))return 0;d.guia[k]=true;jogo.xp+=2;return 2;
}
export function criarGuia({premiar=()=>{},notificar=()=>{}}={}){
 let ativo=null,alvo=null,card=null,foco=null,escopo='',i=0,token=0;
 const $=s=>document.querySelector(s);const vis=e=>!!(e&&e.getClientRects().length&&getComputedStyle(e).visibility!=='hidden');
 const isMobile=()=>matchMedia('(max-width:800px), (pointer:coarse) and (max-width:1100px)').matches;
 const texto=(tag,t)=>{const e=document.createElement(tag);e.textContent=t;return e;};
 function abrirGaveta(qual){if(!isMobile())return;const painel=$(qual==='op'?'#of-opcoes':'#of-lado');if(painel?.classList.contains('recolhido-v14'))$(qual==='op'?'#of-toggle-op':'#of-toggle-lado')?.click();}
 function escolher(p){if(p.menu&&isMobile()&&p.alvo!=='#bt-casa'&&!vis($(p.alvo)))$('#bt-menu')?.click();if(p.gaveta)abrirGaveta(p.gaveta);return vis($(p.alvo))?$(p.alvo):vis($(p.alternativo||'#az-nao-existe'))?$(p.alternativo):null;}
 function reposicionar(){if(!ativo||!card)return;const r=vis(alvo)?alvo.getBoundingClientRect():null,W=innerWidth,H=innerHeight;const margem=8;foco.hidden=!r;if(r){let l=Math.max(0,r.left),t=Math.max(0,r.top),rr=Math.min(W,r.right),bb=Math.min(H,r.bottom);foco.style.left=l+'px';foco.style.top=t+'px';foco.style.width=Math.max(0,rr-l)+'px';foco.style.height=Math.max(0,bb-t)+'px';}const ch=card.offsetHeight,cw=card.offsetWidth;const abaixo=r?H-r.bottom:0,acima=r?r.top:0;let top,left=r?r.left:(W-cw)/2;if(r&&abaixo>=ch+12)top=r.bottom+8;else if(r&&acima>=ch+12)top=r.top-ch-8;else if(r&&W-r.right>=cw+12){left=r.right+8;top=r.top;}else if(r&&r.left>=cw+12){left=r.left-cw-8;top=r.top;}else top=abaixo>=acima?H-ch-margem:margem;card.style.top=Math.max(margem,Math.min(H-ch-margem,top))+'px';card.style.left=Math.max(margem,Math.min(W-cw-margem,left))+'px';}
 function encerrar(){token++;ativo=null;alvo=null;card?.remove();foco?.remove();card=foco=null;document.removeEventListener('click',clicou,true);window.removeEventListener('resize',reposicionar);window.removeEventListener('scroll',reposicionar,true);document.removeEventListener('keydown',esc);}
 function esc(e){if(e.key==='Escape'&&ativo){e.stopPropagation();encerrar();}}
 function clicou(e){if(!ativo||!alvo||!ativo[i]?.acao||alvo.disabled||!alvo.contains(e.target))return;const atual=ativo[i],t=token; // espere o handler real; não pontue cliques sintéticos do próprio guia.
   if(!e.isTrusted)return;setTimeout(()=>{if(t!==token||!ativo)return;const xp=premiar(escopo,atual.id,true);if(xp)notificar('Controle praticado! +'+xp+' XP');avancar();},150);
 }
 function botao(t,fn){const b=texto('button',t);b.type='button';b.onclick=fn;return b;}
 function mostrar(){if(!ativo)return;while(i<ativo.length&&ativo[i].soMobile&&!isMobile())i++;if(i>=ativo.length){encerrar();notificar('Guia de interface concluído. Continue praticando na Academia.');return;}
   const p=ativo[i],t=++token;alvo=null;card.replaceChildren(texto('small',`Guia da interface · ${i+1}/${ativo.length}`),texto('h3',p.titulo),texto('p',p.texto));
   const rod=document.createElement('div');rod.className='az-guia-acoes';rod.append(botao('Sair',encerrar));if(i>0)rod.append(botao('Voltar',()=>{i--;while(i>0&&ativo[i].soMobile&&!isMobile())i--;mostrar();}));rod.append(botao(p.acao?'Pular (sem XP)':'Entendi / próximo',avancar));card.append(rod);
   // abertura das gavetas/menu não gera XP. O usuário executa os controles apontados.
   alvo=escolher(p);if(alvo){if(alvo.tagName!=='CANVAS'&&alvo.id!=='of-cena')alvo.scrollIntoView({block:'nearest',inline:'nearest'});if(p.acao&&!alvo.disabled)card.insertBefore(texto('small','Toque no controle destacado para avançar.'),rod);else if(p.acao)card.insertBefore(texto('small','Controle indisponível agora. Pule sem XP.'),rod);}else card.insertBefore(texto('small','Controle não visível nesta configuração. Avance sem XP.'),rod);
   reposicionar();requestAnimationFrame(()=>{if(t===token)reposicionar();});
 }
 function avancar(){if(!ativo)return;i++;mostrar();}
 return {iniciar(s){encerrar();if(!escopos[s])return;escopo=s;ativo=escopos[s];i=0;card=document.createElement('section');card.className='az-guia-card';card.setAttribute('role','region');card.setAttribute('aria-label','Aula de interface');foco=document.createElement('div');foco.className='az-guia-foco';foco.setAttribute('aria-hidden','true');document.body.append(foco,card);document.addEventListener('click',clicou,true);window.addEventListener('resize',reposicionar);window.addEventListener('scroll',reposicionar,true);document.addEventListener('keydown',esc);mostrar();},encerrar,ativo:()=>!!ativo,escopo:()=>ativo?escopo:null};
}
