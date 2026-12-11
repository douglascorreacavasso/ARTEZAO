import {dobraV75,medirDobraV75} from './dobra-arame-v75.mjs';
export function painelArameV75(host){
 const el=(t,s)=>{const x=document.createElement(t);if(s)x.textContent=s;return x;};
 const a=el('section');a.append(el('h3','V75 · Bancada de conformação do arame'),el('p','Experimento de dobra por comprimento de arco. A ponta livre acompanha a tangente, sem esticar o arame. Retorno elástico configurável, não calibrado.'));
 const inputs={},spec=[['diametro_mm','Diâmetro do arame (mm)',.4,1.2,.1,.8],['mandril_mm','Diâmetro do mandril ou ponta (mm)',4,80,1,18],['angulo_graus','Ângulo sob carga (°)',30,330,5,270],['retorno_pct','Retorno angular ilustrativo (%)',0,15,1,5],['cauda_cm','Comprimento da ponta livre (cm)',.25,3,.25,1],['progresso','Progresso da dobra (%)',0,100,1,0],['soltar','Liberação (%)',0,100,1,0]];
 for(const [k,label,min,max,step,v] of spec){const l=el('label',label+' '),i=el('input');i.type='range';i.min=min;i.max=max;i.step=step;i.value=v;const out=el('output',String(v));l.append(i,out);a.append(l);inputs[k]=i;i.oninput=()=>{out.value=i.value;draw();};}
 const cv=el('canvas');cv.width=480;cv.height=320;cv.style.cssText='width:100%;background:#211e27;border-radius:8px';cv.setAttribute('aria-label','Projeção do eixo calculado do arame durante a dobra');
 const out=el('p'),reset=el('button','Reiniciar dobra'),full=el('button','Dobrar completamente'),release=el('button','Soltar ferramenta'),exp=el('button','Exportar trajetória calculada');
 a.append(cv,out,reset,full,release,exp);host.append(a);
 const model=()=>dobraV75(Object.fromEntries(spec.slice(0,5).map(([k])=>[k,+inputs[k].value])));
 function draw(){const m=model(),b=+inputs.progresso.value/100,q=+inputs.soltar.value/100,p=m.pose(b,q),ctx=cv.getContext('2d'),o=m.obstaculo;
  const bounds=[...m.pose(0,0),...m.pose(1,0),...m.pose(1,1),[o.a[0]-o.r,o.a[1]-o.r,0],[o.a[0]+o.r,o.a[1]+o.r,0]],xs=bounds.map(p=>p[0]),ys=bounds.map(p=>p[1]),lo=[Math.min(...xs),Math.min(...ys)],hi=[Math.max(...xs),Math.max(...ys)],sc=Math.min(420/Math.max(.1,hi[0]-lo[0]),260/Math.max(.1,hi[1]-lo[1])),P=p=>[240+(p[0]-(hi[0]+lo[0])/2)*sc,160-(p[1]-(hi[1]+lo[1])/2)*sc];
  ctx.clearRect(0,0,480,320);ctx.beginPath();ctx.arc(...P(o.a),o.r*sc,0,2*Math.PI);ctx.fillStyle='#646b79';ctx.fill();ctx.strokeStyle='#aeb6c5';ctx.stroke();
  ctx.beginPath();p.forEach((v,i)=>i?ctx.lineTo(...P(v)):ctx.moveTo(...P(v)));ctx.lineWidth=Math.max(1,2*m.raio_fio_cm*sc);ctx.strokeStyle='#e0ac69';ctx.lineCap='round';ctx.stroke();
  const x=medirDobraV75(p,m.comprimento_total_cm);
  out.textContent='Ângulo atual: '+(m.angulo_carregado_graus*b*(1-m.config.retorno_pct*q/100)).toFixed(1)+'° · comprimento material: '+m.comprimento_total_cm.toFixed(3)+' cm · erro máximo de discretização: '+(100*x.erro_max_segmento).toFixed(3)+'%. Projeção 2D calculada, sem forças ou atrito.';
 }
 function set(k,v){inputs[k].value=v;inputs[k].dispatchEvent(new Event('input'));}
 reset.onclick=()=>{set('soltar',0);set('progresso',0);};full.onclick=()=>{set('soltar',0);set('progresso',100);};release.onclick=()=>{set('progresso',100);set('soltar',100);};
 exp.onclick=()=>{const m=model(),data={config:m.config,comprimento_cm:m.comprimento_total_cm,frames:[...Array.from({length:21},(_,i)=>({dobra:i/20,liberacao:0,pontos:m.pose(i/20,0)})),...Array.from({length:10},(_,i)=>({dobra:1,liberacao:(i+1)/10,pontos:m.pose(1,(i+1)/10)}))]};const u=URL.createObjectURL(new Blob([JSON.stringify(data)],{type:'application/json'})),b=el('a');b.href=u;b.download='dobra-arame-v75.json';b.click();setTimeout(()=>URL.revokeObjectURL(u),1000);};
 draw();
}
