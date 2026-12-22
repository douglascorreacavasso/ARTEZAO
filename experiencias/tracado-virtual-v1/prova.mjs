import assert from 'node:assert/strict';
import {proposta,medirTracadoVirtual,estimarVirtual,ajustarVirtual} from '../../web/js/calibrador-tracado-virtual.mjs';

const tecnicas=['Tranças','Macramê','Contas','String art','Bordado'];
const conf=(escalas,ns,origem)=>tecnicas.flatMap((tipo,j)=>escalas.flatMap((escala,k)=>ns.map(n=>({tipo,n,escala,id:'virtual-'+origem+'-'+j+'-'+k+'-'+n}))));
const treino=conf([.75,1.5],[4,6,8,10,12,14,16,18,20],'treino');
const reserva=conf([.75,1.5],[5,7,9,11,13,15,17,19],'reserva');
const estresse=conf([.5,1,2],[3,15,23],'stress');
const a=ajustarVirtual(treino);
const config=({id,...c})=>c;
assert.equal(a.grafo.episodios.length,treino.length);
assert.equal(Object.keys(a.grafo.conhecimento.eventos).length,treino.length);
assert.throws(()=>ajustarVirtual([treino[0],treino[0]]),/duplicada/);
assert.throws(()=>ajustarVirtual([{...treino[0],medido:150}]),/identificadores/);
assert.throws(()=>estimarVirtual({tipo:'outro',n:6,escala:1},a),/virtuais/);
assert.equal(estimarVirtual(config(treino[0]),a).abstencao,'sem_opt_in');
assert.equal(estimarVirtual(config(reserva[0]),a,true).abstencao,'residuo_imaterial_ou_modelo_invalido');
assert.equal(estimarVirtual(config(estresse[0]),a,true).abstencao,'sem_suporte_na_configuracao');
assert.equal(reserva.filter(r=>treino.some(t=>t.tipo===r.tipo&&t.n===r.n&&t.escala===r.escala)).length,0);
function medir(rows){
 const metrics={n:rows.length,nativo_mae:0,repeticao_historica_mae:0,aprendiz_so_com_opt_in_mae:0,max_erro_nativo:0,abstencoes:{}};
 const retida=new Set(rows.map(r=>r.id));
 assert.equal(treino.filter(r=>retida.has(r.id)).length,0);
 for(const row of rows){
  const c=config(row),{r,base}=proposta(c), ref=medirTracadoVirtual(r);
  const resultado=estimarVirtual(c,a,true);
  const historico=a.grafo.calibracao['tecnica:'+c.tipo].fator*base;
  metrics.nativo_mae+=Math.abs(base-ref)/rows.length;
  metrics.repeticao_historica_mae+=Math.abs(historico-ref)/rows.length;
  metrics.aprendiz_so_com_opt_in_mae+=Math.abs(resultado.estimativa-ref)/rows.length;
  metrics.max_erro_nativo=Math.max(metrics.max_erro_nativo,Math.abs(base-ref));
  if(resultado.abstencao)metrics.abstencoes[resultado.abstencao]=(metrics.abstencoes[resultado.abstencao]??0)+1;
 }
 return metrics;
}
const result={treino:treino.length,experiencias_grafo:a.grafo.episodios.length,nos:Object.keys(a.grafo.nos).length,
 arestas:Object.keys(a.grafo.arestas).length,assertivas:9,reserva:medir(reserva),estresse:medir(estresse),
 gate:'não promover: regra nativa já coincide com traçado virtual no conjunto observado'};
console.log(JSON.stringify(result,null,2));

