import {verificarElos} from './fisica-v16.mjs';
import {Estado} from './motor.js';
import {receita,manual,tecnicas} from './receitas.mjs';
import {receitaPadrao} from './evolucao.mjs';
import {iniciar,registrarReceita} from './conhecimento.mjs';
import {gerarVariacoes} from './reversa-v13.mjs';
// Limite operacional em cm/radianos para preservar precisão e impedir overflow na geometria.
const MAX_COORD=1e6;
const fin=v=>Number.isFinite(v)&&Math.abs(v)<=MAX_COORD;
const p3=p=>Array.isArray(p)&&p.length===3&&[0,1,2].every(i=>fin(p[i]));
const pos=v=>fin(v)&&v>0;
const dist=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i]));
const pontos=(p,min)=>Array.isArray(p)&&p.length>=min&&p.length<=100000&&Array.from(p).every(p3);
export function validarFormaV79(f){
 if(!f||typeof f!=='object')return false;
 if(f.rot!==undefined&&!p3(f.rot))return false;
 switch(f.tipo){
 case 'caixa':return p3(f.c)&&p3(f.s)&&f.s.every(pos);
 case 'esfera':return p3(f.c)&&pos(f.r)&&(f.escala===undefined||p3(f.escala)&&f.escala.every(pos));
 case 'cilindro':return p3(f.a)&&p3(f.b)&&dist(f.a,f.b)>1e-9&&fin(f.r)&&f.r>=0&&(f.r2===undefined||fin(f.r2)&&f.r2>=0)&&(f.r>0||f.r2>0);
 case 'toro':return p3(f.c)&&pos(f.R)&&pos(f.r);
 case 'poligono':return pontos(f.pts,3);
 case 'tubo':return pontos(f.pts,2)&&(f.raio===undefined||pos(f.raio));
 case 'pena':return p3(f.a)&&p3(f.b)&&dist(f.a,f.b)>1e-9&&(f.largura===undefined||pos(f.largura));
 default:return false;
 }
}
const key=x=>JSON.stringify(x);
const canon=x=>Array.isArray(x)?x.map(canon):x&&typeof x==='object'?Object.fromEntries(Object.keys(x).sort().map(k=>[k,canon(x[k])])):x;
export function construir(tipo,c){if(!tecnicas.includes(tipo)||!c||typeof c!=='object')throw Error('Receita inválida');if(c.padrao){let r=receitaPadrao(c.padrao);if(r.tipo!==tipo)throw Error('Padrão incompatível');return r;}return receita(tipo,c.n,c.cores,c.escala,c.perfil,c.motorVersao??12,c.opcoes,c.custom);}
function snapshot(e){return key([e.passo,e.formas,[...e.fios].map(([id,f])=>[id,f.pontos,f.visivel]),[...e.objetos].map(([id,o])=>[id,o.pos,o.rot,o.visivel])]);}
export function validarReceita(r){let m=manual(r),e=new Estado(r),inicio=snapshot(e),erros=[],ops=0,amostras=0;let fail=(i,msg)=>erros.push({passo:i,motivo:msg});if(!r.passos.length||r.passos.length>2000)throw Error('Quantidade de etapas inválida');const formas=(lista,i)=>{if(!Array.isArray(lista)){fail(i,'Lista de formas inválida');return;}for(const f of lista){if(!validarFormaV79(f))fail(i,'Forma inválida: '+String(f?.tipo));}};formas(e.formas,0);for(const o of e.objetos.values())formas(o.formas,0);let ids=new Set();for(let f of [...r.fios,...r.objetos]){if(ids.has(f.id))fail(0,'ID duplicado');ids.add(f.id);}for(let [i,p] of r.passos.entries()){if(!p.titulo||!p.texto||!Number.isFinite(p.consumo??0)||(p.consumo??0)<0)fail(i+1,'Metadados inválidos');for(let a of p.acoes||[]){ops++;if(!['corda','objeto','gesto'].includes(a.tipo)||!Array.isArray(a.guia)||!a.guia.length||!Array.from(a.guia).every(p3)){fail(i+1,'Guia inválida');continue;}amostras+=a.guia.length;}try{e.aplicarPasso(i);formas(e.formas,i+1);for(const o of e.objetos.values())formas(o.formas,i+1);for(let a of p.acoes||[]){if(a.tipo==='corda'&&!e.fios.has(a.alvo)||a.tipo==='objeto'&&!e.objetos.has(a.alvo))fail(i+1,'Alvo ausente no estado');}}catch(err){fail(i+1,err.message);break;}}
 for(let f of e.fios.values())if(!Array.isArray(f.pontos)||!Array.from(f.pontos).every(p3))fail(e.passo,'Coordenada de fio inválida');for(let o of e.objetos.values())if(!p3(o.pos)||!p3(o.rot))fail(e.passo,'Posição ou rotação inválida');if(!erros.length){let final=snapshot(e);e.irPara(0);if(snapshot(e)!==inicio)fail(0,'Estado inicial não restaurado');e.irPara(r.passos.length);if(snapshot(e)!==final)fail(e.passo,'Reconstrução não determinística');}let ligacoes=[];if(!erros.length&&r.modelo?.tipo==='cadeia-v10'){for(let [a,b] of r.modelo.ligacoes){let f=e.fios.get(a),g=e.fios.get(b);if(!f||!g){fail(e.passo,'Elo ausente');continue;}try{let l=verificarElos(f.pontos,g.pontos,f.raio,g.raio);ligacoes.push({a,b,estado:l.estado,numero:l.numero,folga_cm:l.folga_cm});if(l.estado!=='ligado')fail(e.passo,'Ligação não comprovada entre '+a+' e '+b);}catch(err){fail(e.passo,err.message);}}}return {ok:erros.length===0,erros,etapas:r.passos.length,acoes:ops,amostras,ligacoes,consumo_cm:m.consumo_cm,escopo:'Estado e guias do motor; número de ligação para cadeia V10. Não certifica fabricação física.'};}
// Search across existing parameter space; ranking by requested material budget, distinct configs, positive experiences as seed.
export function explorar(g,tipo,{alvo=8,orcamento=null,limite=5}={}){if(!Number.isInteger(limite)||limite<1||limite>10||orcamento!==null&&(!Number.isFinite(orcamento)||orcamento<=0||orcamento>1e5))throw Error('Meta inválida');let seeds=gerarVariacoes(g,tipo,alvo),seen=new Set(),out=[],rejeitados=[];for(let c of seeds)for(let escala of [...new Set([c.config.escala,.5,1,1.5,2])]){try{let r=construir(tipo,{...c.config,escala,perfil:null}),m=manual(r),id=key(m.config);if(seen.has(id))continue;seen.add(id);let v=validarReceita(r);if(!v.ok){rejeitados.push({config:m.config,erros:v.erros});continue;}let score=Math.abs(r.n-alvo)/21+(orcamento===null?Math.abs(escala-1)*.1:Math.abs(v.consumo_cm-orcamento)/orcamento);out.push({tipo,config:m.config,validacao:v,etapas:v.etapas,consumo_cm:v.consumo_cm,score,origem:'exploração paramétrica V17',limite:'Receita reconstruída no motor; fabricação real não certificada.'});}catch(e){rejeitados.push({motivo:e.message});}}return {candidatos:out.sort((a,b)=>a.score-b.score||a.etapas-b.etapas).slice(0,limite),avaliados:seen.size,rejeitados};}
export function registrarHipoteseValidada(g,c){let r=construir(c.tipo,c.config),v=validarReceita(r);if(!v.ok)throw Error('Receita reprovada: '+v.erros[0].motivo);let k=iniciar(g).conhecimento,{rid}=registrarReceita(k,r),id='candidato:'+rid;if(k.nos[id])return false;k.nos[id]={id,nome:'Candidato '+c.tipo,camada:'hipoteses',tipo:'candidato',origem:'geracao_v17',fatos:{config:manual(r).config,padrao:r.padrao||null,estado:'experimental',validacao:v}};k.arestas[key([id,rid,'propoe'])]={a:id,b:rid,tipo:'propoe',peso:.5,positivos:0,negativos:0,origem:'geracao_v17'};return true;}
// Group by exact configuration, no repeated config between train and validation. No automatic parameter mutation.
export function calibrarSeparado(g,tipo){let grupos=new Map();for(let e of g?.episodios||[]){if(e.tecnica!==tipo||!e.config||!Number.isFinite(e.previsto)||!Number.isFinite(e.medido)||e.previsto<=0||e.medido/e.previsto<.25||e.medido/e.previsto>4||e.origem==='sintetica')continue;let k=key(canon(e.config));if(!grupos.has(k))grupos.set(k,[]);grupos.get(k).push(e);}let a=[...grupos.values()];if(a.length<6)return {aceito:false,grupos:a.length,motivo:'Exige seis configurações distintas com medições informadas.'};let cut=a.length-Math.max(2,Math.ceil(a.length*.3)),treino=a.slice(0,cut),teste=a.slice(cut);let med=xs=>{let v=[...xs].sort((a,b)=>a-b);return (v[Math.floor((v.length-1)/2)]+v[Math.floor(v.length/2)])/2;};let fator=med(treino.map(g=>med(g.map(e=>e.medido/e.previsto)))),erro=(f)=>teste.reduce((s,g)=>s+g.reduce((s,e)=>s+Math.abs(e.previsto*f-e.medido)/e.medido,0)/g.length,0)/teste.length;let antes=erro(1),depois=erro(fator),aceito=antes>0&&depois<=antes*.9;return {aceito,fator,antes,depois,grupos:a.length,treino:treino.length,validacao:teste.length,motivo:aceito?'Melhora ≥ 10% em configurações reservadas; apenas recomendação.':'Sem melhora suficiente em configurações reservadas.'};}
