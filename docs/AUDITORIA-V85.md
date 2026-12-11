# Auditoria V85 — contatos e continuidade

## Pesquisa
- [Bergou et al., Discrete Elastic Rods (2008)](https://researchportal.ip-paris.fr/en/publications/discrete-elastic-rods/): distingue geometria do eixo, flexão e torção.
- [Fast and Exact Continuous Collision Detection with Bernstein Sign Classification](https://pmc.ncbi.nlm.nih.gov/articles/PMC4283478/): motivação para verificar movimento, não somente extremidades.
- [TightCCD](https://onlinelibrary.wiley.com/doi/full/10.1111/cgf.12767): robustez numérica na detecção contínua.
- [Position Based Dynamics](https://www.sciencedirect.com/science/article/pii/S1047320307000065): restrições de posição, útil como referência para tecidos e fios.

## Achados por inspeção
V10 tratava segmentos quase paralelos como paralelos, inclusive cruzamentos interiores; V10/V32 removiam pontos comparando sempre com o ponto bruto anterior, perdendo movimento acumulado; coordenadas esparsas podiam passar em every/some; auditoria rígida não verificava topologia e arcos recebidos.
## Correções
Mínimo de candidatos de borda e interior, validação de eixos e arcos, limpeza por último ponto mantido, contratos compartilhados V32/V72, verificação de costuras. Sem alterar trajetórias V65.
## Escopo e limites
100000 ciclos com oito famílias e 500 avaliações de estados intermediários de receitas. Certificação conservadora por cápsulas e obstáculos suportados; não prova contato de faces, atrito, torção material, resistência, ferramenta móvel ou física calibrada. Perfis determinísticos, não agentes independentes. A decisão de manter tolerâncias e limites existentes busca compatibilidade. Verificar relatórios Actions e regressões.