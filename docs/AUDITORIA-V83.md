# Auditoria V83

## Achados do código V82
- XP era escrito diretamente em localStorage, sem comparar a versão carregada.
- Restauração podia sobrescrever XP alterado durante a gravação de outros dados.
- Descarte de rascunho não conferia a revisão apresentada; propriedade chave de um registro adulterado podia substituir a chave real.
- Captura periódica continuava em abas ocultas.

## Pesquisa técnica
- [Web Storage API — MDN](https://developer.mozilla.org/en-US/docs/Web/API/Web_Storage_API): operações síncronas podem bloquear a interface.
- [Storage quotas — MDN](https://developer.mozilla.org/en-US/docs/Web/API/Storage_API/Storage_quotas_and_eviction_criteria): quota e remoção pelo navegador devem ser tratadas.
- [Page Lifecycle — Chrome](https://developer.chrome.com/docs/web-platform/page-lifecycle-api): visibilitychange é mais confiável do que unload, principalmente no celular.
- [IndexedDB — W3C](https://www.w3.org/TR/IndexedDB/): transações atômicas são caminho futuro para projetos, grafo e XP.
- [Playwright Emulation](https://playwright.dev/docs/emulation): emulação não equivale à homologação em aparelho físico.

## Escopo
Correções incrementais; nenhuma migração automática. A comparação otimista de XP não oferece exclusão mútua absoluta, e a restauração ainda não é uma transação distribuída. A bancada roda 12 cenários por ciclo, alternando 17 nomes de ateliê, mas não simula a física de todos os ateliês a cada ciclo. A regressão geométrica anterior e o navegador são baterias separadas. Checkpoints são relatórios, não retomada automática. Para comprovar resultado, consulte logs e artefato Actions.