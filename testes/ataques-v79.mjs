import assert from 'node:assert/strict';
import {writeFileSync,renameSync} from 'node:fs';
import {ateliers,novo} from '../web/js/jogo.mjs';
import {receita,manual} from '../web/js/receitas.mjs';
import {receitaPadrao} from '../web/js/evolucao.mjs';
import {Estado} from '../web/js/motor.js';
import {validarReceita,construir} from '../web/js/validacao-v17.mjs';
import {empacotarBackup,lerBackup} from '../web/js/entrega-v28.mjs';
const args=Object.fromEntries(process.argv.slice(2).map(a=>a.split('='))),cycles=Number(args['--ciclos']||1),out=args['--saida']||'resultado-v79.json';
assert(Number.isInteger(cycles)&&cycles>=1&&cycles<=1000);
const palette=['#1259a4','#bd562e','#7b3c89'],dist=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i]));
const report={versao:args['--versao']||'local',ciclos:0,avaliacoes:0,falhas:0,atelies:{},achados:{},familias:{},coop:[]};
const graph={nos:{},arestas:{},episodios:[],calibracao:{}};
function scenario(t,n,s,v){
 let opt=null,custom=null,perfil=null;
 switch(t){
 case 'Tie-dye':opt={dobra:['espiral','sanfonada','alvo'][v%3],dose:(v%4),difusao:(v%5)/4,pressao:(v%5)/4,verso:v%2===0,fixacao:(v%5)/4,ordem:Array.from({length:n},(_,i)=>(i+v)%3),banho:{cor:v%3,fracao:.25+(v%4)*.25}};break;
 case 'Tranças':custom={cruzamentos:Array.from({length:n},(_,i)=>(i+v)%2)};break;
 case 'Tricô':case 'Crochê':custom={carreiras:Array.from({length:2+v%3},(_,i)=>Array.from({length:n},(_,j)=>(t==='Tricô'?'MP':'BHA')[(i+j+v)%(t==='Tricô'?2:3)]).join(''))};break;
 case 'Contas':if(v%3===0)return receitaPadrao({tipo:t,cores:palette,grade:Array.from({length:3+v%4},(_,i)=>Array.from({length:n},(_,j)=>(i+j)%4-1))});opt={ordem:Array.from({length:n},(_,i)=>(i+v)%3),acessorios:{pingentes:[0,n-1],fecho:!!(v%2)}};break;
 case 'Arame':custom=v%2?{joiaV73:{modelo:['anel','bracelete','espiral','brincos'][v%4],diametro_mm:.4+.1*(v%9)}}:{joiaV74:{modelo:['arvore','torcido','flor','mandala'][v%4],diametro_mm:.4+.1*(v%9)}};break;
 case 'Wire wrapping':custom=v%2?{joiaV73:{modelo:v%4===1?'pedra':'cabochao',diametro_mm:.4+.1*(v%9)}}:{joiaV74:{modelo:v%4===0?'garras':'anel-pedra',diametro_mm:.4+.1*(v%9)}};break;
 case 'Cerâmica':case 'Torno':perfil=Array.from({length:n+1},(_,i)=>s*(.4+2.2*(.5+.5*Math.sin(i*Math.PI/n+v*.15))));custom={realismoV36:!!(v%2)};break;
 case 'Costura':opt={ponto:v%2?'retorno':'alinhavo',sobreposicao:.3+.1*(v%10),...(v%3===0?{rota:[[-3,0],[-1,.02],[1,-.02],[3,0]]}:{})};break;
 case 'String art':custom={rota:Array.from({length:2+n},(_,i)=>(i*(n-1)+v)%n)};break;
 case 'Bordado':custom={pontos:Array.from({length:n},(_,i)=>[.8*Math.cos(2*Math.PI*i/n),.8*Math.sin(2*Math.PI*i/n)])};break;
 case 'Tecelagem':custom={trama:Array.from({length:n},(_,i)=>Array.from({length:n},(_,j)=>(i+j+v)%2))};break;
 case 'Mosaico':if(v%2)return receitaPadrao({tipo:t,cores:palette,grade:Array.from({length:3+v%4},(_,i)=>Array.from({length:n},(_,j)=>(i+j)%4-1))});break;
 }
 return receita(t,n,palette,s,perfil,12,opt,custom);
}
const state=e=>JSON.stringify([e.passo,e.formas,[...e.fios].map(([id,f])=>[id,f.pontos,f.raio]),[...e.objetos].map(([id,o])=>[id,o.pos,o.rot,o.visivel])]);
const mutations=[
 {tipo:'caixa',c:[NaN,0,0],s:[1,1,1]},
 {tipo:'esfera',c:[0,0,0],r:-1},
 {tipo:'cilindro',a:[0,0,0],b:[0,0,0],r:1},
 {tipo:'toro',c:[0,0,0],R:1,r:NaN},
 {tipo:'caixa',c:[0,0,0],s:[1,0,1]},
 {tipo:'poligono',pts:[[0,0,0],[1,0,0]]},
 {tipo:'tubo',pts:[[0,0,0],[Infinity,0,0]],raio:.1},
 {tipo:'inexistente',c:[0,0,0]},
 {tipo:'caixa',c:[0,0,0],s:[1,1,1],rot:[0,NaN,0]},
 {tipo:'esfera',c:[0,0,0],r:1,escala:[1,-1,1]}
];
let peer=[];
for(let c=0;c<cycles;c++){
 const next=[];
 for(const [ti,t] of ateliers.entries())for(let i=0;i<50;i++){
  const v=i%10,group=Math.floor(i/10),seed=(Math.imul(c+1,2654435761)^Math.imul(ti+1,2246822519)^Math.imul(i+1,3266489917))>>>0;
  const n=c===0?[3,4,5,6,8,10,12,16,20,24][v]:3+(peer.length&&v<3?peer[seed%peer.length].n-3:seed%22),s=[.5,.75,1,1.25,2][(v+c)%5],family=['forma-invalida','receita-especializada','restauracao-personalizada','backup-personalizado','preview-e-restauracao'][group];
  let err='';
  try{
   const r=group===0?receita(t,n,palette,s):scenario(t,n,s,v),total=r.passos.length,config={...manual(r).config,...(r.padrao?{padrao:r.padrao}:{})};
   if(group===0){const fo={...structuredClone(mutations[v]),id:'ataque',cor:'#123456'};if(v%2===0)r.formas.push(fo);else{const last=r.passos.at(-1),old=last.depois;last.depois=e=>{old?.(e);e.addForma(fo);};}assert.equal(validarReceita(r).ok,false,'Forma inválida aceita pelo validador');}
   if(group===1){const q=validarReceita(r);assert(q.ok,JSON.stringify(q.erros.slice(0,2)));const m=manual(r);assert(Number.isFinite(m.consumo_cm)&&m.consumo_cm>=0);assert.deepEqual(manual(construir(t,config)),m);}
   if(group===2){const e=new Estado(r),q=new Estado(construir(t,config)),p=Math.min(total,1+seed%total);e.irPara(p);const before=state(e);q.irPara(p);assert.equal(state(q),before);e.irPara(total);e.irPara(p);assert.equal(state(e),before);}
   if(group===3){const p=Math.min(total,1+seed%total),b=empacotarBackup([{id:'p',tipo:t,passo:p,config:{...config,sessao:'s',registros:[]}}],graph,novo()),read=lerBackup(JSON.stringify(b));assert.deepEqual(manual(construir(t,read.projetos[0].config)),manual(r));}
   if(group===4){const e=new Estado(r),p=Math.min(total-1,seed%total);e.irPara(p);e.prepararPasso();const before=state(e),a=r.passos[p].acoes?.[0];if(a){e.acao(a,.3,false);e.acao(a,.8,false);}e.irPara(p);e.prepararPasso();assert.equal(state(e),before);e.aplicarPasso(p);const q=new Estado(r);q.irPara(p+1);assert.equal(state(e),state(q));}
  }catch(e){err=String(e.message).slice(0,240);}
  report.avaliacoes++;const a=report.atelies[t]??={avaliacoes:0,falhas:0};a.avaliacoes++;const f=report.familias[family]??={avaliacoes:0,falhas:0};f.avaliacoes++;
  if(err){report.falhas++;a.falhas++;f.falhas++;const k=t+'|'+family,hit=report.achados[k]??={contagem:0,primeiro:{c,i,n,s,seed,err}};hit.contagem++;hit.ultimo={c,i,n,s,seed,err};next.push({tipo:t,n,s,family});}
 }
 peer=next.length?next:ateliers.map((tipo,i)=>({tipo,n:3+(c+i)%22}));
 report.ciclos++;report.coop.push({ciclo:c+1,casos:peer.length});
 writeFileSync(out+'.tmp',JSON.stringify(report));renameSync(out+'.tmp',out);
 console.log(JSON.stringify({ciclos:report.ciclos,avaliacoes:report.avaliacoes,falhas:report.falhas,familias:report.familias,achados:Object.entries(report.achados).slice(0,4)}));
}
console.log(JSON.stringify(report));
if(args['--exigir-zero']==='1'&&report.falhas)process.exitCode=1;
