# V87 — auditoria do enroladinho
A confirmação completa o rolo a 100% e verifica espessura, mesa e sete cortes antes de amarrar. Controle de progresso também no desenrolamento. Motores anteriores mantidos.
Teste: `node testes/rolo-v87.mjs`. Resultado da execução das funções geométricas extraídas com a camiseta real do catálogo: {"poses":132,"cortes":924,"segmentos":354024,"vertices":2460744,"controlePositivo":1}.
Limite: amostras espaciais e temporais; não certifica toda autointerseção, contatos tangentes, dinâmica física ou fidelidade ao jogo. A confirmação não audita cada quadro em tempo real.
