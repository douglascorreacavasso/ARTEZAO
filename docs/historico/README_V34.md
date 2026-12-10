# Artezão — jogo e laboratório de artesanato 3D

**Idealizado e desenvolvido por Douglas** · [douglas.cavasso@opet.edu.br](mailto:douglas.cavasso@opet.edu.br)

![Ilustrações próprias da vitrine, não prints da Unity](docs/vitrine-ilustracoes.jpg)

O Artezão reúne criação artesanal, aprendizagem por aulas, desafios, criatividade, galeria e preparação de receitas para fabricação. A V31 web foi reprovada pelo autor; o projeto migra para Unity 3D sem apagar o desenvolvimento anterior.

## Estado real: V34, estrutura raiz restaurada

**Este pacote é código-fonte e automação de distribuição, não contém o instalador compilado.** O Unity Editor não está instalado no ambiente que montou o pacote. Não foi produzida build executável nem Web Unity, e não houve execução do pipeline no GitHub. A V32 tinha fonte Unity e receita Inno Setup, não instalador pronto. A V31 tinha arquivos GitHub e frontend web, não executável nativo. A migração Unity ainda contém a primeira bancada Tie-dye em código; as demais 16 ainda precisam ser portadas. Não confundir preservação do legado com integração funcional na Unity.

| Pasta | Conteúdo |
|---|---|
| `Assets/`, `Packages/`, `ProjectSettings/` | Projeto Unity 6.3 LTS, imagens, abertura, vitrine e bancada Tie-dye |
| `Distribuicao/` | Ícone, receita do instalador, script local de build e gerador do site |
| `.github/` | Actions de compilação, instalação, Pages, Releases e validação; modelos de issues/PR |
| `index.html` e `site/` | Página de apresentação e distribuição, com detecção Windows/celular e links somente quando configurados |
| `web/`, `testes/`, `servidor.py`, `ARTEZAO.bat`, `CELULAR.bat` | Todo o código anterior restaurado, 17 ateliês, aulas, economia, galeria, grafos, testes, documentação e capturas históricas |
| `docs/` | Estado, aceitação e publicação Unity |

## Publicação imediata pela raiz

O `index.html` fica **na raiz do repositório**, junto do README, `.github`, `.nojekyll`, `web/`, `testes/` e do projeto Unity. Envie o conteúdo da raiz, sem envolver tudo em uma subpasta. No GitHub, em Settings → Pages → Deploy from a branch, escolha `main` e `/ (root)`. A página pública abre sem compilação, oferece a versão web anterior, e não anuncia um instalador inexistente. Alternativamente, selecione GitHub Actions e execute **Publicar site raiz do Artezão (sem build Unity)**; essa opção publica somente os recursos públicos selecionados. Depois de publicar uma build Unity, não execute a ação estática para não substituir a prévia por uma página sem build.

O atalho `ARTEZAO.bat` e `CELULAR.bat` estão de volta na raiz para compatibilidade com a versão web anterior; **não são o executável Unity**. O novo `GERAR_INSTALADOR.ps1` chama a compilação nativa e o empacotamento quando Unity/Inno Setup estão instalados. O arquivo `.exe` compilado ainda não está disponível.

## Para quem vai jogar

Depois de uma build e pré-release publicadas, o site oferecerá `Artezao-Instalador-Windows-x64.exe`, instalador único que inclui o player Unity, DLLs, pasta de dados e recursos do jogo. O jogo abre como `Artezao.exe`, com ícone, sem navegador, BAT, Python ou Unity Editor no computador do jogador. O instalador cria atalhos e desinstalador. Pode haver requisitos do sistema, como versão de Windows e drivers gráficos compatíveis. No celular, a versão Web abre em navegador compatível com WebGL 2. Nenhum download ou instalação é anunciado antes de uma build existir. Não há instalador para macOS ou Linux nesta entrega.

## Para o desenvolvedor

**GitHub:** envie o conteúdo desta pasta (inclusive `.github`) a um repositório. Consulte [publicação passo a passo](docs/PUBLICACAO.md). A Action `Compilar Unity, instalador Windows e publicar Pages` é manual. Com a licença Unity apropriada configurada, ela tenta compilar as duas plataformas e o instalador, disponibilizando os artefatos para teste. Somente se você marcar `publicar` e estiver na branch `main` ela cria uma pré-release e publica o site no Pages. A licença geral do código ainda é decisão de Douglas.

**Windows local:** instale Unity Hub, Unity `6000.3.0f1` ativado com módulos Windows/Web e Inno Setup. Abra PowerShell na raiz e execute `./Distribuicao/GERAR_RELEASE.ps1` (ou use o menu Artezão no Editor e o compilador Inno Setup). O instalador é gerado em `Builds/Installer/Artezao-Instalador-Windows-x64.exe`. Feche o Editor antes do script para evitar bloqueio do projeto. Não desabilite políticas de segurança. A [documentação da V32](docs/README_V32_UNITY.md) explica o controle do jogo, edição da cena e receitas.

## Documentação e evidências

- [Publicação e instalador](docs/PUBLICACAO.md), [aceitação](docs/ACEITACAO.md), [migração](docs/ESTADO_E_MIGRACAO.md), [validação V33](docs/VALIDACAO_V33.md).
- [Manual anterior completo](docs/MANUAL.md), [arquitetura anterior](docs/ARQUITETURA.md), [mimetismo V31](docs/MIMETISMO_V31.md), [física V31](docs/FISICA_V31.md).
- [Capturas históricas V29](docs/PRINTS_V29.md), [V30](docs/PRINTS_V30.md), [V31](docs/PRINTS_V31.md). Não representam execução Unity. Capturas atuais serão necessárias na aceitação.

O modo aula e o modo jogo com criatividade e desafios, o grafo, os manuais, a galeria e a economia artesanal devem permanecer como requisitos da migração. Nenhuma licença de terceiros ou propriedade de jogos comerciais é reivindicada. Consulte `THIRD_PARTY_NOTICES.md`.
