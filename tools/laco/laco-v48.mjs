// Varredura V48 — "estrela de 8 vincos" (desenho do douglas): sorteia milhares de combinações do motor
// (largura da sanfona em volta dos riscos, quantas pregas, quanto o meio fica solto, giro, espessura...),
// simula a torção com a malha rígida, compara os 7 momentos com os quadros do jogo e grava tudo em
// varredura/parte-N.jsonl. Depois "selecionar-v48.mjs" escolhe as mais diferentes entre as melhores.
// Uso: node tools/laco/laco-v48.mjs --n 50000 --parte 0 --de 4 [--nivel 0]
import fs from 'node:fs';import path from 'node:path';import {fileURLToPath} from 'node:url';
const AQUI=path.dirname(fileURLToPath(import.meta.url)),RAIZ=path.resolve(AQUI,'../..');
const {malhaDensa}=await import('file://'+path.join(RAIZ,'web/js/enrolar-v39.mjs'));
const {criarTecido,passo,medir,guiar}=await import('file://'+path.join(RAIZ,'web/js/tecido-rigido-v44.mjs'));
const JOGO=JSON.parse(fs.readFileSync(path.join(AQUI,'jogo_features.json')));
const roupas=JSON.parse(fs.readFileSync(path.join(RAIZ,'web/imagens/roupas/garments.json'))).items;
const arg=k=>{const i=process.argv.indexOf('--'+k);return i>0?process.argv[i+1]:null};
const N=+(arg('n')||50000),PARTE=+(arg('parte')||0),DE=+(arg('de')||1),NIVEL=+(arg('nivel')||0);
const DIR=path.join(AQUI,'varredura');fs.mkdirSync(DIR,{recursive:true});
export const ESPACO_V48={K:[6,10],banda:[.1,.6],dens:[1,5],bolha:[0,.8],fecha:[.5,.97],deita:[0,.8],alcance:[.12,.6],final:[.35,.7],redondo:[0,1],ritmo:[.35,1.2],voltasTot:[1.2,3],curva:[0,.8],kg:[.25,.8],esp:[.03,.09],garfo:[.03,.1],iter:[8,24]};
const INTEIROS=new Set(['K','dens','iter']);
// sorteio reproduzível (cada combinação i é sempre a mesma)
function sortear(i){let s=(i+1)*2654435761>>>0;const rnd=()=>{s^=s<<13;s>>>=0;s^=s>>17;s^=s<<5;s>>>=0;return s/4294967296};const o={};for(const [k,[a,b]] of Object.entries(ESPACO_V48)){let v=a+rnd()*(b-a);o[k]=INTEIROS.has(k)?Math.round(v):+v.toFixed(4)}return o}
function simular(o){const s=malhaDensa(roupas[0],1,NIVEL),T=criarTecido(s,{espessura:o.esp,raioGarfo:o.garfo});T.rigidezDobra=.1;T.arrasto=0;
 guiar(T,{tipo:'estrela',K:o.K,banda:o.banda,dens:o.dens,bolha:o.bolha,fecha:o.fecha,deita:o.deita,alcance:o.alcance,final:o.final,redondo:o.redondo,ritmo:o.ritmo,voltasTot:o.voltasTot,curva:o.curva,kg:o.kg,ky:0});
 const fim=Math.round(o.voltasTot*2*Math.PI*1.1/.05),fr=[0,.1,.167,.267,.4,.6,1].map(f=>Math.round(f*fim)),fotos=[];let k=0;
 for(const alvo of fr){while(k<alvo){passo(T,.05,{iter:o.iter,empurra:0,atrito:.5,amort:.5});k++}fotos.push(foto(T))}return {fotos,m:medir(T)}}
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

export {sortear,simular,medidas,nota};
if(process.argv[1]&&process.argv[1].endsWith('laco-v48.mjs')){
 const arq=path.join(DIR,`parte-${PARTE}.jsonl`),feitos=new Set();if(fs.existsSync(arq))for(const l of fs.readFileSync(arq,'utf8').split('\n'))if(l)feitos.add(JSON.parse(l).i);
 let cont=0,t0=Date.now();
 for(let i=PARTE;i<N;i+=DE){if(feitos.has(i))continue;let r,n;try{r=simular(sortear(i));n=nota(r.fotos,r.m)}catch(e){continue}
  const ult=medidas(r.fotos[6]);fs.appendFileSync(arq,JSON.stringify({i,o:sortear(i),nota:+n.nota.toFixed(4),estica:+n.estica.toFixed(4),compacto:+n.compacto.toFixed(3),desc:[...ult.R.map(v=>+v.toFixed(3)),...ult.S.map(v=>+(v*4).toFixed(3))]})+'\n');
  cont++;if(cont%10===0)console.log(`parte ${PARTE}: ${cont} simulações · ${((Date.now()-t0)/1000/cont).toFixed(1)} s cada`)}
}
