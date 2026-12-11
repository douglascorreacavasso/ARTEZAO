// V74: geometrias de montagem de joias, em cm. Diâmetro de fio em mm.
const TAU=2*Math.PI,dist=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i]));
const length=p=>p.slice(1).reduce((s,v,i)=>s+dist(v,p[i]),0);
const sample=(n,f)=>Array.from({length:n+1},(_,i)=>f(i/n));
export const modelosJoiasV74={
 Arame:[['arvore','Árvore da vida — aro e ramificações'],['torcido','Bracelete de dois fios torcidos'],['flor','Pingente floral'],['mandala','Mandala ondulada de arame']],
 'Wire wrapping':[['garras','Armação de quatro garras'],['anel-pedra','Anel com pedra — armação e aro']]
};
export function joiaV74(r,entrada){
 const {tipo,n,escala:s,cores}=r,modelo=entrada?.modelo,diametro=entrada?.diametro_mm??.8;
 if(!modelosJoiasV74[tipo]?.some(x=>x[0]===modelo)||!Number.isFinite(diametro)||diametro<.4||diametro>1.2)throw Error('Modelo ou diâmetro inválido');
 const rad=diametro/20,parts=[],margin=.5,pendentes=[],meta={};
 r.revisaoGeometria=74;r.custom={joiaV74:{modelo,diametro_mm:diametro}};
 const add=(id,pts,cor=0)=>{
  r.fios.push({id,pontos:[pts[0].slice()],raio:rad,mat:'arame',cor:cores[cor%cores.length]});
  const count=Math.min(n,Math.floor((pts.length-1)/4));
  for(let i=0;i<count;i++){
   const a=Math.round(i*(pts.length-1)/count),b=Math.round((i+1)*(pts.length-1)/count),guia=pts.slice(a,b+1);
   r.passos.push({titulo:id+' · seção '+(i+1)+'/'+count,texto:'Conforme o arame pela guia, mantendo as seções anteriores na posição. Verifique folga e curvatura na peça real.',fileira:i,material:'arame',ferramenta:'alicate',consumo:length(guia),acoes:[{tipo:'corda',alvo:id,guia}],topologia:{tipo:'curva-joia',id:id+':'+i}});
  }
  const dims=[0,1,2].map(k=>Math.max(...pts.map(p=>p[k]))-Math.min(...pts.map(p=>p[k]))+2*rad);
  parts.push({id,comprimento_cm:length(pts),corte_sugerido_cm:length(pts)+margin,dimensoes_cm:dims,pontos:pts.length});
 };
 if(modelo==='arvore'){
  const R=Math.max(1.95*s,16*rad),gap=Math.max(.16*s,3*rad),da=Math.asin(gap/(2*R)),spacing=Math.max(3.8*rad,.065*R);
  add('Aro',sample(256,t=>{const a=Math.PI/2+da+(TAU-2*da)*t;return [R*Math.cos(a),R*Math.sin(a),0];}));
  for(let j=-2;j<=2;j++){
   const pts=sample(96,t=>{const y=R*(1.3*t-.65),u=Math.abs(2*t-1),w=spacing+(.25*R-spacing)*u*u;return [j*w,y,0];});
   add('Raiz, tronco e ramo '+(j+3),pts,1);
  }
  Object.assign(meta,{raio_aro_cm:R,ramificacoes:5,espacamento_min_tronco_cm:spacing});
  pendentes.push('união das raízes e ramos ao aro','amarração do tronco','argola de suspensão');
 }else if(modelo==='torcido'){
  const orbit=Math.max(.13*s,2.4*rad),R=2.8*s+orbit+rad,twists=Math.min(6,Math.max(3,Math.floor(n/4)+2)),da=.24;
  for(let k=0;k<2;k++)add('Fio torcido '+(k+1),sample(512,t=>{const a=da+(TAU-2*da)*t,p=TAU*twists*t+k*Math.PI,rr=R+orbit*Math.cos(p);return [rr*Math.cos(a),rr*Math.sin(a),orbit*Math.sin(p)];}),k);
  Object.assign(meta,{diametro_interno_cm:2*(R-orbit-rad),voltas:twists,raio_torcao_cm:orbit});
  pendentes.push('união e acabamento das quatro pontas','ajuste de abertura no pulso');
 }else if(modelo==='flor'||modelo==='mandala'){
  const R=Math.max(1.35*s,18*rad),lobes=modelo==='flor'?5:8,da=Math.asin(Math.min(.3,2.5*rad/(.8*R)));
  const pts=sample(384,t=>{const a=da+(TAU-2*da)*t,Rt=R*(.92+.12*Math.cos(lobes*a));return [Rt*Math.cos(a),Rt*Math.sin(a),0];});
  add(modelo==='flor'?'Contorno floral':'Roseta',pts);
  Object.assign(meta,{petalas:lobes,raio_nominal_cm:R,abertura_cm:dist(pts[0],pts.at(-1])-2*rad});
  pendentes.push('argola de suspensão','acabamento da abertura');
 }else{
  const R=.75*s,axis=R+rad+.045*s,phi=.73;
  const anel=modelo==='anel-pedra',shank=.9*s+rad;
  const cy=anel?shank+axis+2*rad+.05*s:0;
  const point=(p,a)=>[axis*Math.sin(p)*Math.cos(a),cy+axis*Math.cos(p),axis*Math.sin(p)*Math.sin(a)];
  r.formas.push({id:'pedra',tipo:'esfera',c:[0,cy,0],r:R,cor:cores[1%cores.length],mat:'vidro'});
  if(anel){
   // Aro e armação separados para montagem; abertura no lado inferior.
   const gap=Math.asin(Math.min(.7,(.3*s+2*rad)/(2*shank)));
   add('Aro do anel',sample(192,t=>{const a=-Math.PI/2+gap+(TAU-2*gap)*t;return [shank*Math.cos(a),shank*Math.sin(a),0];}));
   pendentes.push('união do aro à armação');
  }
  const pts=[];
  for(let k=0;k<4;k++){
   const a=k*TAU/4,p0=k%2?phi:Math.PI-phi,p1=k%2?Math.PI-phi:phi;
   const leg=sample(96,t=>point(p0+(p1-p0)*t,a));pts.push(...(k?leg.slice(1):leg));
   if(k<3)pts.push(...sample(48,t=>point(p1,a+TAU/4*t)).slice(1));
  }
  add('Armação contínua de quatro garras',pts);
  Object.assign(meta,{raio_pedra_cm:R,garras:4,folga_radial_nominal_cm:axis-R-rad,centro_pedra:[0,cy,0],abertura_armacao_cm:dist(pts[0],pts.at(-1])-2*rad});
  pendentes.push('fechamento da armação e travamento das pontas','ensaio de retenção da pedra');
  if(!anel)pendentes.push('argola de suspensão');
 }
 const total=parts.reduce((a,p)=>a+p.comprimento_cm,0);
 r.modelo={...meta,tipo:'joia-v74',modelo,nome:modelosJoiasV74[tipo].find(x=>x[0]===modelo)[1],diametro_mm:diametro,partes:parts,comprimento_cm:total,corte_sugerido_cm:total+margin*parts.length,margem_por_fio_cm:margin,acessorios_pendentes:pendentes};
 r.passos.unshift({titulo:'Preparar materiais',texto:'Comprimento de corte indicativo: '+r.modelo.corte_sugerido_cm.toFixed(2)+' cm. Confira a medida física antes de cortar.',acoes:[],consumo:0,material:'arame'});
 r.passos.push({titulo:'Conferir montagem e acabamento',texto:'Ainda requer: '+pendentes.join('; ')+'. A geometria não comprova união, retenção ou resistência.',acoes:[],consumo:0,material:'arame'});
 r.camera={pos:[0,0,Math.max(9,modelo==='torcido'?18*s:12*s)],alvo:[0,modelo==='anel-pedra'?s*.7:0,0]};
 r.nivel='Joalheria V74: componentes paramétricos e guias de montagem, sem certificação de dobragem física, fixação ou solda.';
 return r;
}
