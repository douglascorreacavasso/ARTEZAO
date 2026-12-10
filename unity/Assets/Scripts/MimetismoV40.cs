using System.Collections.Generic;
using UnityEngine;

// Calibração de mimetismo V40 — portada de web/js/mimetismo-v40.mjs (pacote web).
// Cada ateliê recebe a paleta extraída de fotos reais da peça correspondente
// (tie-dye espiral, trança de 3 fios, macramê cru, tricô rosa, contas de vidro,
// arame em malha, filtro dos sonhos, granny square, cerâmica torneada, bowl de
// madeira, costura em linho, string art, bordado floral, tapeçaria, mosaico de
// tesselas, wire wrapping em cobre e amigurumi aveludado), além da referência
// textual e das fases Base→Estrutura→Detalhes→Acabamento.
// Ordem alinhada 1:1 com ArtezaoGame.names e com jogo.mjs (web).
public static class MimetismoV40 {
 public const string Version="V40";
 // Ordem: Tie-dye, Tranças, Macramê, Tricô, Contas, Arame, Filtro dos sonhos, Crochê,
 // Cerâmica, Torno, Costura, String art, Bordado, Tecelagem, Mosaico, Wire wrapping, Amigurumi.
 static readonly string[] Names={"Tie-dye","Tranças","Macramê","Tricô","Contas","Arame","Filtro dos sonhos","Crochê","Cerâmica","Torno","Costura","String art","Bordado","Tecelagem","Mosaico","Wire wrapping","Amigurumi"};
 static readonly string[][] Hex={
  new[]{"#E6007A","#00A2E8","#7CDB00","#FFF000","#FF7F00"},
  new[]{"#00B4D8","#FF1493","#C0C0C0"},
  new[]{"#EAE0D0"},
  new[]{"#F2BAC9"},
  new[]{"#2B4C7E","#F26A36","#FDFBF7","#D4AF37","#4A7A40","#8E97C7"},
  new[]{"#B0B3BA"},
  new[]{"#6E472A","#F5EDE0"},
  new[]{"#D6B4CE","#8AD4B2","#8FB8DE","#F9F7F5"},
  new[]{"#9C806A","#BCA38B"},
  new[]{"#D29B52","#E8B975"},
  new[]{"#342118","#C4B19C"},
  new[]{"#1EB8E8","#F472B6","#FFDF00","#E60049"},
  new[]{"#E8A598","#7A9278","#E29D7A","#ECE0C8"},
  new[]{"#F8F8F8","#9A7B56","#B2B82F","#0E7A4A","#2C64B4","#583A7E","#BF2026"},
  new[]{"#E7DECD","#2A2D2F","#4A5833","#C26E3A","#DDA143"},
  new[]{"#C06842","#581825","#1A4852"},
  new[]{"#F2D046","#72B3E6","#A5D8BE","#D6BAE2","#D28A3B"}
 };
 static readonly string[] Refs={
  "espiral neon sobre jersey branco (foto real)",
  "nylon cetim ciano/rosa/prata em trança de 3 (foto real)",
  "cordão de algodão cru, nós quadrados em ripa de madeira (foto real)",
  "lã rosa em agulhas de bétula, ponto meia em V (foto real)",
  "contas de vidro com separadores dourados (foto real)",
  "malha de elos de alumínio prateado (foto real)",
  "aro de videira marrom, teia cru, penas (foto real)",
  "granny square pastel em carreiras concêntricas (foto real)",
  "argila molhada taupe, seções circulares com micro-sulcos (foto real)",
  "madeira mel com veios, perfil parabólico de bowl (foto real)",
  "linha café sobre linho cru, pontos de 2–4 mm (foto real)",
  "linhas cordiais densas entre pinos de latão, base pinus (foto real)",
  "rosas em roda, folhas satin, gomos franceses (foto real)",
  "urdume cru tenso, trama em blocos de cor (foto real)",
  "tesselas de pedra com andamento contornando motivos (foto real)",
  "cobre antiquado em espiral de Arquimedes sobre cabochão (foto real)",
  "fio aveludado, anéis concêntricos de ponto baixo sem costura (foto real)"
 };
 static int Index(string atelie){for(int i=0;i<Names.Length;i++)if(Names[i]==atelie)return i;return -1;}
 // Paleta calibrada da foto real; fallback rosa de erro se o nome não existir.
 public static Color[] Palette(string atelie){
  int i=Index(atelie);string[] hex=i<0?new[]{"#DF35AA"}:Hex[i];
  var result=new Color[hex.Length];
  for(int k=0;k<hex.Length;k++)if(!ColorUtility.TryParseHtmlString(hex[k],out result[k]))result[k]=new Color(.87f,.21f,.67f);
  return result;
 }
 public static string Reference(string atelie){int i=Index(atelie);return i<0?"referência de foto real":Refs[i];}
 // Cordão de amarração calibrado: algodão cru #EAE0D0 (antes: marrom .45/.24/.13).
 public static Color CordColor()=>new Color(234f/255f,224f/255f,208f/255f);
 // Fase do passo a passo, espelhando mimetismo-v40.mjs: Base→Estrutura→Detalhes→Acabamento.
 public static string Phase(string etapa){return "Base"==etapa?"Base":"Estrutura"==etapa?"Estrutura":"Detalhes"==etapa?"Detalhes":"Acabamento";}
}
