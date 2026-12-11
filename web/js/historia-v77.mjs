// Introdução histórica com referências; data de objeto não equivale à data de invenção.
const linhas=[
  [
    "Tie-dye",
    "Técnicas de tingimento por reserva aparecem em diferentes tradições. O bandhani indiano usa amarrações para impedir a passagem do corante.",
    "Diversas comunidades artesãs; inventor único não estabelecido.",
    "Exemplar indiano do século XX; tradição anterior ao exemplar.",
    "Dobrar, comprimir e amarrar o tecido para controlar a penetração do corante.",
    "Tecido, amarras e corante compatível.",
    "Evite confundir desenho geométrico com previsão da absorção real; siga as instruções do corante.",
    "Smithsonian — Bandhani Bandana",
    "https://www.si.edu/object/bandhani-bandana%3Aposts_f9b3ad6ed1a8c99a5f86e6472b9dd736"
  ],
  [
    "Tranças",
    "O entrelaçamento de mechas é uma técnica antiga; uma peruca egípcia conservada no Met possui cabelos trançados.",
    "Tradições coletivas; inventor desconhecido.",
    "Antiguidade egípcia, Terceiro Período Intermediário.",
    "Alternar cruzamentos entre três ou mais mechas mantendo a ordem e a tensão.",
    "Cordão, lã ou fibras.",
    "Confira sobre/baixo, continuidade e acabamento.",
    "Met — Wig",
    "https://www.metmuseum.org/art/collection/search/551111"
  ],
  [
    "Macramê",
    "O entrelaçamento por nós possui tradições no Oriente Médio e norte da África. O macramê também se desenvolveu em trabalhos europeus de franjas.",
    "Tradições coletivas; não há inventor único demonstrado.",
    "Heritage Crafts registra circulação de trabalhos semelhantes no Reino Unido no século XVII.",
    "Construir nós com fios ativos e passivos; alternar meios-nós para produzir nós quadrados.",
    "Cordões, suporte, tesoura.",
    "Conferir tensão, simetria e arremate.",
    "Heritage Crafts — Macramé",
    "https://heritagecrafts.org.uk/craft/macrame/"
  ],
  [
    "Tricô",
    "O tricô manual constrói tecido por laçadas interligadas. O V&A documenta peças medievais e a história das corporações de tricoteiros.",
    "Inventor único desconhecido.",
    "Exemplo de tricô egípcio datado de 1100–1300 pelo V&A.",
    "Montar pontos, passar laçadas e alternar carreiras; arrematar.",
    "Fio e duas agulhas, ou agulha circular.",
    "Não confundir tricô com nålbinding; conferir contagem de pontos.",
    "V&A — Knitted underwear",
    "https://www.vam.ac.uk/articles/knitted-underwear"
  ],
  [
    "Contas",
    "Contas e colares eram produzidos em antigas culturas, inclusive na Suméria, com ouro e pedras.",
    "Diversas comunidades; inventor desconhecido.",
    "Terceiro milênio a.C., exemplares sumérios.",
    "Enfiar contas pelos furos em sequência, adicionar espaçadores e terminar com fecho.",
    "Contas, linha, arame, fechos.",
    "Diâmetro do furo, espessura e resistência do fio.",
    "Met — Necklace beads",
    "https://www.metmuseum.org/art/collection/search/322910"
  ],
  [
    "Arame",
    "A metalurgia do ouro no Egito antigo incluía técnicas de fabricação e uso de fios metálicos em joias.",
    "Ourives de diversas culturas; inventor único desconhecido.",
    "Antiguidade egípcia; não constitui data de invenção do arame.",
    "Curvar, cortar, torcer e unir fios; formar elos e ornamentos.",
    "Arame, alicates e mandril.",
    "Proteja os olhos; a simulação não comprova solda, resistência ou retorno elástico.",
    "Met — Gold in Ancient Egypt",
    "https://www.metmuseum.org/zh/essays/gold-in-ancient-egypt"
  ],
  [
    "Filtro dos sonhos",
    "Tradição associada a povos Ojibwe/Anishinaabe, posteriormente adotada por outras comunidades. As narrativas e usos variam.",
    "Autoria coletiva e cultural; não atribuir a uma pessoa específica.",
    "Data inicial não estabelecida nesta fonte.",
    "Teia construída no aro, com ancoragens e laçadas sucessivas.",
    "Aro e fios; adornos dependem da tradição.",
    "Respeite o contexto cultural; não apresente o objeto apenas como decoração genérica.",
    "We R Native — Origem e interpretações",
    "https://wernative.npaihb.org/ayr-questions/who-wrote-the-ojibwa-dream-catcher-legend-on-wernative-org"
  ],
  [
    "Crochê",
    "O crochê documentado ganhou destaque no século XIX; o FIDM Museum registra seu desenvolvimento na Irlanda.",
    "Não há inventor único confirmado.",
    "Século XIX, com desenvolvimento e difusão documentados.",
    "Usar uma agulha com gancho para criar correntes e pontos a partir de laçadas.",
    "Fio e agulha de crochê.",
    "Conferir altura dos pontos, corrente de virada e tensão.",
    "ASU FIDM Museum — Crochet",
    "https://asufidmmuseum.asu.edu/learn/articles/crochet"
  ],
  [
    "Cerâmica",
    "Vasos eram modelados manualmente muito antes do aparecimento da roda de oleiro.",
    "Diversas culturas; inventor único desconhecido.",
    "O Met situa a invenção da roda de oleiro no quarto milênio a.C.",
    "Modelar argila, ajustar parede e perfil, secar e queimar de modo apropriado.",
    "Argila, água, ferramentas e forno apropriado.",
    "A simulação não valida queima, retração ou resistência.",
    "Met — Jar, Hacilar",
    "https://www.metmuseum.org/art/collection/search/325700"
  ],
  [
    "Torno",
    "Estudos arqueológicos de pivôs e peças torneadas egípcias situam evidências antigas do torneamento de madeira entre o fim do século VIII e início do VII a.C.",
    "Autoria individual não demonstrada.",
    "Fim do século VIII–início do VII a.C., hipótese arqueológica publicada.",
    "Girar uma peça e remover material para obter um perfil radial.",
    "Madeira, torno e ferramentas de corte.",
    "Treinamento e proteção são indispensáveis para máquina real; não use simulação como instrução de segurança.",
    "Journal of Ancient Egyptian Interconnections — Two Pivots",
    "https://egyptianexpedition.org/articles/two-pivots-of-the-7th-century-bce/"
  ],
  [
    "Costura",
    "A união de materiais por pontos ocorre em muitas tradições. O Smithsonian preserva ferramentas de costura de comunidades indígenas.",
    "Inventor e data inicial não estabelecidos.",
    "Acervos históricos; não datam a primeira costura.",
    "Alinhar bordas, perfurar em sequência e unir com pontos adequados.",
    "Agulha, linha e tecido.",
    "Controle sobreposição, comprimento de ponto e arremate.",
    "Smithsonian — Needle",
    "https://americanindian.si.edu/collections-search/object/NMAI_228722"
  ],
  [
    "String art",
    "Mary Everest Boole usou costura em cartões para ensinar relações geométricas; é uma referência da técnica de curve stitching.",
    "Mary Everest Boole, referência pedagógica; não necessariamente inventora de todas as formas de arte com fios.",
    "Final do século XIX/início do XX.",
    "Conectar pinos ou perfurações por segmentos retos, formando padrões e curvas aparentes.",
    "Base, pinos e linha.",
    "Evite cruzar o centro de pinos e preserve a rota.",
    "Mary Boole and curve stitching — estudo",
    "https://www.sciencedirect.com/science/article/pii/S0160932704000158"
  ],
  [
    "Bordado",
    "O V&A conserva trabalhos bordados de várias culturas, incluindo o opus anglicanum medieval.",
    "Autoria coletiva em múltiplas culturas.",
    "Idade Média e outros períodos documentados.",
    "Passar linha pelo tecido criando pontos decorativos e texturas.",
    "Tecido, bastidor, linha e agulha.",
    "Distinguir frente e verso, perfurações e acabamento.",
    "V&A — Textiles",
    "https://www.vam.ac.uk/collections/textiles/"
  ],
  [
    "Tecelagem",
    "Tecidos antigos do Oriente Próximo e de outras regiões são preservados em coleções museológicas.",
    "Inventor único desconhecido.",
    "Antiguidade; esta coleção não estabelece a primeira tecelagem.",
    "Entrelaçar urdume e trama alternando a passagem por cima e por baixo.",
    "Tear, fios de urdume e trama.",
    "Conferir tensão, bordas e padrão de cruzamento.",
    "Met — Antonio Ratti Textile Study Center",
    "https://www.metmuseum.org/art/libraries-and-research-centers/antonio-ratti-textile-center-and-reference-library"
  ],
  [
    "Mosaico",
    "Pavimentos romanos preservados demonstram o uso de tesselas para compor imagens e padrões.",
    "Artífices de várias culturas; inventor desconhecido.",
    "Exemplo romano do século II d.C.",
    "Assentar pequenas peças sobre base respeitando juntas e composição.",
    "Tesselas, base, adesivo e rejunte apropriados.",
    "Conferir espaçamento, assentamento e acabamento.",
    "Met — Mosaic floor panel",
    "https://www.metmuseum.org/art/collection/search/253565"
  ],
  [
    "Wire wrapping",
    "Joias egípcias antigas incluem contas montadas em fio de ouro; são evidências de uso antigo do fio, não da invenção da técnica moderna.",
    "Ourives e artesãos; autoria única da prática moderna não estabelecida.",
    "Novo Império egípcio: exemplo de contas em fio; origem moderna não datada.",
    "Conformar arame em torno de pedra e construir armações e amarrações.",
    "Arames, pedras, mandril e alicates.",
    "Folga geométrica não comprova retenção da pedra.",
    "Met — Melon Beads on Gold Wire",
    "https://www.metmuseum.org/art/collection/search/548698"
  ],
  [
    "Amigurumi",
    "A prática de produzir pequenos bichos e figuras por tricô ou crochê é associada ao Japão; as origens específicas são discutidas.",
    "Inventor único não identificado.",
    "Desenvolvimento moderno ligado ao Japão; data exata não estabelecida.",
    "Construir volume por aumentos e diminuições, preencher e fechar.",
    "Fio, agulha, enchimento e acessórios seguros.",
    "Conferir contagem, fechamento e segurança de peças pequenas.",
    "CHW Museum — Crochet History Highlights",
    "https://chwmuseum.org/yarn/crochet-history-highlights-j-hook-crochet/"
  ]
];
const aulas=new Map(linhas.map(([tipo,historia,autoria,periodo,tecnica,materiais,atencao,nome,url])=>[tipo,{tipo,historia,autoria,periodo,tecnica,materiais,atencao,fonte:{nome,url}}]));
export function historiaAtelieV77(tipo){if(!aulas.has(tipo))throw Error('Ateliê desconhecido');return structuredClone(aulas.get(tipo));}
