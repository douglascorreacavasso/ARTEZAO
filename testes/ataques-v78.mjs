// 50 perfis por ateliê: 10 famílias x 5 variantes. Cada avaliação é registrada.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {writeFileSync,readFileSync,renameSync,existsSync,mkdirSync} from 'node:fs';
import {dirname} from 'node:path';
import {ateliers,novo} from '../web/js/jogo.mjs';
import {receita,manual} from '../web/js/receitas.mjs';
import {Estado} from '../web/js/motor.js';
import {validarReceita} from '../web/js/validacao-v17.mjs';
import {lerBackup,empacotarBackup,restaurarBackup} from '../web/js/entrega-v28.mjs';
import {xpPrecisao,concluirLivre,xpEtapaLivre} from '../web/js/jogo-v22.mjs';
import {capitulos,progressoAula,registrarAula,desafioCriativo} from '../web/js/academia-v23.mjs';
import {premiarGuia,menus,oficina} from '../web/js/aula-interface-v27.mjs';
import {diario,registrar} from '../web/js/integracao-v8.mjs';
import {prefixoExecutado,premiarConclusao,atualizarProjeto} from '../web/js/final-v14.mjs';
const args=Object.fromEntries(process.argv.slice(2).map(a=>a.split('=')));
const cycles=Number(args['--ciclos']||1),out=args['--saida']||'testes/resultados/ataques-v77.json',version=args['--versao']||'local';
if(!Number.isInteger(cycles)||cycles<1||cycles>1000000)throw Error('Ciclos: 1 a 1 milhão');
const fresh=()=>({schema:78,versao:version,ciclos:0,avaliacoes:0,falhas:0,porAtelie:{},perfis:{},achados:{},coop:[],focus:[],objetivo:1000000});
const digest=r=>createHash('sha256').update(JSON.stringify(r)).digest('hex');
let report=fresh();
if(args['--retomar']==='1'&&existsSync(out)){
 const {estado,sha256}=JSON.parse(readFileSync(out,'utf8'));
 if(!estado||digest(estado)!==sha256||estado.schema!==78||estado.versao!==version||!Number.isInteger(estado.ciclos)||estado.avaliacoes!==850*estado.ciclos)throw Error('Checkpoint inválido ou versão diferente');
 report=estado;
}
if(report.ciclos+cycles>1000000)throw Error('Meta excedida');
const end=report.ciclos+cycles;
const families=['geometria','reconstrucao','restauracao-etapa','backup','precisao','conclusao','aula','tutorial','diario','rollback'];
const snap=e=>JSON.stringify([e.formas,[...e.fios].map(([id,f])=>[id,f.pontos,f.visivel]),[...e.objetos].map(([id,o])=>[id,o.pos,o.rot,o.visivel])]);
const invalid=[null,NaN,Infinity,-1,1.5];
const graph=()=>({nos:{},arestas:{},episodios:[],calibracao:{}});
const backup=(r,regs)=>empacotarBackup([{id:'p',tipo:r.tipo,passo:1,config:{...manual(r).config,sessao:'s',registros:regs}}],graph(),novo());
const rng=(i,j,k)=>{let x=Math.imul(i+1,0x9e3779b1)^Math.imul(j+1,0x85ebca6b)^Math.imul(k+1,0xc2b2ae35);x^=x>>>16;return x>>>0;};
let focus=report.focus;
for(let cycle=report.ciclos;cycle<end;cycle++){
 const current=[];
 for(const [ti,tipo] of ateliers.entries()){
  const stats=report.porAtelie[tipo]??={avaliacoes:0,falhas:0};
  for(let i=0;i<50;i++){
   const family=cycle%2===0?families[Math.floor(i/5)]:['geometria','reconstrucao','restauracao-etapa','backup-estado','precisao','conclusao-duplicada','aula-encadeada','tutorial','projeto','criativo'][Math.floor(i/5)],v=i%5,agent=tipo+':'+String(i+1).padStart(2,'0'),seed=rng(cycle,ti,i);
   // Mesa compartilhada: se houver achados, replica a dimensão do caso de outro ateliê.
   const peer=focus.length?focus[(seed+v)%focus.length]:null;
   const n=cycle===0?[3,4,8,12,24][v]:peer&&v<2?peer.n:(3+seed%22),scale=[.5,.75,1,1.5,2][(v+cycle)%5];
   let code=family,detail='';
   try{
    const r=receita(tipo,n,undefined,scale),total=r.passos.length,g=novo(),step=Math.min(total,Math.max(1,v+1));
    switch(family){
     case 'backup-estado':{
      const b=backup(r,[]);
      if(v===0)b.jogo.v22={creditos:null};
      if(v===1)b.jogo.v23={capitulos:[]};
      if(v===2)b.jogo.v27={guia:7};
      if(v===3)b.projetos.push({...b.projetos[0],id:'outro'});
      if(v===4)b.jogo.v22={creditos:{},aulas:'texto'};
      assert.throws(()=>lerBackup(JSON.stringify(b)));break;
     }
     case 'conclusao-duplicada':{
      const regs=Array.from({length:total},(_,j)=>({passo:j+1,origem:'assistido'}));
      regs.push({passo:step,origem:'manual'});assert.equal(concluirLivre(g,r,regs,'aula').xp,20);break;
     }
     case 'aula-encadeada':{
      const ch=capitulos(r).find(c=>c.manualPossivel);if(!ch)break;
      const empty=r.passos.findIndex((p,j)=>j>=ch.inicio-1&&j<ch.fim&&!p.acoes?.length)+1;
      if(empty){const regs=Array.from({length:ch.fim},(_,j)=>({passo:j+1,origem:j+1===empty?'manual':'assistido'}));assert(!progressoAula(g,r,regs,ch.fim).find(c=>c.id===ch.id).dominio);}
      break;
     }
     case 'projeto':{
      const p={id:'a',tipo,passo:0,config:{sessao:'s'}},q={...p,id:'b',config:{sessao:'t'}};
      assert.throws(()=>atualizarProjeto([p],{...q,id:'a'}));assert.equal(atualizarProjeto([p],{...p,passo:1,id:'b'})[0].id,'a');break;
     }
     case 'criativo':{
      assert.doesNotThrow(()=>desafioCriativo(g,r,[null,{passo:1.5,origem:'manual'},{}],total));assert.equal(desafioCriativo(g,r,[{passo:1.5,origem:'manual'}],total).executados,0);break;
     }
     case 'geometria':{const x=validarReceita(r);assert(x.ok,JSON.stringify(x.erros.slice(0,2)));break;}
     case 'reconstrucao':{const c=manual(r).config;assert.deepEqual(manual(receita(tipo,c.n,c.cores,c.escala,c.perfil,c.motorVersao,c.opcoes,c.custom)),manual(r));break;}
     case 'restauracao-etapa':{const e=new Estado(r),f=new Estado(r);e.irPara(step);const a=snap(e);e.irPara(total);e.irPara(step);for(let j=0;j<step;j++)f.aplicarPasso(j);assert.equal(snap(e),a);assert.equal(snap(f),a);break;}
     case 'backup':{
      const bad=[[{passo:0,origem:'manual'}],[{passo:total+1,origem:'manual'}],[{passo:1,origem:'previa'}],[{passo:1,origem:'manual'},{passo:1,origem:'assistido'}],[null]][v];
      code='backup-historico-invalido';assert.throws(()=>lerBackup(JSON.stringify(backup(r,bad))));break;
     }
     case 'precisao':{
      const m=[{tentativas:5},{tentativas:5,aceitos:6},{tentativas:5,aceitos:Infinity},{tentativas:5,aceitos:4.5},{tentativas:5,aceitos:'5'}][v];
      code='xp-precisao-invalida';assert.equal(xpPrecisao(g,r,step,'manual',m,'livre','s'),0);assert.equal(g.xp,0);break;
     }
     case 'conclusao':{
      const regs=Array.from({length:total},(_,j)=>({passo:j+1,origem:'assistido'}));
      regs.push({passo:total+v+1,origem:'manual'});
      code='xp-manual-fora-do-limite';const x=concluirLivre(g,r,regs,'aula');assert.equal(x.xp,20);break;
     }
     case 'aula':{
      const ch=capitulos(r).find(c=>c.manualPossivel);if(!ch){assert(capitulos(r).length);break;}
      const regs=Array.from({length:ch.fim},(_,j)=>({passo:j+1,origem:'assistido'})),manualStep=r.passos.findIndex((p,j)=>j>=ch.inicio-1&&j<ch.fim&&p.acoes?.length)+1;
      const m=[{aceitos:1,tentativas:0},{aceitos:9,tentativas:1},{aceitos:Infinity,tentativas:5},{aceitos:.5,tentativas:1},{aceitos:'1',tentativas:1}][v];
      code='aula-pratica-invalida';registrarAula(g,r,regs,manualStep,'manual',m);assert(!progressoAula(g,r,regs,ch.fim).find(c=>c.id===ch.id).dominio);break;
     }
     case 'tutorial':{const all=v%2?oficina:menus,p=all.filter(x=>x.acao)[v];const esc=v%2?'oficina':'menus';assert.equal(premiarGuia(g,esc,p.id,false),0);assert.equal(premiarGuia(g,esc,p.id,true),2);assert.equal(premiarGuia(g,esc,p.id,true),0);assert.equal(g.xp,2);break;}
     case 'diario':{const d=diario(r);assert(registrar(d,step,'manual'));assert(!registrar(d,step,'assistido'));assert(!registrar(d,invalid[v],'manual'));assert.equal(d.registros.length,1);assert.equal(xpEtapaLivre(g,r,step,'manual','livre'),10);assert.equal(xpEtapaLivre(g,r,step,'manual','livre'),0);break;}
     case 'rollback':{
      const b=lerBackup(JSON.stringify(backup(r,[]))),old={projetos:[],grafo:graph()},db=structuredClone(old);let raw=JSON.stringify(novo());
      const api=async(k,val)=>{if(val===undefined)return structuredClone(db[k]);if(v%2===0&&k==='grafo'&&val===b.grafo)throw Error('falha simulada');db[k]=structuredClone(val);};
      const storage={getItem:()=>raw,setItem:(k,val)=>{if(v%2)throw Error('quota simulada');raw=val;}};
      await assert.rejects(()=>restaurarBackup(b,{api,storage}));assert.deepEqual(db,old);assert.equal(raw,JSON.stringify(novo()));break;
     }
    }
   }catch(e){detail=String(e.message).slice(0,220);}
   stats.avaliacoes++;report.avaliacoes++;const p=report.perfis[agent]??={familia:family,objetivo:family,avaliacoes:0,falhas:0};p.avaliacoes++;(p.familias??={})[family]=((p.familias??{})[family]||0)+1;
   if(detail){report.falhas++;stats.falhas++;p.falhas++;const key=tipo+'|'+code,hit=report.achados[key]??={tipo,code,contagem:0,primeiro:{cycle,agent,n,scale,seed,detail},ultimo:null};hit.contagem++;hit.ultimo={cycle,agent,n,scale,seed,detail};current.push({tipo,code,n,seed});}
  }
 }
 focus=current.length?current.slice(0,850):ateliers.map((tipo,i)=>({tipo,code:'explorar limites em conjunto',n:3+rng(cycle,i,0)%22}));report.focus=focus;
 report.coop.push({ciclo:cycle+1,achados:current.length,perfisCompartilhados:focus.length});if(report.coop.length>100)report.coop.shift();
 report.ciclos++;
 mkdirSync(dirname(out),{recursive:true});writeFileSync(out+'.tmp',JSON.stringify({estado:report,sha256:digest(report)}));renameSync(out+'.tmp',out);
 if(cycle===0||(cycle+1)%10===0||cycle+1===end)console.log(JSON.stringify({ciclo:cycle+1,avaliacoes:report.avaliacoes,falhas:report.falhas,achados:Object.keys(report.achados).length}));
}
console.log(JSON.stringify({versao:version,ciclos:report.ciclos,avaliacoes:report.avaliacoes,falhas:report.falhas,perfis:Object.keys(report.perfis).length,porAtelie:report.porAtelie,causas:[...new Set(Object.values(report.achados).map(x=>x.code))]}));
if(args['--exigir-zero']==='1'&&report.falhas)process.exitCode=1;
