# V34 — restauração da raiz

- `index.html` na raiz; `.nojekyll` e arquivos básicos GitHub disponíveis.
- A pasta `web/`, `testes/`, `servidor.py` e os dois BAT foram restaurados sem alterações de conteúdo. Os arquivos `Assets/`, `Packages/` e `ProjectSettings/` também foram comparados à V33. Total: 156 arquivos verificados byte a byte.
- 5 grupos de testes de distribuição e 5 cenários sintéticos de página aprovados. 13 requisições de links/recursos do índice em subpasta `/artezao/` retornaram HTTP 200. 63 recursos web, 121 imports locais e 3 consultas GET conferidos.
- Simulação de `git add` confirmou que os arquivos essenciais, incluindo índice e workflows, não estão ignorados. `tests/resultado_v34.json` registra a bancada.
- O site estático pode ser publicado sem Unity, mas o jogo web anterior não substitui a migração Unity. Nenhuma compilação Unity, instalação Windows, publicação GitHub ou validação física móvel foi executada. Nenhum EXE foi produzido.
