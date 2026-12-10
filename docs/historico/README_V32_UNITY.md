> Registro histórico da V32. A estrutura de distribuição atual está em PUBLICACAO.md; o arquivo ZIP interno foi restaurado como raiz (web/, testes/, docs/).

# Artezão — migração para Unity 3D (V32-U1)

**Idealizado e desenvolvido por Douglas** · douglas.cavasso@opet.edu.br

O Artezão é um jogo e laboratório de artesanato. A finalidade é criar peças em oficinas 3D, aprender ferramentas, experimentar livremente, ganhar incentivos e preparar instruções para reprodução real. O feedback de 08/12/2026 REPROVOU a V31 web: não é aceitável como experiência final, especialmente o Tie-dye, zoom e a ausência de executável nativo. O usuário determinou Unity 3D, não Godot.

## Estado desta entrega (ler antes de abrir)

**Projeto-fonte Unity 6.3 LTS; não é um executável já compilado.** O Unity Editor não está instalado no ambiente de produção desta entrega. Não houve compilação C#, renderização Unity, teste real de mouse/toque, build Windows/Web/Android, instalação nem captura de tela do novo jogo. Não declare aprovado. O arquivo `docs/vitrine-ilustracoes.jpg` é um painel de recursos gráficos, não um print da Unity. As imagens foram renderizadas a partir de geometria própria; não são fotos reais. A primeira bancada migrada em código é Tie-dye; os outros 16 cartões são vitrine e não abrem uma oficina Unity jogável nesta versão.

O pacote legado em `web/`, `testes/` e `docs/` preserva as 17 bancadas e a evolução V32 iniciada antes da reprovação, incluindo grafo, receitas, manuais, economia, edição direta e capturas antigas. NÃO é o substituto final da Unity nem a versão aprovada. Dados e XP dos projetos antigos não são importados automaticamente. Não publicar o legado como se fosse o jogo Unity.

## Abrir e compilar

1. Instale o [Unity Hub](https://unity.com/download). No Hub, instale Unity **6.3 LTS** (versão do projeto: 6000.3.0f1; um patch da mesma linha é aceitável após teste), módulo Windows Build Support e módulo Web Build Support. Android Build Support somente se desejar APK. Aceite os termos/licença aplicáveis no seu computador.
2. Extraia o ZIP. No Hub, **Add / Add project from disk**, selecione a pasta `Artezao_Unity` (contém `Assets`, `Packages`, `ProjectSettings`). Espere a importação. Se surgir erro de importação/compilação, não ignore. O motor usa Built-in Render Pipeline; não converter automaticamente para URP/HDRP.
3. No menu do Editor: **Artezão → 01 • Preparar projeto e abrir cena**. Isso cria a cena `Assets/Scenes/Oficina.unity`, registra o build, produto Artezão e o ícone original. Se solicitado, use Input Manager (Old) ou Both em Player Settings → Other Settings → Active Input Handling e reinicie o Editor.
4. Execute **Artezão → 05 • Testar malhas e pigmento**. Os testes em Unity estão preparados, não executados aqui. Aperte Play e realize o roteiro de `docs/ACEITACAO.md`.
5. **Artezão → 02 • Compilar Windows (.exe)** cria `Builds/Windows/Artezao.exe` e arquivos de suporte, se o Unity compilar e os testes passarem. Mantenha o executável junto a `Artezao_Data`, `UnityPlayer.dll` e demais arquivos da build. Não é BAT, não abre navegador, não requer Unity no PC de quem recebe a build. Confira o ícone no Explorer, barra de tarefas e Alt+Tab. O script opcional `Distribuicao/Artezao.iss` é um instalador Inno Setup a compilar após a build, não um instalador pronto.
6. **Artezão → 03 • Compilar Web (celular)** produz `Builds/Web`. Hospede essa pasta em um servidor HTTPS estático, por exemplo GitHub Pages. Não abra `index.html` via `file://`. A versão Web requer navegador compatível com WebGL 2 e memória suficiente; teste em Android e iPhone físicos. No Editor, Build and Run permite teste local. Não publicar sem validar. **Artezão → 04** permite tentar APK se Android SDK/NDK/JDK e módulo instalados. Windows e Web usam o mesmo projeto; saves locais separados.

## Mecânica Unity — Tie-dye

- Abertura: ferramentas tridimensionais (carretéis, pincéis, frascos) giram e voam sobre a bancada, texto de boas-vindas e pulo opcional.
- Vitrine: 17 imagens grandes, setas, arraste horizontal, nome revelado ao passar o mouse ou tocar. Tie-dye abre a seleção; demais têm aviso explícito de migração.
- Selecione camiseta, blusa, calça, shorts ou tecido e tamanho P/M/G. São dimensões indicativas, não tabela industrial de vestuário.
- Arraste no tecido para enrolar progressivamente ou conclua a preparação assistida. A malha de frente e verso se deforma; o modelo é cinemático, não solver validado de tecido.
- Risque livremente uma linha sobre a peça enrolada. Cada traço válido cria uma amarração na posição e direção indicadas e comprime geometricamente a malha local. Até 32 amarrações. Desfazer remove a última.
- Escolha uma entre dez bisnagas. No desktop o frasco acompanha o ponteiro sobre a bancada, mantenha pressionado/arraste para liberar gotas; no celular toque ou arraste. Gotas animadas atingem a região indicada pelo raycast. Se atingirem roupa, pigmentam vértices originais com difusão radial aproximada e máscara das amarras; se atingirem mesa, deixam manchas sobre a mesa. Não simula fluidos por Navier–Stokes nem absorção medida. Retire as amarras e abra para ver as cores persistirem.
- A câmera ortográfica acompanha o centro da geometria, com zoom limitado, reajuste e giro. PC: roda do mouse e botão direito; celular: pinça; botão Girar alterna o arraste de câmera. As fórmulas foram verificadas fora da Unity; o bug de desaparecimento precisa de reteste real.
- Modo aula é separado, percorre o fluxo de fabricação com orientações e bônus de primeira prática. Ainda não é o tour completo de todos os controles e 17 aulas anteriores.
- Salvar peça concede XP uma vez por peça na sessão. Galeria abre cores salvas em 3D sem ganhar XP. Manual HTML para imprimir, via caminho de dados local no Windows ou download no Web. Não substitui instruções do fabricante do corante. Grafo local registra nós de ações/preferências e transições contadas, junto a eventos resumidos. Não é integração GEP completa do legado. Salvamento desktop em JSON local com backup; Web via PlayerPrefs com limite explícito, sem apagar peças antigas para liberar espaço. Não sincroniza automaticamente aparelhos.
- F12 (Windows/Editor): solicita captura da aplicação, grava em `Application.persistentDataPath/prints`. As capturas atuais serão geradas após execução e devem ser anexadas à documentação; nenhuma está simulada nesta entrega.

## Testes e pendências

`tests/resultado_dados.json`: 15 combinações iniciais de malha fechada e orientação correta, 1.000.000 amostras independentes de deformação geométrica, 1.350 casos de parâmetros da câmera, 22 imagens verificadas, 4 C# com delimitadores estruturais conferidos. Esses testes não compilam o C# nem executam Unity. `Assets/Editor/ArtezaoSmoke.cs` contém testes reais de Unity a executar no Editor e antes dos builds. `web/`, `testes/` e `docs/` contém a auditoria dos fios V32, com 156 receitas e falhas mantidas; ver `docs/ESTADO_E_MIGRACAO.md`.

## GitHub

Publique somente após selecionar licença de autoria, validar os builds, gerar capturas atuais e decidir a distribuição do legado. O `.gitignore` exclui cache, builds e dados de editor. Inclua os `.meta` gerados pelo primeiro import do Unity. Para o público móvel, distribua apenas o build Web via GitHub Pages; não o projeto Unity inteiro. As imagens nesta entrega são próprias e ilustrativas; nenhum asset de jogo comercial foi copiado. Referências funcionais: Tie Dye, Bracelet DIY, DIY Knitting, Knitso, Woodturning 3D, Let's Create! Pottery, Sew 3D, HandMadeDIY. Não declarar associação nem equivalência comprovada.
