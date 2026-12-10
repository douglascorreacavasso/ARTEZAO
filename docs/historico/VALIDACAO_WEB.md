# Validação da V27 — publicação e mobile

## Resultado desta rodada

A versão foi extraída diretamente da V26, e os motores existentes foram preservados. Esta é uma candidata para validação do usuário, não uma versão certificada em celulares. O teste visual real permanece bloqueado no ambiente de desenvolvimento.

| Teste executado | Resultado |
|---|---:|
| Verificações computacionais de regras (20 verificadores, 500 mil por ateliê + integração) | 9.000.000, 0 falhas detectadas |
| Configurações de geometria | 1.122 aprovadas |
| Integração do estado 3D | 204 cenários, 9.777 etapas, 549 malhas verificadas |
| Campanha | 8.500 cenários, 660.656 etapas, 0 falhas |
| Jogo V22 | 255 casos, 10.248 etapas, 510 orçamentos, 17.000 gestos sintéticos |
| Academia V23 | 85 configurações, 255 capítulos, 3.416 etapas, 17.000 eventos sintéticos |
| Catálogo V24 | 51 modelos, 153 exercícios, 1.254 etapas, 5.803 pontos |
| Gestos do motor | 100 movimentos com câmera Three.js e retângulo simulado |
| Busca binária de trajetórias | 8.320 comparações aprovadas |
| Controlador mobile V27 | 4 configurações simuladas, 16 verificações de perfil gráfico |
| Armazenamento V27 | 6 cenários de seleção de backend e erro local |
| Guia de interface V27 | 33 passos, 17 ações elegíveis, 33 tentativas de duplicação verificadas |
| Servidor local e dependências | 47 arquivos HTTP, 98 imports locais e 3 rotas GET |
| Sintaxe dos módulos web | Aprovada por `node --check` |
| Navegação real Chromium | **Bloqueada**, antes de validar a primeira tela (360×640) |
| Capturas atuais da V27 | 0; somente print histórico fornecido pelo autor |
| Dispositivo Android/iPhone físico | Não testado |

Os nove milhões de ciclos são verificações computacionais de invariantes, não simulações físicas completas nem agentes independentes de IA. Os números de gestos/controle mobile são resultados de entradas sintéticas ou DOM simulado, não de uma pessoa jogando em um telefone. As suítes têm escopos distintos e podem se sobrepor; não some suas quantidades como total de testes independentes.

## Correções e decisões

- O tutorial da V26 apresentava uma página textual. A V27 acrescenta 33 passos de orientação com destaque dos elementos, incluindo menus e bancada; somente cliques confiáveis nos controles elegíveis rendem o novo bônus de interface.
- O backend anterior era escolhido apenas pelo hostname. A V27 reconhece a API do servidor local por resposta JSON; em hospedagem estática utiliza armazenamento local. A falha de leitura não deve gerar sobrescrita silenciosa naquele adaptador.
- Ajustes no controle das gavetas e restauração de foco da oficina, incluindo uso da instrução no desktop.
- O teste antigo `gestos-v21.mjs` inicialmente falhou porque o objeto simulado não tinha o callback `g.movimento`, obrigatório na implementação atual do motor. Corrigida a configuração do teste e acrescentada conferência de eventos; 100 movimentos passaram. Não foi identificada uma falha equivalente na construção normal do motor (o construtor fornece o callback).
- Caminhos pessoais do servidor GEP foram substituídos por variáveis de ambiente opcionais. Os dados locais e logs históricos não fazem parte do repositório de distribuição.
- Contato X foi mantido como marcador; nenhuma licença geral foi inventada.

## Bloqueio de navegador

A tentativa real com Playwright/Chromium em hospedagem estática por subpasta retornou `Page.goto: net::ERR_BLOCKED_BY_ADMINISTRATOR`. Os recursos HTTP responderam corretamente; a política impediu o início da navegação. Não foi possível verificar pixels, WebGL em funcionamento, disposição dos painéis, FPS, impressão pelo navegador ou toque real. A ausência de erro JavaScript no relatório não equivale a ausência de erros na aplicação, pois ela não chegou a iniciar.

O script `testes/navegador-v27.py` retorna código de erro quando não consegue completar a validação. O workflow `Validar Artezão` prevê Chromium e WebKit, com artefatos de relatório e prints. Não executamos o workflow remoto nesta entrega. Ele pode revelar novas falhas de interface.

## Reproduzir

Consulte `README.md`, `docs/PRINTS.md` e `.github/workflows/validacao.yml`. Os resultados brutos desta rodada estão em `docs/relatorios-v27/`. O roteiro de uso em aparelho físico permanece indispensável antes de afirmar compatibilidade mobile completa.

## V28 — verificações após conclusão dos documentos

Resultados brutos: `docs/relatorios-v28/`. O módulo de entrega passou com 51 projetos em backup versionado e legado, oito entradas inválidas rejeitadas, uma restauração e duas reversões compensatórias em falhas injetadas, 51 manuais HTML e 51 entradas do cache (incluindo a raiz). A inspeção HTTP confirmou 52 arquivos e 101 imports locais. As sete suítes de regressão (`v27-publicacao`, `mobile-ui-v27`, `receitas`, `integracao-v8`, `final-v14`, `v24`, `bancada`) passaram; a última executou 9.000.000 verificações determinísticas, zero falhas detectadas. Sintaxe dos módulos e service worker aprovada. O teste de navegador foi tentado novamente após a documentação, mas retornou `ERR_BLOCKED_BY_ADMINISTRATOR` antes de carregar a página; nenhum print atual foi gerado. PWA, uso offline, restauração entre aparelhos e toque real não foram aceitos em dispositivo. O roteiro `ACEITACAO.md` permanece aberto. Os testes novos não alteraram os solvers físicos nem comprovam mimetismo integral.

## V29 — resultados desta entrega
- 9.000.000 verificações de regras e 1.122 receitas geométricas: zero falhas na rodada executada.
- 204 cenários, 9.777 etapas e 549 malhas: regressão aprovada.
- 105 configurações de edição direta, 633 gestos sintéticos, 3.318 etapas reconstruídas e seis acabamentos: aprovados.
- 37 casos visuais em DOM isolado, 14 edições reais de interface por mouse/toque emulado, 64 PNGs e zero erros JavaScript registrados no relatório final.
- 54 recursos HTTP e 109 imports locais verificados; 40 módulos JS com sintaxe verificada.
- Backup V28: 51 projetos, 8 incompatíveis rejeitados, 2 reversões, 51 manuais HTML e 53 recursos de cache.
- Navegação normal, renderização WebGL, desempenho físico, PWA e teste de aparelho real não aprovados: bloqueio administrativo e WebGL indisponível no ambiente. Não houve execução dos jogos comerciais.
- A autoria e o e-mail foram atualizados conforme autorização do autor; a nota antiga sobre marcador X permanece apenas como histórico da V27.

Reprodução: `node --experimental-loader ./testes/loader.mjs testes/v29-direto.mjs` e `python testes/capturas-v29.py` (Chromium instalado). A validação de origem real continua em `testes/navegador-v27.py`.

## V30
- `resultado_v30.json`: 75 configurações, 2.682 etapas, 36 volumes recuperados, 36 impossíveis rejeitados, 600 malhas amostradas, 21/27 uniões dentro de tolerância, 204 alvos simultâneos, cinco entradas inválidas rejeitadas.
- `resultado_v30_acessorios.json`: 12 colares, 78 pingentes, 27 banhos, 540 etapas, duas entradas inválidas rejeitadas.
- `resultado_v30_capturas.json`: 21/21 casos de interface, zero erros JavaScript registrados; `resultado_v30_costura_visual.json`: 3/3 retestes após correção da costura.
- Regressões de integração (204 cenários, 9.777 etapas), tecidos, fios, pontos, V24, V27 e V28 passaram. `resultado_v4.json`: 9 milhões de invariantes, zero falhas, 1.122 receitas. Não são simulações físicas.
- Projeção Canvas em DOM isolado, sem WebGL ativo ou aceitação em aparelho físico.

## V31
90 configurações/3.558 etapas dos seis editores, 12 configurações de crochê adicionais/1.785 operações; 18/18 testes de interface isolada após correção de cinco casos de sobreposição em paisagem. 1 milhão de distâncias analíticas, 45 cenários de fios (27 completos), 78.643.200 verificações de vértices em 50 quadros, 556.740 pares de segmentos no revestimento localizado. Regressões: 9 milhões de regras, 1.122 receitas, 204 integrações/9.777 etapas/549 malhas, 8.500 campanhas/660.656 etapas; HTTP 60 arquivos/118 imports locais. Worker testado em Node. Ver arquivos JSON e `FISICA_V31.md`. Aceitação integral não aprovada.
