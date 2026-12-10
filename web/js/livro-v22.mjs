// Gramática controlada em português. Não infere instruções não compreendidas.
import {ateliers} from './jogo.mjs';
import {construir,validarReceita} from './validacao-v17.mjs';
import {manual} from './receitas.mjs';
const norm=s=>s.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase().trim();
const inteiro=(s,a,b)=>{if(!/^\d+$/.test(s)||+s<a||+s>b)throw Error(`Inteiro fora do intervalo ${a}–${b}: ${s}`);return +s;};
const decimal=s=>{if(!/^\d+(?:[.,]\d+)?$/.test(s))throw Error('Número inválido: '+s);return Number(s.replace(',','.'));};
const nome=s=>ateliers.find(t=>norm(t)===norm(s));
const camposPermitidos=['tecnica','quantidade','escala','cores','ponto','dobra','ordem','rota','carreiras','perfil'];
function pontos(expr,n,tipo){let e=norm(expr).replace(/[.;]$/,'').trim();let atom=/^(\d+)\s*(m|t|pb|pontos?\s+meia|pontos?\s+trico|pontos?\s+baixos?)$/;const expand=s=>{let out='';for(let part of s.split(/\s*,\s*|\s*\+\s*/)){let m=part.match(atom);if(!m)throw Error('Ponto não interpretado: '+part);let count=inteiro(m[1],1,24),c=/^(m|pontos?\s+meia)$/.test(m[2])?'M':/^(t|pontos?\s+trico)$/.test(m[2])?'P':'B';if(tipo==='Tricô'?c==='B':c!=='B')throw Error('Ponto incompatível com '+tipo);out+=c.repeat(count);if(out.length>n)throw Error('Carreira excede a montagem');}return out;};let m=e.match(/^\(([^()]+)\)\s*(?:x|vezes\s*)\s*(\d+)$/);let r=m?expand(m[1]).repeat(inteiro(m[2],1,24)):expand(e);if(r.length!==n)throw Error(`Carreira com ${r.length} pontos; esperado ${n}`);return r;}
export function interpretarAvancado(texto){
 if(typeof texto!=='string'||texto.length>40000)throw Error('Texto inválido ou acima de 40 mil caracteres');
 let campos=Object.create(null),pendentes=[],reconhecidas=[],rows=[],fim=null,linhas=texto.split(/\r?\n/).map(s=>s.trim());
 function set(k,v,i){if(Object.hasOwn(campos,k))throw Error(`Linha ${i}: campo repetido ${k}`);campos[k]=v;}
 for(let [ix,l] of linhas.entries()){let i=ix+1;if(!l)continue;let a=norm(l),m=a.match(/^carreiras?\s+(\d+)(?:\s*(?:a|-)\s*(\d+))?\s*:\s*(.+)$/);if(m){rows.push({de:inteiro(m[1],1,24),ate:inteiro(m[2]||m[1],1,24),expr:m[3],i});reconhecidas.push(i);continue;}
 m=l.match(/^([^:]+):\s*(.+)$/);let k=m&&norm(m[1]);if(m&&camposPermitidos.includes(k)){set(k,m[2].trim(),i);reconhecidas.push(i);continue;}
 m=a.match(/^(?:monte|montar)\s+(\d+)\s+pontos\.?$/);if(m){set('quantidade',m[1],i);if(!campos.tecnica)set('tecnica','Tricô',i);else if(nome(campos.tecnica)!=='Tricô')throw Error('Montagem incompatível com técnica');reconhecidas.push(i);continue;}
 m=a.match(/^(?:faca|fazer)\s+(\d+)\s+correntinhas\.?$/);if(m){set('quantidade',m[1],i);if(!campos.tecnica)set('tecnica','Crochê',i);else if(nome(campos.tecnica)!=='Crochê')throw Error('Corrente incompatível com técnica');reconhecidas.push(i);continue;}
 m=a.match(/^(?:faca|fazer|use|usar)\s+(\d+)\s+(contas|elos|pinos|setores|cordoes)\.?$/);if(m){let t={contas:'Contas',elos:'Arame',pinos:'String art',setores:'Tie-dye',cordoes:'Macramê'}[m[2]];if(m[2]==='cordoes'){pendentes.push({linha:i,texto:l,motivo:'Quantidade de cordões não equivale à resolução do motor'});continue;}set('quantidade',m[1],i);if(!campos.tecnica)set('tecnica',t,i);else if(nome(campos.tecnica)!==t)throw Error('Quantidade incompatível com técnica');reconhecidas.push(i);continue;}
 m=a.match(/^(?:dobre|dobrar)\s+em\s+(espiral|sanfona|sanfonada|alvo)\.?$/);if(m){set('dobra',m[1]==='sanfona'?'sanfonada':m[1],i);if(!campos.tecnica)set('tecnica','Tie-dye',i);reconhecidas.push(i);continue;}
 if(/^(?:arremate|arrematar|finalize|finalizar)\.?$/.test(a)){if(fim)throw Error('Finalização repetida');fim={i,l};continue;}
 pendentes.push({linha:i,texto:l,motivo:'Instrução fora da gramática suportada'});
 }
 let tipo=nome(campos.tecnica||'');if(!tipo)throw Error('Informe uma técnica válida');let n=inteiro(campos.quantidade||'',3,24),escala=campos.escala?decimal(campos.escala):1;
 if(escala<.5||escala>2)throw Error('Escala fora de 0,5–2');let cores=campos.cores?.split(/[,;\s]+/).filter(Boolean)||['#df35aa'];if(cores.length<1||cores.length>8||cores.some(c=>!/^#[\da-f]{6}$/i.test(c)))throw Error('Use de 1 a 8 cores hexadecimais');
 let config={n,escala,cores,motorVersao:12,opcoes:{}},o=config.opcoes;
 if(campos.ponto){let p=norm(campos.ponto);if(tipo!=='Costura'||!['alinhavo','retorno'].includes(p))throw Error('Ponto incompatível');o.ponto=p;}
 if(campos.dobra){let d=norm(campos.dobra);if(tipo!=='Tie-dye'||!['espiral','sanfonada','alvo'].includes(d))throw Error('Dobra incompatível');o.dobra=d;}
 if(campos.ordem){if(!['Contas','Tie-dye'].includes(tipo))throw Error('Ordem de cores incompatível');let vals=campos.ordem.split(/[,;\s]+/).filter(Boolean).map(v=>inteiro(v,1,cores.length)-1);if(vals.length!==n)throw Error('A ordem deve conter exatamente '+n+' cores');o.ordem=vals;}
 if(campos.rota){if(tipo!=='String art')throw Error('Rota exige String art');config.custom={rota:campos.rota.split(/\s*(?:→|->|,|;)\s*/).map(v=>inteiro(v,1,n)-1)};}
 if(campos.perfil){if(!['Torno','Cerâmica'].includes(tipo))throw Error('Perfil exige torno ou cerâmica');let p=campos.perfil.split(/\s*;\s*/).map(decimal);if(p.length!==n+1||p.some(x=>x<.2*escala||x>3*escala))throw Error('Perfil exige '+(n+1)+' raios entre '+.2*escala+' e '+3*escala+' cm');config.perfil=p;}
 if(rows.length||campos.carreiras){if(!['Tricô','Crochê'].includes(tipo))throw Error('Carreiras personalizadas disponíveis em tricô/crochê');if(!rows.length)throw Error('Informe as instruções de cada carreira');let num=campos.carreiras?inteiro(campos.carreiras,1,24):Math.max(...rows.map(r=>r.ate));let rr=Array(num).fill(null);for(let r of rows){if(r.de>r.ate||r.ate>num)throw Error('Intervalo inválido na linha '+r.i);let val=pontos(r.expr,n,tipo);for(let j=r.de-1;j<r.ate;j++){if(rr[j]!==null)throw Error('Carreira repetida: '+(j+1));rr[j]=val;}}if(rr.includes(null))throw Error('Há carreiras não especificadas');config.custom={carreiras:rr};}
 if(fim){if(!['Tricô','Crochê'].includes(tipo))pendentes.push({linha:fim.i,texto:fim.l,motivo:'Finalização específica não interpretada'});else if(rows.some(r=>r.i>fim.i))throw Error('Finalização antes da última carreira');else reconhecidas.push(fim.i);}
 let r=construir(tipo,config),v=validarReceita(r);if(!v.ok)throw Error('Receita reprovada: '+v.erros[0]?.motivo);
 return {tipo,config:manual(r).config,validacao:v,etapas:v.etapas,consumo_cm:v.consumo_cm,pendentes:pendentes.sort((a,b)=>a.linha-b.linha),reconhecidas:reconhecidas.sort((a,b)=>a-b),origem:'Livro V22 · gramática controlada',limite:'Modelo virtual aproximado. Linhas pendentes não foram executadas; não representa a receita integral se houver pendências. Sem certificação física.'};
}
