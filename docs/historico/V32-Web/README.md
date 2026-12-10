# Artezão — Laboratório e jogo de artesanato 3D

**Idealizado e desenvolvido por Douglas.**

Contato do desenvolvedor: **douglas.cavasso@opet.edu.br**.

Artezão é um projeto de jogo educativo e laboratório de fabricação artesanal. Seu objetivo é permitir que qualquer pessoa aprenda a utilizar ferramentas, crie peças virtualmente, experimente materiais e cores e obtenha instruções para tentar reproduzir suas criações na vida real. A experiência combina uma oficina 3D interativa, aulas gamificadas, desafios, criação livre, galeria, planejamento de custos e aprendizado por grafo de conhecimento.

**Versão V31 — 17 editores diretos e fios em duas camadas (experimental).** Candidata a testes. A física, a engenharia reversa e as estimativas são experimentais. A interface foi adaptada para celular, mas a aceitação em aparelhos físicos e WebGL permanece pendente; consulte [validação](docs/VALIDACAO.md).

## Conheça o projeto

![Captura histórica do protótipo original de tie-dye](docs/prints/prototipo-original-tie-dye.webp)

*Captura do protótipo original fornecida pelo autor durante o desenvolvimento. É uma referência histórica da ideia, não uma captura da interface atual nem prova de funcionamento atual.* As capturas atuais serão produzidas pelo script de testes em navegador descrito em [Capturas e testes visuais](docs/PRINTS.md).

### Duas experiências, uma oficina

| Modo aula — Academia | Modo jogo — Ateliês |
| --- | --- |
| Aulas e exercícios de ferramentas, com guia que destaca controles reais. | Criação livre e desafios por ateliê. |
| Passo a passo, demonstrações, prática e capítulos. | Escolha de cores, medidas, receitas e modelos. |
| Pontos por prática e primeira utilização de controles reconhecidos. | Pontos por execução, precisão, criatividade, conclusão e conquistas. |
| Avance, repita e revise; ler ou pular um guia não concede XP de prática. | Crie sua própria receita ou siga os modelos. A simples prévia não rende XP. |

Na tela inicial, **Modo aula** abre a Academia; **Aprender a interface** inicia o guia de menus. Dentro de qualquer oficina, o botão **Guia** mostra os controles da bancada. O guia da oficina só concede seu bônus específico dentro da aula prática. O XP global e o histórico educacional são preservados; as sessões de aula e de jogo são identificadas separadamente.

## O que você pode fazer

- 17 ateliês parametrizados; 51 modelos de catálogo; 51 capítulos e 153 exercícios de coordenação.
- Criar, observar e manipular peças em 3D com mouse ou toque, usando trajetórias guiadas.
- Ganhar XP e acompanhar níveis, desafios, conquistas e metas criativas.
- Salvar uma criação, retomá-la e exibi-la em uma galeria tridimensional.
- Gerar manual ilustrado ou leve, imprimir e salvar em PDF pela impressão do navegador.
- Estimar materiais, horas de trabalho, custos, taxas, margem e preço de venda em reais.
- Converter desenhos, fotos e receitas de livros em modelos candidatos. OCR opcional no servidor Python local.
- Aprender preferências, técnicas, resultados e dificuldades por um grafo de conhecimento local.

A lista de ferramentas, exemplos por ateliê, sistema de XP e instruções detalhadas estão no [manual de uso](docs/MANUAL.md). A documentação técnica está em [Arquitetura](docs/ARQUITETURA.md).

## Abrir no celular pelo GitHub Pages (recomendado)

O frontend não precisa de Python, Node.js, conta externa nem CDN para abrir. O motor Three.js está incluído localmente.

1. Crie um repositório GitHub (por exemplo, `artezao`) e envie **o conteúdo desta pasta**, incluindo `web/` e `.github/`. Não envie apenas o ZIP.
2. Em **Settings → Pages → Build and deployment → Source**, escolha **GitHub Actions**.
3. Em **Actions**, execute o workflow `Publicar Artezão no Pages` (ou faça push na branch `main`). O workflow publica apenas o diretório `web/`.
4. Quando a implantação concluir, abra o endereço informado pelo GitHub Pages, normalmente `https://SEU-USUARIO.github.io/artezao/` para um repositório com esse nome.
5. Abra esse endereço no Chrome do Android ou Safari do iPhone. Escolha modo aula ou jogo. Não é necessário manter o computador ligado quando o site está publicado.

Os testes automáticos ficam no workflow **Validar Artezão**. A publicação não significa aprovação de física, compatibilidade mobile ou segurança de fabricação. Confira os resultados dos testes antes de divulgar o link. A URL acima é um exemplo; este pacote não cria nem publica um repositório sozinho.

### Rodar no computador

**Windows:** extraia os arquivos, instale Python 3.10+ e execute `ARTEZAO.bat`. Alternativamente, no terminal da raiz do projeto:

```bash
python servidor.py
```

Acesse a URL exibida pelo servidor, normalmente `http://127.0.0.1:8876/`. O servidor local permite persistência em arquivos e integração opcional com Tesseract e GEP. Não abra `web/index.html` por `file://`, pois os módulos JavaScript precisam de HTTP/HTTPS.

Para testar exatamente o frontend estático (sem backend):

```bash
python -m http.server 8000 --directory web
```

Abra `http://127.0.0.1:8000/`. O aplicativo detecta que não há API própria e usa armazenamento do navegador.

### Rodar no celular pela rede local

No Windows, execute `CELULAR.bat`. Ou rode `python servidor.py --lan --sem-navegador`. No celular, conectado à mesma rede Wi-Fi privada, abra `http://IP-DO-COMPUTADOR:8876/` (use o IPv4 e a porta exibidos). Autorize acesso na rede privada no firewall, se necessário. Não encaminhe a porta à internet.

### Dados e privacidade

- GitHub Pages e acesso pelo IP na rede local: projetos, XP e grafo ficam no navegador do aparelho, sem servidor externo de contas.
- Servidor Python acessado por `localhost`: projetos e grafo ficam em `dados/`; XP e preferências de interface continuam no navegador.
- Acesso por outro navegador, outro domínio, outro aparelho ou outra origem HTTP/HTTPS não sincroniza os dados automaticamente. Use **Configurações → Exportar backup** para preservar o histórico; restaure o backup em Configurações.
- Imagens importadas para análise são processadas localmente pelo frontend; o OCR opcional envia a imagem somente ao servidor local. Os registros de movimento são resumidos, não coordenadas brutas do toque. Não inclua seus backups, fotos privadas ou dados de teste pessoais no Git.

## Requisitos e tecnologias

HTML, CSS, JavaScript ES modules, Three.js/WebGL, Canvas 2D, Web Workers, armazenamento local e Python padrão (servidor opcional). Node.js 22 e Playwright são necessários somente para executar as suítes de teste. Recomendado navegador atualizado com WebGL habilitado. Tesseract com idioma português é opcional para OCR no computador. Se a criação de WebGL falhar, a V29 usa projeção Canvas do estado geométrico, com controles e manuais preservados. Não equivale à renderização WebGL.

## Estrutura do repositório

```text
web/                     Interface, motores, grafo e dependências locais
servidor.py              Servidor local opcional
ARTEZAO.bat              Inicializador Windows
CELULAR.bat              Inicializador para rede privada
.github/workflows/       Testes e publicação estática
testes/                  Scripts de regressão e validação
docs/                    Manual, arquitetura, relatório e captura histórica
README.md                Apresentação e instalação
.gitignore               Exclui dados pessoais e saídas de teste
```

## Desenvolvimento e validação

```bash
node --experimental-loader ./testes/loader.mjs testes/v27-publicacao.mjs
node --experimental-loader ./testes/loader.mjs testes/mobile-ui-v27.mjs
python testes/http-v27.py
python -m pip install playwright
python -m playwright install chromium
python testes/navegador-v27.py
```

A última instrução usa emulação de celular, gera capturas reais quando a página funciona e falha com código diferente de zero caso a validação não termine. Consulte [resultados da V27](docs/VALIDACAO.md).

## Limites e uso responsável

O Artezão não certifica fabricação, segurança de estruturas, resistência de materiais, mistura química de pigmentos, equivalência a jogos comerciais nem preços reais de mercado. Nós, dobras, pontos e articulações ainda têm aproximações. Receitas vindas de imagens e livros precisam de revisão. As faixas de venda são referências ilustrativas editáveis; o preço sugerido é uma estimativa financeira, não pesquisa automática de mercado. O uso de ferramentas reais exige atenção às instruções do fabricante e medidas de segurança.

## Autoria e licenças

Projeto de Douglas, desenvolvido com apoio de ferramentas de programação e IA. Contato: **douglas.cavasso@opet.edu.br**. Nenhuma licença geral foi escolhida pelo autor nesta entrega; antes de permitir redistribuição/modificação por terceiros, defina uma licença adequada. Licenças de terceiros são preservadas em `web/vendor/three/LICENSE`. Veja [avisos de terceiros](THIRD_PARTY_NOTICES.md).

## Entrega V28

- [Entrega e pendências](docs/ENTREGA.md) · [Roteiro de aceitação](docs/ACEITACAO.md) · [Histórico](CHANGELOG.md) · [Segurança](SECURITY.md).
- Em Configurações, exporte e restaure backups (substituição confirmada, sem mesclagem). Na oficina e galeria, baixe manual HTML para impressão offline.
- Em HTTPS ou localhost, o manifesto e o service worker preparam o aplicativo para uso offline após a primeira abertura online. Não há cache das APIs. O modo offline destina-se à hospedagem estática; dados do servidor local requerem que ele esteja ligado. A instalação e o modo offline ainda exigem teste real.

## V29 — Criação direta

Nos ateliês Torno, Cerâmica, Tie-dye, Contas, Mosaico, String art e Bordado, abra Criação livre → Criação direta. Modele/pinte sobre a peça, escolha ferramentas, desfaça/refaça e use a receita. A edição é uma prévia: não dá XP de fabricação, nem marca a peça como concluída. Execute as operações para pontuar. A receita pode ser salva como projeto em andamento. Em telas pequenas, deslize horizontalmente a barra de ferramentas. O modo gráfico alternativo mantém o estado das receitas, mas não reproduz iluminação, materiais e perspectiva de superfície WebGL integralmente.

[Comparativo dos oito jogos de referência](docs/MIMETISMO_V29.md) · [Capturas reais em DOM isolado](docs/PRINTS_V29.md).

## V30 — Ferramentas e física

11/17 ateliês com edição direta. Tricô, costura, tranças e tecelagem adicionados; colares com acessórios, banho parcial de tie-dye, cerâmica oca com volume geométrico constante e laboratório de tensão. Aulas e receitas preservadas. [Matriz de mimetismo V30](docs/MIMETISMO_V30.md) · [Capturas V30](docs/PRINTS_V30.md).

Testes: `node --experimental-loader ./testes/loader.mjs testes/v30.mjs`, `node --experimental-loader ./testes/loader.mjs testes/v30-acessorios.mjs`. A validação visual isolada utiliza `python testes/capturas-v30.py` e requer Playwright e Chromium. Não equivale à aceitação WebGL ou celular físico.

## V31 — Mimetismo e fios em duas camadas

17/17 ateliês têm edição direta em algum nível. Seis editores novos, crochê baixo/meio alto/alto, laboratório de dois fios com núcleo e revestimento de maciez geométrica variável, geração de até 2.097.152 vértices de superfície em bancada. A simulação física usa até 256 nós ao todo; não são milhões de graus de liberdade. Consulte [mimetismo e limites](docs/MIMETISMO_V31.md), [capturas reais](docs/PRINTS_V31.md) e [bancada](docs/FISICA_V31.md).
