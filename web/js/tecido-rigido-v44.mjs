// V44 — tecido RÍGIDO (inextensível), como a folha do programa de origami do douglas:
// cada aresta da malha tem comprimento fixo (não estica e não encolhe); o pano só pode DOBRAR,
// e uma camada não atravessa a outra (autocolisão com a espessura da malha grossa).
// Torcer = o garfo prende o centro e gira; o resto da peça é arrastado pelas próprias ligações
// e pelo atrito com a mesa, e a mão empurra a borda para o centro. As pregas surgem sozinhas
// porque o pano não pode encolher — ele tem que subir e dobrar por cima de si mesmo.
export function criarTecido(src,{espessura=.05,raioGarfo=.07,centro=[0,0],ruido=.0005}={}){
 const n=src.n,P=new Float32Array(3*n),A=new Float32Array(3*n);
 for(let i=0;i<3*n;i++)P[i]=A[i]=src.p[i];
 const h=espessura;for(let i=0;i<n;i++){P[3*i+1]=A[3*i+1]=h*.5+Math.max(0,Number.isFinite(ruido)?ruido:0)*Math.sin(i*12.9898)} // leve ruído: deixa a flambagem escolher para onde dobrar
 const tri=[];for(let k=0;k<src.idx.length;k+=3){const a=src.idx[k],b=src.idx[k+1],c=src.idx[k+2];if(a<n&&b<n&&c<n)tri.push(a,b,c)}
 const ar=new Map(),E=[],Lb=[],D=[];
 const d=(a,b)=>Math.hypot(P[3*a]-P[3*b],P[3*a+2]-P[3*b+2]);
 for(let t=0;t<tri.length;t+=3)for(let k=0;k<3;k++){const a=tri[t+k],b=tri[t+(k+1)%3],o=tri[t+(k+2)%3],key=a<b?a*n+b:b*n+a;const prev=ar.get(key);if(prev===undefined){ar.set(key,o);E.push(a,b);Lb.push(d(a,b))}else if(prev>=0){D.push(prev,o,d(prev,o),a,b);ar.set(key,-1)}}
 let soma=0;for(const l of Lb)soma+=l;const Lm=soma/Lb.length;
 const P0=P.slice(),fixo=new Uint8Array(n);let nearest=-1,dmin=Infinity,total=0;
 // A seleção do garfo pertence à malha de repouso, nunca à pose já deformada.
 for(let i=0;i<n;i++){const r=Math.hypot(P0[3*i]-centro[0],P0[3*i+2]-centro[1]);if(r<dmin){dmin=r;nearest=i}if(r<raioGarfo){fixo[i]=1;total++}}
 if(!total&&nearest>=0)fixo[nearest]=1;
 return {src,n,P,A,P0,tri,E,L:Float32Array.from(Lb),D,Lm,h,raioGarfo,centro,fixo,angulo:0,grade:new Map()};
}
// Um passo: gira o garfo dAng radianos e resolve as restrições.
export function passo(T,dAng,{iter=12,empurra=.0012,atrito=.85,amort=.92}={}){
 const {n,P,A,E,L,D,h,centro}=T,cx=centro[0],cz=centro[1];
 T.angulo+=dAng;
 const c=Math.cos(T.angulo),s=Math.sin(T.angulo);
 for(let i=0;i<n;i++){
  const x=P[3*i]-cx,z=P[3*i+2]-cz,r=Math.hypot(x,z);
  if(T.fixo[i]){const rx=T.P0[3*i]-cx,rz=T.P0[3*i+2]-cz;P[3*i]=cx+rx*c-rz*s;P[3*i+2]=cz+rx*s+rz*c;P[3*i+1]=h*.5;A[3*i]=P[3*i];A[3*i+1]=P[3*i+1];A[3*i+2]=P[3*i+2];continue}
  let vx=(P[3*i]-A[3*i])*amort,vy=(P[3*i+1]-A[3*i+1])*amort,vz=(P[3*i+2]-A[3*i+2])*amort;
  A[3*i]=P[3*i];A[3*i+1]=P[3*i+1];A[3*i+2]=P[3*i+2];
  vy-=.00028; // gravidade (passo de 1/60 s)
  // a mão empurra a borda para o centro enquanto gira (só onde o pano está no chão)
  if(r>1e-9&&P[3*i+1]<h*.6){const k=empurra*Math.abs(dAng)/.02*Math.min(1,r/.5);vx-=x/r*k;vz-=z/r*k}
  // o pano em volta do garfo é arrastado pelo giro (atrito do garfo + mão), cada vez menos longe do centro
  {const g=(T.arrasto??0)*Math.exp(-(r-T.raioGarfo)/((T.alcance??.35)*(1-(T.encurta??0)*Math.min(1,T.angulo/(2*Math.PI)))))*dAng;vx+=-z*g;vz+=x*g}
  P[3*i]+=vx;P[3*i+1]+=vy;P[3*i+2]+=vz;
  if(T.guia){const g=T.guia,a=alvoGuia(T,i),kRamp=g.rampa>0?Math.min(1,Math.abs(T.angulo)/g.rampa):1;P[3*i]+=(a[0]-P[3*i])*g.kg*kRamp;P[3*i+2]+=(a[2]-P[3*i+2])*g.kg*kRamp;if(a[1]>P[3*i+1])P[3*i+1]+=(a[1]-P[3*i+1])*g.kg*kRamp*g.ky}
 }
 for(let it=0;it<iter;it++){
  // comprimento FIXO: não estica e não encolhe (rígido como papel)
  for(let k=0,m=E.length/2;k<m;k++){const a=E[2*k],b=E[2*k+1];fixar(T,a,b,L[k],1)}
  // dobra livre, mas a folha não pode se esmagar em cima da aresta (ângulo mínimo de dobra)
  for(let k=0,q=0;k<D.length;k+=5,q++){const a=D[k],b=D[k+1],l=D[k+2],kd=T.kD?T.kD[q]:(T.rigidezDobra??0);const dx=P[3*b]-P[3*a],dy=P[3*b+1]-P[3*a+1],dz=P[3*b+2]-P[3*a+2],m=Math.hypot(dx,dy,dz),min=l*.35,alvo=m<min?min:(m<l?m+(l-m)*kd:m);if(alvo!==m&&m>1e-9){const f=(alvo-m)/m*.5,wa=T.fixo[a]?0:1,wb=T.fixo[b]?0:1,w=wa+wb;if(w){P[3*a]-=dx*f*wa*2/w;P[3*a+1]-=dy*f*wa*2/w;P[3*a+2]-=dz*f*wa*2/w;P[3*b]+=dx*f*wb*2/w;P[3*b+1]+=dy*f*wb*2/w;P[3*b+2]+=dz*f*wb*2/w}}}
  if((it&1)===0&&!T.semColisao)autocolisao(T);
  // mesa: não atravessa; atrito segura o pano no lugar (por isso ele dobra em vez de só girar)
  for(let i=0;i<n;i++){if(T.fixo[i])continue;if(P[3*i+1]<h*.5)P[3*i+1]=h*.5}
 }
 // atrito com a mesa (uma vez por passo): o pano encostado escorrega menos
 for(let i=0;i<n;i++){if(T.fixo[i]||P[3*i+1]>h*.52)continue;P[3*i]=A[3*i]+(P[3*i]-A[3*i])*(1-atrito*.5);P[3*i+2]=A[3*i+2]+(P[3*i+2]-A[3*i+2])*(1-atrito*.5)}
 // Alterna a ordem da projeção após o atrito e reaplica o piso.
 // Opt-in no guia da bancada: outros consumidores mantêm o comportamento antigo.
 const finais=T.guia?.refinoFinal??1;
 for(let rep=0;rep<finais;rep++){for(let k=0,m=E.length/2;k<m;k++){let j=rep%2?m-1-k:k;fixar(T,E[2*j],E[2*j+1],L[j],1);}
  if(finais>1)for(let i=0;i<n;i++)if(!T.fixo[i]&&P[3*i+1]<h*.5)P[3*i+1]=h*.5;}
}
function fixar(T,a,b,L,k){const P=T.P,dx=P[3*b]-P[3*a],dy=P[3*b+1]-P[3*a+1],dz=P[3*b+2]-P[3*a+2],m=Math.hypot(dx,dy,dz);if(m<1e-9)return;const wa=T.fixo[a]?0:1,wb=T.fixo[b]?0:1,w=wa+wb;if(!w)return;const f=(m-L)/m*k/w;P[3*a]+=dx*f*wa;P[3*a+1]+=dy*f*wa;P[3*a+2]+=dz*f*wa;P[3*b]-=dx*f*wb;P[3*b+1]-=dy*f*wb;P[3*b+2]-=dz*f*wb}
// Camadas: dois pontos que não eram vizinhos no pano plano ficam a ≥ espessura (a de cima sobe).
function autocolisao(T){
 const {n,P,P0,h}=T,g=T.grade,cel=h;g.clear();const K=(x,y,z)=>((x+512)*1024+(y+512))*1024+(z+512);
 for(let i=0;i<n;i++){const k=K(Math.floor(P[3*i]/cel),Math.floor(P[3*i+1]/cel),Math.floor(P[3*i+2]/cel));let l=g.get(k);if(!l)g.set(k,l=[]);l.push(i)}
 const h2=h*h,viz=(h*2.2)**2;
 for(let i=0;i<n;i++){const cx=Math.floor(P[3*i]/cel),cy=Math.floor(P[3*i+1]/cel),cz=Math.floor(P[3*i+2]/cel);
  for(let dx=-1;dx<=1;dx++)for(let dy=-1;dy<=1;dy++)for(let dz=-1;dz<=1;dz++){const l=g.get(K(cx+dx,cy+dy,cz+dz));if(!l)continue;
   for(const j of l){if(j<=i)continue;const ex=P[3*j]-P[3*i],ey=P[3*j+1]-P[3*i+1],ez=P[3*j+2]-P[3*i+2],q=ex*ex+ey*ey+ez*ez;if(q>=h2)continue;
    const rx=P0[3*j]-P0[3*i],rz=P0[3*j+2]-P0[3*i+2];if(rx*rx+rz*rz<viz)continue; // mesmo pedaço de pano
    const m=Math.sqrt(q);let ux=m>1e-9?ex/m:0,uy=m>1e-9?ey/m:1,uz=m>1e-9?ez/m:0;
    // empilha: quem está mais alto sobe
    const wi=T.fixo[i]?0:1,wj=T.fixo[j]?0:1,w=wi+wj;if(!w)continue;const f=(h-m)/w;P[3*i]-=ux*f*wi;P[3*i+1]-=uy*f*wi;P[3*i+2]-=uz*f*wi;P[3*j]+=ux*f*wj;P[3*j+1]+=uy*f*wj;P[3*j+2]+=uz*f*wj}}}
}
// Converte em malha sólida (frente + verso com a espessura) no formato src.p (2n vértices).
export function malhaSolida(T,out){const {n,P,tri,h}=T;out=out||new Float32Array(6*n);const N=new Float32Array(3*n);
 for(let t=0;t<tri.length;t+=3){const a=tri[t],b=tri[t+1],c=tri[t+2],ux=P[3*b]-P[3*a],uy=P[3*b+1]-P[3*a+1],uz=P[3*b+2]-P[3*a+2],vx=P[3*c]-P[3*a],vy=P[3*c+1]-P[3*a+1],vz=P[3*c+2]-P[3*a+2],nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx;for(const v of [a,b,c]){N[3*v]+=nx;N[3*v+1]+=ny;N[3*v+2]+=nz}}
 for(let i=0;i<n;i++){let nx=N[3*i],ny=N[3*i+1],nz=N[3*i+2],m=Math.hypot(nx,ny,nz)||1;nx/=m;ny/=m;nz/=m;if(m===1&&Math.hypot(nx,ny,nz)<1e-9){nx=0;ny=1;nz=0}const e=h*.48; // conserva a orientação da frente, inclusive quando vira para baixo
  out[3*i]=P[3*i]+nx*e;out[3*i+1]=P[3*i+1]+ny*e;out[3*i+2]=P[3*i+2]+nz*e;out[3*(i+n)]=P[3*i]-nx*e;out[3*(i+n)+1]=P[3*i+1]-ny*e;out[3*(i+n)+2]=P[3*i+2]-nz*e;const up=Math.max(0,.004-Math.min(out[3*i+1],out[3*(i+n)+1]));out[3*i+1]+=up;out[3*(i+n)+1]+=up}
 return out}
// Medidas: quanto as arestas esticaram/encolheram (deve ser ~0%) e quanto a peça se compactou.
export function medir(T){const {P,E,L}=T;let maxE=0,soma=0;for(let k=0;k<L.length;k++){const a=E[2*k],b=E[2*k+1],m=Math.hypot(P[3*b]-P[3*a],P[3*b+1]-P[3*a+1],P[3*b+2]-P[3*a+2]),e=Math.abs(m/L[k]-1);maxE=Math.max(maxE,e);soma+=e}
 let R=0,R0=0,H=0;for(let i=0;i<T.n;i++){R=Math.max(R,Math.hypot(P[3*i]-T.centro[0],P[3*i+2]-T.centro[1]));R0=Math.max(R0,Math.hypot(T.P0[3*i]-T.centro[0],T.P0[3*i+2]-T.centro[1]));H=Math.max(H,P[3*i+1])}
 let LT=0,LA=0;for(let k=0;k<L.length;k++){const a=E[2*k],b=E[2*k+1];LT+=L[k];LA+=Math.abs(Math.hypot(P[3*b]-P[3*a],P[3*b+1]-P[3*a+1],P[3*b+2]-P[3*a+2])-L[k])}
 return {estiramentoPonderado:LA/LT,estiramentoMedio:soma/L.length,estiramentoMax:maxE,compacto:R/R0,altura:H,voltas:T.angulo/(2*Math.PI)}}

// Vincos fixos em espiral (como as dobras marcadas do origami): o pano só dobra nesses X pontos;
// entre eles fica firme (painel). Alterna montanha/vale com um leve relevo inicial.
export function marcarVincos(T,{K=7,curva=1.1,largura=.6,firme=.7,relevo=.006}={}){
 const {D,P,P0,centro}=T,cx=centro[0],cz=centro[1],kD=new Float32Array(D.length/5);
 const fase=(x,z)=>{const r=Math.hypot(x-cx,z-cz)+1e-6,th=Math.atan2(z-cz,x-cx);return (th-curva*Math.log(r/.1))*K/(2*Math.PI)};
 for(let k=0,q=0;k<D.length;k+=5,q++){const a=D[k+3],b=D[k+4],x=(P0[3*a]+P0[3*b])/2,z=(P0[3*a+2]+P0[3*b+2])/2,f=fase(x,z),dist=Math.abs(f*2-Math.round(f*2))/2; // vinco a cada meia fase (montanha e vale)
  kD[q]=dist<largura*T.Lm*K/(2*Math.PI*Math.max(.05,Math.hypot(x-cx,z-cz)))?0:firme}
 for(let i=0;i<T.n;i++){const f=fase(P[3*i],P[3*i+2]),r=Math.hypot(P[3*i]-cx,P[3*i+2]-cz);P[3*i+1]+=relevo*Math.cos(2*Math.PI*f)*Math.min(1,r/.15);T.A[3*i+1]=P[3*i+1]}
 T.kD=kD;T.vincos={K,curva};return kD.reduce((s,v)=>s+(v===0),0)}

// V47 — GUIA de dobras em espiral (cinemática) + malha rígida.
// O guia diz para onde cada ponto do pano "quer" ir quando o centro gira: o setor entre dois vincos
// em espiral fecha como uma sanfona (o arco que some vira altura da prega, sem esticar), a prega
// deita no sentido do giro e o centro gira mais que a borda. As restrições rígidas (comprimento fixo,
// camadas que não se atravessam) continuam mandando: o guia só escolhe ONDE o pano dobra.
export function guiar(T,{K=8,curva=.9,voltasTot=2.2,final=.4,fecha=.75,deita=.55,alcance=.3,kg=.12,ky=.5,tipo='espiral',banda=.35,dens=3,bolha=.3,offset=0}={}){
 const {P0,centro,n}=T;let R=0;for(let i=0;i<n;i++)R=Math.max(R,Math.hypot(P0[3*i]-centro[0],P0[3*i+2]-centro[1]));
 const Rd=new Float32Array(72);for(let i=0;i<n;i++){const x=P0[3*i]-centro[0],z=P0[3*i+2]-centro[1],b=((Math.floor((Math.atan2(z,x)+Math.PI)/(2*Math.PI)*72))%72+72)%72;Rd[b]=Math.max(Rd[b],Math.hypot(x,z))}
 for(let k=0;k<3;k++){const c=Rd.slice();for(let b=0;b<72;b++)Rd[b]=Math.max(c[b],(c[(b+71)%72]+c[(b+1)%72])*.5*.98)} // contorno por direção (para arredondar a rosa)
 T.guia={K,curva,voltasTot,final,fecha,deita,alcance,kg,ky,tipo,banda,dens,bolha,offset,R,Rd,redondo:arguments[1]?.redondo??.6,ritmo:arguments[1]?.ritmo??1,rampa:arguments[1]?.rampa??0,refinoFinal:Math.max(1,Math.min(8,Math.floor(arguments[1]?.refinoFinal||1))),out:[0,0,0]};return T.guia}
export function alvoGuia(T,i){
 if(T.guia.tipo==='estrela')return alvoEstrela(T,i);
 const g=T.guia,{P0,centro}=T,x=P0[3*i]-centro[0],z=P0[3*i+2]-centro[1],r0=Math.hypot(x,z)+1e-6,th0=Math.atan2(z,x);
 const f=Math.pow(Math.min(1,Math.abs(T.angulo)/(2*Math.PI*g.voltasTot)),g.ritmo??1),sg=Math.sign(T.angulo)||1,setor=2*Math.PI/g.K;
 const Rdir=g.Rd[((Math.floor((th0+Math.PI)/(2*Math.PI)*72))%72+72)%72]||g.R,rr=r0*(1-g.redondo*f)+g.redondo*f*r0/Rdir*g.R*.8,rho=rr*(1-f*(1-g.final));
 const u=(th0-sg*g.curva*Math.log(r0/.1+1))/setor,fr=u-Math.floor(u),c=f*g.fecha;
 let th=th0-(fr-.5)*setor*c; // o setor fecha em direção à sua linha do meio (sanfona)
 const a=r0*setor,b=rho*setor*(1-c),alt=.5*Math.sqrt(Math.max(0,a*a-b*b))*(1-2*Math.abs(fr-.5));
 let y=alt*(1-g.deita*f);th+=sg*g.deita*f*alt/(rho+.02); // a prega deita no sentido do giro
 th+=T.angulo*Math.exp(-Math.max(0,r0-T.raioGarfo)/g.alcance)*(1-.35*f); // centro gira mais que a borda
 const o=g.out;o[0]=centro[0]+rho*Math.cos(th);o[2]=centro[1]+rho*Math.sin(th);o[1]=T.h*.5+y;return o}

// V48 — ESTRELA DE 8 VINCOS (desenho do douglas, 09/12): 8 riscos retos saindo do centro. Em volta de cada
// risco o pano faz uma sanfona DENSA (várias pregas pequenas, em zigue-zague ao longo do risco); entre os
// riscos o pano fica SOLTO (só uma ondulação leve). Depois tudo gira em volta do centro e os riscos viram
// os braços da espiral. A fatia continua cobrindo o mesmo ângulo: o que sobra de pano vira altura (sem esticar).
function alvoEstrela(T,i){
 const g=T.guia,{P0,centro}=T,x=P0[3*i]-centro[0],z=P0[3*i+2]-centro[1],r0=Math.hypot(x,z)+1e-6,th0=Math.atan2(z,x);
 const f=Math.pow(Math.min(1,Math.abs(T.angulo)/(2*Math.PI*g.voltasTot)),g.ritmo??1),sg=Math.sign(T.angulo)||1,setor=2*Math.PI/g.K;
 const Rdir=g.Rd[((Math.floor((th0+Math.PI)/(2*Math.PI)*72))%72+72)%72]||g.R,rr=r0*(1-g.redondo*f)+g.redondo*f*r0/Rdir*g.R*.8,rho=rr*(1-f*(1-g.final));
 const base=sg*(g.offset+g.curva*Math.log(r0/.1+1)),u=(th0-base)/setor,k=Math.round(u),d=(u-k)*setor,ad=Math.abs(d),bh=g.banda*setor/2,c=f*g.fecha;
 const bn=bh*(1-c),lo=setor/2-bh,ln=setor/2-bn; // larguras (ângulo) antes/depois: banda encolhe, parte solta ocupa o resto da fatia
 let dn,y;
 if(ad<bh){dn=Math.sign(d)*ad*(1-c);const s=ad/bh*g.dens,tri=1-2*Math.abs(s-Math.floor(s)-.5),a=r0*bh/g.dens,b=rho*bn/g.dens;y=.5*Math.sqrt(Math.max(0,a*a-b*b))*tri}
 else{const t=lo>1e-6?(ad-bh)/lo:0;dn=Math.sign(d)*(bn+t*ln);const a=r0*lo,b=rho*ln;y=g.bolha*.5*Math.sqrt(Math.max(0,a*a-b*b))*Math.sin(Math.PI*t)}
 let th=base+k*setor+dn;y*=1-g.deita*f;th+=sg*g.deita*f*y/(rho+.02);
 th+=T.angulo*Math.exp(-Math.max(0,r0-T.raioGarfo)/g.alcance)*(1-.35*f);
 const o=g.out;o[0]=centro[0]+rho*Math.cos(th);o[2]=centro[1]+rho*Math.sin(th);o[1]=T.h*.5+y;return o}

// Trilha de retorno da espiral: checkpoints de poses realmente calculadas.
// Orçamento de memória é da trilha (não inclui a malha ativa e a pose final).
export function criarTrilhaEspiral(total,tamanho,maxBytes=8*1024*1024){
 if(!Number.isSafeInteger(total)||total<1||!Number.isSafeInteger(tamanho)||tamanho<6||tamanho%6||!Number.isSafeInteger(maxBytes)||maxBytes<0)throw new RangeError('Trilha inválida');
 const slots=Math.min(total,Math.floor(maxBytes/(4*tamanho)));
 return {total,tamanho,slots,intervalo:slots?Math.ceil(total/slots):Infinity,poses:[],bytes:0};
}
export function guardarPoseEspiral(trilha,k,p){
 if(!Number.isSafeInteger(k)||k<1||k>trilha.total||k%trilha.intervalo!==0||trilha.poses.length>=trilha.slots||p.length!==trilha.tamanho||!p.every(Number.isFinite))return false;
 if(trilha.poses.length&&k<=trilha.poses.at(-1).k)return false;
 const pose=Float32Array.from(p);trilha.poses.push({k,p:pose});trilha.bytes+=pose.byteLength;return true;
}
export function trechoTrilhaEspiral(trilha,k,inicio,fim,kFim){
 if(!Number.isFinite(kFim)||kFim<=0||!Number.isFinite(k))return {a:inicio,b:inicio,t:0};
 k=Math.max(0,Math.min(kFim,k));let a=inicio,ka=0,b=fim,kb=kFim;
 for(const q of trilha?.poses||[]){if(q.k>=kFim)break;if(q.k<=k){a=q.p;ka=q.k}else{b=q.p;kb=q.k;break}}
 return {a,b,t:kb>ka?(k-ka)/(kb-ka):0};
}
// Interpola apenas entre checkpoints vizinhos, mantendo a espessura local.
// As poses gravadas são recuperadas exatamente; não certifica CCD.
// Interpolação angular do vetor frente-verso. A interpolação linear de
// vetores opostos passava por zero e causava um salto de orientação.
function normalEntre(a,b,t){
 const la=Math.hypot(...a),lb=Math.hypot(...b);
 if(la<1e-12||lb<1e-12)return la>1e-12?a.map(x=>x/la):lb>1e-12?b.map(x=>x/lb):[0,1,0];
 const u=a.map(x=>x/la),v=b.map(x=>x/lb),dot=Math.max(-1,Math.min(1,u.reduce((s,x,k)=>s+x*v[k],0)));
 if(dot>.999999){const w=u.map((x,k)=>x+(v[k]-x)*t),l=Math.hypot(...w);return w.map(x=>x/l)}
 let w=v.map((x,k)=>x-dot*u[k]),l=Math.hypot(...w);
 if(l<1e-12){let k=0;for(let j=1;j<3;j++)if(Math.abs(u[j])<Math.abs(u[k]))k=j;w=u.map((x,j)=>(j===k?1:0)-u[k]*x);l=Math.hypot(...w)}
 const ang=Math.acos(dot)*t,c=Math.cos(ang),sn=Math.sin(ang);
 return u.map((x,k)=>x*c+w[k]/l*sn);
}
export function interpolarPoseEspiral(S,R,t,espessura){
 if(t<=0)return S.slice();if(t>=1)return R.slice();
 const n=S.length/6,q=new Float32Array(S.length);
 for(let i=0;i<n;i++){let a=3*i,b=3*(i+n),m=[0,0,0],d0=[0,0,0],d1=[0,0,0];
  for(let k=0;k<3;k++){m[k]=(S[a+k]+S[b+k])/2+((R[a+k]+R[b+k])/2-(S[a+k]+S[b+k])/2)*t;d0[k]=S[a+k]-S[b+k];d1[k]=R[a+k]-R[b+k]}
  const d=normalEntre(d0,d1,t),e=Math.max(espessura,Math.hypot(...d0)*(1-t)+Math.hypot(...d1)*t)/2;
  for(let k=0;k<3;k++){q[a+k]=m[k]+d[k]*e;q[b+k]=m[k]-d[k]*e}
  const up=Math.max(0,.0045-Math.min(q[a+1],q[b+1]));q[a+1]+=up;q[b+1]+=up;
 }return q;
}
