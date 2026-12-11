# Artezão — laboratório de artesanato 3D

Idealizado por Douglas. Jogo e laboratório para aprender e simular artesanato passo a passo: tie-dye, filtro dos sonhos, arame, amigurumi, macramê, contas, tricô e mais (17 ateliês). Funciona no **computador** e no **celular**.

## Abrir agora

| Onde | Como |
|---|---|
| **Windows** | Dois cliques em `Abrir-Artezao-Windows.bat` (ou direto em `Artezao.exe`). |
| **Celular pela rede de casa** | No PC: `Abrir-no-Celular-Windows.bat`. A janela mostra um endereço `http://192.168...`; abra no navegador do celular (mesmo Wi-Fi). |
| **Celular pela internet** | Depois de publicar no GitHub Pages (abaixo), abra o endereço `https://SEU-USUARIO.github.io/artezao/` no celular. |
| **Linux** | `./abrir-artezao.sh` (precisa de Python 3 ou Node). |
| **Mac** | Dois cliques em `Abrir-Artezao-Mac.command` (na 1ª vez: botão direito → Abrir). |

**Instalar no celular como aplicativo:** abra o endereço no Chrome (Android) → menu ⋮ → *Instalar app* / *Adicionar à tela inicial*. No iPhone: Safari → Compartilhar → *Adicionar à Tela de Início*. Depois da primeira abertura ele funciona sem internet.

**Instalar no computador:**
- Windows: `Instalar-Artezao-Windows-x64.exe` (nas Releases do GitHub ou em `instalador/saida/`).
- Linux: `sh instalador/linux/instalar.sh` (cria o atalho no menu).
- Mac: dois cliques em `instalador/mac/instalar.command`.

Passo a passo completo, para leigos: [docs/PASSO_A_PASSO.md](docs/PASSO_A_PASSO.md).

## Publicar no GitHub

1. Crie um repositório (ex.: `artezao`) e envie esta pasta inteira (a raiz já tem o `index.html`).
2. No GitHub: **Settings → Pages → Source: GitHub Actions**. O workflow `site.yml` publica sozinho a cada envio.
3. Para gerar os instaladores de Windows, Linux e Mac: crie uma tag `v46` (ou rode o workflow *Gerar instaladores* em **Actions**). Os arquivos aparecem em **Releases**.

## Pastas

| Pasta | O que tem |
|---|---|
| `index.html` | Entrada do jogo (GitHub Pages abre por aqui). |
| `web/` | O aplicativo: telas, motores 3D (`js/`), imagens, three.js local, modo offline (`sw.js`). |
| `lab/` | Páginas de laboratório e comparação (camiseta quadro a quadro, simulação rígida, filtro interativo, mecânicas). |
| `tools/` | Servidor Node, laço automático de ajuste da camiseta (`tools/laco`), gerador da lista offline. |
| `instalador/` | Instalador Windows (Go), scripts de Linux e Mac. |
| `unity/` | Projeto Unity (física sólida de tecido, corda e arame). Ainda não compilado. |
| `testes/` | `node testes/verificar.mjs` confere todos os módulos. Testes antigos em `testes/antigos`. |
| `docs/` | Manual, arquitetura, passo a passo; histórico das versões em `docs/historico`. |

## Desenvolvimento

- Servidor local: `python servidor.py` (ou `node tools/servidor.mjs`), porta 8876. `--lan` libera para o celular.
- Depois de criar/remover arquivos em `web/`, rode `python tools/gerar-sw.py` para atualizar o modo offline.
- Verificação: `node testes/verificar.mjs`.

## Limites conhecidos

- A camiseta do tie-dye ainda está sendo ajustada contra os quadros de referência (laço em `tools/laco`).
- Unity: scripts conferidos só por sintaxe, não compilados.
- Instalador Windows sem assinatura digital (o Windows pode avisar "editor desconhecido").
- Licença do código: a definir pelo autor.

## Atualização V61

Veja [docs/ATUALIZACAO_V61.md](docs/ATUALIZACAO_V61.md). Inclui motores experimentais na tela Tie-dye e bancada de pesquisa.

## Atualização V65

Veja [docs/ATUALIZACAO_V65.md](docs/ATUALIZACAO_V65.md) para a pesquisa de dobragem e a primeira integração transversal. As variantes V65 aparecem quando os binários são preparados com `python tools/exportar-v65.py --calcular`.

## Atualização V66

Veja [docs/ATUALIZACAO_V66.md](docs/ATUALIZACAO_V66.md) para as correções de paletas, String art, enquadramento e testes.

## Atualização V67

[Continuidade de fios e laçadas](docs/ATUALIZACAO_V67.md): revisão de trajetória e regressão de seis ateliês de fios.

## Atualização V68

[Geometria e contato dos materiais](docs/ATUALIZACAO_V68.md).

## Atualização V69

[Costura, bordado, mosaico e String Art](docs/ATUALIZACAO_V69.md).

## Atualização V70

[Indução localizada e estado de fabricação](docs/ATUALIZACAO_V70.md).

## Atualização V71

[Compactação progressiva localizada](docs/ATUALIZACAO_V71.md).

## Atualização V72

[Obstáculos rígidos estáticos](docs/ATUALIZACAO_V72.md).

## Atualização V73

[Joalheria paramétrica de arame](docs/ATUALIZACAO_V73.md).

## Atualização V74

[Joalheria de arame: geometrias de montagem](docs/ATUALIZACAO_V74.md).

## Atualização V75

[Bancada de conformação de arame](docs/ATUALIZACAO_V75.md).

## Atualização V76

[Dobragem sequencial de arame em 3D](docs/ATUALIZACAO_V76.md).

## Atualização V77

[Mesa de auditoria e Academia](docs/ATUALIZACAO_V77.md).

## Atualização V78

[Campanha adversarial com retomada](docs/ATUALIZACAO_V78.md).

## Atualização V79

[Ataques especializados à geometria](docs/ATUALIZACAO_V79.md).

## Atualização V80

[Sessões e persistência](docs/ATUALIZACAO_V80.md).

## V81 — Recuperar rascunhos

Nos Ateliês, o painel Recuperar rascunhos lista cópias locais da criação livre clássica. Recuperar abre uma nova sessão e não substitui o projeto salvo. Salve normalmente na galeria; descarte rascunhos desnecessários manualmente. Não inclui Tie-dye V35, desafios, aulas ou edição direta ainda não aplicada. O armazenamento é por navegador/origem; não é sincronização entre dispositivos. Falhas de armazenamento são avisadas. A concorrência da galeria permanece pendente.

## V82 — Concorrência local

Em caso de conflito de projeto/grafo entre abas, exporte o backup da sessão em edição e recarregue antes de tentar gravar. A proteção não mescla alterações, não sincroniza dispositivos e não cobre o servidor nem XP. Rascunhos continuam independentes e paginados. Bancada: `node testes/ataques-v82.mjs --ciclos=50000`.

## V83 — Progresso e restauração

XP de uma aba desatualizada não é gravado sobre XP diferente já persistido. Exporte o trabalho e recarregue ao receber conflito. É verificação otimista, não uma transação distribuída; não garante proteção para gravações exatamente simultâneas. O descarte de rascunho recusa uma revisão diferente da exibida. Consulte `docs/AUDITORIA-V83.md`.

## V84 — Auditoria geométrica

Validação de coordenadas, medidas e históricos de arame; campanha de propriedades determinística com 100 mil ciclos. Limite operacional de 1 milhão para coordenadas/dimensões e 100 mil pontos por primitiva, não certificação física. Consulte `docs/AUDITORIA-V84.md` e logs Actions.

## V85 — Auditoria de contato e continuidade

Distâncias entre segmentos quase paralelos, continuidade de eixos, validação de transições e obstáculos. Campanha determinística de 100 mil ciclos; consulte `docs/AUDITORIA-V85.md`. Não é CCD exato nem certificação física de tecidos ou ferramentas.
