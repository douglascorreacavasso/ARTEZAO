import {criarArameV76,poseArameV76,medirArameV76,auditarDobraV76} from './dobra-arame-v76.mjs';
export function painelArameV76(host){
 const el=(t,s)=>{const e=document.createElement(t);if(s)e.textContent=s;return e;},a=el('section');
 a.append(el('h3','V76 · Dobragem sequencial 3D'),el('p','Escolha a posição material da próxima dobra e o plano de rotação. As dobras anteriores permanecem fixas. A auditoria é do eixo discreto, não da ferramenta física.'));
 const inputs={},field=(k,t,min,max,step,v)=>{const l=el('label',t+' '),i=el('input');i.type='number';i.min=min;i.max=max;i.step=step;i.value=v;l.append(i);a.append(l);inputs[k]=i;};
 field('comprimento_cm','Comprimento inicial (cm)',2,16,.1,8);field('diametro_mm','Diâmetro do arame (mm)',.4,1.2,.1,.8);
 const reset=el('button','Novo arame');a.append(reset);
 field('inicio_cm','Início material da dobra (cm)',0,16,.01,1);field('mandril_mm','Diâmetro da ponta circular (mm)',4,80,1,12);field('angulo_graus','Ângulo com sinal (°)',-330,330,5,90);field('plano_graus','Rotação do plano (°)',-180,180,5,0);field('retorno_pct','Retorno ilustrativo (%)',0,15,1,5);
 const run=el('button','Auditar e aplicar dobra'),undo=el('button','Desfazer última dobra'),exp=el('button','Exportar sequência'),out=el('p'),hist=el('ol'),cv=el('canvas'),seek=el('input');
 cv.width=480;cv.height=320;cv.style.cssText='width:100%;background:#211e27;border-radius:8px';cv.setAttribute('aria-label','Projeção oblíqua da geometria 3D calculada');
 seek.type='range';seek.min=0;seek.max=0;seek.value=0;seek.setAttribute('aria-label','Quadro da última auditoria');
 a.append(run,undo,cv,seek,out,hist,exp);host.append(a);
 let wire=criarArameV76(),last=null;
 function draw(){const p=last?.frames[+seek.value]?.pontos||poseArameV76(wire),ctx=cv.getContext('2d'),proj=p=>[p[0]+.42*p[2],p[1]+.27*p[2]],q=p.map(proj),all=(last?.frames||[{pontos:p}]).flatMap(f=>f.pontos.map(proj)),xs=all.map(v=>v[0]),ys=all.map(v=>v[1]),lo=[Math.min(...xs),Math.min(...ys)],hi=[Math.max(...xs),Math.max(...ys)],sc=Math.min(420/Math.max(.1,hi[0]-lo[0]),260/Math.max(.1,hi[1]-lo[1]));
 ctx.clearRect(0,0,480,320);ctx.beginPath();q.forEach(([x,y],i)=>{const X=240+(x-(hi[0]+lo[0])/2)*sc,Y=160-(y-(hi[1]+lo[1])/2)*sc;i?ctx.lineTo(X,Y):ctx.moveTo(X,Y);});ctx.lineWidth=Math.max(1,wire.diametro_mm/10*sc);ctx.strokeStyle=last&&!last.ok?'#d98b79':'#e0ac69';ctx.lineCap='round';ctx.stroke();
 const err=medirArameV76(wire,p);out.textContent=(last?(last.ok?'Dobra aceita. ':'Dobra não gravada: '+last.motivo+'. ')+'Quadro '+(+seek.value+1)+'/'+last.frames.length+'. ':'')+'Comprimento material '+wire.comprimento_cm.toFixed(2)+' cm; erro de discretização '+(err.erro_max_segmento*100).toFixed(3)+'%. Projeção oblíqua.';
 hist.replaceChildren(...wire.dobras.map(d=>el('li',d.inicio_cm.toFixed(2)+'–'+d.fim_cm.toFixed(2)+' cm · '+d.angulo_graus+'° · plano '+d.plano_graus+'°')));undo.disabled=!wire.dobras.length;
 }
 const setLast=r=>{last=r;seek.max=r?r.frames.length-1:0;seek.value=seek.max;draw();};
 const next=()=>{inputs.inicio_cm.value=Math.min(wire.comprimento_cm,(wire.dobras.at(-1)?.fim_cm??.8)+.2).toFixed(3);};
 reset.onclick=()=>{try{wire=criarArameV76({comprimento_cm:+inputs.comprimento_cm.value,diametro_mm:+inputs.diametro_mm.value});next();setLast(null);}catch(e){out.textContent=e.message;}};
 run.onclick=()=>{try{const d=Object.fromEntries(['inicio_cm','mandril_mm','angulo_graus','plano_graus','retorno_pct'].map(k=>[k,+inputs[k].value]));const r=auditarDobraV76(wire,d);if(r.ok){wire=r.wire;next();}setLast(r);}catch(e){out.textContent=e.message;}};
 undo.onclick=()=>{wire={...wire,dobras:wire.dobras.slice(0,-1)};next();setLast(null);};seek.oninput=draw;
 exp.onclick=()=>{const data={wire,pontos:poseArameV76(wire),ultimaAuditoria:last};const u=URL.createObjectURL(new Blob([JSON.stringify(data)],{type:'application/json'})),b=el('a');b.href=u;b.download='arame-sequencial-v76.json';b.click();setTimeout(()=>URL.revokeObjectURL(u),1000);};draw();
}
