# Artezão V28 — entrega e aceitação

**Projeto idealizado e desenvolvido por Douglas. Contato público: douglas.cavasso@opet.edu.br.**

Este pacote mantém o código distribuído na V27 e acrescenta transporte de dados entre dispositivos, instalação web experimental e manual HTML autossuficiente. O objetivo é fechar a distribuição e a documentação antes de considerar a aceitação. Não equivale a uma certificação física ou de hardware móvel.

## Roteiro de distribuição

1. Preserve a instalação anterior. Abra Configurações e exporte o backup antes de trocar a versão, endereço, navegador ou porta. Dados de origens diferentes não são compartilhados automaticamente.
2. Extraia o pacote. No Windows use `ARTEZAO.bat` com Python 3 instalado. Linux/macOS: `python3 servidor.py --sem-navegador`, depois abra o endereço exibido. Para rede local privada use `CELULAR.bat` ou `python3 servidor.py --lan --sem-navegador`.
3. Para distribuição pública envie os arquivos à raiz de um repositório e siga o workflow Pages. Apenas `web/` será publicado. Não envie backups ou dados de usuários.
4. Em HTTPS ou localhost, o navegador pode instalar o aplicativo web pelo menu. Uma abertura online bem-sucedida deve preparar o cache; a funcionalidade offline precisa ser confirmada no navegador. O primeiro acesso sem internet não funciona. OCR e GEP locais não são armazenados em cache. O modo offline é destinado à hospedagem estática; projetos do servidor Python não são acessíveis se ele estiver desligado.
5. Em Configurações, selecione um backup JSON e confirme a substituição dos dados atuais. Aceita o formato anterior não versionado e o formato V28, até 12 MB e 300 projetos. Não mescla dados nem sincroniza automaticamente. Em caso de falha de gravação, há tentativa de reversão; guarde sempre uma cópia anterior.
6. Abra a Academia ou o jogo. O modo aula ensina por guia e prática; o jogo dá XP por fabricação, precisão e criatividade, além dos desafios por ateliê. A prévia não concede XP.
7. Salve a peça e abra a galeria. O manual ilustrado e o manual leve continuam presentes. O novo manual HTML é um arquivo independente, com materiais, orçamento e passos, que pode ser aberto e impresso sem a aplicação ou conexão. Não contém imagens 3D.

## Matriz de entrega

| Requisito | Estado do código | Aceitação exigida |
|---|---|---|
| 17 ateliês, 51 modelos, 153 exercícios, 51 capítulos | Implementação experimental herdada | Abrir e completar uma peça por ateliê; conferir manual e histórico |
| Modo aula com destaque de controles e XP | Implementado | Testar guia inteiro, voltar, pular, sair e repetição sem XP duplicado |
| Modo jogo, criatividade, desafios, conquistas | Implementado | Conferir recompensa, progresso e retomada |
| Galeria e exposição | Implementado | Salvar, reabrir, editar e visualizar sem alterar dados |
| Economia | Estimativas editáveis | Conferir unidades, quantidades, taxas e valor de venda |
| Grafo e aprendizado | Registro, recomendações e exploração paramétrica | Conferir persistência, privacidade e separação de dados reais e sintéticos |
| Engenharia reversa | Busca experimental nos 17 ateliês | Fotografias reais com escala e múltiplas vistas; medir erro e ambiguidade |
| OCR e livros | OCR local opcional e gramática limitada | Receitas reais, revisão das linhas não compreendidas |
| Física | Aproximações e diagnósticos | Calibração real, nós, tecidos, juntas, colisões, consumo |
| Portabilidade | Backup e restauração implementados | Transferência entre navegador móvel e desktop; simular falta de espaço |
| PWA | Manifesto e service worker implementados | Instalação, cache, atualização, reinício sem rede e retorno online |
| Mobile | Interface e controles implementados | Android e iPhone físicos; retrato, paisagem, toque, impressão e FPS |
| GitHub | Workflows e documentação | Executar CI, gerar capturas atuais, publicar somente frontend |

## Pendências que não podem ser declaradas resolvidas

- Mimetismo funcional integral dos jogos de referência e manipulação física livre em todos os ateliês.
- Reconstrução de estruturas ocultas a partir de fotografias e interpretação universal de livros.
- Nós fisicamente corretos, solvers convergentes em todos os cenários, encaixe dos olhais e calibração do tingimento.
- Descoberta autônoma de novas leis físicas e autocorreção de código por ataque. A bancada existente é de verificadores determinísticos, não agentes de IA independentes.
- Capturas atuais, uso em dispositivo físico, instalação PWA e desempenho real. A documentação mantém somente o print histórico até obter capturas autênticas.
- E-mail definitivo e escolha de licença geral. O código de terceiros conserva sua licença original; não presumir autorização de redistribuição do código do autor além da autorização que ele fornecer.

## Critério de encerramento

A aceitação deve ocorrer após a entrega dos documentos, com registro separado de testes executados e bloqueios. Uma aprovação de regras não comprova o realismo físico ou a usabilidade. Registre versão, aparelho, navegador, cenário, resultado esperado, resultado observado, imagem quando possível e falha reproduzível. Veja [roteiro de aceitação](ACEITACAO.md).

## Complemento V29
O pacote V29 preserva as funções da V28 e acrescenta criação direta, acabamentos radiais e fallback gráfico. A entrega não certifica mimetismo integral. Veja `MIMETISMO_V29.md` e `PRINTS_V29.md` para a matriz de referência e as capturas executadas. Os testes de aceite em navegador com origem HTTPS/HTTP real, WebGL e celular físico continuam pendentes.
