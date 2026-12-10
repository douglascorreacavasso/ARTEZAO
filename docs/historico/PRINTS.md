# Capturas de tela e guia de validação visual

O print abaixo é do protótipo inicial, fornecido pelo autor durante o desenvolvimento. **Não é uma captura atual da V27.**

![Protótipo de tie-dye](prints/prototipo-original-tie-dye.webp)

O Chromium no ambiente de desenvolvimento impediu a navegação por política administrativa (`ERR_BLOCKED_BY_ADMINISTRATOR`). Por isso, nenhum print da V27 foi obtido nesta rodada e não é possível confirmar seu layout visual. Não foram criadas imagens artificiais que pareçam prints reais.

## Gerar os prints reais

Na raiz do repositório, execute:

```bash
python -m pip install playwright
python -m playwright install chromium
python testes/navegador-v27.py --screenshots docs/prints
```

Opcionalmente, para testar o motor WebKit em um ambiente compatível:

```bash
python -m playwright install webkit
python testes/navegador-v27.py --engine webkit --screenshots docs/prints
```

No GitHub, o workflow **Validar Artezão** executa esses testes em ambiente de CI e publica as capturas e o relatório como artefatos. O workflow ainda não foi executado nesta entrega. Não é necessário publicar o site para rodar o teste de navegador.

| Nome esperado | Conteúdo |
|---|---|
| `*-01-jogo.png` | Tela inicial, ateliês e acessos |
| `*-02-guia.png` | Controle real destacado pelo guia |
| `*-03-academia.png` | Aulas e capítulos |
| `*-04-aula.png` | Oficina em modo aula |
| `*-05-materiais.png` | Gaveta mobile de materiais |
| `*-06-criacao.png` | Oficina em modo jogo |
| `*-07-galeria.png` | Peça salva e galeria |
| `*-08-manual.png` | Manual imprimível |

O script percorre as dimensões 360×640, 390×844, 412×915, 844×390 e 1280×800. Os arquivos são gerados somente conforme o teste avança; a ausência de uma imagem sinaliza que a etapa não foi atingida. Não comite capturas contendo dados pessoais. Acrescente os prints reais ao README depois de revisar as telas.

## Checklist em aparelho físico

Teste separadamente Chrome/Android e Safari/iPhone, de preferência em um aparelho pequeno e um intermediário:

- [ ] Abrir URL HTTPS do Pages e iniciar sem erro.
- [ ] Ver 17 ateliês; abrir Academia e guia, seguir um controle destacado.
- [ ] Verificar XP uma vez; pular e repetir sem XP de guia duplicado.
- [ ] Abrir uma oficina, alternar câmera, girar, zoom com dois dedos, arrastar alça com um dedo.
- [ ] Abrir/fechar gavetas em retrato e paisagem; verificar que os botões são acessíveis.
- [ ] Fazer uma etapa manual e outra assistida, voltar, salvar e recarregar.
- [ ] Abrir galeria, exposição 3D e manual leve; testar impressão/PDF.
- [ ] Importar uma imagem pequena, cancelar e executar novamente a engenharia reversa.
- [ ] Trocar qualidade, foco e tela cheia; voltar após perda de foco ou rotação do aparelho.
- [ ] Usar os 17 ateliês e anotar erros, travamentos e desempenho observado.

Registre o modelo, navegador, versão do sistema, orientação, ateliê, etapa e captura em caso de erro. Emulação de viewport não substitui esse teste.

## V28
A nova tentativa após a conclusão dos documentos também foi bloqueada por política administrativa. Relatório em `relatorios-v28/navegador.json`. Não há captura atual; o print histórico continua identificado como tal.
