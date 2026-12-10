# V33 — validação de preservação e distribuição

Testes efetivamente executados neste ambiente:

- Comparação byte a byte de todos os arquivos do ZIP legado original contra a pasta restaurada: todos iguais; quantidade em `tests/resultado_distribuicao.json`. Os scripts de jogabilidade Unity da V32 também permanecem byte a byte iguais.
- `python tests/test_distribution.py`: 4 grupos de teste aprovados. Verifica presença do legado, receita do instalador, sintaxe estrutural dos workflows, montagem do site e rejeição de parâmetros/builds incompletos usando arquivos sintéticos temporários. Não gera executáveis.
- `node tests/test_site.mjs`: 5 cenários sintéticos aprovados (Windows, Android, iPhone, estado sem build, URL não autorizada). Não equivale a navegar em um celular.
- `python tests/validate_data.py`: 15 malhas iniciais fechadas, 1 milhão de amostras numéricas, 1.350 parâmetros de câmera, 22 imagens e 4 arquivos C# com delimitadores balanceados. Não compila C#.

**Não executado:** Unity Editor/Player, Inno Setup, GitHub Actions, GitHub Pages, teste de instalação, assinatura digital, Android/iPhone e capturas atuais da Unity. A versão anterior é mantida para migração, não aprovada. A ausência do Editor, licença/ambiente de build Windows e acesso a um runner autorizado impede entregar o binário real nesta sessão. Não há instalador `.exe` nem build Web no ZIP. Nenhum placeholder binário foi criado.

Os testes da física V32 preservados em `Legado/V32-Web/testes/resultado_v32.json` continuam sendo históricos, com falhas documentadas. Não foram reexecutados nesta rodada de distribuição.
