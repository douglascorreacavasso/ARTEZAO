# V88 — desempenho do rolo
Cache por malha e sentido guarda ângulos da espiral de Arquimedes. Os dados de origem da malha são imutáveis durante a sessão. O cache usa WeakMap e é coletável quando a malha é descartada. Eventos de arraste/slider são agrupados por quadro, mantendo a posição mais recente. A troca de etapa sincroniza a pose.
Comparação executada com V87: 120 poses e 2237040 vértices, erro máximo de coordenadas 0. Sem benchmark de FPS nem homologação visual.
Testes V87/V88 adicionados ao pipeline de publicação. O último deploy de V87 falhou em deploy-pages por metadados do artefato github-pages não encontrados após upload bem-sucedido; não implica falha da geometria.
