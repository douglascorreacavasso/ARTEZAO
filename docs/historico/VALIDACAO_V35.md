# V35 — Evidências e pendências

Autor do projeto: Douglas (douglas.cavasso@opet.edu.br).

## Implementação observada no código
- `index.html` equivale a `web/index.html` com base relativa `./web/`. 17 imagens locais `web/imagens/atelies`.
- `web/js/tiedye-v35.mjs`: malha frontal/traseira, UVs em dois lados do atlas, pintura por `Raycaster`, deformação geométrica, amarrações e gotas visuais. `CanvasTexture` e `MeshPhysicalMaterial` quando WebGL está disponível. Sem WebGL, Canvas usa a projeção das faces e a textura amostrada. Não é PBR.
- `web/js/motor.js`: normal map procedural para fibras, sheen e distância de câmera limitada conforme a receita.
- Unity: `Assets/Scripts/GarmentCloth.cs` e `Assets/Resources/Artezao/ClothVertex.shader`: textura dinâmica e material de tecido; código não compilado no Editor.
- `Instalar-Artezao-Web-x64.exe`: binário PE Windows x64, não assinado. Embute o ZIP de arquivos locais e executável iniciador com ícone, com UI de instalação WinForms via PowerShell do sistema. Não instala Unity, Edge ou Python automaticamente. O jogo abre como janela de aplicativo Edge. Nenhum teste Windows real ou antivírus foi realizado.

## Resultados desta rodada
Ver `tests/resultado_v35_browser.json`, `tests/resultado_v35_uv.json` e `tests/resultado_v35_distribuicao.json` (quando gerados pela bancada). As capturas `docs/prints/atuais-v35` são resultados reais do Chromium isolado, não da Unity. A navegação foi carregada por rotas HTTP emuladas no teste, não por um celular físico.

## Limites
- Não há prova de fidelidade visual aos jogos comerciais, nem reconstrução integral dos 17 motores especializados. A malha de roupa é gerada geometricamente, não esculpida no Blender; deformação não resolve todas as colisões. O pigmento mistura por aproximação de cor, sem química/capilaridade calibrada.
- Sem WebGL no ambiente, não se pode aprovar os shaders PBR ou declarar 60 FPS.
- Unity Editor, build Windows Unity, build Unity Web e testes em Android/iPhone físicos ainda pendentes.
- Instalação, execução, atalhos e desinstalação Windows ainda precisam de teste real. Políticas de PowerShell/Windows podem impedir a edição web; não contornar proteções.
- Fotografias de referência comerciais não foram copiadas para o repositório. As 17 imagens são ilustrações próprias.
