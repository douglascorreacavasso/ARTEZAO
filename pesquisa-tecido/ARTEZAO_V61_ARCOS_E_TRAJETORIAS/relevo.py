"""V57: geometria cinemática experimental de pregas guiadas. Não é solver físico.
Todas as imagens são rasterizadas a partir dos triângulos exportados.
"""
import json, numpy as np
from pathlib import Path
from scipy.ndimage import gaussian_filter1d, gaussian_filter
from PIL import Image, ImageDraw
from numba import njit
from bancada import edges, audit, obj
from molde_video import reference_garment
from pinca_v56 import refine, render, compare
ROOT=Path(__file__).resolve().parent
CAM=[333.3333,305.9581,145.,142.]
def smooth(x):
 x=np.clip(x,0,1);return x*x*(3-2*x)
def envelope(mask):
 y,x=np.where(mask);x=(x-CAM[2])/CAM[0];y=(CAM[3]-y)/CAM[1];a=np.arctan2(y,x);r=np.hypot(x,y);b=((a+np.pi)*256/(2*np.pi)).astype(int)%256;z=np.zeros(256);np.maximum.at(z,b,r);g=z>0;i=np.arange(256);return gaussian_filter1d(np.interp(i,i[g],z[g],period=256),2,mode='wrap')
def lookup(z,a):return np.interp((a+np.pi)*256/(2*np.pi),np.arange(256),z,period=256)
def midmap(xy,p,t,e0,e1):
 x,y=xy.T;r=np.hypot(x,y);a=np.arctan2(y,x);rho=r/np.maximum(lookup(e0,a),.035);g=smooth(t)
 phase=p['n']*a+p['phase']+.24*np.sin(3*a);valley=np.exp(-(np.sin(phase/2)/p['valley'])**2);hump=1-valley
 h=smooth(np.clip((t-.06)/.94,0,1))*p['height']*np.sin(np.pi*np.clip(rho,0,1)*.73)**.9*hump
 ang=a+p['tilt']*t+g*p['twist']*np.maximum(0,1-rho)**1.15+g*p['lean']*hump*(1-np.exp(-rho*7))
 rr=(1-g)*r+g*rho*lookup(e1,ang)*(p['size']+.035*np.sin(3*a+1));rr*=1-g*p['squeeze']*valley*smooth(rho)
 return np.c_[rr*np.cos(ang),rr*np.sin(ang),h+g*.017*np.sin(np.pi*np.clip(rho,0,1))+.004]
def pose(v,p,t,e0,e1):
 if t<=0:return v.copy()
 xy=v[:,:2];q=midmap(xy,p,t,e0,e1);ep=.00008
 dx=midmap(xy+[ep,0],p,t,e0,e1)-midmap(xy-[ep,0],p,t,e0,e1);dy=midmap(xy+[0,ep],p,t,e0,e1)-midmap(xy-[0,ep],p,t,e0,e1);n=np.cross(dx,dy);n/=np.maximum(np.linalg.norm(n,axis=1,keepdims=True),1e-12)
 q+=(v[:,2]-.004)[:,None]*n*(1+t*.5);q[:,2]+=max(0,.003-q[:,2].min());return np.ascontiguousarray(q)
def fit(v,f,ref,mask,e0,e1,variant):
 rng=np.random.default_rng(57+variant);best=None;rows=[];e,_=edges(f);L=np.linalg.norm(v[e[:,0]]-v[e[:,1]],axis=1)
 for i in range(80):
  p=dict(n=int(rng.choice([6,7,8])),phase=float(rng.uniform(-np.pi,np.pi)),twist=float(rng.uniform(-2.8,2.8)),tilt=float(rng.uniform(-1.5,1.5)),valley=float(rng.uniform(.25,.58)),height=float(rng.uniform(.034,.095)),lean=float(rng.uniform(-.42,.42)),size=float(rng.uniform(.91,1.13)),squeeze=float(rng.uniform(.02,.14)))
  if variant==3:p['height']*=1.25;p['valley']*=.84;p['lean']*=1.18
  if i>=40 and i%3!=0:
   old=best[1];p={k:(old[k] if k=='n' else float(old[k]+rng.normal(0,{'phase':.3,'twist':.35,'tilt':.2,'valley':.05,'height':.009,'lean':.07,'size':.025,'squeeze':.025}[k]))) for k in old};p['height']=max(.018,p['height']);p['valley']=max(.18,p['valley']);p['size']=max(.8,p['size']);p['squeeze']=float(np.clip(p['squeeze'],0,.25))
  q=pose(v,p,1,e0,e1);assert np.isfinite(q).all();im,m=render(q,f,CAM);iou,fold=compare(im,m,ref,mask);err=float(np.mean(abs(np.linalg.norm(q[e[:,0]]-q[e[:,1]],axis=1)/L-1)));score=.55*iou+.45*fold-.12*err;rows.append(dict(attempt=i,iou=iou,fold=fold,edge_mean=err,score=score,params=p))
  if best is None or score>best[0]:best=(score,p)
 return best[1],rows
@njit(cache=True)
def raster(v,f,n,sx,sy,cx,cy,W,H,wire):
 depth=np.full((H,W),-1e9);im=np.zeros((H,W,3),np.uint8);im[:,:,0]=249;im[:,:,1]=213;im[:,:,2]=51
 for a,b,c in f:
  x0=v[a,0]*sx+cx;y0=-v[a,1]*sy+cy;x1=v[b,0]*sx+cx;y1=-v[b,1]*sy+cy;x2=v[c,0]*sx+cx;y2=-v[c,1]*sy+cy;det=(y1-y2)*(x0-x2)+(x2-x1)*(y0-y2)
  if abs(det)<1e-8:continue
  for y in range(max(0,int(np.floor(min(y0,y1,y2)))),min(H,int(np.ceil(max(y0,y1,y2)))+1)):
   for x in range(max(0,int(np.floor(min(x0,x1,x2)))),min(W,int(np.ceil(max(x0,x1,x2)))+1)):
    u=((y1-y2)*(x+.5-x2)+(x2-x1)*(y+.5-y2))/det;w=((y2-y0)*(x+.5-x2)+(x0-x2)*(y+.5-y2))/det;k=1-u-w
    if min(u,w,k)<-1e-6:continue
    z=u*v[a,2]+w*v[b,2]+k*v[c,2]
    if z>depth[y,x]:
     depth[y,x]=z;nx=u*n[a,0]+w*n[b,0]+k*n[c,0];ny=u*n[a,1]+w*n[b,1]+k*n[c,1];nz=u*n[a,2]+w*n[b,2]+k*n[c,2];s=abs((-.38*nx+.42*ny+.824*nz)/max(np.sqrt(nx*nx+ny*ny+nz*nz),1e-9));gray=int(min(255,100+155*s));im[y,x,:]=gray
     if wire:
      d0=abs(u*det)/max(np.hypot(x1-x2,y1-y2),1e-9);d1=abs(w*det)/max(np.hypot(x0-x2,y0-y2),1e-9);d2=abs(k*det)/max(np.hypot(x0-x1,y0-y1),1e-9)
      if min(d0,d1,d2)<.6:im[y,x,0]=38;im[y,x,1]=83;im[y,x,2]=114
 return im,depth
def proof(v,f,wire=False,oblique=False):
 v=v.copy()
 if oblique:
  a=.62;c=np.cos(a);s=np.sin(a);y=v[:,1].copy();z=v[:,2].copy();v[:,1]=y*c+z*s;v[:,2]=-y*s+z*c
 n=np.zeros_like(v);tr=v[f];q=np.cross(tr[:,1]-tr[:,0],tr[:,2]-tr[:,0]);
 for j in range(3):np.add.at(n,f[:,j],q)
 n/=np.maximum(1e-12,np.linalg.norm(n,axis=1,keepdims=True));im,depth=raster(v,f,n,1500.,1500.,432.,417.,864,834,wire)
 if not wire:
  m=depth>-1e8;z=np.where(m,depth,0);avg=gaussian_filter(z,7)/np.maximum(gaussian_filter(m.astype(float),7),1e-9);shadow=np.clip((avg-z)*8,0,.34);im[m]=(im[m]*(1-shadow[m,None])).astype(np.uint8)
 return Image.fromarray(im)
def main():
 out=ROOT/'resultados';out.mkdir(exist_ok=True);d=np.load(ROOT/'data/video/espiral.npz');refs=d['rgb'];masks=d['mask'];e0=envelope(masks[0]);e1=envelope(masks[-1]);v,f,uv,layer,fl=reference_garment();v=np.asarray(v,dtype=np.float64);f=np.asarray(f,dtype=np.int32);V,F,UV,LAY,FL=refine(v,f,uv,layer,fl);V=np.ascontiguousarray(V,dtype=np.float64);F=np.ascontiguousarray(F,dtype=np.int32);e,_=edges(F)
 areas=masks.sum((1,2));ts=np.maximum.accumulate(np.clip((areas[0]-areas)/(areas[0]-areas[-1]),0,1));ts[-1]=1
 allres={};np.savez_compressed(out/'topologia.npz',rest=V,faces=F,uv=UV,layer=LAY,face_layer=FL)
 for k in [2,3]:
  p,rows=fit(v,f,refs[-1],masks[-1],e0,e1,k);print('FIT',k,p,flush=True);(out/f'V{k}_busca.json').write_text(json.dumps(rows,indent=2));poses=[];records=[];folder=out/f'V{k}';folder.mkdir(exist_ok=True)
  for i,t in enumerate(ts):
   q=pose(V,p,float(t),e0,e1);assert np.isfinite(q).all();im,m=render(q,F,CAM);a,b=compare(im,m,refs[i],masks[i]);records.append(dict(frame=i,t=float(t),iou=a,fold=b,**audit(q,F,V,e)));poses.append(q.astype(np.float32));Image.fromarray(im).save(folder/f'{i:03}.png')
  np.savez_compressed(out/f'V{k}_trajetoria.npz',positions=np.array(poses),times=d['time_s'],progress=ts,faces=F,uv=UV,layer=LAY);obj(out/f'V{k}_final.obj',q,F,UV,FL);obj(out/f'V{k}_aberta.obj',V,F,UV,FL)
  for name,w,o in [('solido',False,False),('arame',True,False),('obliqua',False,True),('arame_obliqua',True,True)]:proof(q,F,w,o).save(out/f'V{k}_{name}.png')
  allres[f'V{k}']=dict(params=p,records=records,final=records[-1],first_failed=next((r['frame'] for r in records if r['iou']<.95 or r['edge_mean']>.01),None))
 (out/'metricas.json').write_text(json.dumps(dict(vertices=len(V),triangulos=len(F),variants=allres,limites='Trajetoria guiada por coordenadas polares e relevo, sem solver fisico/contato. Envoltoria e progresso extraidos do video; nao validacao independente. Nenhum quadro declarado aprovado fisicamente.'),indent=2))
 W,H=288,278;board=Image.new('RGB',(W*5,(H+27)*3+40),'#202833');dr=ImageDraw.Draw(board);dr.text((10,12),'V57 | TRIANGULOS REAIS | PROTOTIPOS NAO APROVADOS',fill='white')
 for col,i in enumerate([0,10,20,30,42]):
  for row,img,label in [(0,Image.fromarray(refs[i]),'Jogo'),(1,Image.open(out/f'V2/{i:03}.png'),'V2 pressao'),(2,Image.open(out/f'V3/{i:03}.png'),'V3 relevo')]:
   x=col*W;y=40+row*(H+27);board.paste(img,(x,y));dr.text((x+6,y+H+6),f'{label} | quadro {i:02}',fill='white')
 board.save(ROOT/'comparativo.png')
 board=Image.new('RGB',(864*2,834*2+80),'#202833');dr=ImageDraw.Draw(board)
 for row,k in enumerate([2,3]):
  for col,name in enumerate(['solido','arame']):
   x=col*864;y=row*(834+40);dr.text((x+10,y+12),f'V{k} | {name} | MESMOS VERTICES E FACES',fill='white');board.paste(Image.open(out/f'V{k}_{name}.png'),(x,y+40))
 board.save(ROOT/'prova_malha.png');print(json.dumps({k:v['final'] for k,v in allres.items()},indent=2),flush=True)
if __name__=='__main__':main()
