"""ARTEZAO V52: evolutionary inverse graphics. All cycles score a generated view.
GPU preview is depth-tested point rasterization, not Unity or cloth dynamics.
"""
import atexit, argparse, csv, hashlib, json, math, os, shutil, signal, sys, time, traceback, zipfile
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw
import torch
import torch.nn.functional as F
from checkpoint_seguro import Checkpoints, acquire_lock, replace_durable
ROOT=Path(__file__).resolve().parent
AGENTS=['silhueta','contorno','tonalidade','vincos','miolo','largura_montes_vales','comprimento','area','flexao','volume_base']
W=np.array([.12,.07,.05,.24,.14,.12,.14,.07,.04,.01],np.float32)
NAMES=['compressao','torcao','altura','vale','topo','deitar','miolo','envelope','assimetria','fase','retorno_lateral','familia_geometrica','escala_camera','rotacao_camera','elevacao_camera','luz','expo_radial','retorno']+[f'altura_setor_{i}' for i in range(8)]+[f'fase_setor_{i}' for i in range(8)]+[f'raio_setor_{i}' for i in range(8)]
D=len(NAMES)
# Critic-specific mutations: contour/camera, grooves, pinned center, material conservation.
GROUPS=[ [0,8,12,13,14,*range(34,42)], [0,5,8,12,13,14,*range(34,42)], [2,4,14,15,*range(18,26)], [1,3,4,5,9,13,17,*range(26,34)], [1,6,7,9,14,17], [3,4,5,7,17,*range(18,26)], [0,1,2,5,6,7,10,11,16], [0,2,3,5,7,10,11], [3,4,5,7,10,11,17], [0,2,5,7,16,*range(18,26)] ]
STOP=False

def stop(*_):
 global STOP;STOP=True
signal.signal(signal.SIGINT,stop)
if hasattr(signal,'SIGTERM'):signal.signal(signal.SIGTERM,stop)

def ss(x):
 x=x.clamp(0,1);return x*x*(3-2*x)

def atomic_json(p,d):
 t=p.with_suffix(p.suffix+'.tmp');t.write_text(json.dumps(d,indent=2,ensure_ascii=False,allow_nan=False),encoding='utf-8');replace_durable(t,p)

def gradients(im):
 dx=F.pad(im[:,:,1:]-im[:,:,:-1],(0,1));dy=F.pad(im[:,1:,:]-im[:,:-1,:],(0,0,0,1));return dx,dy

def blur(x,k=3):return F.avg_pool2d(x[:,None],k,1,k//2)[:,0]

class Engine:
 def __init__(self,device,res,crop):
  self.device=device;self.res=res;self.crop=crop
  z=np.load(ROOT/'data/camiseta.npz');self.rest_np=z['rest'];self.faces_np=z['faces'];self.uv=z['uv'];self.bases_np=z['bases']
  self.rest=torch.as_tensor(self.rest_np,device=device);self.faces=torch.as_tensor(self.faces_np.astype(np.int64),device=device);self.bases=torch.as_tensor(self.bases_np,device=device)
  self.x=self.rest[:,0][None];self.z=self.rest[:,2][None];self.r=torch.sqrt(self.x**2+self.z**2);self.a=torch.atan2(self.z,self.x);self.rn=self.r/float(self.r.max());self.y0=self.rest[:,1][None]
  ed=np.unique(np.sort(np.concatenate([self.faces_np[:,[0,1]],self.faces_np[:,[1,2]],self.faces_np[:,[2,0]]]),axis=1),axis=0)
  self.edges=torch.as_tensor(ed,device=device);self.length=torch.linalg.vector_norm(self.rest[self.edges[:,0]]-self.rest[self.edges[:,1]],dim=-1).clamp_min(1e-6)
  # Actual mesh adjacency for bend penalty, only manifold pairs.
  adj={}
  for i,t in enumerate(self.faces_np):
   for a,b in [(t[0],t[1]),(t[1],t[2]),(t[2],t[0])]:adj.setdefault(tuple(sorted((a,b))),[]).append(i)
  pairs=np.array([a for a in adj.values() if len(a)==2],np.int64);self.adj=torch.as_tensor(pairs,device=device)
  q=self.rest[self.faces];self.area=torch.linalg.vector_norm(torch.cross(q[:,1]-q[:,0],q[:,2]-q[:,0],dim=-1),dim=-1).clamp_min(1e-8)
  # deterministic area-weighted face sample; vertices + centroids, full mesh for physics
  rng=np.random.default_rng(172);sample=rng.choice(len(self.faces_np),size=min(4096,len(self.faces_np)),replace=False,p=self.area.cpu().numpy()/self.area.sum().item());self.sample=torch.as_tensor(sample,device=device)
  self.reference=Image.open(ROOT/'data/referencia.webp').convert('RGB').crop(tuple(crop));ref=np.asarray(self.reference.resize((res,res),Image.Resampling.LANCZOS),np.float32)/255
  # white/gray cloth vs saturated yellow board and black guide lines. retain gray seams.
  chrom=ref.max(-1)-ref.min(-1);gray=ref.mean(-1);mask=((chrom<.22)&(gray>.35)).astype(np.float32)
  self.refmask=torch.as_tensor(mask,device=device)[None];self.refgray=torch.as_tensor(gray,device=device)[None];self.refdark=(1-self.refgray)*self.refmask
  yy,xx=torch.meshgrid(torch.linspace(-1,1,res,device=device),torch.linspace(-1,1,res,device=device),indexing='ij');self.center=((xx**2+yy**2)<.20**2)[None].float();self.inner=((xx**2+yy**2)<.72**2)[None].float()
  self.refedge=self.edge(self.refmask);self.refgroove=self.edge(self.refdark);self.refwide=blur(self.refdark,5);self.weights=torch.as_tensor(W,device=device)
  # Reference grooves only inside the garment: exclude silhouette and yellow background.
  self.interior=(1-F.max_pool2d(1-self.refmask[:,None],5,1,2)[:,0])*self.inner
  self.core_area=self.interior*((xx**2+yy**2)<.43**2)[None].float()
  self.refline=self.line_map(self.refgray,self.refmask)
  self.refline_soft=F.max_pool2d(self.refline[:,None],3,1,1)[:,0]
 def line_map(self,gray,mask):
  # Local dark valleys, invariant to global brightness; require internal cloth pixels.
  g=gray*mask+(1-mask); local=F.max_pool2d(g[:,None],5,1,2)[:,0]
  inside=1-F.max_pool2d(1-mask[:,None],5,1,2)[:,0]
  return ((local-g-.015)*8).clamp(0,1)*inside
 def line_loss(self,gray,mask):
  line=self.line_map(gray,mask);soft=F.max_pool2d(line[:,None],3,1,1)[:,0]
  recall=(self.refline*(1-soft)).sum((1,2))/self.refline.sum().clamp_min(1e-6)
  extra=(line*(1-self.refline_soft)*self.interior).sum((1,2))/(line.mul(self.interior).sum((1,2)).clamp_min(1e-6))
  core=(self.refline*self.core_area*(1-soft)).sum((1,2))/(self.refline*self.core_area).sum().clamp_min(1e-6)
  mass=(line*self.interior).sum((1,2));target=(self.refline*self.interior).sum();density=(mass/target.clamp_min(1)-1).abs().clamp(max=2)
  return .75*recall+.25*extra,core,density
 def edge(self,x):
  dx,dy=gradients(x);return torch.sqrt(dx*dx+dy*dy+1e-8)
 def sector(self,p,u):
  # Smooth interpolation across all sector borders, not hard disjoint petals.
  k=torch.floor(u).long();f=ss(u-k);return torch.gather(p,1,k%8)*(1-f)+torch.gather(p,1,(k+1)%8)*f
 def mesh(self,p):
  def col(i):return p[:,i:i+1]
  r=self.r;rn=self.rn;a=self.a
  # Small pin only: the large central disk of V51 is forbidden.
  core=.012+.035*col(6);move=ss((rn-core)/(.045+.09*col(7)))
  phase=(col(9)-.5)*2*math.pi;u0=(a+phase)/(math.pi/4)
  phase_var=(self.sector(p[:,26:34],u0)-.5)*(.12+.34*col(8));u=(u0+phase_var)%1
  # Three continuous families: broad arch, flattened crest, leaning return fold.
  family=(col(11)*2.999).long();valley=.055+.11*col(3)
  broad=ss(u/(valley*.65))*ss((1-u)/(valley*.35));arch=torch.sin(math.pi*u).clamp_min(0)**(.22+.55*col(4))
  crest=torch.where(family==0,broad*arch,torch.where(family==1,broad*(.83+.17*arch),broad*(.62+.38*arch)))
  amp=.78+.44*self.sector(p[:,18:26],u0);radvar=(self.sector(p[:,34:42],u0)-.5)*(.04+.15*col(8))
  # Material sectors fold back across their neighboring angular interval.
  # Broad elevated plateaus and a short return near the low valley.
  ret=ss((u-(.48-.12*col(5)))/(.40-.18*col(10)))
  lean=(.12+.48*col(5))*torch.sin(2*math.pi*(u-.14))-(.12+.38*col(10))*(ret-u)
  lean=lean+torch.where(family==2,.20*torch.sin(4*math.pi*(u-.08)),.04*torch.sin(4*math.pi*u))
  twist=(.55+2.8*col(1))*((1-rn).clamp_min(0)**(.50+1.3*col(16)))
  th=a+move*(twist+lean)
  compression=.44+.25*col(0);rad=r*(1-compression*move)+r*move*radvar
  rad=rad+move*r*(.055+.10*col(17))*torch.sin(2*math.pi*(u-.10));rad=rad.clamp_min(0)
  height=(.16+.52*col(2))*amp*move*crest*(.32+.68*rn**(.35+.65*col(16)))
  # One continuous shirt; no interpolation with the failed V49 bases.
  return torch.stack((rad*torch.cos(th),self.y0+height,rad*torch.sin(th)),dim=-1)
 def geom(self,v):
  tri=v[:,self.faces];cross=torch.cross(tri[:,:,1]-tri[:,:,0],tri[:,:,2]-tri[:,:,0],dim=-1);area=torch.linalg.vector_norm(cross,dim=-1).clamp_min(1e-8);normal=cross/area[:,:,None];return tri,area,normal
 def camera(self,p,v):
  rot=(p[:,13:14]-.5)*2*math.pi;elev=(55+35*p[:,14:15])*math.pi/180;scale=(.85+1.80*p[:,12:13]);x=v[:,:,0]*torch.cos(rot)-v[:,:,2]*torch.sin(rot);z=v[:,:,0]*torch.sin(rot)+v[:,:,2]*torch.cos(rot);y=v[:,:,1];px=x*scale;py=(z*torch.sin(elev)-y*torch.cos(elev))*scale+.10;depth=y*torch.sin(elev)+z*torch.cos(elev);return px,py,depth
 def preview(self,p,v,tri,n):
  # Z-buffered splats at vertices and area-weighted face centroids; high-res export uses triangles.
  b=len(p);s=self.res
  cent=tri[:,self.sample].mean(2);norm=n[:,self.sample];vn=torch.zeros_like(v);inds=self.faces[None,:,:,None].expand(b,-1,-1,3)
  for k in range(3):vn.scatter_add_(1,inds[:,:,k,:],n)
  vn=F.normalize(vn,dim=-1);points=torch.cat([v,cent],1);norm=torch.cat([vn,norm],1)
  light=torch.tensor([-.35,.85,-.39],device=self.device);lit=(norm*light).sum(-1).abs();shade=(.57+.41*lit)*(.91+.09*(points[:,:,1]/.45).clamp(0,1));shade=(shade+(p[:,15:16]-.5)*.12).clamp(.2,1)
  px,py,z=self.camera(p,points);px=(px+1)*.5*(s-1);py=(py+1)*.5*(s-1);ix=px.floor().long();iy=py.floor().long();ids=[];depths=[];shades=[]
  for dx,dy in [(0,0),(0,1),(1,0),(1,1)]:
   xx=ix+dx;yy=iy+dy;valid=(xx>=0)&(xx<s)&(yy>=0)&(yy<s);ids.append((yy.clamp(0,s-1)*s+xx.clamp(0,s-1)));depths.append(torch.where(valid,z,-1e8));shades.append(torch.where(valid,shade,0.))
  ids=torch.cat(ids,1);depths=torch.cat(depths,1);shades=torch.cat(shades,1);buf=torch.full((b,s*s),-1e9,device=self.device);buf.scatter_reduce_(1,ids,depths,reduce='amax',include_self=True);visible=(depths>=buf.gather(1,ids)-.006)&(depths>-1e7)
  accum=torch.zeros_like(buf);cnt=torch.zeros_like(buf);accum.scatter_add_(1,ids,shades*visible);cnt.scatter_add_(1,ids,visible.float());mask=(cnt>0).float().view(b,s,s);gray=(accum/cnt.clamp_min(1)).view(b,s,s);depth=buf.view(b,s,s);near=F.max_pool2d(depth[:,None],3,1,1)[:,0];shade=((near-depth).clamp(0,.13)*1.8)*mask;gray=(gray-shade).clamp(0,1)*mask;return mask,gray
 def evaluate(self,p,images=False):
  v=self.mesh(p);tri,area,n=self.geom(v);mask,gray=self.preview(p,v,tri,n);dark=(1-gray)*mask;inter=(mask*self.refmask).sum((1,2));union=(mask+self.refmask-mask*self.refmask).sum((1,2)).clamp_min(1)
  px,py,_=self.camera(p,v);outside=((px.abs()>.98)|(py.abs()>.98)).float().mean(1);sil=1-inter/union+1.5*outside;cont=(self.edge(blur(mask))-self.edge(blur(self.refmask))).abs().mean((1,2))*4
  tonal=((blur(dark)-blur(self.refdark)).abs()*self.refmask).mean((1,2))*3
  grooves,core,wide=self.line_loss(gray,mask)
  lengths=torch.linalg.vector_norm(v[:,self.edges[:,0]]-v[:,self.edges[:,1]],dim=-1);strain=(lengths/self.length-1).abs();edge_loss=(strain.mean(1)+.80*strain.clamp_min(.12).sub(.12).mean(1)).clamp(0,3)
  area_loss=(area/self.area-1).abs().mean(1).clamp(0,3)
  dot=(n[:,self.adj[:,0]]*n[:,self.adj[:,1]]).sum(-1).clamp(-1,1);bend=(1-dot).clamp_min(.18).sub(.18).mean(1)*2
  h=v[:,:,1].amax(1)-v[:,:,1].amin(1);vol=(h-.36).abs()+3*(-v[:,:,1]).clamp_min(0).mean(1)
  loss=torch.stack([sil,cont,tonal,grooves,core,wide,edge_loss,area_loss,bend,vol],1);loss=torch.nan_to_num(loss,nan=100.,posinf=100.,neginf=100.);score=(loss*self.weights).sum(1)
  if images:return score,loss,mask,gray,v
  return score,loss

def raster_exact(engine,p,v,size=256):
 # Real triangle z-buffer for finalists, same camera and lighting as coarse view.
 with torch.no_grad():
  P=torch.as_tensor(p[None],device=engine.device);V=torch.as_tensor(v[None],device=engine.device);px,py,dep=engine.camera(P,V);pix=np.stack([px[0].cpu().numpy(),py[0].cpu().numpy()],1);pix=(pix+1)*.5*(size-1);depth=dep[0].cpu().numpy()
 faces=engine.faces_np;q=v[faces];n=np.cross(q[:,1]-q[:,0],q[:,2]-q[:,0]);n/=np.maximum(np.linalg.norm(n,axis=1,keepdims=True),1e-8);vn=np.zeros_like(v)
 for i in range(3):np.add.at(vn,faces[:,i],n)
 vn/=np.maximum(np.linalg.norm(vn,axis=1,keepdims=True),1e-8);sh=(.57+.41*np.abs(vn@np.array([-.35,.85,-.39])))*(.91+.09*np.clip(v[:,1]/.45,0,1));sh=np.clip(sh+(p[15]-.5)*.12,.2,1)
 buf=np.full((size,size),-1e9,np.float32);out=np.full((size,size,3),[255,212,12],np.uint8);mask=np.zeros((size,size),bool)
 for t in faces:
  a,b,c=pix[t];x0=max(0,int(np.floor(min(a[0],b[0],c[0]))));x1=min(size-1,int(np.ceil(max(a[0],b[0],c[0]))));y0=max(0,int(np.floor(min(a[1],b[1],c[1]))));y1=min(size-1,int(np.ceil(max(a[1],b[1],c[1]))));den=(b[1]-c[1])*(a[0]-c[0])+(c[0]-b[0])*(a[1]-c[1]);
  if x1<x0 or y1<y0 or abs(den)<1e-7:continue
  yy,xx=np.ogrid[y0:y1+1,x0:x1+1];w0=((b[1]-c[1])*(xx-c[0])+(c[0]-b[0])*(yy-c[1]))/den;w1=((c[1]-a[1])*(xx-c[0])+(a[0]-c[0])*(yy-c[1]))/den;w2=1-w0-w1;z=w0*depth[t[0]]+w1*depth[t[1]]+w2*depth[t[2]];sl=np.s_[y0:y1+1,x0:x1+1];ok=(w0>=0)&(w1>=0)&(w2>=0)&(z>buf[sl]);buf[sl][ok]=z[ok];mask[sl][ok]=True;g=np.uint8(np.clip((w0*sh[t[0]]+w1*sh[t[1]]+w2*sh[t[2]])*255,0,255));out[sl][ok]=np.repeat(g[:,:,None],3,axis=2)[ok]
 with torch.no_grad():
  dep=torch.as_tensor(buf[None],device=engine.device);near=F.max_pool2d(dep[:,None],3,1,1)[:,0];shadow=((near-dep).clamp(0,.13)*1.8)[0].cpu().numpy();out[mask]=np.clip(out[mask].astype(np.float32)-255*shadow[mask,None],0,255).astype(np.uint8)
 return Image.fromarray(out),mask

def write_obj(path,v,faces,uv):
 with path.open('w',encoding='ascii') as f:
  f.write('# ARTEZAO V52: continuous garment, original UV, procedural candidate\n')
  for x,y,z in v:f.write(f'v {x:.7f} {y:.7f} {z:.7f}\n')
  for u,w in uv:f.write(f'vt {u:.7f} {w:.7f}\n')
  for a,b,c in faces+1:f.write(f'f {a}/{a} {b}/{b} {c}/{c}\n')

def fingerprint(cfg):
 h=hashlib.sha256();h.update((ROOT/'data/referencia.webp').read_bytes());h.update((ROOT/'data/camiseta.npz').read_bytes());h.update(Path(__file__).read_bytes());h.update((ROOT/'data/sementes_v51.npz').read_bytes());h.update(json.dumps({'resolution':cfg['resolution'],'crop':cfg['crop'],'seed':cfg['seed']},sort_keys=True).encode());return h.hexdigest()

def main():
 ap=argparse.ArgumentParser();ap.add_argument('--cycles',type=int);ap.add_argument('--cpu',action='store_true');ap.add_argument('--fresh',action='store_true');ap.add_argument('--out',type=Path,default=ROOT);ap.add_argument('--batch',type=int);args=ap.parse_args();cfg=json.loads((ROOT/'config.json').read_text());target=args.cycles if args.cycles is not None else cfg['cycles'];assert target>0
 out=args.out.resolve();out.mkdir(parents=True,exist_ok=True);work=out/'V52_progresso';work.mkdir(exist_ok=True);fp=fingerprint(cfg)
 lock_handle=acquire_lock(work/'execucao.lock')
 if not args.cpu and not torch.cuda.is_available():raise RuntimeError('CUDA indisponivel. Atualize o driver NVIDIA e use GPU NVIDIA compativel. CPU somente com --cpu.')
 dev=torch.device('cpu' if args.cpu else 'cuda');torch.set_num_threads(min(8,os.cpu_count() or 1));rng=np.random.default_rng(cfg['seed']);e=Engine(dev,cfg['resolution'],cfg['crop']);done=0;elite=np.empty((0,D),np.float32);eloss=np.empty((0,len(AGENTS)),np.float32);eid=np.empty(0,np.int64);elapsed=0.;history=[]
 store=Checkpoints(work,fp,dev.type,D,len(AGENTS));z=store.load(args.fresh);restored_batch=0
 if z is not None:
  done=int(z['done']);elite=z['elite'];eloss=z['loss'];eid=z['ids'];elapsed=float(z['elapsed']);rng.bit_generator.state=json.loads(str(z['rng']));history=json.loads(str(z['history']));restored_batch=int(z.get('batch',0));print('Retomada automatica:',done,'|',store.current.name,flush=True)
 with np.load(ROOT/'data/sementes_v51.npz',allow_pickle=False) as old:seeds=old['elite'].copy()
 committed_rng=json.dumps(rng.bit_generator.state)
 if done>target:raise RuntimeError('Meta menor que checkpoint. Use --fresh ou outra pasta.')
 batch=args.batch or restored_batch or cfg['batch'];
 if not batch:
  if dev.type=='cpu':batch=8
  else:
   # Benchmark without counting trial runs. Choose actual throughput, not VRAM saturation.
   best=(0.,16)
   for b in [16,32,64,128,256,512,1024]:
    if b>cfg['max_batch']:break
    try:
     p=torch.full((b,D),.5,device=dev);e.evaluate(p);torch.cuda.synchronize();t=time.perf_counter();e.evaluate(p);e.evaluate(p);torch.cuda.synchronize();rate=2*b/max(time.perf_counter()-t,1e-6);print('Autotune',b,round(rate,1),'candidatos/s',flush=True)
     if rate>best[0]:best=(rate,b)
    except torch.cuda.OutOfMemoryError:
     torch.cuda.empty_cache();break
   batch=best[1]
 if batch<1:raise ValueError('batch invalido')
 gpu=torch.cuda.get_device_name(0) if dev.type=='cuda' else 'CPU';print('Dispositivo:',gpu,'| meta:',target,'| lote:',batch,flush=True)
 start=time.monotonic();last=start;last_report=done;last_log=start;last_saved=done;last_history=start
 def save():
  store.save(done=done,elite=elite,loss=eloss,ids=eid,elapsed=elapsed+time.monotonic()-start,rng=committed_rng,history=json.dumps(history),batch=batch)
  best=float((eloss@W).min()) if len(eloss) else None;atomic_json(work/'status.json',dict(ciclos=done,meta=target,score_menor_melhor=best,gpu=gpu,lote=batch,segundos=elapsed+time.monotonic()-start,checkpoint=store.current.name,geracao=store.generation))
 def report(status,error=None):
  save(); folder=work/'relatorio';folder.mkdir(exist_ok=True);models=folder/'modelos';models.mkdir(exist_ok=True)
  for old in models.glob('*'):old.unlink()
  shutil.copy2(ROOT/'data/comparativo_v51.png',folder/'comparativo_v51.png');shutil.copy2(ROOT/'data/referencia.webp',folder/'referencia_original.webp');e.reference.save(folder/'referencia_recortada.png');shutil.copy2(store.current,folder/'checkpoint.npz');shutil.copy2(ROOT/'config.json',folder/'config.json')
  order=np.argsort(eloss@W);top=list(order[:min(3,len(order))]);families=(elite[:,11]*2.999).astype(int)
  for family in range(3):
   for k in order[families[order]==family][:3]:
    if k not in top and len(top)<cfg['top_models']:top.append(k)
  for k in order:
   if len(top)>=cfg['top_models']:break
   if k not in top:top.append(k)
  size=256;ref=np.asarray(e.reference.resize((size,size),Image.Resampling.LANCZOS),np.float32)/255;refmask=((ref.max(-1)-ref.min(-1)<.22)&(ref.mean(-1)>.35));sheet=Image.new('RGB',(4*size,math.ceil((len(top)+1)/4)*(size+36)),(25,35,45));draw=ImageDraw.Draw(sheet);sheet.paste(e.reference.resize((size,size)),(0,0));draw.text((5,size+4),'ORIGINAL',fill='white');rows=[]
  for j,k in enumerate(top,1):
   p=elite[k];v=e.mesh(torch.as_tensor(p[None],device=dev))[0].cpu().numpy();im,m=raster_exact(e,p,v,size);name=f'{j:02d}_ciclo_{eid[k]}';im.save(models/(name+'.png'));write_obj(models/(name+'.obj'),v,e.faces_np,e.uv);np.savez_compressed(models/(name+'.npz'),vertices=v,rest=e.rest_np,faces=e.faces_np,uv=e.uv,params=p);x=(j%4)*size;y=(j//4)*(size+36);sheet.paste(im,(x,y));draw.text((x+5,y+size+4),f'{j:02d} | {float(eloss[k]@W):.4f} | {eid[k]}',fill='white');r={'rank':j,'cycle':int(eid[k]),'loss':float(eloss[k]@W),'criticos':dict(zip(AGENTS,map(float,eloss[k]))),'parametros':dict(zip(NAMES,map(float,p)))};
   # A separate high-resolution visual audit; not a fabricated physical certification.
   union=np.logical_or(m,refmask).sum();iou=float(np.logical_and(m,refmask).sum()/max(union,1));common=m&refmask;actual=np.asarray(im,np.float32).mean(-1)/255;refgray=ref.mean(-1);mae=float(np.abs(actual-refgray)[common].mean()) if common.any() else 1.;edge=e.edges.cpu().numpy();L=np.linalg.norm(v[edge[:,0]]-v[edge[:,1]],axis=1);err=np.abs(L/e.length.cpu().numpy()-1);r['familia']=int(p[11]*2.999);r['auditoria_256']={'iou_silhueta':iou,'erro_tonal_na_intersecao':mae,'erro_aresta_medio':float(err.mean()),'erro_aresta_p95':float(np.quantile(err,.95))};# Audit internal grooves from actual triangle render at search resolution.
   gg=torch.as_tensor(np.asarray(im.resize((e.res,e.res),Image.Resampling.LANCZOS),np.float32).mean(-1)/255,device=dev)[None];mm=torch.as_tensor(np.asarray(Image.fromarray(m.astype(np.uint8)*255).resize((e.res,e.res),Image.Resampling.NEAREST))>0,device=dev)[None].float();gl,cl,dl=e.line_loss(gg,mm);r['auditoria_256'].update(erro_vincos=float(gl.item()),erro_miolo=float(cl.item()),erro_densidade_vincos=float(dl.item()));r['score_auditoria'] = float(.25*(1-iou)+.30*gl.item()+.15*cl.item()+.10*min(dl.item(),2)+.20*float(err.mean()));r['criticos_maiores_perdas']=sorted(r['criticos'],key=r['criticos'].get,reverse=True)[:3];rows.append(r)
   diff=np.zeros((size,size,3),np.uint8);diff[m&refmask]=[175,175,175];diff[m&~refmask]=[240,60,60];diff[refmask&~m]=[55,135,245];Image.fromarray(diff).save(models/(name+'_erro_silhueta.png'))
  sheet.save(folder/'comparativo.png');atomic_json(folder/'ranking.json',rows);atomic_json(folder/'ranking_auditoria.json',sorted(rows,key=lambda r:r['score_auditoria']))
  with (folder/'ranking.csv').open('w',newline='',encoding='utf-8-sig') as f:
   w=csv.writer(f);w.writerow(['rank','cycle','loss']+AGENTS+NAMES+['iou_silhueta_256','erro_tonal_256','erro_aresta_medio','erro_aresta_p95','erro_vincos','erro_miolo','erro_densidade_vincos'])
   for r in rows:w.writerow([r['rank'],r['cycle'],r['loss']]+list(r['criticos'].values())+list(r['parametros'].values())+list(r['auditoria_256'].values()))
  atomic_json(folder/'relatorio.json',dict(status=status,error=error,meta=target,ciclos_avaliados=done,avaliacoes_criticos=done*len(AGENTS),gpu=gpu,torch=torch.__version__,cuda=torch.version.cuda,lote=batch,segundos=elapsed+time.monotonic()-start,weights=dict(zip(AGENTS,map(float,W))),historico=history,origem_v51=100000000,limites='Render de pontos na busca; triangulos no relatorio. Nao simula dinamica XPBD, espessura real, atrito ou autocolisao exata. Uma vista nao determina a malha unica. Menor loss e melhor, nao percentual de semelhanca.'))
  shutil.copy2(ROOT/'LEIA-ME.txt',folder/'LEIA-ME.txt');(folder/'LEGENDA_ERROS.txt').write_text('Mapas de erro de silhueta: cinza=intersecao; vermelho=excesso gerado; azul=falta no gerado; preto=fundo. Ranking usa os 10 criticos da busca; auditoria 256 e independente, nao usada na selecao.\n',encoding='utf-8');name='ARTEZAO_V52_RELATORIO_FINAL.zip' if status=='concluido' else 'ARTEZAO_V52_RELATORIO_PARCIAL.zip';dest=out/name;tmp=dest.with_suffix('.tmp')
  with zipfile.ZipFile(tmp,'w',zipfile.ZIP_DEFLATED,compresslevel=5) as z:
   for path in sorted(folder.rglob('*')):
    if path.is_file():z.write(path,path.relative_to(folder))
  replace_durable(tmp,dest);print('Relatorio:',dest,flush=True)
 try:
  save()
  while done<target and not STOP:
   b=min(batch,target-done);p=rng.random((b,D),dtype=np.float32)
   if len(elite):
    # Specialized attacker populations: 10 critic leaders plus aggregate leaders.
    ids=[];scores=eloss@W
    leaders=[np.argsort(eloss[:,k]+.35*scores)[:min(6,len(elite))] for k in range(len(AGENTS))]
    for group in leaders:ids.extend(group)
    general=np.argsort(scores)[:min(24,len(elite))];ids.extend(general);n=int(b*.88)
    critics=rng.integers(0,len(AGENTS)+2,n);parents=np.empty(n,np.int64);focus=np.full((n,D),.24,np.float32)
    for k,group in enumerate(leaders):
     ix=np.flatnonzero(critics==k);parents[ix]=rng.choice(group,len(ix));focus[np.ix_(ix,GROUPS[k])]=1.
    ix=np.flatnonzero(critics>=len(AGENTS));parents[ix]=rng.choice(general,len(ix));focus[ix]=1.
    parent=elite[parents];sigma=rng.choice([.012,.035,.08,.18,.35],size=(n,1),p=[.18,.27,.25,.20,.10]);p[:n]=np.clip(parent+rng.normal(0,1,(n,D))*sigma*focus,0,1)
    # crossover between different critics (not identical re-evaluations)
    n2=n//6
    if n2:other=elite[rng.choice(ids,n2)];p[:n2]=np.where(rng.random((n2,D))<.33,other,p[:n2])
   if done<100000:
    nseed=min(b,max(1,b//4));p[-nseed:]=np.clip(seeds[rng.integers(0,len(seeds),nseed)]+rng.normal(0,.12,(nseed,D)),0,1)
    if done==0:
     ncopy=min(b//2,len(seeds));p[:ncopy]=seeds[:ncopy]
   try:
    with torch.inference_mode():score,l=e.evaluate(torch.as_tensor(p,device=dev));l=l.cpu().numpy()
   except torch.cuda.OutOfMemoryError:
    if batch<=1:raise
    rng.bit_generator.state=json.loads(committed_rng);batch=max(1,batch//2);save();torch.cuda.empty_cache();print('VRAM: lote reduzido',batch,flush=True);continue
   # No counters increment for failed work, warmups, or interrupted evaluation.
   newids=np.arange(done+1,done+b+1,dtype=np.int64);allp=np.concatenate([elite,p]);alll=np.concatenate([eloss,l]);alli=np.concatenate([eid,newids]);score=alll@W;keep=list(np.argsort(score)[:48]);
   for k in range(len(AGENTS)):keep.extend(np.argsort(alll[:,k]+.35*score)[:6])
   for family in range(3):
    fi=np.flatnonzero((allp[:,11]*2.999).astype(int)==family);keep.extend(fi[np.argsort(score[fi])[:16]])
   keep=np.unique(keep);elite,eloss,eid,done,committed_rng=allp[keep],alll[keep],alli[keep],done+b,json.dumps(rng.bit_generator.state)
   now=time.monotonic()
   if now-last_log>=10 or done==target:
    rate=done/max(elapsed+now-start,.001);best=float((eloss@W).min());print(f'{done:,}/{target:,} | {done/target:.6%} | loss {best:.5f} | {rate:.1f}/s | ETA {(target-done)/max(rate,1)/3600:.2f} h',flush=True);last_log=now
   if now-last_history>=60 or done==target:
    history.append([done,float((eloss@W).min()),elapsed+now-start]);last_history=now
   if now-last>=cfg['checkpoint_seconds'] or done-last_saved>=cfg.get('checkpoint_candidates',4096) or done==target or last_saved==0:
    save();last=time.monotonic();last_saved=done
   if done-last_report>=cfg['report_every'] and done<target:
    report('em_andamento');last_report=done
  report('concluido' if done==target else 'interrompido')
 except Exception as exc:
  traceback.print_exc();
  try:report('erro',str(exc))
  except Exception:traceback.print_exc()
  raise
if __name__=='__main__':main()
