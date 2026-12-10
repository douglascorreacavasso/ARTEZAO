// Geometria operacional em cm. Topologia declarada não é prova de montagem física.
const TAU=2*Math.PI, dist=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i])), length=p=>p.slice(1).reduce((s,b,i)=>s+dist(p[i],b),0);
const sample=(n,f)=>Array.from({length:n+1},(_,i)=>f(i/n));
export const tiposFios=['Tranças','Macramê','Tricô','Crochê','Amigurumi','Tecelagem'];
export function fiosV9(r,custom=null,revisao=false){
 const {tipo,n,escala:s,cores}=r, P=p=>p.map(v=>v*s), tail=new Map(), topo=[];
 r.motorVersao=9;r.modelo={tipo:'fios-v9-'+tipo,topologia:topo};r.nivel='Trajetórias e topologia operacional V9; não valida nós, deformação ou fabricação física.';
 function add(id,p,c=0,rad=.1){p=P(p);r.fios.push({id,pontos:[p],cor:cores[c%cores.length],raio:rad*s,mat:'fio'});tail.set(id,p);}
 function action(id,pts){let guia=pts.map(P),old=tail.get(id);if(dist(old,guia[0])>1e-8)guia.unshift(old);tail.set(id,guia.at(-1));return {tipo:'corda',alvo:id,guia};}
 function step(titulo,texto,acoes,meta,fileira){let consumo=acoes.reduce((v,a)=>v+length(a.guia),0);topo.push(meta);r.passos.push({titulo,texto,acoes,consumo,material:'fio',ferramenta:tipo==='Tricô'?'agulha':tipo==='Crochê'||tipo==='Amigurumi'?'gancho':'mao',fileira,topologia:meta});}
 if(tipo==='Tranças'){
  let cruz=custom?.cruzamentos;if(cruz&&(!Array.isArray(cruz)||cruz.length!==n||cruz.some(x=>x!==0&&x!==1)))throw Error('Cruzamentos inválidos');if(cruz)r.custom={cruzamentos:cruz.slice()};let ordem=[0,1,2],y0=n*.55;ordem.forEach((id,i)=>add('F'+id,[i-1,y0,0],id,.105));
  for(let k=0;k<n;k++){let i=cruz?.[k]??k%2,j=i+1,old=ordem.slice();[ordem[i],ordem[j]]=[ordem[j],ordem[i]];let a=old.map((id,pos)=>{let end=ordem.indexOf(id);return action('F'+id,sample(20,t=>[pos-1+(end-pos)*(.5-.5*Math.cos(Math.PI*t)),y0-(k+t)*1.1,(pos===i?.48:pos===j?-.48:0)*Math.sin(Math.PI*t)]))});step(`Cruzar faixa ${k+1}`,`Cruze F${old[i]} por cima de F${old[j]}; leve os três fios à nova linha, mantendo tensão uniforme. Ordem final: ${ordem.map(i=>'F'+i).join(', ')}.`,a,{tipo:'cruzamento',antes:old,depois:ordem.slice(),sobre:'F'+old[i],sob:'F'+old[j]},k);}
  r.camera={pos:[0,0,Math.max(36,n*1.7)*s],alvo:[0,0,0]};
 }else if(tipo==='Macramê'){
  const rows=n, y0=rows*1.25/2;[-1.5,-.34,.34,1.5].forEach((x,i)=>add('M'+i,[x,y0,0],i,.095));r.formas.push({tipo:'cilindro',a:P([-2,y0+.25,0]),b:P([2,y0+.25,0]),r:.18*s,cor:'#9f7952'});
  // Duas metades espelhadas: exterior cruza à frente; outro passa atrás e retorna pelo lado do laço.
  for(let k=0;k<rows*2;k++){let y=y0-k*.625,sg=k%2?-1:1, a=k%2?'M3':'M0',b=k%2?'M0':'M3';const tr=(x,dy,z)=>[x*sg,y-dy,z];
   let g1=[tr(-1.5,0,0),tr(-1.05,.12,.30),tr(-.78,.15,.32),tr(.9,.22,.32),tr(1.5,.39,.18),tr(1.5,.625,0)];
   let g2=[tr(1.5,0,0),tr(1.12,.17,.56),tr(.93,.30,-.30),tr(-.95,.35,-.30),tr(-1.08,.20,.06),tr(-1.3,.39,.42),tr(-1.5,.625,0)];
   // Identidades dos fios acompanham a posição após cada meio-nó.
   if(k%2){a='M0';b='M3';} // após a primeira metade M0 está à direita
   step(`Nó ${Math.floor(k/2)+1}: ${k%2?'meio-nó espelhado':'primeiro meio-nó'}`,`Passe ${a} à frente dos dois centrais; conduza ${b} atrás deles e pelo laço lateral. Aperte sem esmagar os fios. ${k%2?'Confira a simetria do nó quadrado.':'A próxima metade deve ser espelhada.'}`,[action('M1',[[ -.34,y,0],[-.34,y-.625,0]]),action('M2',[[.34,y,0],[.34,y-.625,0]]),action(a,g1),action(b,g2)],{tipo:'meio-no',ativos:[a,b],centrais:['M1','M2'],espelho:!!(k%2)},Math.floor(k/2));
  }r.camera={pos:[0,0,Math.max(36,n*2)*s],alvo:[0,0,0]};
 }else if(tipo==='Tecelagem'){
  if(revisao)r.revisaoGeometria=67;
  let trama=custom?.trama;if(trama&&(!Array.isArray(trama)||trama.length!==n||trama.some(row=>!Array.isArray(row)||row.length!==n||row.some(v=>v!==0&&v!==1))))throw Error('Trama inválida');if(trama)r.custom={trama:structuredClone(trama)};let pitch=.72,w=(n-1)*pitch/2;for(let i=0;i<n;i++){let x=-w+i*pitch;add('U'+i,[x,-w-.6,0],i,.075);step(`Esticar urdume ${i+1}`,'Prenda as extremidades do fio de urdume no tear.',[action('U'+i,[[x,-w-.6,0],[x,w+.6,0]])],{tipo:'urdume',fio:'U'+i},0);}
  add('Trama',[-w-.5,w,.24],1,.075);for(let j=0;j<n;j++){let y=w-j*pitch,dir=j%2?-1:1;let pts=[[-dir*(w+.5),y,.24]],cross=[];
   // V67: a mesma ponta material retorna pelo lado externo do tear.
   // Sem recolher o urdume ou impor dobras às regiões não trabalhadas.
   if(revisao&&j>0){const side=-dir,mid=y+pitch/2,rad=pitch/2;pts=sample(16,t=>[side*(w+.5+rad*Math.sin(Math.PI*t)),mid+rad*Math.cos(Math.PI*t),.24]);}for(let k=0;k<n;k++){let i=dir===1?k:n-1-k,sign=trama?(trama[j][i]?1:-1):((i+j)%2?-1:1);pts.push([-w+i*pitch,y,sign*.26]);cross.push({urdume:'U'+i,sobre:sign===1});}pts.push([dir*(w+.5),y,.24]);step(`Tramar carreira ${j+1}`,'Passe a trama conforme a sequência '+cross.map(c=>c.sobre?'sobre':'sob').join(', ')+'; retorne pela borda na próxima carreira.',[action('Trama',pts)],{tipo:'trama',cruzamentos:cross},j+1);}
  r.camera={pos:[0,0,Math.max(36,n*1.3)*s],alvo:[0,0,0]};
 }else{
  let radial=tipo==='Amigurumi', rows=radial?Math.max(4,Math.min(n,12)):Math.min(n,12), counts=Array.from({length:rows},(_,j)=>radial?Math.max(4,Math.round(n*Math.sin(Math.PI*(j+.5)/rows))):n);
  let prev=[];add('Lã',radial?[0,3.3,0]:[-(n-1)*.36,rows*.47,0],0,.075);
  for(let y=0;y<rows;y++){let count=counts[y],current=[];for(let j=0;j<count;j++){let i=radial?j:y%2?count-1-j:j,id=`P${y+1}.${i+1}`, parent=prev.length?prev[Math.min(prev.length-1,Math.floor(i*prev.length/count))]:null;let pts;
    if(radial){let a=TAU*i/count,phi=Math.PI*(y+.5)/rows,R=3*Math.sin(phi),Y=3*Math.cos(phi),sz=Math.min(.24,R*Math.PI/count*.65);pts=sample(24,t=>{let tang=sz*Math.sin(TAU*t),v=sz*Math.cos(TAU*t),h=.13*Math.sin(TAU*t);return [(R+h)*Math.cos(a)-tang*Math.sin(a),Y+v,(R+h)*Math.sin(a)+tang*Math.cos(a)]});}
    else{let x=(i-(count-1)/2)*.72, yy=(rows-1)*.47-y*.94;pts=sample(24,t=>[x+.25*Math.sin(TAU*t),yy+.42*Math.cos(TAU*t),.18*Math.sin(TAU*t+Math.PI/4)]);}
    let meta={tipo:y===0?'base':tipo==='Tricô'?'meia':'ponto-baixo',id,pai:parent,carreira:y+1,coluna:i+1};current[i]=id;step(`${y===0?'Base':'Ponto'} ${id}`,`${y===0?'Forme a laçada de base.':`Referência ao ponto ${parent} da carreira anterior; ${tipo==='Tricô'?'trabalhe a laçada com a agulha':'introduza o gancho e puxe o fio'}.`} Guia espacial aproximada; passagem física ainda não demonstrada.`,[action('Lã',pts)],meta,y);}
   prev=current;
  }r.modelo.contagens=counts;r.nivel='Laçadas geométricas com referências entre carreiras; não demonstra entrelaçamento real, aumentos/diminuições ou receita executável de tricô/crochê.';r.camera={pos:[0,0,Math.max(36,n*1.3)*s],alvo:[0,0,0]};
 }
 return r;
}
// PBD simplificado de uma única corda: comprimentos de repouso, extremidades fixas e gravidade.
// Sem colisão, resistência real ou unidade de força calibrada. Não altera a receita original.
export function relaxarCorda(entrada,{gravidade=.03,iteracoes=20,quadros=25}={}){
 if(!Array.isArray(entrada)||entrada.length<2||entrada.length>2000||entrada.some(p=>!Array.isArray(p)||p.length!==3||p.some(x=>!Number.isFinite(x)||Math.abs(x)>1e4))||!Number.isFinite(gravidade)||gravidade<0||gravidade>1||!Number.isInteger(iteracoes)||iteracoes<1||iteracoes>100||!Number.isInteger(quadros)||quadros<1||quadros>100)throw Error('Parâmetros de corda inválidos');
 const p=entrada.filter((v,i)=>!i||dist(v,entrada[i-1])>1e-7).map(v=>v.slice());if(p.length<2)throw Error('Corda sem comprimento');const old=p.map(v=>v.slice()),rest=p.slice(1).map((v,i)=>dist(v,p[i]));
 for(let k=0;k<quadros;k++){for(let i=1;i<p.length-1;i++){let now=p[i].slice();for(let j=0;j<3;j++)p[i][j]+=.94*(p[i][j]-old[i][j])-(j===1?gravidade:0);old[i]=now;}for(let q=0;q<iteracoes;q++){for(let j=0;j<rest.length;j++){let a=p[j],b=p[j+1],d=dist(a,b);if(d<1e-9)continue;let wa=j===0?0:1,wb=j+1===p.length-1?0:1;if(!wa&&!wb)continue;let f=(d-rest[j])/d/(wa+wb);for(let i=0;i<3;i++){let v=(b[i]-a[i])*f;if(wa)a[i]+=v;if(wb)b[i]-=v;}}}}
 let err=Math.max(...rest.map((v,i)=>Math.abs(dist(p[i],p[i+1])-v)/v));return {pontos:p,comprimento_original:rest.reduce((a,b)=>a+b,0),comprimento_final:length(p),erro_relativo_max:err,convergiu:err<.05};
}
