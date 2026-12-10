import {ajustarArgila,malhaArgila} from './fisica-v30.mjs';
import {acabamentoValido,corAcabamento} from './acabamento-v29.mjs';
import {ordemCores} from './oficina-v15.mjs';
// Modelos geométricos explícitos, não solvers físicos calibrados. Cena em cm.
const TAU=2*Math.PI, mod=(x,n)=>((x%n)+n)%n;
export function tecido(r){
 const {n,escala:s,cores}=r, cells=[], w=30,h=36, dx=10/w,dy=12/h;
 // Identidade persistente de cada célula nas duas faces. Mapeamento cinemático aproximado.
 for(let lado of [-1,1])for(let j=0;j<h;j++)for(let i=0;i<w;i++){
  let x=-5+(i+.5)*dx,y=-6+(j+.5)*dy;
  if(Math.abs(x)>2.8&&(y<2||y>5||Math.abs(x)>4.6)||y>5&&Math.abs(x)<1)continue;
  let a=Math.atan2(y,x)+Math.hypot(x,y)*1.5,rad=Math.hypot(x,y)*.48;
  cells.push({id:`${lado}:${i}:${j}`,lado,aberto:[x*s,y*s,lado*.065*s],dobrado:[rad*Math.cos(a)*s,rad*Math.sin(a)*s,(lado*.09+Math.sin(a*7)*.12)*s],setor:mod(Math.floor(a/TAU*n),n)});
 }
 const formas=(dobrado,tingidos)=>cells.map(c=>({id:c.id,tipo:'caixa',c:dobrado?c.dobrado:c.aberto,s:[dx*s*(dobrado?.55:1.01),dy*s*(dobrado?.55:1.01),.055*s],cor:tingidos.has(c.setor)?cores[c.setor%cores.length]:'#f7f1e6',mat:'tecido'}));
 const set=(e,d,k)=>{e.formas=formas(d,new Set(Array.from({length:k},(_,i)=>i)));e.versao++;};
 const gesto=(guia,preview)=>({tipo:'gesto',alvo:'tecido',guia,preview});
 const curva=(rad,voltas)=>Array.from({length:32},(_,i)=>{let t=i/31,a=TAU*t*voltas;return [rad*Math.cos(a)*s,rad*Math.sin(a)*s,.5*s]});
 const mover=(e,t,abrindo)=>{let f=abrindo?1-t:t;const cor=new Set(Array.from({length:abrindo?n:0},(_,i)=>i));e.formas=formas(false,cor).map((fo,i)=>({...fo,c:cells[i].aberto.map((x,j)=>x+(cells[i].dobrado[j]-x)*f),s:[dx*s*(1-.45*f),dy*s*(1-.45*f),.055*s]}));e.versao++;};
 r.formas=formas(false,new Set());r.nivel='Mapa persistente de tecido e cor por célula; dobra cinemática, sem difusão ou colisão calibradas';
 r.passos=[{titulo:'Torcer e comprimir tecido',texto:'Concentre o tecido em uma espiral. A transformação é cinemática aproximada; confirme as pregas e amarrações reais.',ferramenta:'mao',acoes:[gesto(curva(2,1),(e,t)=>mover(e,t,false))],depois:e=>set(e,true,0)}];
 for(let i=0;i<n;i++)r.passos.push({titulo:`Tingir setor ${i+1}`,texto:`Aplicar ${cores[i%cores.length]} no setor ${i+1}, frente e verso, conforme produto. Volume e fixação não previstos.`,material:'corante '+cores[i%cores.length],ferramenta:'bisnaga',acoes:[gesto([[0,0,.5*s],[1.2*s*Math.cos(TAU*(i+.5)/n),1.2*s*Math.sin(TAU*(i+.5)/n),.5*s],[2.6*s*Math.cos(TAU*(i+.5)/n),2.6*s*Math.sin(TAU*(i+.5)/n),.5*s]],null)],depois:e=>set(e,true,i+1)});
 r.passos.push({titulo:'Abrir tecido',texto:'Após o processo de fixação indicado pelo fabricante, abrir o tecido; cada célula conserva a cor recebida.',ferramenta:'mao',acoes:[gesto([[0,0,.5*s],[4*s,0,.5*s]],(e,t)=>mover(e,t,true))],depois:e=>set(e,false,n)});
 r.modelo={tipo:'tecido-celulas',celulas:cells.map(c=>({id:c.id,setor:c.setor,aberto:c.aberto,dobrado:c.dobrado}))};return r;
}
export function contas(r,opcoes,revisao=false){
 if(revisao)r.revisaoGeometria=68;
 const {n,escala:s,cores}=r, R=4*s, raio=Math.min(.32*s,R*Math.sin(Math.PI/n)*.65), esp=raio*.32;
 const ordem=ordemCores(n,cores.length,opcoes?.ordem);if(opcoes?.ordem)r.contasConfig={ordem};let ac=opcoes?.acessorios;if(ac){if(!Array.isArray(ac.pingentes)||ac.pingentes.length>n||new Set(ac.pingentes).size!==ac.pingentes.length||ac.pingentes.some(i=>!Number.isInteger(i)||i<0||i>=n)||typeof ac.fecho!=='boolean')throw Error('Acessórios inválidos');r.contasConfig={ordem,acessorios:{pingentes:ac.pingentes.slice().sort((a,b)=>a-b),fecho:ac.fecho}};}
 const pts=Array.from({length:n},(_,i)=>{let a=TAU*i/n;return [R*Math.cos(a),R*Math.sin(a),0]});
 const p0=pts[0],start=[p0[0],p0[1]-.7*s,0];r.fios=[{id:'Linha',pontos:[start],cor:'#e6d6bc',raio:esp*.4,mat:'fio'}];r.passos=[];
 let prev=start;
 for(let i=0;i<n;i++){let a=TAU*i/n,c=pts[i],t=[-Math.sin(a),Math.cos(a),0],before=c.map((x,k)=>x-t[k]*esp*1.5),after=c.map((x,k)=>x+t[k]*esp*1.5),fo={tipo:'toro',id:`conta:${i}`,c,R:raio,r:esp,cor:cores[ordem[i]],rot:[Math.PI/2,0,a],mat:'vidro'};
 fo.rot=[Math.PI/2,a,0]; // Euler XYZ: normal = [sin(a),-cos(a),0], alinhada ao tangente
 let guia=[prev,before,c,after];
 if(revisao&&i>0){
  const a0=TAU*(i-1)/n,u=[-Math.sin(a0),Math.cos(a0),0],h=Math.hypot(...before.map((x,k)=>x-prev[k]))/3;
  guia=Array.from({length:17},(_,j)=>{const v=j/16,w=1-v;return prev.map((x,k)=>w*w*w*x+3*w*w*v*(x+h*u[k])+3*w*v*v*(before[k]-h*t[k])+v*v*v*before[k]);}).concat([c,after]);
 }
 let L=guia.slice(1).reduce((v,b,j)=>v+Math.hypot(...b.map((x,k)=>x-guia[j][k])),0);
 r.passos.push({titulo:`Enfiar conta ${i+1}`,texto:`Passe a linha pelo eixo do furo da conta ${i+1}; confira folga da agulha e fecho real.`,material:'linha',consumo:L,quantidade:0,componentes:[{material:'conta '+fo.cor,quantidade:1}],acoes:[{tipo:'corda',alvo:'Linha',guia}],depois:e=>e.addForma(fo)});prev=after;
 }
 if(ac){for(let i of ac.pingentes){let a=TAU*i/n,d=[Math.cos(a),Math.sin(a),0],pt=k=>d.map(v=>v*k*s),f=[{tipo:'toro',c:pt(4.48),R:.16*s,r:.045*s,cor:'#d4ae63',mat:'metal'},{tipo:'esfera',c:pt(4.88),r:.28*s,cor:cores[ordem[i]],mat:'vidro'}];r.passos.push({titulo:`Acrescentar pingente à conta ${i+1}`,texto:'Use argola compatível com o furo do pingente e com o fio. Fechamento e resistência precisam de verificação real.',material:'argola',quantidade:1,componentes:[{material:'pingente',quantidade:1}],ferramenta:'alicate',acoes:[{tipo:'gesto',alvo:'pingente:'+i,guia:[pt(5.8),pt(4.48)]}],depois:e=>f.forEach(v=>e.addForma(v))});}if(ac.fecho){let f=[{tipo:'toro',c:[4*s,0,.32*s],R:.24*s,r:.06*s,cor:'#d4ae63',mat:'metal',rot:[0,Math.PI/2,0]}];r.passos.push({titulo:'Instalar fecho de argola',texto:'Finalize as pontas com fecho compatível. Representação geométrica do fecho, não simula a trava.',material:'fecho',quantidade:1,ferramenta:'alicate',acoes:[{tipo:'gesto',alvo:'fecho',guia:[[4*s,1*s,.32*s],[4*s,0,.32*s]]}],depois:e=>f.forEach(v=>e.addForma(v))});}}
 r.nivel='Colar com furos orientados e percurso contínuo; fecho e resistência ainda não simulados';r.modelo={tipo:'contas-eixos',centros:pts,raio_furo:raio-esp,raio_fio:esp*.4};return r;
}
export function perfilEditavel(r,entrada,custom=null,revisao=false){
 if(revisao)r.revisaoGeometria=68;
 const segmentos=revisao?64:32;
 const {n,escala:s,tipo,cores}=r, max=3*s;
 if(!Array.isArray(entrada)||entrada.length!==n+1||entrada.some(x=>!Number.isFinite(x)||x<.2*s||x>max))throw Error('Perfil inválido: use raios entre 0,2 e 3 × escala.');
 const alvo=entrada.slice(), inicial=Array(n+1).fill(max), alt=8*s/n, acabamento=acabamentoValido(custom?.acabamento,n,cores.length);if(acabamento)r.custom={acabamento};if(custom?.realismoV36)r.custom={...r.custom,realismoV36:true};
 const volume=p=>p.slice(1).reduce((v,b,i)=>v+Math.PI*alt*(p[i]**2+p[i]*b+b*b)/3,0);
 const bruto=tipo==='Torno'?'#b88955':'#c89272';const realismo=!!custom?.realismoV36;const formas=(p,decorado=false)=>{let out=[];for(let i=0;i<n;i++)for(let j=0;j<segmentos;j++){let a=TAU*j/segmentos,b=TAU*(j+1)/segmentos,pt=(k,t)=>[p[k]*Math.cos(t),-4*s+k*alt,p[k]*Math.sin(t)];out.push({tipo:'poligono',pts:[pt(i,a),pt(i+1,a),pt(i+1,b),pt(i,b)],cor:decorado&&acabamento?corAcabamento(acabamento,cores,i,Math.floor(j*32/segmentos),bruto):realismo?bruto:cores[i%cores.length],mat:tipo==='Torno'?'madeira':'argila',radialV36:true});if(realismo&&(i===0||i===n-1)){let k=i===0?0:n,y=-4*s+k*alt,pts=i===0?[[0,y,0],pt(k,a),pt(k,b)]:[[0,y,0],pt(k,b),pt(k,a)];out.push({tipo:'poligono',pts,cor:decorado&&acabamento?corAcabamento(acabamento,cores,i,Math.floor(j*32/segmentos),bruto):bruto,mat:tipo==='Torno'?'madeira':'argila',radialV36:true});}}return out;};
 r.formas=formas(inicial);r.passos=[];for(let i=0;i<=n;i++){let perfil=inicial.map((x,j)=>j<=i?alvo[j]:x);r.passos.push({titulo:`${tipo==='Torno'?'Remover':'Modelar'} faixa ${i+1}`,texto:`Raio alvo ${alvo[i].toFixed(2)} cm, altura ${(-4*s+i*alt).toFixed(2)} cm. ${tipo==='Torno'?'Simulação de remoção radial; não é instrução de operação de torno real.':'Modelo de perfil externo; não conserva volume de argila.'}`,ferramenta:'mao',acoes:[{tipo:'gesto',alvo:'perfil',guia:[[max+.55*s,-4*s+i*alt,.45*s],[alvo[i],-4*s+i*alt,0]],preview:(e,t)=>{let p=perfil.slice();p[i]=max+(alvo[i]-max)*t;e.formas=formas(p);e.versao++;}}],depois:e=>{e.formas=formas(perfil);e.versao++;}});}
 if(acabamento){if(acabamento.polido)r.passos.push({titulo:tipo==='Torno'?'Lixar e polir superfície':'Alisar superfície',texto:'O perfil incorpora a suavização geométrica; acabamento físico e abrasão dependem do material real.',ferramenta:'mao',acoes:[{tipo:'gesto',alvo:'acabamento',guia:[[max, -3*s,0],[max,3*s,0]]}]});r.passos.push({titulo:tipo==='Torno'?'Pintar e decorar':'Decorar e esmaltar',texto:'Aplicar cores nas faixas: '+acabamento.faixas.map(i=>i<0?'material sem pintura':cores[i]).join(', ')+'. Estampa geométrica: '+acabamento.estampa+'. Confira o produto de acabamento apropriado.',material:'acabamento',ferramenta:'mao',acoes:[{tipo:'gesto',alvo:'decoracao',guia:[[max,-4*s,0],[max,4*s,0]],preview:(e,t)=>{let old=formas(alvo),newf=formas(alvo,true);e.formas=old.map((f,i)=>i<newf.length*t?newf[i]:f);e.versao++;}}],depois:e=>{e.formas=formas(alvo,true);e.versao++;}});}
 if(tipo==='Cerâmica'&&custom?.argila){let volumeAlvo=custom.argila.volume,vaso=ajustarArgila(alvo,s,volumeAlvo);if(!vaso.ok)throw Error(vaso.motivo);r.custom={...r.custom,argila:{volume:volumeAlvo}};r.passos.push({titulo:'Formar cavidade e conferir espessura',texto:`Volume geométrico de argila ${vaso.argila.toFixed(2)} cm³, parede ${vaso.espessura.toFixed(3)} cm, fundo ${vaso.fundo.toFixed(2)} cm. Modelo de espessura radial uniforme, sem plasticidade calibrada.`,ferramenta:'mao',acoes:[{tipo:'gesto',alvo:'cavidade',guia:[[0,4*s,0],[0,2*s,0]]}],depois:e=>{e.formas=malhaArgila(alvo,s,vaso.espessura,acabamento?acabamento.faixas.map(i=>i<0?bruto:cores[i]):realismo?[bruto]:cores,segmentos);e.versao++;}});r.passos.push({titulo:'Secar e queimar (planejamento)',texto:'Etapa informativa: a temperatura e a curva de queima devem seguir a ficha da argila e do esmalte; retração e forno não são simulados.',acoes:[]});r.argila=vaso;}
 r.perfil=alvo;r.modelo={tipo:'perfil-radial',inicial,alvo,volume_envelope_inicial:volume(inicial),volume_envelope_final:volume(alvo)};r.nivel=r.argila?'V30: cavidade e volume geométrico conservado no alvo; não simula fluxo plástico ou queima.':'Perfil radial editável; envelope externo, sem espessura ou física de ferramenta';r.camera={pos:[12*s,8*s,30*s],alvo:[0,0,0]};return r;
}
