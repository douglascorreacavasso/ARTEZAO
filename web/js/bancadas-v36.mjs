// Artezão: cenários e ferramentas independentes do estado de fabricação.
// Unidade cm. Nenhuma forma decorativa entra no manual, materiais ou grafo.
import * as T from '../vendor/three/three.module.min.js';
export const bancadas = Object.freeze({
 'Tie-dye': ['Tingimento','bisnaga','#edaa60','#f0d1a4'],
 'Tranças': ['Trançar cordões','cordao','#ad7955','#e7bd91'],
 'Macramê': ['Mesa de nós','cordao','#aa805a','#e8d5b8'],
 'Tricô': ['Bancada de tricô','agulhas','#a27f74','#dfc6bd'],
 'Contas': ['Montagem de bijuterias','pinca','#699b92','#c4e0d5'],
 'Arame': ['Bancada de metal','alicate','#748694','#d4dee4'],
 'Filtro dos sonhos': ['Tecelagem circular','agulha','#b89970','#f0dfbd'],
 'Crochê': ['Bancada de crochê','gancho','#a488b7','#e0d3ed'],
 'Cerâmica': ['Modelagem de argila','esteca','#b57959','#eac1a5'],
 'Torno': ['Marcenaria e acabamento','goiva','#a27a49','#e0c092'],
 'Costura': ['Montagem de tecido','agulha','#718a9a','#d3e2e9'],
 'String art': ['Fios e pregos','carretel','#9c7458','#e8d1b7'],
 'Bordado': ['Bastidor de bordado','agulha','#b18b9e','#eed6df'],
 'Tecelagem': ['Trama e urdume','navete','#a88e66','#e7dab8'],
 'Mosaico': ['Assentamento de peças','pinca','#648e8b','#cbe1d9'],
 'Wire wrapping': ['Arame e pedras','alicate','#867b9a','#e2d9ed'],
 'Amigurumi': ['Modelagem em crochê','gancho','#bd8e99','#f0d8da']
});
const v=p=>new T.Vector3(p[0],p[1],p[2]||0);
const finite=p=>p&&p.length>=2&&p.slice(0,3).every(Number.isFinite);
// Envelope de todos os estados da receita, inclusive objetos deslocados e guias.
export function envelopeBancada(r,estadoFinal){const b=new T.Box3();const point=(p,r=0)=>{if(!finite(p))return;const q=v(p);b.expandByPoint(q);if(Number.isFinite(r)&&r>0){b.expandByPoint(q.clone().addScalar(r));b.expandByPoint(q.clone().addScalar(-r));}};
 const shape=(f,offset=[0,0,0],rot=[0,0,0])=>{const transform=p=>{if(finite(p))point(v(p).applyEuler(new T.Euler(...rot)).add(v(offset)).toArray());};let rad=f.r||f.raio||0;
 if(f.tipo==='caixa'){for(let x of [-1,1])for(let y of [-1,1])for(let z of [-1,1])transform(v(f.c).add(new T.Vector3(x*f.s[0]/2,y*f.s[1]/2,z*f.s[2]/2).applyEuler(new T.Euler(...(f.rot||[0,0,0])))).toArray());return;}
 if(f.tipo==='toro')rad=(f.R||0)+rad;if(f.escala)rad*=Math.max(...f.escala.map(Math.abs));
 // Um raio deve ampliar os eixos do mundo APÓS a rotação. Projetar
 // somente seis pontos locais subestima a esfera em ângulos oblíquos.
 for(const p of [f.c,f.a,f.b,...(f.pts||[])]){if(!finite(p))continue;const world=v(p).applyEuler(new T.Euler(...rot)).add(v(offset));point(world.toArray(),rad);}};
 const raios=new Map((r.fios||[]).map(f=>[f.id,f.raio]));for(const f of r.formas||[])shape(f);for(const f of r.fios||[])for(const p of f.pontos||[])point(p,f.raio);for(const p of r.passos||[])for(const a of p.acoes||[])for(const q of a.guia||[])point(q,a.tipo==='corda'?raios.get(a.alvo):0);
 for(const o of r.objetos||[])for(const f of o.formas||[])shape(f,o.pos,o.rot);if(estadoFinal){for(const f of estadoFinal.formas)shape(f);for(const o of estadoFinal.objetos.values())if(o.visivel)for(const f of o.formas)shape(f,o.pos,o.rot);for(const f of estadoFinal.fios.values())if(f.visivel)for(const p of estadoFinal.pontosFio(f))point(p,f.raio);}
 if(b.isEmpty())b.set(new T.Vector3(-3,-3,-1),new T.Vector3(3,3,1));return b;}
// Distância para manter a esfera envolvente da peça visível em qualquer orientação.
export function enquadrarBancada(b,aspect=1,fov=38){let center=b.getCenter(new T.Vector3()),radius=Math.max(.5,b.getBoundingSphere(new T.Sphere()).radius);const half=fov*Math.PI/360,ang=Math.min(half,Math.atan(Math.tan(half)*Math.max(.1,aspect)));return {center,radius,dist:radius/Math.sin(ang)*1.12};}
const metal=()=>new T.MeshStandardMaterial({color:'#b6c6cc',metalness:.75,roughness:.31});
const mat=(c,roughness=.8)=>new T.MeshStandardMaterial({color:c,roughness});
function mesh(g,geo,m,x=0,y=0,z=0){let o=new T.Mesh(geo,m);o.position.set(x,y,z);g.add(o);return o;}
function rod(g,a,b,r,m,r2=r){let av=v(a),bv=v(b),d=bv.clone().sub(av);let o=mesh(g,new T.CylinderGeometry(r2,r,d.length(),12),m);o.position.copy(av.add(bv).multiplyScalar(.5));o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d.normalize());return o;}
function curve(g,p,r,m){return mesh(g,new T.TubeGeometry(new T.CatmullRomCurve3(p.map(v)),24,r,8,false),m);}
function spool(g,m,c='#c3a16c'){const wood=mat(c);rod(g,[0,.1,0],[0,1.9,0],.36,wood);rod(g,[0,.15,0],[0,.25,0],.64,wood);rod(g,[0,1.75,0],[0,1.85,0],.64,wood);for(let i=0;i<11;i++)mesh(g,new T.TorusGeometry(.43,.065,8,24),m,0,.36+i*.13,0).rotation.x=Math.PI/2;}
// Ponta da ferramenta na origem; cabo para +Y. Geometrias próprias, não ícones planos.
export function criarFerramenta(tipo,cor='#ce8b5c'){let g=new T.Group(),m=metal(),grip=mat(cor,.65),fiber=mat('#dbbd8f');g.name=tipo;
 switch(tipo){
 case 'agulhas': for(let x of [0,.25]){rod(g,[x,.1,0],[x,2.3,0],.045,m,.05);rod(g,[x,0,0],[x,.15,0],.008,m,.045);mesh(g,new T.SphereGeometry(.1,12,8),grip,x,2.35,0);}break;
 case 'agulha': rod(g,[0,0,0],[0,.22,0],.008,m,.045);rod(g,[0,.22,0],[0,1.65,0],.045,m);mesh(g,new T.TorusGeometry(.072,.022,8,18),m,0,1.7,0);break;
 case 'gancho': curve(g,[[0,0,0],[-.12,.05,0],[-.18,.19,0],[0,.35,0],[0,.9,0]],.055,m);rod(g,[0,.7,0],[0,2.1,0],.14,grip);break;
 case 'alicate': for(let s of [-1,1]){rod(g,[s*.035,0,0],[s*.14,.65,0],.105,m,.15);rod(g,[s*.14,.62,0],[s*.45,1.6,0],.10,m);rod(g,[s*.45,1.35,0],[s*.68,2.15,0],.15,grip);}mesh(g,new T.SphereGeometry(.13,16,10),m,0,.68,0);break;
 case 'pinca': for(let s of [-1,1])rod(g,[s*.035,0,0],[s*.16,1.8,0],.045,m,.075);rod(g,[-.16,1.8,0],[.16,1.8,0],.07,m);break;
 case 'goiva': rod(g,[0,.05,0],[0,1.1,0],.10,m);mesh(g,new T.BoxGeometry(.27,.22,.08),m,0,.12,0);rod(g,[0,.85,0],[0,2.25,0],.16,grip);break;
 case 'esteca': rod(g,[0,.18,0],[0,1.8,0],.13,fiber,.1);mesh(g,new T.SphereGeometry(.16,12,8),fiber,0,.12,0).scale.set(.6,1.3,.45);break;
 case 'navete': mesh(g,new T.SphereGeometry(1,18,10),fiber,0,.95,0).scale.set(.26,.95,.12);for(let y of [.6,.85,1.1,1.35])mesh(g,new T.TorusGeometry(.25,.045,8,18),grip,0,y,0).rotation.x=Math.PI/2;break;
 case 'carretel': case 'cordao': spool(g,grip);curve(g,[[0,0,0],[.45,.05,0],[.68,.45,0],[.42,.9,0]],.055,grip);break;
 case 'bisnaga': rod(g,[0,.0,0],[0,.45,0],.025,grip,.18);rod(g,[0,.45,0],[0,1.95,0],.36,grip);break;
 default: throw Error('Ferramenta desconhecida');}
 return g;}
export function criarCenario(tipo,b,cam){const def=bancadas[tipo];if(!def)throw Error('Ateliê desconhecido');const [nome,ferramenta,cor,fundo]=def,g=new T.Group();g.name=nome;const center=b.getCenter(new T.Vector3()),size=b.getSize(new T.Vector3()),radius=Math.max(2,b.getBoundingSphere(new T.Sphere()).radius),out=v(cam.pos).sub(v(cam.alvo)).normalize();if(out.lengthSq()<.1)out.set(0,0,1);
 // Plano da mesa afastado do volume completo, com face única para não esconder a peça ao orbitar.
 const bench=new T.Group();bench.position.copy(center).addScaledVector(out,-radius*1.05);bench.quaternion.setFromUnitVectors(new T.Vector3(0,0,1),out);const width=radius*2.7,height=radius*2.5;
 const surface=mat(fundo);mesh(bench,new T.PlaneGeometry(width,height),surface);const edge=mat(cor);for(let side of [-1,1]){mesh(bench,new T.BoxGeometry(width,.09*radius,.045*radius),edge,0,side*height/2,-.03*radius);mesh(bench,new T.BoxGeometry(.09*radius,height,.045*radius),edge,side*width/2,0,-.03*radius);}g.add(bench);
 // Base radial de torno/cerâmica: componente visual separado da peça.
 if(tipo==='Torno'||tipo==='Cerâmica'){const base=new T.Group();let min=b.min.y;const metalBase=mat('#68757d',.38);rod(base,[center.x,min-.65,center.z],[center.x,min-.15,center.z],Math.max(1.6,size.x*.56),metalBase);rod(base,[center.x,min-.9,center.z],[center.x,min-.65,center.z],Math.max(.8,size.x*.4),mat('#48535d'));g.add(base);}
 const tool=criarFerramenta(ferramenta,cor);tool.scale.setScalar(Math.max(.32,Math.min(1.4,radius*.11)));tool.visible=false;g.add(tool);
 return {g,tool,def,center,radius,width,height};}
export function orientarFerramenta(tool,a,b,cam){if(!finite(a)||!finite(b)){tool.visible=false;return;}tool.position.copy(v(a));let d=v(a).sub(v(b));if(d.lengthSq()<1e-9)d.set(0,1,0).applyQuaternion(cam.quaternion);tool.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d.normalize());tool.visible=true;}
export function liberarCenario(c){const materiais=new Set();c?.g.traverse(o=>{o.geometry?.dispose();if(o.material)materiais.add(o.material);});for(let m of materiais)m.dispose();}
