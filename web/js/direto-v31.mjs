// Edição autoral de geometrias existentes. Preserva a sequência de fabricação, não prova nós reais.
export const tiposV31=['Macramê','Arame','Filtro dos sonhos','Crochê','Wire wrapping','Amigurumi'];
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
export function quantV31(r){return r.tipo==='Filtro dos sonhos'?5:r.tipo==='Crochê'?(r.modelo?.contagens?.length? r.modelo.contagens.length-1:Math.min(r.n,12)):r.tipo==='Amigurumi'?(r.modelo?.contagens?.length??Math.min(r.n,12)):r.n;}
export function iniciarV31(r){return {tipo:r.tipo,ajustesV31:r.custom?.ajustesV31?.slice()||Array(quantV31(r)).fill(1),valorV31:1.2,...(r.tipo==='Crochê'?{carreirasCroche:r.custom?.carreiras?.slice()||Array(quantV31(r)).fill('B'.repeat(r.n)),pontoCroche:null}:{})};}
export function editarV31(r,d,x,y){let s=r.escala,N=d.ajustesV31.length,i=-1;
 if(r.tipo==='Arame'){i=Math.round(x/(1.25*s)+(N-1)/2);if(Math.abs(y)>1.35*s)return false;}
 else if(r.tipo==='Filtro dos sonhos'){let rad=Math.hypot(x,y)/s;if(rad>5.5||rad<.1)return false;let best=Infinity;for(let k=0;k<N;k++){let a=Math.abs(rad-5*Math.pow(Math.cos(Math.PI/r.n),k));if(a<best){best=a;i=k;}}}
 else if(r.tipo==='Wire wrapping'){if(Math.hypot(x,y)>2.6*s)return false;i=clamp(Math.floor((Math.atan2(y,x)+Math.PI)/(2*Math.PI)*N),0,N-1);}
 else if(r.tipo==='Amigurumi'){if(Math.abs(x)>4*s||Math.abs(y)>3.5*s)return false;i=clamp(Math.floor(Math.acos(clamp(y/(3*s),-1,1))/Math.PI*N),0,N-1);}
 else if(r.tipo==='Crochê'){if(Math.abs(x)>r.n*.55*s)return false;i=Math.round((N*.45-y/s)/.9)-1;}
 else {if(Math.abs(x)>2.5*s)return false;i=Math.floor(N/2-y/(1.25*s));}
 if(i<0||i>=N)return false;if(d.carreirasCroche&&d.pontoCroche){let col=Math.round(x/(.72*s)+(r.n-1)/2);if(col<0||col>=r.n)return false;let j=(i+1)%2?r.n-1-col:col,row=d.carreirasCroche[i];if(row[j]===d.pontoCroche)return false;d.carreirasCroche[i]=row.slice(0,j)+d.pontoCroche+row.slice(j+1);return true;}if(d.ajustesV31[i]===d.valorV31)return false;d.ajustesV31[i]=d.valorV31;return true;}
export function aplicarV31(r,a){if(r.custom?.joiaV73||r.custom?.joiaV74)throw Error('Use os parâmetros da joia V73 em vez do editor de elos/voltas antigo');if(!tiposV31.includes(r.tipo)||!Array.isArray(a)||a.length!==quantV31(r)||a.some(v=>!Number.isFinite(v)||v<.8||v>1.2))throw Error('Ajustes V31 inválidos');r.custom={...r.custom,ajustesV31:a.slice()};const N=a.length,s=r.escala,t=r.tipo;
 const interp=u=>{u=clamp(u,0,N-1);let i=Math.floor(u);return a[i]+(a[Math.min(N-1,i+1)]-a[i])*(u-i);};
 const revisao=r.revisaoGeometria===68&&(t==='Wire wrapping'||t==='Filtro dos sonhos');
 const map=p=>{let [x,y,z]=p;
 if(revisao){
  if(t==='Wire wrapping'){const u=clamp((Math.acos(clamp(y/(2.15*s),-1,1))-.22)/(Math.PI-.44)*N-.5,0,N-1),ang=(interp(u)-1)*Math.PI/2;return [x*Math.cos(ang)+z*Math.sin(ang),y,-x*Math.sin(ang)+z*Math.cos(ang)];}
  const rad=Math.hypot(x,y)/(5*s),u=clamp(Math.log(Math.max(rad,1e-9))/Math.log(.72),0,N-1),ang=(interp(u)-1)*Math.PI/2*clamp(1-rad,0,1);return [x*Math.cos(ang)-y*Math.sin(ang),x*Math.sin(ang)+y*Math.cos(ang),z];
 }
 let u=t==='Macramê'?N/2-y/(1.25*s)-.5:t==='Crochê'?(N*.45-y/s)/.9-1:Math.acos(clamp(y/(3*s),-1,1))/Math.PI*N-.5,k=interp(u);return [x*k,y,t==='Amigurumi'?z*k:z];};
 if(t==='Arame'){r.fios.forEach((f,i)=>f.raio*=a[i]);r.passos.forEach((p,i)=>p.texto+=` Raio do arame ${(r.fios[Math.floor(i/2)].raio).toFixed(3)} cm.`);}
 else {let tail=new Map();for(let f of r.fios){if(revisao||['Macramê','Crochê','Amigurumi'].includes(t))f.pontos=f.pontos.map(map);tail.set(f.id,f.pontos.at(-1));}
 for(let [i,p] of r.passos.entries()){let k=a[Math.min(N-1,i)]??1,cons=0;for(let q of p.acoes||[]){if(!q.guia||!tail.has(q.alvo))continue;let pts=q.guia.map(v=>{if(revisao||['Macramê','Crochê','Amigurumi'].includes(t))return map(v);let [x,y,z]=v,ang=(k-1)*Math.PI/2;if(t==='Wire wrapping')return [x*Math.cos(ang)+z*Math.sin(ang),y,-x*Math.sin(ang)+z*Math.cos(ang)];return [x*Math.cos(ang)-y*Math.sin(ang),x*Math.sin(ang)+y*Math.cos(ang),z];});let prev=tail.get(q.alvo);if(Math.hypot(...pts[0].map((v,j)=>v-prev[j]))>1e-8)pts.unshift(prev);q.guia=pts;tail.set(q.alvo,pts.at(-1));cons+=pts.slice(1).reduce((sum,v,j)=>sum+Math.hypot(...v.map((x,l)=>x-pts[j][l])),0);}if(p.acoes?.length)p.consumo=cons;p.texto+=' Perfil personalizado V31: confira a passagem física e o comprimento.';}}
 if(revisao&&t==='Filtro dos sonhos')r.modelo.voltas=r.modelo.voltas.map(v=>({ancoras:v.ancoras.map(map),meios:v.meios.map(map)}));
 r.nivel+=' Ajuste geométrico direto V31; sem certificação de contato ou nó.';return r;}
