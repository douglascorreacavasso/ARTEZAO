# V38 — correção de contorno e câmera do Tie-dye

Feedback de 08/12/2026: recorte na parte superior ao abrir, visão diagonal inadequada para tingir e amarrar, deformação visual ainda insatisfatória. A V38 conserva o sistema de etapas, galeria, backup, XP e as demais funções; não substitui a física por um resultado previamente aprovado.

- `tools/roupas-v38.py`: contornos explícitos com triangulação restrita e subdivisão conformante. Frente, verso e fechamento das bordas; 26 tipos, IDs e tamanhos preservados. O contorno antigo rasterizado era uma causa possível de irregularidades, não a única causa confirmada do relato.
- `web/js/tiedye-v35.mjs`: câmera superior a 90° nas etapas de fabricação, retorno à ferramenta após giro de inspeção, enquadramento final frontal. A abertura repõe o buffer original quando não há amarras; atlas UV e índices não são modificados pelo movimento. A demonstração não cobre automaticamente a apresentação final.
- `web/sw.js`: cache atualizado. Instalador da edição web compilado novamente; não é player Unity nativo, não possui assinatura digital, não foi executado em Windows real.
- Teste geométrico V38: 1.170 configurações, 3.510.720 faces examinadas, 936 amarras e compressões, 50 limites aplicados, zero falhas nos critérios testados. Estes critérios não equivalem a colisão contínua de todos os triângulos, conservação de comprimento real do tecido ou aprovação visual.
- Fluxo em Chromium isolado: desktop e toque emulado, Canvas alternativo; WebGL ativo e aparelhos reais não verificados. Veja `tests/resultado_v38_browser.json` e capturas `docs/prints/atuais-v38`.
- Laboratório independente: 50 candidatos geométricos comparáveis da mesma camiseta; 20 casos de cada um dos outros 16 ateliês, reproduzindo estados da primeira operação do V37. O feedback do jogador decide a promoção das hipóteses; nenhum dos 50 candidatos é instalado automaticamente no jogo.
