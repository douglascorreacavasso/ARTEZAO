# ARTEZAO — calibração experimental do traçado virtual
Referência nativa: `receita → manual` calcula comprimento; `Estado.aplicarPasso` percorre o desenho; o equivalente nativo observado no frontend `feedback → observar + aprender` persiste experiências aprovadas no aplicativo. Esta bancada usa as mesmas funções, só com grafo independente em memória e IDs `virtual-…`: nenhuma nota de usuário, arquivo pessoal, foco em consumo real, fabricação ou alteração da física.
 
A referência de avaliação soma as distâncias euclidianas entre pontos consecutivos dos fios visíveis no estado final do motor nativo. Ela mede exclusivamente o comprimento da linha central virtual, não consumo de estoque, corte, elasticidade, sobras ou execução física. O candidato compara o número nativo, a média histórica de fator por ofício e regressão regularizada pelo número de etapas/pontos declarados da configuração. A API pede opt-in e só considera aprendizado experimental em configuração coberta; se o resíduo máximo é menor que 0,5%, não recalibra. As mesmas receitas e motores permanecem disponíveis sem alteração.

## Prova no ponto de entrada
```sh
node experiencias/tracado-virtual-v1/prova.mjs
```

- Cinco famílias de receitas virtuais: Tranças, Macramê, Contas, String art e Bordado. 90 configurações de treino (contagens pares e escalas 0,75/1,50); 80 de reserva (contagens ímpares nas mesmas escalas); 45 fora de distribuição (escala 0,50/1/2 e contagens 3/15/23). Split por configuração completa, não por uma família de receita inédita; nenhum resultado é de generalização a nova família.
- O grafo isolado acumulou 90 experiências, 571 nós e 566 arestas; a prova inclui entradas inválidas, duplicidade e abstenção. Não use esse grafo sintético no banco real.
- A regra nativa já coincide com o traçado até erro máximo < 2 × 10⁻¹² unidade de cena. Na reserva, MAE nativo 2,89 × 10⁻¹³, média histórica 1,85 × 10⁻¹³ e candidato abstém em 80 de 80. Diferenças nessa escala são arredondamento, não ganho. O candidato também absteve nas 45 geometrias fora de distribuição.
- Sem promoção, integração de interface, mudança de default, teste de navegador ou validação física. Mantido como relatório comparativo reproduzível e piloto em sombra.
