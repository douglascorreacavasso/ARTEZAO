// Catálogo paramétrico de joias. cm na cena, diâmetro do fio em mm.
// Guias finais de conformação; não simula plasticidade, alicate ou solda.
const TAU=2*Math.PI,dist=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i]));
const length=p=>p.slice(1).reduce((s,b,i)=>s+dist(p[i],b),0);
export const modelosJoiasV73={
 'Arame':[['anel','Anel aberto'],['bracelete','Bracelete oval aberto'],['espiral','Pingente espiral'],['brincos','Par de brincos espirais']],
 'Wire wrapping':[['pedra','Envolvimento de pedra esférica'],['cabochao','Voltas de aro para cabochão']]
};
export function joiaV73(r,entrada){
 const {tipo,n,escala:s,cores}=r,modelo=entrada?.modelo,diametro=entrada?.diametro_mm??.8;
 if(!modelosJoiasV73[tipo]?.some(x=>x[0]===modelo)||!Number.isFinite(diametro)||diametro<.4||diametro>1.2)throw Error('Modelo ou diâmetro de arame inválido (0,4–1,2 mm)');
 const rad=diametro/20,margin=.5,parts=[],label=modelosJoiasV73[tipo].find(x=>x[0]===modelo)[1];
 r.revisaoGeometria=73;r.custom={joiaV73:{modelo,diametro_mm:diametro}};
 const sample=(m,f)=>Array.from({length:m+1},(_,i)=>f(i/m));
 const add=(id,pts)=>{
  r.fios.push({id,pontos:[pts[0].slice()],raio:rad,mat:'arame',cor:cores[0]});
  const count=Math.min(n,Math.floor((pts.length-1)/4));
  for(let i=0;i<count;i++){
   const a=Math.round(i*(pts.length-1)/count),b=Math.round((i+1)*(pts.length-1)/count),guia=pts.slice(a,b+1),L=length(guia);
   r.passos.push({titulo:id+' · curva '+(i+1)+'/'+count,texto:'Modele a seção pela guia, sem forçar as regiões prontas. Confira o raio de curvatura e a posição da ponta; retorno elástico não calculado.',fileira:i,material:'arame',ferramenta:'alicate',consumo:L,acoes:[{tipo:'corda',alvo:id,guia}],topologia:{tipo:'curva-joia',id:id+':'+i}});
  }
  const lo=[0,1,2].map(k=>Math.min(...pts.map(p=>p[k]))-rad),hi=[0,1,2].map(k=>Math.max(...pts.map(p=>p[k]))+rad);
  parts.push({id,comprimento_cm:length(pts),corte_sugerido_cm:length(pts)+margin,dimensoes_cm:hi.map((v,i)=>v-lo[i]),pontos:pts.length});
 };
 if(modelo==='anel'||modelo==='bracelete'){
  const anel=modelo==='anel',a=(anel?.9:3)*s+rad,b=(anel?.9:2.4)*s+rad,gap=anel?.38:1.15;
  const delta=Math.asin(Math.min(.8,(gap*s+2*rad)/(2*b)));
  const pts=sample(192,t=>{const q=delta+(TAU-2*delta)*t;return [a*Math.cos(q),b*Math.sin(q),0];});
  add(anel?'Anel':'Bracelete',pts);
  r.modelo={abertura_cm:dist(pts[0],pts.at(-1))-2*rad,interior_cm:[2*(a-rad),2*(b-rad)]};
 }else if(modelo==='espiral'||modelo==='brincos'){
  const pitch=Math.max(.30*s,3.6*rad),r0=Math.max(.28*s,3*rad),turns=2.25;
  const spiral=(cx,sign)=>sample(256,t=>{const a=turns*TAU*t,R=r0+pitch*turns*t;return [cx+sign*R*Math.cos(a),R*Math.sin(a),0];});
  const sep=r0+pitch*turns+rad+.25*s;
  if(modelo==='brincos'){add('Brinco esquerdo',spiral(-sep,1));add('Brinco direito',spiral(sep,-1));}
  else add('Pingente',spiral(0,1));
  r.modelo={passo_espiral_cm:pitch,voltas:turns,acessorios_pendentes:modelo==='brincos'?['2 ganchos ou bases próprias']:['1 argola de suspensão']};
 }else if(modelo==='pedra'){
  const R=.9*s,axis=R+rad+.045*s,span=Math.PI-.9;
  const turns=Math.max(1,Math.min(5,Math.floor(n/4)+1,Math.floor(axis*span/(3.8*rad))));
  r.formas.push({id:'pedra',tipo:'esfera',c:[0,0,0],r:R,cor:cores[1%cores.length],mat:'vidro'});
  add('Envolvimento',sample(128*turns,t=>{const p=.45+span*t,a=TAU*turns*t;return [axis*Math.sin(p)*Math.cos(a),axis*Math.cos(p),axis*Math.sin(p)*Math.sin(a)];}));
  r.modelo={raio_pedra_cm:R,voltas:turns,folga_radial_nominal_cm:axis-R-rad,acessorios_pendentes:['fixação superior e inferior','argola de suspensão']};
 }else{
  const R=1.05*s,h=.65*s,axis=R+rad+.045*s,turns=Math.max(1,Math.min(3,Math.floor(h/(3.6*rad))));
  r.formas.push({id:'cabochao',tipo:'cilindro',a:[0,0,-h/2],b:[0,0,h/2],r:R,cor:cores[1%cores.length],mat:'vidro'});
  add('Aro de envolvimento',sample(128*turns,t=>[axis*Math.cos(TAU*turns*t),axis*Math.sin(TAU*turns*t),h*(t-.5)]));
  r.modelo={diametro_pedra_cm:2*R,altura_pedra_cm:h,voltas:turns,folga_radial_nominal_cm:axis-R-rad,acessorios_pendentes:['garras ou base de retenção','argola de suspensão']};
 }
 const total=parts.reduce((a,p)=>a+p.comprimento_cm,0);
 r.modelo={...r.modelo,tipo:'joia-v73',modelo,nome:label,diametro_mm:diametro,partes:parts,comprimento_cm:total,corte_sugerido_cm:total+margin*parts.length,margem_por_fio_cm:margin};
 r.passos.unshift({titulo:'Preparar arame e conferir dimensões',texto:'Separe '+r.modelo.corte_sugerido_cm.toFixed(2)+' cm de arame, incluindo margem indicativa de acabamento. Confira a medida na peça real e escolha ferramenta compatível.',acoes:[],consumo:0,material:'arame'});
 r.passos.push({titulo:'Conferir acabamento e acessórios',texto:'Inspecione pontas, rebarbas e ajuste. Fixação de pedra, acessórios, fechamento e resistência precisam de verificação física; não estão simulados.',acoes:[],consumo:0,material:'arame'});
 r.camera={pos:[0,0,Math.max(9,modelo==='brincos'?15*s:12*s)],alvo:[0,0,0]};
 r.nivel='Joia paramétrica V73: guias geométricas de conformação; acabamento, retenção e retorno elástico não certificados.';
 return r;
}
