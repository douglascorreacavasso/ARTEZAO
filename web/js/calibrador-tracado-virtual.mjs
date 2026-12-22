// Laboratório opt-in: estima APENAS o comprimento de fios visíveis do cenário virtual.
import {Estado} from './motor.js';
import {receita,manual,aprender} from './receitas.mjs';
import {iniciar,observar} from './conhecimento.mjs';

const TIPOS = new Set(['Tranças','Macramê','Contas','String art','Bordado']);
const DEGRAUS=[.5,.75,1,1.25,1.5,1.75,2];

export function proposta({tipo,n,escala}){
 if(!TIPOS.has(tipo)||!Number.isInteger(n)||n<3||n>24||!DEGRAUS.includes(escala))throw new Error('Somente configurações virtuais da bancada');
 const r=receita(tipo,n,undefined,escala);
 const base=manual(r).consumo_cm;
 if(!Number.isFinite(base)||base<=0)throw new Error('Traçado de referência indisponível');
 return {r,base};
}

export function medirTracadoVirtual(r){
 const estado=new Estado(r);
 for(let i=0;i<r.passos.length;i++)estado.aplicarPasso(i);
 let comprimento=0;
 for(const fio of estado.fios.values())if(fio.visivel)for(let i=1;i<fio.pontos.length;i++){
  const a=fio.pontos[i-1],b=fio.pontos[i];
  comprimento+=Math.hypot(b[0]-a[0],b[1]-a[1],b[2]-a[2]);
 }
 if(!Number.isFinite(comprimento)||comprimento<=0)throw new Error('Traçado não mensurável');
 return comprimento;
}

export function ajustarVirtual(obs){
 if(!Array.isArray(obs)||!obs.length||obs.length>1000)throw new Error('Coleção virtual inválida');
 const grupos=new Map(), ids=new Set(), grafo=iniciar({});
 for(const item of obs){
  if(!item||Object.keys(item).some(k=>!['tipo','n','escala','id'].includes(k))||!/^virtual-[a-z0-9-]{3,60}$/.test(item.id??''))throw new Error('Somente identificadores de prova virtual');
  if(ids.has(item.id))throw new Error('Prova virtual duplicada');
  ids.add(item.id);
  const {r,base}=proposta(item), medido=medirTracadoVirtual(r);
  // Exercita ambas as vias nativas apenas num grafo isolado. Não grava grafo do usuário.
  observar(grafo,r,item.id,5,medido); aprender(grafo,r,5,medido);
  const l=grupos.get(item.tipo)??[]; l.push({n:item.n,escala:item.escala,y:medido/base});grupos.set(item.tipo,l);
 }
 const modelo={};
 for(const [tipo,l] of grupos){
  const n=l.length, x=(i)=> (i.n-13.5)/10.5;
  const mx=l.reduce((s,i)=>s+x(i),0)/n, my=l.reduce((s,i)=>s+i.y,0)/n;
  const b=l.reduce((s,i)=>s+(x(i)-mx)*(i.y-my),0)/(.4+l.reduce((s,i)=>s+(x(i)-mx)**2,0));
  modelo[tipo]={n,graus:[...new Set(l.map(i=>i.escala))],min:Math.min(...l.map(i=>i.n)),max:Math.max(...l.map(i=>i.n)),
    a:my-b*mx,b,residuoMax:Math.max(...l.map(i=>Math.abs(i.y-1)))};
 }
 return {modelo,grafo};
}

export function estimarVirtual(config,ajuste,experimental=false){
 const {base}=proposta(config);
 const retorno={estimativa:base,base,metodo:'deterministico_nativo',aviso:'Comprimento virtual; não recomenda material ou fabricação.'};
 if(!experimental)return {...retorno,abstencao:'sem_opt_in'};
 const m=ajuste?.modelo?.[config.tipo];
 if(!m||m.n<8||!Array.isArray(m.graus)||!m.graus.includes(config.escala)||config.n<m.min||config.n>m.max)
  return {...retorno,abstencao:'sem_suporte_na_configuracao'};
 if(![m.a,m.b,m.residuoMax].every(Number.isFinite)||m.residuoMax<.005)
  return {...retorno,abstencao:'residuo_imaterial_ou_modelo_invalido'};
 const f=m.a+m.b*(config.n-13.5)/10.5;
 if(f<.95||f>1.05)return {...retorno,abstencao:'fora_do_limite'};
 return {...retorno,estimativa:base*f,metodo:'regressao_virtual_em_sombra'};
}

