# V39 — enrolar do Tie-dye por mimetismo do jogo de referência (08/12/2026)

## Onde o motor V38 errava
- `dobrarLimitado` não enrolava: girava os pontos no máximo ~95° com um redemoinho gaussiano, encolhia tudo por igual (×0,52) e somava ondas de seno. A silhueta da roupa continuava visível, só "borrada" (é a imagem que o douglas mandou).
- `dobrarSeguro` + `auditarTecido` proibiam sobreposição de camadas e triângulos virados; um rolo de verdade é feito de camadas sobrepostas, então a "segurança" cortava o giro.
- A malha (225 a 1.161 pontos) era grossa demais para pregas.
- A tinta pintava só o ponto de UV atingido; no jogo/real a tinta encharca todas as camadas da fatia, por isso a espiral aparece ao abrir.

## O que mudou (`web/js/enrolar-v39.mjs`)
- `malhaDensa`: subdivide a face da frente 2× (16× triângulos; camiseta 14.817 pontos).
- `enrolarEspiral`: centro preso, anéis puxados para um disco; o excesso de circunferência (2πr → 2πρ) vira 7 pregas que sobem e deitam no sentido do giro; giro cresce do centro para fora. f=0 devolve a peça plana exata.
- `caminhoFaixa` + `encaixarNoCentro`: elástico abraça o rolo inteiro passando pelo centro; toque na mesa = elástico na próxima linha-guia (3 linhas = 6 fatias).
- `tingirCamadas` + `pingoCamada`: tinta atravessa as camadas sob a gota; vales das pregas recebem pouca tinta (raios brancos).
- Etapas como nas fotos: gesto ∞ (ou círculo) para torcer, linhas-guia pretas na mesa, mergulho do rolo numa bacia de água, cartão final com 3 estrelas (Criatividade, Técnica, Cores) e confete.

## Medido (`testes/v39-enrolar.mjs`, 26 roupas × 3 tamanhos × 2 centros = 156)
| | V38 | V39 |
|---|---|---|
| raio do rolo / raio da peça plana (menor = mais enrolado) | 0,581 | 0,356 |
| redondez vista de cima (1 = círculo) | 0,239 | 0,877 |
| auditoria (finito, espessura, acima da mesa) | — | 156/156 |
| elásticos que abraçam o rolo | — | 468/468 |
| custo por quadro | — | 4,0 ms (Node) |

Fluxo completo rodado no Chromium sem tela (enrolar → 3 elásticos → 6 cores → banho → cortar → abrir → 3 estrelas), capturas em `docs/prints/v39_*.png`. Não testado em celular real nem com GPU real; não é solver físico.

Ainda não feito: dobra "rolo/sanfona" (listras verticais da foto), demais ateliês.

## V39b (douglas 08/12 18h25)
- Rolo GROSSO: o topo vira rolinhos com sulcos fundos e parede lateral (altura ≈ 0,6 do raio); elásticos afundam o rolo.
- Enroladinho tipo massa (`enrolarRolo`): franzido para o meio + enrolado em espiral com camada de malha de 5 cm de modelo; resultado = listras.
- Fios: espiral 2 a 8; enroladinho 2 a 16. 24 cores. 34 peças (novas: bandana, ecobag, meia, fronha, body/maiô, molde de boné, camiseta infantil, babador).
- Banho: 3 imersões com fervura (bolhas) e chacoalhada entre elas.
- Medido: 204 configurações (34 peças × 3 tamanhos × 2 centros): auditoria 204/204, redondez 0,81 (V38: 0,21), elásticos 609/612 (3 falharam).
- Fluxo completo rodado no navegador sem tela nas duas dobras.
- 16 outros ateliês: `web/js/passos-v39.mjs` + `web/passos-v39.html?a=N` geram o passo a passo 3D com volume (proposta para aprovação, ainda não ligado às bancadas).

## V39c (douglas 08/12 18h50: reprovado, "malha muito grossa")
- Rolo refeito por comparação lado a lado com a foto de referência, em 6 rodadas de 3 a 7 variações (web/variacoes-v39.html).
- Escolhida: 6 braços largos em espiral, pouca base, borda do tecido descendo redonda até a mesa (sem parede de "bolo"), sombra nos vincos.
- A torção do tecido (1,1 volta) é separada da torção visível dos braços (0,6 volta): o rolo fica parecido com a foto e a camiseta aberta mostra a espiral.
- Medido: parte escura dos vincos 12% (foto 4%), contraste 31 (foto 27). Fluxo completo da espiral rodado de novo sem erro.

## V41 = V39d + o que serviu da V40 (outra IA) — 08/12 20h
- Aproveitado: `mimetismo-v40.mjs` (paletas reais e notas por ateliê, fases Base/Estrutura/Detalhes/Acabamento) e os 3 scripts Unity (`MimetismoV40.cs`, cor do cordão, tecido branco puro, campo refReal).
- Corrigido na V40: as fases usavam `find()` e todos os passos ficavam "Base" (Tricô 80/80); agora `findLast()` dá Base 12 · Estrutura 44 · Detalhes 16 · Acabamento 8.
- A V40 partiu da V39c: não tinha o fio torcido nem os pontos reais da V39d; mantidos os da V39d.
- A V40 não mexia no motor da camiseta. Dela só entraram as 5 cores neon no início da paleta (agora 33 cores).
- Paletas reais aplicadas no passo a passo 3D; Torno corrigido para torno de MADEIRA (bloco entre pontas, goiva, aparas, verniz), como a bancada do app ("remover faixa"), e não roda de oleiro.
- Suíte `testes/receitas.mjs`: 1.122 cenários OK. Scripts Unity não compilados aqui (sem Unity no ambiente).

## V42 (08/12 noite)
- Camiseta: tecido mais grosso e amassado para o centro (CFG_ESPIRAL B2: 5 pregas, braço 1.4, disco .22, rugas .02, contorno .35).
  Agora a peça aperta ANTES de terminar de girar (compressão adiantada: er=1-(1-f)^2.2). Auditoria 204/204, faixas 612/612.
- Filtro dos sonhos: técnica real (meia-volta). Nó no topo, laçadas no aro por fora→por dentro, depois no MEIO do fio anterior.
  A tensão é calculada (menor comprimento de fio, Weiszfeld), e as voltas antigas ficam travadas pelo atrito. Página: web/filtro-interativo-v41.html.
- Wire wrapping: o arame é projetado na superfície da pedra + raio do arame (encosta). A folga média medida é 0,003 (o raio do arame é 0,022).
- Unity (Assets/Scripts/Fisica, NÃO compilado aqui):
  - Solidos.cs (SDF mesa/elipsoide/toro/collider + contato com atrito)
  - CordaPBD.cs (fio/arame com comprimento, dobra, autocolisão e apertar)
  - TuboMalha.cs
  - TecidoGrossoPBD.cs (tecido grosso com autocolisão e garfo que torce apertando; elásticos)
  - ArameNaPedra.cs
  - FiltroDosSonhos.cs (clique no aro ou no fio, ponta pendurada)
  - BancadaFisicaV42.cs (cena de teste com teclas 1/2/3)

## V43 (09/12)
- Camiseta comparada quadro a quadro com 7 imagens do jogo de referência (página web/quadros-v43.html).
  - Novo motor `enrolarEspiralV43`:
    - o centro gira mais que a borda, o que forma o catavento;
    - a peça encolhe mantendo o contorno da roupa (as mangas e a barra viram abas);
    - o tecido que sobra vira gomos roliços com sulco estreito;
    - a sombra aparece só no fundo do sulco;
    - a malha é grossa e desce arredondada na borda.
  - A tinta aberta forma espiral, com as linhas brancas dos sulcos.
  - Auditoria: 264/264 configurações. Faixas: 787/792.
- +10 peças (44 ao todo): Sunga, Cueca boxer, Calcinha, Biquíni (top), Vestido tubinho, Vestido de alça, Macacão, Jaqueta, Tênis de lona (cabedal), Gorro.
- Filtro dos sonhos com aro de várias formas: círculo, triângulo, quadrado, retângulo, pentágono e hexágono. As laçadas ficam espaçadas por igual no perímetro, e a mão puxa o fio para o centro no aro reto.
  - Página interativa com seletor de forma.
  - Unity: FiltroDosSonhos.Lados / Retangulo.

## V44 (09/12) — malha rígida (diagnóstico do douglas)
- Medido: a V43 deformava a malha. O comprimento das arestas mudava 86,7% em média, com 6.300 arestas esticadas e 3.656 encolhidas acima de 10%.
- Novo `js/tecido-rigido-v44.mjs`, com a mesma ideia da folha do programa ORIGAMI: as arestas têm comprimento fixo, e o pano só dobra.
  - Ângulo mínimo de dobra e rigidez de dobra (malha grossa).
  - Autocolisão com espessura: as camadas empilham e não se atravessam.
  - Mesa com atrito.
  - Garfo que prende só o centro inicial; o giro arrasta o pano em volta e a mão empurra a borda.
  - Esticamento medido: cerca de 2%.
- Página `web/sim-v44.html?o={...}` compara com os 7 quadros do jogo. Os quadros 2 a 4 batem (catavento). O final ainda fica amassado, sem a espiral organizada.
- Desempenho: cerca de 170 ms por passo com 3.825 pontos no navegador. Ainda não dá para usar em tempo real na bancada; falta otimizar (worker ou Unity).
- Amigurumi refeito: receita real de bola em crochê (anel mágico com 6 pontos baixos, aumentos até 36, voltas retas, diminuições até 6). Cada ponto é um "V" de fio grosso com a corrente de cima, e tem enchimento por dentro.
- Variante 'encurta' 0,7: o alcance do arrasto diminui conforme a peça compacta, e o final fica redondo (esticamento 1,4%). Parâmetros: emp .001, atr .9, dobra .2, nivel 1, iter 16, arr .5, alc .3, am .5, enc .7.

## V45 (09/12) — laço automático da camiseta (roda no PC)
- `tools/laco/laco-v45.mjs` (ou `LACO_CAMISETA.bat`): simula a torção com a malha rígida, fotografa os 7 momentos de cima e compara com os 7 quadros do jogo.
  - Compara contorno (correlação circular), vincos em espiral (espectro angular em 3 anéis), sombras, compactação e esticamento.
  - Muda 1 a 3 parâmetros por ciclo (17 no total, incluindo os vincos fixos em espiral). Guarda só o que melhora.
- Saídas: `melhor.json`, `ciclos.csv`, `saida/melhor_*.bmp`, `RELATORIO.html` e `web/js/cfg-camiseta-v45.json`. Retoma de onde parou.
- Medidas do jogo em `tools/laco/jogo_features.json` (geradas por feat_jogo.py a partir de web/ref_jogo).
- Vincos fixos em espiral (`marcarVincos`): o pano dobra só nas linhas marcadas, como no origami.
