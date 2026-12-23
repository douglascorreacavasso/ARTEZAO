/* Independent gesture controller: normalized pointer coordinates [-1,1].
   A completed figure-eight needs two opposite winding loops and a central crossing.
   It does not authorize a physical pose; the native cloth solver still validates it. */
export function medirOito(points){
 if(!Array.isArray(points)||points.length<20||points.some(p=>p.length!==2||!p.every(Number.isFinite)))return {accepted:false,progress:0,reason:'amostragem insuficiente'};
 const xs=points.map(p=>p[0]),ys=points.map(p=>p[1]),midx=(Math.max(...xs)+Math.min(...xs))/2,midy=(Math.max(...ys)+Math.min(...ys))/2,rx=(Math.max(...xs)-Math.min(...xs))/2,ry=(Math.max(...ys)-Math.min(...ys))/2;
 if(rx<.2||ry<.08||rx<ry*1.25)return {accepted:false,progress:0,reason:'gesto estreito ou circular'};
 const p=points.map(([x,y])=>[(x-midx)/rx,(y-midy)/ry]);
 const zones={leftUp:0,leftDown:0,rightUp:0,rightDown:0};let crosses=0,prior=0,length=0,L=0,R=0;
 for(let i=0;i<p.length;i++){let [x,y]=p[i];if(x<-.25&&y>.2)zones.leftUp++;if(x<-.25&&y<-.2)zones.leftDown++;if(x>.25&&y>.2)zones.rightUp++;if(x>.25&&y<-.2)zones.rightDown++;
 let side=x<-.2?-1:x>.2?1:0;if(side&&prior&&side!==prior)crosses++;if(side)prior=side;
 if(i){let [a,b]=p[i-1];length+=Math.hypot(x-a,y-b);let area=a*y-x*b;if((a+x)/2<0)L+=area;else R+=area;}}
 const hasCenter=p.some(([x,y])=>Math.hypot(x,y)<.28),closed=Math.hypot(p.at(-1)[0]-p[0][0],p.at(-1)[1]-p[0][1])<.5;
 const accepted=Object.values(zones).every(v=>v>=2)&&crosses>=1&&hasCenter&&closed&&L*R<0&&Math.min(Math.abs(L),Math.abs(R))>1.4&&length>6;
 return {accepted,progress:accepted?1:0,reason:accepted?'dois l�bulos, cruzamento central e sentidos opostos':'trajeto incompleto ou sem os dois l�bulos',zones,crosses,L,R,length,closed,hasCenter};
}
export function aplicarOito(fold,points,mode='fold',step=.25){if(!Number.isFinite(fold)||fold<0||fold>1||!Number.isFinite(step)||step<=0||step>1||!['fold','unfold'].includes(mode))throw Error('estado de gesto inv�lido');const g=medirOito(points);return {...g,fold:g.accepted?Math.min(1,Math.max(0,fold+(mode==='fold'?step:-step))):fold}}

