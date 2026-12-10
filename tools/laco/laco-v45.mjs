// Laço automático V45 — camiseta rígida × 7 quadros do jogo.
// A cada ciclo: muda os parâmetros do motor (tecido-rigido-v44), simula a torção, fotografa de cima
// os 7 momentos, mede contorno, vincos em espiral e sombras, compara com os quadros do jogo e dá uma nota.
// Se a nota melhora, aplica (salva em melhor.json e em web/js/cfg-camiseta-v45.json) e grava as imagens.
// Retoma de onde parou se o PC reiniciar. Para parar: Ctrl+C (o melhor fica salvo).
import fs from 'node:fs';import path from 'node:path';import {fileURLToPath} from 'node:url';
const AQUI=path.dirname(fileURLToPath(import.meta.url)),RAIZ=path.resolve(AQUI,'../..');
const {malhaDensa}=await import('file://'+path.join(RAIZ,'web/js/enrolar-v39.mjs'));
const {criarTecido,passo,medir,marcarVincos}=await import('file://'+path.join(RAIZ,'web/js/tecido-rigido-v44.mjs'));
const JOGO=JSON.parse(fs.readFileSync(path.join(AQUI,'jogo_features.json')));
const roupas=JSON.parse(fs.readFileSync(path.join(RAIZ,'web/imagens/roupas/garments.json'))).items;
const SAIDA=path.join(AQUI,'saida');fs.mkdirSync(SAIDA,{recursive:true});
const arg=k=>{const i=process.argv.indexOf('--'+k);return i>0?process.argv[i+1]:null};
const CICLOS=+(arg('ciclos')||1e9),NIVEL=+(arg('nivel')||0);
// espaço de busca: [mín, máx, inicial]
const ESPACO={emp:[0,.003,.001],atr:[.5,.98,.9],dobra:[0,.6,.2],iter:[8,24,16],arr:[0,1.2,.5],alc:[.1,.8,.3],am:[.3,.9,.5],enc:[0,.9,.7],
 K:[0,10,7],cv:[0,2,1.1],lv:[.2,1.5,.6],fi:[0,1,.7],rel:[0,.02,.006],garfo:[.04,.16,.07],esp:[.03,.08,.05],dang:[.012,.04,.025],fim:[300,900,600]};
const INTEIROS=new Set(['iter','K','fim']);
function simular(o){
 const s=malhaDensa(roupas[0],1,NIVEL),T=criarTecido(s,{espessura:o.esp,raioGarfo:o.garfo});T.rigidezDobra=o.dobra;T.arrasto=o.arr;T.alcance=o.alc;T.encurta=o.enc;
 if(o.K>=2)marcarVincos(T,{K:Math.round(o.K),curva:o.cv,largura:o.lv,firme:o.fi,relevo:o.rel});
 const fr=[0,.1,.167,.267,.4,.6,1].map(f=>Math.round(f*o.fim)),fotos=[];let k=0;
 for(const alvo of fr){while(k<alvo){passo(T,o.dang,{iter:Math.round(o.iter),empurra:o.emp,atrito:o.atr,amort:o.am});k++;}fotos.push(foto(T))}
 return {fotos,m:medir(T)};
}
// foto de cima: rasteriza os triângulos (altura máxima) e sombreia pela normal
function foto(T,G=128){const {P,tri,n}=T;let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9;for(let i=0;i<n;i++){x0=Math.min(x0,P[3*i]);x1=Math.max(x1,P[3*i]);z0=Math.min(z0,P[3*i+2]);z1=Math.max(z1,P[3*i+2])}
 const S=Math.max(x1-x0,z1-z0)*1.1,cx=(x0+x1)/2,cz=(z0+z1)/2,H=new Float32Array(G*G).fill(-1),Y=new Float32Array(G*G),L=[-.3,1,.3],ln=Math.hypot(...L);
 const px=x=>(x-cx)/S*G+G/2,pz=z=>(z-cz)/S*G+G/2;
 for(let t=0;t<tri.length;t+=3){const a=tri[t],b=tri[t+1],c=tri[t+2];
  const ux=P[3*b]-P[3*a],uy=P[3*b+1]-P[3*a+1],uz=P[3*b+2]-P[3*a+2],vx=P[3*c]-P[3*a],vy=P[3*c+1]-P[3*a+1],vz=P[3*c+2]-P[3*a+2];let nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx;const m=Math.hypot(nx,ny,nz)||1;if(ny<0){nx=-nx;ny=-ny;nz=-nz}
  const lum=.35+.65*Math.max(0,(nx*L[0]+ny*L[1]+nz*L[2])/m/ln),X=[px(P[3*a]),px(P[3*b]),px(P[3*c])],Z=[pz(P[3*a+2]),pz(P[3*b+2]),pz(P[3*c+2])],yy=(P[3*a+1]+P[3*b+1]+P[3*c+1])/3;
  const mnx=Math.max(0,Math.floor(Math.min(...X))),mxx=Math.min(G-1,Math.ceil(Math.max(...X))),mnz=Math.max(0,Math.floor(Math.min(...Z))),mxz=Math.min(G-1,Math.ceil(Math.max(...Z)));
  const d=(X[1]-X[0])*(Z[2]-Z[0])-(X[2]-X[0])*(Z[1]-Z[0]);if(Math.abs(d)<1e-9)continue;
  for(let zz=mnz;zz<=mxz;zz++)for(let xx=mnx;xx<=mxx;xx++){const qx=xx+.5,qz=zz+.5,w1=((X[1]-qx)*(Z[2]-qz)-(X[2]-qx)*(Z[1]-qz))/d,w2=((X[2]-qx)*(Z[0]-qz)-(X[0]-qx)*(Z[2]-qz))/d,w3=1-w1-w2;if(w1<-.01||w2<-.01||w3<-.01)continue;const id=zz*G+xx;if(yy>H[id]){H[id]=yy;Y[id]=lum}}}
 return {G,H,Y}}
function medidas({G,H,Y}){let A=0,cx=0,cy=0;const vals=[];for(let i=0;i<G*G;i++)if(H[i]>=0){A++;cx+=i%G;cy+=Math.floor(i/G);vals.push(Y[i])}cx/=A;cy/=A;const rho=Math.sqrt(A/Math.PI);
 const R=new Array(36).fill(0);for(let i=0;i<G*G;i++)if(H[i]>=0){const x=i%G-cx,y=Math.floor(i/G)-cy,b=((Math.floor((Math.atan2(y,x)+Math.PI)/(2*Math.PI)*36))%36+36)%36;R[b]=Math.max(R[b],Math.hypot(x,y)/rho)}
 vals.sort((a,b)=>a-b);const med=vals[vals.length>>1]||1;const S=[];
 for(const rr of [.35,.6,.85]){const v=[];for(let k=0;k<72;k++){const t=k/72*2*Math.PI,y=Math.round(cy+Math.sin(t)*rr*rho),x=Math.round(cx+Math.cos(t)*rr*rho),id=y*G+x;v.push(x>=0&&x<G&&y>=0&&y<G&&H[id]>=0?Y[id]/med:1)}
  const mu=v.reduce((a,b)=>a+b,0)/72,f=[];for(let m=1;m<=12;m++){let re=0,im=0;v.forEach((q,k)=>{re+=(q-mu)*Math.cos(2*Math.PI*m*k/72);im-=(q-mu)*Math.sin(2*Math.PI*m*k/72)});f.push(Math.hypot(re,im))}const sf=f.reduce((a,b)=>a+b,0)+1e-9;S.push(...f.map(q=>q/sf))}
 let dark=0;for(const q of vals)if(q<.75*med)dark++;return {area:A,R,S,dark:dark/A}}
function corrCirc(a,b){let best=-1;const n=a.length,ma=a.reduce((x,y)=>x+y,0)/n,mb=b.reduce((x,y)=>x+y,0)/n;for(let s=0;s<n;s++)for(const dir of [1,-1]){let num=0,da=0,db=0;for(let i=0;i<n;i++){const x=a[i]-ma,y=b[((dir*i+s)%n+n)%n]-mb;num+=x*y;da+=x*x;db+=y*y}best=Math.max(best,num/Math.sqrt(da*db+1e-12))}return best}
function nota(fotos,m){let tot=0;const det=[];fotos.forEach((f,i)=>{const a=medidas(f),b=JOGO[i];const c=1-corrCirc(a.R,b.R),s=a.S.reduce((x,v,k)=>x+Math.abs(v-b.S[k]),0)/3,d=Math.abs(a.dark-b.dark)*4;const e=i===0?0:c+s+d;tot+=e;det.push({quadro:i+1,contorno:+c.toFixed(3),vincos:+s.toFixed(3),sombra:+d.toFixed(3)})});
 const comp=Math.abs(m.compacto-.55)*2,est=Math.max(0,m.estiramentoPonderado-.02)*50;return {nota:tot+comp+est,det,compacto:m.compacto,estica:m.estiramentoPonderado}}
// imagem PGM de cada foto (sem dependências)
function salvarFotos(fotos,nome){const G=fotos[0].G,W=G*7,row=(W*3+3)&~3,buf=Buffer.alloc(54+row*G);buf.write('BM');buf.writeUInt32LE(54+row*G,2);buf.writeUInt32LE(54,10);buf.writeUInt32LE(40,14);buf.writeInt32LE(W,18);buf.writeInt32LE(-G,22);buf.writeUInt16LE(1,26);buf.writeUInt16LE(24,28);
 fotos.forEach((f,k)=>{for(let i=0;i<G*G;i++){const x=i%G,y=Math.floor(i/G),o=54+y*row+(k*G+x)*3;if(f.H[i]>=0){const v=Math.round(f.Y[i]*255);buf[o]=buf[o+1]=buf[o+2]=v}else{buf[o]=26;buf[o+1]=194;buf[o+2]=255}}});
 fs.writeFileSync(path.join(SAIDA,nome+'.bmp'),buf);
 const lista=fs.readdirSync(SAIDA).filter(f=>f.endsWith('.bmp')).sort().reverse().slice(0,30);
 fs.writeFileSync(path.join(AQUI,'RELATORIO.html'),`<!doctype html><meta charset=utf-8><title>Laço camiseta</title><body style="background:#222;color:#eee;font:15px sans-serif"><h2>Laço da camiseta — melhor nota ${melhor?.nota?.toFixed?.(3)??''} (ciclo ${melhor?.ciclo??0})</h2><p>Em cima: quadros do jogo. Embaixo: as melhores versões (mais nova primeiro). Nota menor = mais parecido.</p><div>${[0,1,2,3,4,5,6].map(i=>`<img src="../../web/ref_jogo/q${i}.png" height=160>`).join('')}</div>${lista.map(f=>`<p>${f}</p><img src="saida/${f}" width=1400 style="image-rendering:pixelated">`).join('')}<pre>${JSON.stringify(melhor,null,1)}</pre>`)}
const arqMelhor=path.join(AQUI,'melhor.json');let melhor=fs.existsSync(arqMelhor)?JSON.parse(fs.readFileSync(arqMelhor)):null;
let ciclo=melhor?.ciclo||0,passoBusca=melhor?.passo||.25;
const inicial=melhor?.o||Object.fromEntries(Object.entries(ESPACO).map(([k,v])=>[k,v[2]]));
if(!melhor){const r=simular(inicial),n=nota(r.fotos,r.m);melhor={o:inicial,...n,ciclo:0,passo:passoBusca};fs.writeFileSync(arqMelhor,JSON.stringify(melhor,null,1));salvarFotos(r.fotos,'melhor_000000');console.log('início nota',n.nota.toFixed(3))}
const log=fs.createWriteStream(path.join(AQUI,'ciclos.csv'),{flags:'a'});let falhas=0;
for(let c=0;c<CICLOS;c++){ciclo++;
 const o={...melhor.o};const chaves=Object.keys(ESPACO),nm=1+Math.floor(Math.random()*3);
 for(let j=0;j<nm;j++){const k=chaves[Math.floor(Math.random()*chaves.length)],[a,b]=ESPACO[k];let v=o[k]+(Math.random()*2-1)*passoBusca*(b-a);v=Math.min(b,Math.max(a,v));o[k]=INTEIROS.has(k)?Math.round(v):+v.toFixed(5)}
 const t0=Date.now();let r,n;try{r=simular(o);n=nota(r.fotos,r.m)}catch(e){log.write(`${ciclo},erro,${e.message}\n`);continue}
 const melhorou=n.nota<melhor.nota;log.write(`${ciclo},${n.nota.toFixed(4)},${melhor.nota.toFixed(4)},${melhorou?1:0},${((Date.now()-t0)/1000).toFixed(1)},${JSON.stringify(o).replace(/,/g,';')}\n`);
 if(melhorou){melhor={o,...n,ciclo,passo:passoBusca};fs.writeFileSync(arqMelhor,JSON.stringify(melhor,null,1));fs.writeFileSync(path.join(RAIZ,'web/js/cfg-camiseta-v45.json'),JSON.stringify(o,null,1));salvarFotos(r.fotos,'melhor_'+String(ciclo).padStart(6,'0'));falhas=0;console.log(`ciclo ${ciclo}: MELHOROU nota ${n.nota.toFixed(3)} (compacto ${n.compacto.toFixed(2)}, estica ${(n.estica*100).toFixed(1)}%)`)}
 else{falhas++;if(falhas%40===0){passoBusca=Math.max(.03,passoBusca*.7);melhor.passo=passoBusca}if(ciclo%10===0)console.log(`ciclo ${ciclo}: nota ${n.nota.toFixed(3)} · melhor ${melhor.nota.toFixed(3)} · ${((Date.now()-t0)/1000).toFixed(1)} s`)}
 if(falhas>=400){passoBusca=.25;falhas=0} // reinicia a busca larga se travar
}
