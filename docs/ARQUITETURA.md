# Arquitetura e desenvolvimento

**Autor:** Douglas. **Contato:** douglas.cavasso@opet.edu.br.

## Objetivo

O Artezão combina jogo educativo e simulação de fabricação. As operações de uma receita produzem o estado virtual 3D, alimentam instruções e manuais e podem ser relacionadas ao aprendizado. O motor mantém parâmetros e etapas; a representação não constitui certificação física.

## Camadas do sistema

```mermaid
flowchart TD
    U[Usuário] --> A[Academia e guia de interface]
    U --> J[Modo jogo: livre e desafios]
    A --> C[Catálogo e exercícios]
    J --> C
    C --> R[Receitas e micro-operações]
    R --> E[Estado operacional e motor Three.js]
    E --> M[Manuais e galeria]
    E --> P[XP e prática]
    P --> G[Grafo de conhecimento local]
    R --> G
    G --> S[Recomendações e calibração]
    S --> A
    F[Imagem ou livro] --> V[Engenharia reversa e candidatos]
    V --> R
    R --> O[Orçamento e preço sugerido]
```

| Arquivo/módulo | Função |
|---|---|
| `web/index.html`, `web/artezao.css` | Interface responsiva, navegação e layout retrato/paisagem |
| `web/js/app.js` | Controle da aplicação, oficinas, sessões, manuais, galeria e fluxo de persistência |
| `web/js/motor.js` | Estado, trajetórias, malhas Three.js, câmera, gestos, demonstração, capturas |
| `web/js/receitas.mjs` | Catálogo de geradores e receitas dos 17 ateliês |
| `web/js/fios-v9.mjs`, `fisica-v10.mjs`, `fisica-v16.mjs`, `tecidos-v12.mjs` | Experimentos de fios, colisões, tecido e articulações |
| `web/js/pontos-v11.mjs`, `oficina-v15.mjs`, `editor-v15.mjs` | Pontos, regras e edição livre |
| `web/js/conhecimento.mjs`, `operacional.mjs`, `integracao-v8.mjs` | Grafo semântico, operações e histórico |
| `web/js/reversa-v*.mjs`, `painel-v21.mjs`, `validacao-v17.mjs` | Imagens, vistas, candidatos e reconstrução experimental |
| `web/js/livro-v20.mjs`, `livro-v22.mjs` | Interpretação de campos e receitas escritas |
| `web/js/jogo*.mjs`, `academia-v23.mjs`, `academia-v24.mjs` | XP, capítulos, conquistas, treinamento, catálogo e orçamento |
| `web/js/planejamento-v25.mjs` | Recomendações, planejamento de orçamento e intervalos de mandala |
| `web/js/mobile-v19.mjs`, `mobile-v26.mjs` | Gavetas, tela cheia, qualidade adaptativa e controles |
| `web/js/aula-interface-v27.mjs` | Guia apontando elementos reais, passos de leitura e ações com XP único |
| `web/js/publicacao-v27.mjs` | Seleção de backend local ou persistência estática, erros e proteção de gravação |
| `web/vendor/three/` | Dependência Three.js distribuída localmente, com licença original |
| `servidor.py` | HTTP estático, projetos e grafo em JSON, OCR local e ponte opcional GEP |

## Implantação e armazenamento

O build é estático: GitHub Pages publica `web/`, sem servir `servidor.py` ou `dados/`. Os imports de módulos são locais/relativos; a aplicação aceita a subpasta do repositório. O frontend usa localStorage para hospedagens estáticas e acessos móveis pela LAN. Em localhost, consulta `./api/saude` e usa o backend somente quando ele responde no formato esperado. Em caso de erro de gravação, informa falha; um armazenamento local corrompido não é sobrescrito silenciosamente pelo mesmo adaptador. O backup é exportável, mas não há sincronização entre dispositivos nem importação automática.

O servidor padrão escuta apenas no loopback. `--lan` expõe os arquivos estáticos na rede privada, mantendo as rotas de API restritas ao loopback. Não é um servidor público com autenticação. Para GEP local opcional, defina `ARTEZAO_GEP_ARQ` (arquivo SQLite) e `ARTEZAO_GEP_LIB` (diretório do módulo `gep.py` compatível). Não há dependência obrigatória do Nerael ou de caminhos pessoais. O OCR exige Tesseract instalado no PATH e pacote de idioma `por`.

## Contribuições e pendências

Faça alterações com testes específicos: preserve o contrato das receitas, o diário de execução, o XP e as dependências do grafo. Separe conhecimento inicial, hipótese sintética e observação real. Em cada alteração de interface, valide retrato, paisagem, desktop, toque, mouse, foco, abertura/fechamento de gavetas e persistência. Não apresente testes de geometria como validação física ou teste de aparelho real.

Pendências: fidelidade de nós e tecidos, colisões e juntas complexas, reconhecimento de estruturas ocultas, interpretação ampla de receitas, autodesenvolvimento de regras, paridade com jogos comerciais, validação visual de dispositivos físicos e acessibilidade completa. As suítes atuais não constituem auditoria de segurança ou certificação de fabricação.

## Distribuição V28

`web/js/entrega-v28.mjs` valida/restaura backups e gera manuais HTML. `web/manifest.webmanifest` e `web/sw.js` definem instalação e cache estático por escopo. A restauração usa gravações sequenciais com tentativa de reversão; não é transação distribuída. O cache não inclui APIs, backups nem dados pessoais.

## V29
`mimetismo-v29.mjs`: edição direta por raios no plano frontal, histórico de até 40 ações e compilação pelas receitas existentes. `acabamento-v29.mjs`: suavização radial monotônica para madeira e cores/estampas por faixa. `motor.js`: fallback Canvas através de `Gif` e `Estado`, mantendo os mesmos eventos e contratos de etapa; não substitui a física.
