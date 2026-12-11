import assert from 'node:assert/strict';
import {ateliers,novo} from '../web/js/jogo.mjs';
import {historiaAtelieV77} from '../web/js/historia-v77.mjs';
import {receita} from '../web/js/receitas.mjs';
import {capitulos,progressoAula,registrarAula} from '../web/js/academia-v23.mjs';
let aulas=0,praticas=0;
for(const t of ateliers){
 const d=historiaAtelieV77(t);assert.equal(d.tipo,t);for(const k of ['historia','autoria','periodo','tecnica','materiais','atencao'])assert(d[k].length>12,t+' · '+k);assert(d.fonte.url.startsWith('https://'));aulas++;
 const r=receita(t,4),g=novo(),ch=capitulos(r).find(c=>c.manualPossivel);if(!ch)continue;
 const regs=Array.from({length:ch.fim},(_,j)=>({passo:j+1,origem:'assistido'})),step=r.passos.findIndex((p,j)=>j>=ch.inicio-1&&j<ch.fim&&p.acoes?.length)+1;
 assert(!progressoAula(g,r,regs,ch.fim).find(c=>c.id===ch.id).dominio);
 assert(registrarAula(g,r,regs,step,'manual',{aceitos:2,tentativas:2}).pratica);
 assert(progressoAula(g,r,regs,ch.fim).find(c=>c.id===ch.id).dominio);assert(!registrarAula(g,r,regs,step,'manual',{aceitos:2,tentativas:2}).pratica);praticas++;
}
console.log(JSON.stringify({aulas,praticas}));
