// Reprodução de poses calculadas, não solver físico em tempo real.
const base=new URL('../malhas-v61/',import.meta.url);
export const MOTORES_V61=['v60-v02','v60-v05',...Array.from({length:6},(_,i)=>`v61-v0${i+1}`)];
export const MOTORES_V65=Array.from({length:6},(_,i)=>`v65-v0${i+1}`);
export async function listarMotores(){try{const m=await get('manifest.json','json');return [...MOTORES_V61,...MOTORES_V65.filter(id=>m.models?.[id]?.file===id+'.bin')];}catch{return MOTORES_V61.slice();}}
async function get(name,kind='arrayBuffer'){const r=await fetch(new URL(name,base));if(!r.ok)throw Error(`Malha indisponível: ${name}`);return r[kind]()}
let common;
export async function carregarTrajetoria(id){if(![...MOTORES_V61,...MOTORES_V65].includes(id))throw Error('Motor inválido');common??=Promise.all([get('manifest.json','json'),get('faces.bin'),get('uv.bin')]).catch(e=>{common=null;throw e});const [m,bf,bu]=await common,info=m.models[id],n=m.vertices;if(!info||m.format!==1||!Number.isInteger(n)||n<1||info.frames!==20||bf.byteLength!==m.triangles*12||bu.byteLength!==n*8)throw Error('Topologia incompatível');const b=await get(info.file);if(b.byteLength!==20*n*6)throw Error('Trajetória incompleta');const idx=new Uint32Array(bf),uv=new Float32Array(bu),encoded=new Int16Array(b);if(idx.some(i=>i>=n)||uv.some(x=>!Number.isFinite(x)||x<0||x>1))throw Error('Dados inválidos');return {id,info,n,idx,uv,encoded,quantum:m.quantum};}
export function poseTrajetoria(t,progress,scale=1,out=new Float32Array(t.n*3)){if(!Number.isFinite(progress)||!Number.isFinite(scale)||scale<=0||out.length!==t.n*3)throw Error('Pose inválida');const step=Math.max(0,Math.min(1,progress))*19,i=Math.floor(step),j=Math.min(19,i+1),a=step-i,N=t.n*3,k=t.quantum*scale;for(let z=0;z<N;z++)out[z]=(t.encoded[i*N+z]*(1-a)+t.encoded[j*N+z]*a)*k;return out;}
export function fonteTrajetoria(t,scale){return {p:poseTrajetoria(t,0,scale),uv:t.uv,idx:t.idx,n:t.n};}
// Audit of storage only: does NOT certify collision, seam integrity or inextensibility.
export function checarPose(p){let min=Infinity;for(let i=0;i<p.length;i++){if(!Number.isFinite(p[i]))return false;if(i%3===1)min=Math.min(min,p[i]);}return min>=-0.001;}
