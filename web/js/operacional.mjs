import {ateliers} from './jogo.mjs';
// Receitas de processo, não certificação física. Quantidades em cm ou unidades.
const spec=[
['Tie-dye','tecido','un',1,'Preparar tecido','Dobrar e prender','Aplicar corante','Fixar conforme fabricante'],
['Tranças','fio','cm',30,'Ancorar fios','Cruzar fios alternadamente','Conferir tensão','Arrematar'],
['Macramê','cordão','cm',40,'Ancorar quatro pontas','Executar meio-nó','Espelhar meio-nó','Arrematar'],
['Tricô','lã','cm',30,'Montar laçadas','Inserir agulha','Puxar laçada nova','Arrematar'],
['Contas','conta','un',1,'Preparar linha','Passar pelo furo','Conferir folga','Fechar linha'],
['Arame','arame','cm',8,'Cortar haste','Dobrar olhal aberto','Interligar olhais','Fechar olhal'],
['Filtro dos sonhos','fio','cm',40,'Preparar aro','Ancorar fio','Laçar segmento anterior','Arrematar'],
['Crochê','lã','cm',30,'Preparar laçada','Inserir agulha','Puxar e fechar ponto','Arrematar'],
['Cerâmica','argila','g',100,'Preparar argila','Centralizar','Modelar parede','Secar e finalizar conforme material'],
['Torno','madeira','un',1,'Fixar peça','Verificar montagem','Remover material em simulação','Acabar'],
['Costura','linha','cm',30,'Alinhar tecidos','Perfurar bordas','Passar linha','Arrematar'],
['String art','fio','cm',40,'Preparar pinos','Ancorar fio','Conectar pinos','Arrematar'],
['Bordado','linha','cm',30,'Preparar bastidor','Perfurar tecido','Retornar pelo tecido','Arrematar'],
['Tecelagem','fio','cm',50,'Esticar urdume','Passar trama alternada','Compactar trama','Arrematar'],
['Mosaico','tessela','un',1,'Preparar base','Dispor tesselas','Conferir juntas','Fixar conforme adesivo'],
['Wire wrapping','arame','cm',12,'Preparar pedra','Dobrar armação','Enrolar fixação','Aparar pontas'],
['Amigurumi','lã','cm',40,'Preparar anel','Construir pontos','Aumentar ou diminuir','Fechar volume']];
export const biblioteca=Object.fromEntries(spec.map(([t,m,u,q,...nomes])=>[t,{tecnica:t,material:m,unidade:u,base:q,operacoes:nomes.map((nome,i)=>({id:`${t}:${i}`,nome,ordem:i,pre:i?`${t}:${i-1}`:null,erro:i?'Etapa anterior ausente':'Material insuficiente',correcao:i?'Executar etapa anterior':'Repor material',consumo:i===0?q:0}))}]));
export function planejar(t,n=1){if(!Object.hasOwn(biblioteca,t)||!Number.isInteger(n)||n<1||n>24)throw Error('Técnica ou quantidade inválida');let b=biblioteca[t];return {tecnica:t,n,material:b.material,unidade:b.unidade,estimativa:b.base*n,operacoes:b.operacoes.map(o=>({...o,consumo:o.consumo*n})),nivel:'procedimento experimental; consumo ilustrativo não calibrado'};}
export function estado(p,estoque=p.estimativa){if(!Number.isFinite(estoque)||estoque<0)throw Error('Estoque inválido');return {p,estoque,feito:[],historico:[]};}
export function executar(s,id){let o=s.p.operacoes.find(x=>x.id===id);if(!o)return {ok:false,erro:'Operação desconhecida'};if(s.feito.includes(id))return {ok:false,erro:'Operação repetida'};if(o.pre&&!s.feito.includes(o.pre))return {ok:false,erro:o.erro,correcao:o.correcao};if(s.estoque<o.consumo)return {ok:false,erro:'Material insuficiente',correcao:'Repor material'};s.estoque-=o.consumo;s.feito.push(id);s.historico.push({id,nome:o.nome,consumo:o.consumo});return {ok:true};}
export function desfazer(s){let x=s.historico.pop();if(!x)return false;s.feito.pop();s.estoque+=x.consumo;return true;}
export function combinar(a,b){let x=planejar(a),y=planejar(b);if(a===b||x.material!==y.material||x.unidade!==y.unidade)return null;return {tecnicas:[a,b],material:x.material,unidade:x.unidade,estimativa:x.estimativa+y.estimativa,operacoes:[...x.operacoes,...y.operacoes.map((o,i)=>({...o,pre:i?o.pre:x.operacoes.at(-1).id}))],nivel:'candidato experimental; união física não validada'};}
export function enriquecer(k){for(let t of ateliers){let p=planejar(t),tid='tecnica:'+encodeURIComponent(t);for(let o of p.operacoes){let id='operacional:'+o.id;k.nos[id]??={id,nome:o.nome,camada:'procedimentos',tipo:'operacao',fatos:{...o,material:p.material,unidade:p.unidade},origem:'biblioteca_v7'};let ligar=(a,b,tipo)=>{let e=JSON.stringify([a,b,tipo]);k.arestas[e]??={a,b,tipo,peso:.5,positivos:0,negativos:0,origem:'biblioteca_v7'}};ligar(tid,id,'usa');if(o.pre)ligar('operacional:'+o.pre,id,'antes_de');}}return k;}
