# Roteiro de aceitação — ainda NÃO executado na Unity

Ambiente: Unity 6.3 LTS, Built-in Render Pipeline. Registre versão exata do editor e Windows/GPU, resolução e versões Android/Safari/Chrome; anote build, tempo/FPS e screenshot real por teste. Execute o menu 05 primeiro, depois Play, Windows standalone e Web real. Não aprovar somente pelo código-fonte.

| ID | Ação | Esperado |
|---|---|---|
| U01 | Abrir build Windows por Explorer | janela Artezão, ícone na barra de tarefas, sem navegador/terminal, splash de ferramentas |
| U02 | Vitrine com mouse e celular | imagens 17, nome só por hover/toque, setas e swipe; cards não migrados avisam sem fingir funcionamento |
| U03 | Selecionar cinco roupas e P/M/G | roupa branca correta, dimensões de referência, mesa, frente e verso |
| U04 | Enrolar em centros distintos | malha move progressivamente sem sumir; nenhuma penetração visível; se houver contato incorreto, reprovar física |
| U05 | Riscar amarras em quatro direções, fora e sobre tecido | só traço válido gera linha, posição e orientação; desfazer; compressão observável |
| U06 | Selecionar cada uma das dez tintas e pintar várias zonas | bisnaga segue o mouse, gota cai e absorção aparente muda localmente; fora da roupa deixa mancha na mesa, não tinge peça |
| U07 | Abrir após 3 cores e 3 amarras | desamarração/abertura animada, cor permanece vinculada à malha, peça não se perde |
| U08 | 100 ciclos de zoom aproximar/afastar, 20 giros, reset e rotação da tela | peça sempre localizável, sem bounds inválidos; reset recupera vista inteira; se sumir, registrar falha |
| U09 | Modo aula, conclusão, repetir botão salvar | primeiro bônus e XP de criação; não duplica no mesmo item; galeria reabre a mesma cor sem XP; manual imprimível |
| U10 | Fechar/reabrir app e browser | persistência independente; erro de limite Web avisa e não apaga projetos |
| U11 | Android Chrome e iOS Safari | arraste, pinça, orientação, teclado, toque nos controles, sem sobreposições; medir memória e FPS |
| U12 | F12 no executável e Editor | capturas PNG atuais em pasta de dados; registrar autoria, versão e ambiente; anexar à documentação |

Aprovação visual e comportamental pelo usuário é obrigatória. Os seis itens de física/colisões reais, equivalência integral, demais ateliês, build Windows, build Web e aparelhos físicos permanecem abertos.
