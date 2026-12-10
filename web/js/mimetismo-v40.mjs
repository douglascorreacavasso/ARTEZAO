// Camada de mimetismo V40 — calibra cada ateliê contra fotos reais da peça correspondente.
// Referências: fotos de tie-dye espiral, pulseira trançada de 3 fios, macramê cru em ripa,
// tricô rosa em agulhas de madeira, pulseiras de contas em fio metálico,bracelete de arame
// em malha, filtro dos sonhos em aro de videira, granny square de crochê, vaso de cerâmica
// torneada, bowl torneado em madeira, costura à mão em linho, string art 'JOY', bordado
// floral em aro, tapeçaria urdume/trama, mosaico de tesselas, wire wrapping em cobre com
// cabochão e amigurumi em fio aveludado. Unidade de cena = 1 cm.
// Esta camada NÃO altera topologia nem assinaturas dos motores V8–V39: só paleta real,
// proporção de material (raio), enquadramento de câmera e fases explícitas dos passos.
const ref={
 'Tie-dye':{cores:['#E6007A','#00A2E8','#7CDB00','#FFF000','#FF7F00'],nota:'espiral neon sobre jersey branco'},
 'Tranças':{cores:['#00B4D8','#FF1493','#C0C0C0'],raio:1.1,nota:'nylon cetim ciano/rosa/prata em trança de 3'},
 'Macramê':{cores:['#EAE0D0'],raio:1.6,nota:'cordão de algodão cru, nós quadrados em ripa de madeira'},
 'Tricô':{cores:['#F2BAC9'],raio:2.0,nota:'lã rosa em agulhas de bétula, ponto meia em V'},
 'Contas':{cores:['#2B4C7E','#F26A36','#FDFBF7','#D4AF37','#4A7A40','#8E97C7'],nota:'vidro contido, separadores dourados, fecho jewelry'},
 'Arame':{cores:['#B0B3BA'],raio:1.3,nota:'malha de elos de alumínio prateado'},
 'Filtro dos sonhos':{cores:['#6E472A','#F5EDE0'],nota:'aro de videira marrom, teia cru, penas'},
 'Crochê':{cores:['#D6B4CE','#8AD4B2','#8FB8DE','#F9F7F5'],raio:1.8,nota:'granny square pastel em carreiras concêntricas'},
 'Cerâmica':{cores:['#9C806A','#BCA38B'],nota:'argila molhada taupe, seções circulares com micro-sulcos'},
 'Torno':{cores:['D29B52','#E8B975'].map(c=>c[0]==='#'?c:'#'+c),nota:'madeira mel com veios, perfil parabólico de bowl'},
 'Costura':{cores:['#342118','#C4B19C'],nota:'linha café sobre linho cru, pontos de 2–4 mm'},
 'String art':{cores:['#1EB8E8','#F472B6','#FFDF00','#E60049'],nota:'linhas cordiais densas entre pinos latão, base pinus'},
 'Bordado':{cores:['#E8A598','#7A9278','#E29D7A','#ECE0C8'],nota:'rosas em roda, folhas satin, gomos franceses'},
 'Tecelagem':{cores:['#F8F8F8','#9A7B56','#B2B82F','#0E7A4A','#2C64B4','#583A7E','#BF2026'],nota:'urdume cru tenso, trama fauna em blocos de cor'},
 'Mosaico':{cores:['#E7DECD','#2A2D2F','#4A5833','#C26E3A','#DDA143'],nota:'tesselas de pedra com andamento contornando motivos'},
 'Wire wrapping':{cores:['#C06842','#581825','#1A4852'],raio:1.4,nota:'cobre antiquado em espiral de Arquimedes sobre cabochão'},
 'Amigurumi':{cores:['#F2D046','#72B3E6','#A5D8BE','#D6BAE2','#D28A3B'],raio:2.2,nota:'fio aveludado, anéis concêntricos de sc sem costura'}
};
const FASES=[['Base',0],['Estrutura',.15],['Detalhes',.7],['Acabamento',.9]];
export function referenciasAtelie(){return ref;}
export function aplicarMimetismo(r){
 const m=ref[r.tipo]; if(!m) return r;
 r.cores=m.cores.slice(0,8);
 // V65: preservar o raio calculado pela receita. Aumentar a espessura aqui altera folgas e pode criar interseções.
 // Recolore por índice determinístico preservando variedade da paleta real.
 const seq=r.cores; let i=0;
 r.fios.forEach(f=>{f.cor=seq[i++%seq.length];});
 r.formas.forEach(f=>{f.cor=seq[i++%seq.length];});
 if(r.camera&&r.camera.pos) r.camera={...r.camera,fase:'Peça real de referência: '+(m.nota||'')};
 const t=r.passos.length;
 r.passos.forEach((p,k)=>{
  const f=FASES.findLast(f=>k>=Math.floor(f[1]*t))||FASES[0]; // V40 original usava find(): todos os passos viravam 'Base'
  p.fase=f[0]; if(!p.titulo.startsWith(f[0]+' · ')) p.titulo=`${f[0]} · ${p.titulo}`;
 });
 r.mimetismo={versao:'V40',referencia:m.nota||'',fonte:'paletas e notas trazidas pela V40 (fotos não incluídas no pacote)'};
 return r;
}
