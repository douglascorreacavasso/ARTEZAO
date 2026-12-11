import assert from 'node:assert/strict';
import {writeFileSync,renameSync} from 'node:fs';
import {validarFormaV79,validarReceita,construir} from '../web/js/validacao-v17.mjs';
import {dobraV75,medirDobraV75} from '../web/js/dobra-arame-v75.mjs';
import {criarArameV76,poseArameV76,medirArameV76,normalizarDobraV76} from '../web/js/dobra-arame-v76.mjs';
import {medirTrajetoV84} from '../web/js/medidas-v84.mjs';
import {receita,manual,tecnicas} from '../web/js/receitas.mjs';
const args=Object.fromEntries(process.argv.slice(2).map(x=>x.split('='))),lim=Number(args['--ciclos']||100000),out=args['--saida']||'resultado-v84.json';assert(Number.isSafeInteger(lim)&&lim>0&&lim<=100000);
const report={versao:84,ciclos:0,avaliacoes:0,falhas:0,receitas:0,poses:0,porFamilia:{},porAtelie:{},achados:{},seed:0x84b7a1};
let seed=report.seed;function random(){seed^=seed<<13;seed^=seed>>>17;seed^=seed<<5;return seed>>>0;}
function checkpoint(){report.seedAtual=seed;writeFileSync(out+'.tmp',JSON.stringify(report));renameSync(out+'.tmp',out);}
for(let c=0;c<lim;c++){
 const n=random(),tipo=tecnicas[c%tecnicas.length],a=1+(n%1000)/100,p=[a,0,0],q=[a+1,0,0],bad=[NaN,Infinity,-Infinity,Number.MAX_VALUE,1e8,undefined][n%6];
 const wire=criarArameV76({comprimento_cm:8,diametro_mm:.8,nos:128});
 const op={inicio_cm:1,mandril_mm:8+(n%12),angulo_graus:30+n%90,plano_graus:n%181-90,retorno_pct:n%16};
 const tests={
  formasValidas:()=>{assert(validarFormaV79({tipo:'caixa',c:p,s:[1,2,3]}));assert(validarFormaV79({tipo:'cilindro',a:p,b:q,r:0,r2:.2}));assert(validarFormaV79({tipo:'tubo',pts:[p,q],raio:.1}));},
  formasExtremas:()=>{assert(!validarFormaV79({tipo:'esfera',c:[bad,0,0],r:1}));assert(!validarFormaV79({tipo:'toro',c:p,R:bad,r:1}));assert(!validarFormaV79({tipo:'cilindro',a:[-Number.MAX_VALUE,0,0],b:[Number.MAX_VALUE,0,0],r:1}));},
  formasEsparsas:()=>{const sparse=Array(3);sparse[0]=1;sparse[2]=2;assert(!validarFormaV79({tipo:'caixa',c:sparse,s:[1,1,1]}));assert(!validarFormaV79({tipo:'poligono',pts:[p,,q]}));},
  medidasInvalidas:()=>{assert.throws(()=>medirTrajetoV84([p,[bad,0,0]],1));assert.throws(()=>medirDobraV75([p],1));assert.throws(()=>medirTrajetoV84([p,q],0));assert.throws(()=>medirArameV76(wire,[p,q]));},
  medidasMetamorficas:()=>{const v=medirTrajetoV84([p,q],1),t=medirTrajetoV84([p.map((x,i)=>x+i+1),q.map((x,i)=>x+i+1)],1);assert(Math.abs(v.comprimento_poligonal_cm-t.comprimento_poligonal_cm)<1e-10);assert(v.erro_max_segmento<1e-10);},
  arameHistorico:()=>{const d=normalizarDobraV76(op,wire);assert.throws(()=>poseArameV76({...wire,dobras:[{...d,comprimento_dobra_cm:d.comprimento_dobra_cm+.1}]}));assert.throws(()=>poseArameV76({...wire,nos:1000000}));},
  arameV75:()=>{const d=dobraV75({nos:32+(n%33),mandril_mm:8+n%24,angulo_graus:30+n%100,retorno_pct:n%16});const v=d.pose((n%101)/100,(n%101)/100),m=medirDobraV75(v,d.comprimento_total_cm);assert(m.comprimento_poligonal_cm<=d.comprimento_total_cm+1e-8);assert(m.erro_max_segmento<.05);report.poses++;},
  arameV76:()=>{const p=poseArameV76(wire,op,(n%101)/100,(n%101)/100),m=medirArameV76(wire,p);assert(m.comprimento_poligonal_cm<=wire.comprimento_cm+1e-8);assert(m.erro_max_segmento<.02);report.poses++;}
 };
 if(c%100===0)tests.receitaReal=()=>{const r=receita(tipo,3+n%22,undefined,[.5,1,1.5,2][n%4]),m=manual(r),v=validarReceita(r);assert(v.ok,JSON.stringify(v.erros.slice(0,3)));const r2=construir(tipo,m.config),m2=manual(r2);assert.equal(m2.passos.length,m.passos.length);assert(Number.isFinite(m.consumo_cm)&&m.consumo_cm>=0);report.receitas++;};
 for(const [nome,fn] of Object.entries(tests)){try{fn();}catch(e){report.falhas++;const f=report.achados[nome]??={total:0,primeiro:{c,n,tipo,erro:e.message}};f.total++;}report.avaliacoes++;report.porFamilia[nome]=(report.porFamilia[nome]||0)+1;report.porAtelie[tipo]=(report.porAtelie[tipo]||0)+1;}
 report.ciclos++;if(report.ciclos%1000===0)checkpoint();if(report.falhas){checkpoint();console.log(JSON.stringify(report));process.exit(1);}
}
checkpoint();console.log(JSON.stringify(report));
