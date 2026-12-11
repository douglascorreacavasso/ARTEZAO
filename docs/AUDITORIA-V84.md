# Auditoria V84

Pesquisa técnica: [CGAL Polygon Mesh Processing](https://doc.cgal.org/latest/Polygon_mesh_processing/) aborda degenerações e qualidade de malha; [CGAL Exact Computation](https://cgal.github.io/cgal-web/exact.html) discute robustez numérica; [Three.js BufferGeometry](https://threejs.org/docs/pages/BufferGeometry.html) documenta atributos e volumes de delimitação; [fast-check](https://fast-check.dev/docs/introduction/why-property-based/) explica propriedades e sementes reproduzíveis.

Achados por inspeção: coordenadas finitas mas extremas, distâncias com overflow, guias esparsas e cache WeakSet por identidade (não detecta mutação de uma forma); medidas de arame sem checagem de resolução/entrada e histórico derivado aceito sem revalidação.

Correções: limite operacional de 1e6 (escolha conservadora para unidades do aplicativo, não limite físico), validação de listas densas, medição compartilhada com checagem de finitude, histórico V76 recalculado a partir dos parâmetros. A geometria aprovada e motores experimentais não são substituídos.

Bancada: 100000 ciclos, 8 famílias por ciclo, 1000 validações de receitas reais adicionais distribuídas pelos 17 ateliês. Poses V75/V76 testadas por invariantes de comprimento e erro de segmentos, não colisões a cada ciclo. Checkpoints de relatório a cada 1000 ciclos, parada ao detectar erro. Não são agentes IA independentes. Não comprova realismo visual, materiais, atrito, plasticidade, encaixes ou ausência de autocontato. Consulte CI para números efetivamente executados.