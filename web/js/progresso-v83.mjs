// V83: proteção otimista do progresso; não é uma transação entre abas.
const mapa=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
export function validarProgressoV83(j){
 if(!mapa(j)||!Number.isSafeInteger(j.xp)||j.xp<0||!mapa(j.feitos)||!mapa(j.premios))throw Error('Progresso inválido');
 return j;
}
export function criarProgressoV83(storage,novo){
 const key='az-jogo';let base,legivel=false;
 function iniciar(){try{base=storage.getItem(key);const j=base===null?novo():JSON.parse(base,(k,v)=>{if(['__proto__','constructor','prototype'].includes(k))throw Error('Chave proibida');return v;});validarProgressoV83(j);legivel=true;return j;}catch{legivel=false;return novo();}}
 function esperado(){if(!legivel)throw Error('XP anterior ilegível; preserve a cópia original');return base;}
 function salvar(j){validarProgressoV83(j);if(storage.getItem(key)!==esperado())throw Error('Conflito de XP em outra aba. Exporte o backup e recarregue.');const raw=JSON.stringify(j);if(raw!==base){storage.setItem(key,raw);base=raw;}return true;}
 function adotar(j){const raw=JSON.stringify(validarProgressoV83(j));if(storage.getItem(key)!==raw){legivel=false;throw Error('XP mudou durante a restauração; recarregue.');}base=raw;legivel=true;}
 return {iniciar,esperado,salvar,adotar};
}
