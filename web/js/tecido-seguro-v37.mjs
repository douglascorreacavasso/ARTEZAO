// Modelo de duas superfícies em correspondência vertical. Não é um solver de tecido real.
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
export const ESPESSURA=.036;
export function dobrarLimitado(p,center,fold){
 const f=clamp(fold,0,1),cx=clamp(center[0],-.28,.28),cz=clamp(center[1],-.28,.28),n=p.length/6,out=new Array(p.length);
 for(let i=0;i<n;i++){
  const x=p[3*i]-cx,z=p[3*i+2]-cz,r=Math.hypot(x,z),a=f*1.65*Math.exp(-r*r/.43),c=Math.cos(a),s=Math.sin(a),scale=1-.48*f;
  const X=cx*(1-.4*f)+scale*(x*c-z*s),Z=cz*(1-.4*f)+scale*(x*s+z*c);
  // Pregas suaves, com a mesma altura-base para frente e verso. Evita colapso de espessura.
  const wave=f*(.075*(1+Math.cos(26*X+4*Math.sin(12*Z)))+.025*Math.sin(19*Z+7*X));
  const h=(p[3*i+1]+p[3*(i+n)+1])/2+wave+.015*f;
  const thick=p[3*i+1]-p[3*(i+n)+1];
  out[3*i]=out[3*(i+n)]=X;out[3*i+2]=out[3*(i+n)+2]=Z;
  out[3*i+1]=h+thick/2;out[3*(i+n)+1]=h-thick/2;
 }
 return out;
}
const orient=(p,a,b,c)=>(p[3*b]-p[3*a])*(p[3*c+2]-p[3*a+2])-(p[3*b+2]-p[3*a+2])*(p[3*c]-p[3*a]);
export function fronteira(idx,n){const e=new Map();for(let i=0;i<idx.length;i+=3){const q=idx.slice(i,i+3);if(q.some(j=>j>=n))continue;for(let k=0;k<3;k++){let a=q[k],b=q[(k+1)%3],key=a<b?a+':'+b:b+':'+a;let old=e.get(key);e.set(key,old?{...old,count:old.count+1}:{a,b,count:1})}}return [...e.values()].filter(x=>x.count===1)}
function cruzam(p,a,b,c,d){let v=orient(p,a,b,c),w=orient(p,a,b,d),x=orient(p,c,d,a),y=orient(p,c,d,b);return v*w< -1e-16&&x*y< -1e-16;}
export function auditarTecido(source,p,edges=fronteira(source.idx,source.n)){let min=Infinity,ratio=Infinity,inv=0,cross=0;const n=source.n;for(let i=0;i<n;i++){const h=p[3*i+1]-p[3*(i+n)+1];min=Math.min(min,h);if(Math.abs(p[3*i]-p[3*(i+n)])>1e-8||Math.abs(p[3*i+2]-p[3*(i+n)+2])>1e-8||p[3*(i+n)+1]<.004)inv++;}for(let i=0;i<source.idx.length;i+=3){let [a,b,c]=source.idx.slice(i,i+3);if(a>=n||b>=n||c>=n)continue;let ref=orient(source.p,a,b,c),cur=orient(p,a,b,c),r=cur/ref;ratio=Math.min(ratio,r);if(!Number.isFinite(r)||r<.11)inv++;}for(let i=0;i<edges.length;i++)for(let j=i+1;j<edges.length;j++){let {a,b}=edges[i],{a:c,b:d}=edges[j];if(a===c||a===d||b===c||b===d)continue;if(cruzam(p,a,b,c,d))cross++;}return {ok:inv===0&&cross===0&&min>=ESPESSURA-1e-7&&p.every(Number.isFinite),min,ratio,inv,cross,faces:source.idx.length/3};}
export function dobrarSeguro(source,center,fold,edges){let f=clamp(fold,0,1);for(let i=0;i<12;i++){let p=dobrarLimitado(source.p,center,f),audit=auditarTecido(source,p,edges);if(audit.ok)return {p,fold:f,audit};f*=.8;}let p=source.p.slice();return {p,fold:0,audit:auditarTecido(source,p,edges)};}
// Interseção exata de uma linha 2D com os triângulos da face superior, seguida de interpolação baricêntrica.
export function caminhoAmarracao(source,p,a,b,level=0){
 let dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz);if(len<.035)return null;dx/=len;dz/=len;let ox=(a[0]+b[0])/2,oz=(a[1]+b[1])/2,n=source.n,segments=[];
 for(let i=0;i<source.idx.length;i+=3){let ids=source.idx.slice(i,i+3);if(ids.some(k=>k>=n))continue;let t=ids.map(k=>{let x=p[3*k]-ox,z=p[3*k+2]-oz;return {u:x*dx+z*dz,v:-x*dz+z*dx,y:p[3*k+1],b:p[3*(k+n)+1]}}),hits=[];
 for(let j=0;j<3;j++){let q=t[j],r=t[(j+1)%3];if(Math.abs(q.v)<1e-10)hits.push(q);if(q.v*r.v<0){let k=q.v/(q.v-r.v);hits.push({u:q.u+(r.u-q.u)*k,y:q.y+(r.y-q.y)*k,b:q.b+(r.b-q.b)*k});}}
 if(hits.length>=2){hits.sort((x,y)=>x.u-y.u);let l=hits[0],r=hits[hits.length-1];if(r.u-l.u>1e-8)segments.push([l,r]);}}
 segments.sort((a,b)=>a[0].u-b[0].u);let groups=[];for(let s of segments){let g=groups.at(-1);if(!g||s[0].u>g.max+1e-5){g={s:[],min:s[0].u,max:s[1].u};groups.push(g)}g.s.push(s);g.max=Math.max(g.max,s[1].u)}
 // Apenas intervalos realmente atravessados pelo risco; não cria elástico no ar.
 let g=groups.filter(g=>g.max>=-len/2&&g.min<=len/2&&g.max-g.min>.04).sort((a,b)=>Math.abs(clamp(0,a.min,a.max))-Math.abs(clamp(0,b.min,b.max)))[0];if(!g)return null;
 let top=[],bot=[],margin=.012+Math.min(level,16)*.003,base=.008;
 let nodes=[...new Set(g.s.flatMap(s=>s.map(q=>q.u)))].sort((a,b)=>a-b);
 for(let u of nodes){let s=g.s.find(s=>u>=s[0].u-1e-8&&u<=s[1].u+1e-8);if(!s)continue;let k=clamp((u-s[0].u)/(s[1].u-s[0].u),0,1),y=s[0].y+(s[1].y-s[0].y)*k,lo=s[0].b+(s[1].b-s[0].b)*k;top.push([ox+u*dx,y+margin,oz+u*dz]);bot.push([ox+u*dx,Math.max(base,lo-margin),oz+u*dz]);}
 if(top.length<2)return null;const end=(q,u)=>[q[0]+dx*u,q[1],q[2]+dz*u];let path=[...top,end(top.at(-1),margin),end(bot.at(-1),margin),...bot.reverse(),end(bot.at(-1),-margin),end(top[0],-margin),top[0]];return {path,a,b,level,topCount:top.length,span:g.max-g.min};
}
export function deltaEspiral(a,b){let d=b-a;while(d>Math.PI)d-=2*Math.PI;while(d< -Math.PI)d+=2*Math.PI;return d;}

// Compressão de pregas local, mantendo frente e verso separados e acima da mesa.
export function comprimirPregas(source,p,ties){if(!ties.length)return p;let q=p.slice(),n=source.n;for(let i=0;i<n;i++){let x=q[3*i],z=q[3*i+2],amount=0;for(let t of ties){let [a,b]=[t.a,t.b],dx=b[0]-a[0],dz=b[1]-a[1],L=dx*dx+dz*dz;if(L<1e-8)continue;let u=clamp(((x-a[0])*dx+(z-a[1])*dz)/L,0,1),d2=(x-a[0]-u*dx)**2+(z-a[1]-u*dz)**2;amount+=.015*Math.exp(-d2/.006)}let off=Math.min(.04,amount,Math.max(0,q[3*(i+n)+1]-.018));q[3*i+1]-=off;q[3*(i+n)+1]-=off}return q;}
