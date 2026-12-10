# Roteiro de aceitação final (a executar)

Marcar somente após executar. A validação computacional acompanha os relatórios; os itens abaixo exigem navegação efetiva. Realizar com uma cópia dos dados, nunca com a única instalação existente.

| ID | Cenário | Resultado esperado |
|---|---|---|
| A01 | Abrir GitHub Pages em Android Chrome e iOS Safari | 17 cartões, sem erros de módulo, sem rolagem horizontal |
| A02 | 360×640, 390×844, 412×915 e paisagem | Bancada visível; gavetas não bloqueiam controles essenciais |
| A03 | Guia de menus e de oficina | Destaque coincide com o alvo; voltar/pular/sair; XP único por ação elegível |
| A04 | Academia: abrir, praticar, repetir e retomar | Capítulos e precisão persistem; sem duplicação de XP |
| A05 | Jogo livre e desafio | Etapas manuais e assistidas diferenciadas; prévia não premia; criatividade não duplica |
| A06 | Completar pelo menos uma peça em cada ateliê | Cada receita é navegável, pode ser salva e reaberta |
| A07 | Manipulação: um dedo e câmera: dois dedos | Sem gesto fantasma, sem mover peça com câmera; cancelamento recupera estado |
| A08 | Rodar, foco, zoom e tela cheia | Controles acessíveis e retorno ao layout anterior |
| A09 | Galeria e exposição 3D | Não altera projeto nem XP; filtros e pesquisa funcionam |
| A10 | Manual ilustrado, leve e HTML | Materiais, custos e passos correspondem à receita; impressão legível |
| A11 | Exportar e restaurar backup em outro navegador | Estado, progresso, XP e grafo recuperados; confirmação antes de substituir |
| A12 | Backup inválido e falta de armazenamento | Mensagem clara; preservação ou indicação explícita de falha na reversão |
| A13 | Instalar PWA e testar modo avião após cache | Abre e salva localmente, OCR/GEP explicitamente indisponíveis |
| A14 | Atualização online do aplicativo | Nova versão após encerrar as abas antigas e reabrir; sem perda do armazenamento |
| A15 | Engenharia reversa de peça real | Candidatos reconstruíveis; ambiguidade e incerteza visíveis |
| A16 | Testar receita de livro | Campos reconhecidos e pendentes distintos; nenhuma etapa inventada |
| A17 | Medir desempenho | Registrar FPS observado, aparelho, tempo de carregamento, memória/temperatura quando disponíveis |
| A18 | Fabricar amostras reais | Comparar aparência, medidas, materiais e consumo, sem presumir precisão física |

Modelo de registro: ID, data, commit/versão, dispositivo, sistema, navegador, resultado (aprovado/reprovado/bloqueado), reprodução, evidência e correção proposta. Não substituir teste real por contagem de ciclos.
