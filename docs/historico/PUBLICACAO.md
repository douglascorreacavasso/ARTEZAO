# Distribuição nativa e GitHub — V34

## Resultado pretendido e estado

Não existe binário compilado neste ZIP. Unity 6.3 LTS (`6000.3.0f1`) e Inno Setup são necessários no ambiente de build, **não no aparelho do jogador**. O pipeline foi preparado, não executado. Não publicar a migração como finalizada.

### 0. Publicar a página agora, sem esperar Unity

- Envie todos os arquivos da raiz, incluindo `index.html`, `.nojekyll`, `.github`, `web/` e `site/`.
- Settings → Pages → Deploy from a branch → `main` → `/ (root)` → Save. Não precisa criar uma pasta `docs` para hospedar o índice nem rodar Unity.
- Alternativa (recomendada para publicar uma seleção de arquivos): Settings → Pages → GitHub Actions. Execute **Publicar site raiz do Artezão (sem build Unity)**. A página inclui botão da versão web anterior, documentação e capturas históricas. Para publicar Unity posteriormente, selecione GitHub Actions e siga a etapa 1. Não execute a ação estática depois de publicar Unity, a menos que queira retornar intencionalmente à página sem build.
- GitHub Pages não executa `servidor.py`. O frontend anterior usa armazenamento do navegador; OCR local e GEP externo continuam dependentes do servidor opcional.

### 1. Compilar automaticamente no GitHub

1. Crie um repositório e envie todo o conteúdo da raiz incluindo `.github`, `Assets`, `Packages`, `ProjectSettings`, `Distribuicao`, `index.html`, `.nojekyll`, `site`, `web`, `testes`, `docs` e `tests`. Não envie `Library`, segredos, backups pessoais ou builds enormes. Não escolha licença geral sem decisão do autor.
2. Configure uma licença Unity compatível com CI conforme https://game.ci/docs/github/activation/; utilize os secrets necessários (`UNITY_LICENSE`, `UNITY_EMAIL`, `UNITY_PASSWORD` ou `UNITY_SERIAL` conforme licença). Nunca digite senhas no código. O e-mail público de contato não é uma credencial de CI. O runner utiliza GameCI e a versão declarada no projeto; pode haver indisponibilidade de imagem/módulo ou custo da conta/serviço. Caso isso ocorra, use a rota local abaixo.
3. Actions → `Compilar Unity, instalador Windows e publicar Pages` → Run workflow. Na primeira vez, deixe `publicar` desmarcado. A Action tenta compilar Windows x64 e Web em jobs separados, verificar a existência dos arquivos essenciais, e executar Inno Setup num runner Windows. Baixe o artefato `instalador-windows` e `unity-WebGL`. Não considerar o botão de workflow prova de compilação.
4. Instale a prévia em Windows de teste, confira ícone no Explorer e barra de tarefas, atalhos, desinstalação, abertura, zoom, controles e persistência. Sirva a pasta Web por HTTP/HTTPS, teste Android/iPhone. Preencha `docs/ACEITACAO.md`. Os outros ateliês ainda não estão migrados: não marcar aprovado integralmente.
5. Para divulgar uma prévia de forma deliberada, habilite Pages em Settings → Pages → Source: GitHub Actions. Rode novamente na branch `main`, marcando `publicar`, somente se aceitar a distribuição experimental. O fluxo criará a pré-release com instalador, hash SHA256 e ZIP Web, e publicará a vitrine com links para o jogo e a release efetiva. A página não depende do servidor Python. A URL é a fornecida pelo próprio GitHub, não uma URL inventada no pacote.
6. Verifique a pré-release e a página publicada. O instalador não tem assinatura digital própria; providencie certificado de assinatura se desejar evitar avisos de reputação. A desinstalação não deve apagar a pasta de dados do jogo. Não confundir a prévia com a versão aprovada.

### 2. Compilar no Windows do desenvolvedor

- Instale Unity Hub pelo site oficial https://unity.com/download e o Editor na versão do projeto com módulos Windows Build Support e Web Build Support. Ative sua licença. Instale Inno Setup 6 ou 7 pelo site oficial https://jrsoftware.org/isdl.php. 
- Feche Unity Editor se aberto. Em PowerShell na raiz: `./Distribuicao/GERAR_RELEASE.ps1`. Se os programas não forem localizados: `./Distribuicao/GERAR_RELEASE.ps1 -UnityExe 'C:\caminho\Unity.exe' -InnoExe 'C:\caminho\ISCC.exe'`. Se o PowerShell bloquear scripts, use os menus do Unity (Preparar, Compilar Windows, Compilar Web) e abra `Distribuicao/Artezao.iss` no compilador Inno Setup. Não desative proteções.
- Saída Windows: `Builds/Windows/Artezao.exe` + todos os arquivos de suporte. Saída do instalador: `Builds/Installer/Artezao-Instalador-Windows-x64.exe`. Web: `Builds/Web/index.html` + pasta Build. Logs: `Builds/Logs`.
- Para publicar manualmente uma prévia já testada, crie uma release no GitHub, anexe o instalador e o ZIP Web, então execute `python Distribuicao/montar_site.py --web Builds/Web --repo DONO/REPO --tag v33.0.0-preview.1 --out .site-build` (use o tag real). Publique **somente** a saída `.site-build` via fluxo Pages autorizado. Não use o diretório de fontes como build Web Unity.

## 3. Preservação

O site original permanece em `web/`; os lançadores BAT da raiz são apenas históricos. Os arquivos antigos não foram convertidos magicamente para Unity: migrar as capacidades exige adaptação e teste individual. Guarde os dados anteriores e faça backup. Nenhum script deste pacote copia, apaga ou sincroniza saves antigos automaticamente.

## Referências oficiais

- https://docs.unity3d.com/Manual/CommandLineArguments.html
- https://game.ci/docs/github/builder/
- https://game.ci/docs/github/activation/
- https://jrsoftware.org/inno-setup/documentation/topic_compilercmdline.htm
