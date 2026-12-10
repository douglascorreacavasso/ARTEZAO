"""Experimental CPU position-based solver, with finite-radius particle contact, not CCD."""
import argparse,json,hashlib,os,zipfile
from pathlib import Path
import numpy as np
from numba import njit
from scipy import ndimage as ndi
from PIL import Image,ImageDraw
from bancada import garment,edges,audit,obj,atomic_npz
ROOT=Path(__file__).resolve().parent

def refine(v,f,uv,layer,fl):
 e,_=edges(f); m={tuple(x):i+len(v) for i,x in enumerate(e)};mid=np.array([[m[tuple(sorted((a,b)))],m[tuple(sorted((b,c)))],m[tuple(sorted((c,a)))]] for a,b,c in f]);a,b,c=f.T;d,g,h=mid.T
 ff=np.stack([np.c_[a,d,h],np.c_[d,b,g],np.c_[h,g,c],np.c_[d,g,h]],1).reshape(-1,3)
 return np.r_[v,v[e].mean(1)],ff,np.r_[uv,uv[e].mean(1)],np.r_[layer,np.where(layer[e[:,0]]==layer[e[:,1]],layer[e[:,0]],2)],np.repeat(fl,4)
def bending(f):
 e=np.sort(np.r_[f[:,[0,1]],f[:,[1,2]],f[:,[2,0]]],axis=1);o=np.r_[f[:,2],f[:,0],f[:,1]];ix=np.lexsort((e[:,1],e[:,0]));e=e[ix];o=o[ix];s=np.all(e[1:]==e[:-1],axis=1);return np.c_[o[:-1][s],o[1:][s]]
@njit(cache=True)
def relax(p,e,L,w,k):
 for i in range(len(e)):
  a,b=e[i];x=p[b,0]-p[a,0];y=p[b,1]-p[a,1];z=p[b,2]-p[a,2];d=np.sqrt(x*x+y*y+z*z);s=w[a]+w[b]
  if d>1e-9 and s>0:
   q=(d-L[i])/d*k/s
   for t in range(3):
    dd=(p[b,t]-p[a,t])*q;p[a,t]+=w[a]*dd;p[b,t]-=w[b]*dd
@njit(cache=True)
def wall(p,w,v,a,r):
 c,s=np.cos(a),np.sin(a)
 for i in range(len(p)):
  if w[i]==0:p[i,0]=v[i,0]*c-v[i,1]*s;p[i,1]=v[i,0]*s+v[i,1]*c;p[i,2]=v[i,2];continue
  d=np.sqrt(p[i,0]**2+p[i,1]**2)
  if d>r:p[i,0]*=r/d;p[i,1]*=r/d
  p[i,2]=max(.003,p[i,2])
@njit(cache=True)
def contact(p,v,w,dist):
 N=len(p);size=65537;head=np.full(size,-1,np.int32);nxt=np.full(N,-1,np.int32);cell=np.floor(p/dist).astype(np.int32)
 for i in range(N):
  x,y,z=cell[i];h=((x*73856093)^(y*19349663)^(z*83492791))%size;nxt[i]=head[h];head[h]=i
 for i in range(N):
  x,y,z=cell[i]
  for a in range(-1,2):
   for b in range(-1,2):
    for c in range(-1,2):
     h=(((x+a)*73856093)^((y+b)*19349663)^((z+c)*83492791))%size;j=head[h]
     while j!=-1:
      if j>i and cell[j,0]==x+a and cell[j,1]==y+b and cell[j,2]==z+c and w[i]+w[j]>0:
       rd=0.;dd=0.
       for t in range(3):rd+=(v[j,t]-v[i,t])**2;dd+=(p[j,t]-p[i,t])**2
       if rd>dist**2*2.25 and 1e-16<dd<dist**2:
        d=np.sqrt(dd);k=(dist-d)/d/(w[i]+w[j])
        for t in range(3):q=(p[j,t]-p[i,t])*k;p[i,t]-=w[i]*q;p[j,t]+=w[j]*q
      j=nxt[j]
@njit(cache=True)
def raster(p,f,n,sx,sy,cx,cy,W,H):
 depth=np.full((H,W),-1e9); im=np.zeros((H,W,3),np.uint8);im[:,:,0]=255;im[:,:,1]=209;im[:,:,2]=14;m=np.zeros((H,W),np.uint8)
 for a,b,c in f:
  x0=p[a,0]*sx+cx;y0=-p[a,1]*sy+cy;x1=p[b,0]*sx+cx;y1=-p[b,1]*sy+cy;x2=p[c,0]*sx+cx;y2=-p[c,1]*sy+cy;det=(y1-y2)*(x0-x2)+(x2-x1)*(y0-y2)
  if abs(det)<1e-8:continue
  for y in range(max(0,int(np.floor(min(y0,y1,y2)))),min(H,int(np.ceil(max(y0,y1,y2)))+1)):
   for x in range(max(0,int(np.floor(min(x0,x1,x2)))),min(W,int(np.ceil(max(x0,x1,x2)))+1)):
    u=((y1-y2)*(x+.5-x2)+(x2-x1)*(y+.5-y2))/det;v=((y2-y0)*(x+.5-x2)+(x0-x2)*(y+.5-y2))/det;w=1-u-v
    if min(u,v,w)<-1e-6:continue
    z=u*p[a,2]+v*p[b,2]+w*p[c,2]
    if z>depth[y,x]:
     depth[y,x]=z;m[y,x]=1;nx=u*n[a,0]+v*n[b,0]+w*n[c,0];ny=u*n[a,1]+v*n[b,1]+w*n[c,1];nz=u*n[a,2]+v*n[b,2]+w*n[c,2];s=abs((.25*nx-.35*ny+.9028*nz)/max(np.sqrt(nx*nx+ny*ny+nz*nz),1e-9));gray=int(min(255,125+130*s));im[y,x,:]=gray
 return im,m

def render(p,f,cam,scale=1):
 n=np.zeros_like(p);tr=p[f];q=np.cross(tr[:,1]-tr[:,0],tr[:,2]-tr[:,0]);
 for j in range(3):np.add.at(n,f[:,j],q)
 n/=np.maximum(1e-10,np.linalg.norm(n,axis=1,keepdims=True));return raster(p,f,n,*(np.array(cam)*scale),288*scale,278*scale)
def feature(im,m):
 m=m.astype(bool);g=im.astype(float).mean(2)/255;inside=ndi.distance_transform_edt(m)>3;idx=ndi.distance_transform_edt(~m,return_distances=False,return_indices=True);g=ndi.gaussian_filter(g[tuple(idx)],1);dy,dx=np.gradient(g);return (np.hypot(dx,dy)>.025)&inside
def compare(im,m,ref,rm):
 m=m.astype(bool);iou=float((m&rm).sum()/max(1,(m|rm).sum()));a=feature(im,m);b=feature(ref,rm)
 if a.any() and b.any():p=np.mean(ndi.distance_transform_edt(~b)[a]<=3);r=np.mean(ndi.distance_transform_edt(~a)[b]<=3);fold=float(2*p*r/max(p+r,1e-9))
 else:fold=float(not a.any() and not b.any())
 return iou,fold

def main():
 ap=argparse.ArgumentParser();ap.add_argument('--refine',action='store_true');ap.add_argument('--video-mold',action='store_true');ap.add_argument('--explore',action='store_true');ap.add_argument('--frames',type=int,default=43);ap.add_argument('--attempts',type=int,default=6);ap.add_argument('--out',type=Path,default=ROOT/'V56_progresso');args=ap.parse_args();out=args.out;out.mkdir(exist_ok=True,parents=True)
 v,f,uv,layer,fl,*_=garment();
 if args.video_mold:
  from molde_video import reference_garment
  v,f,uv,layer,fl=reference_garment()
 if args.refine:v,f,uv,layer,fl=refine(v,f,uv,layer,fl)
 v=np.ascontiguousarray(v,dtype=np.float64);f=np.ascontiguousarray(f,dtype=np.int32);e,_=edges(f);be=bending(f);L=np.linalg.norm(v[e[:,0]]-v[e[:,1]],axis=1);BL=np.linalg.norm(v[be[:,0]]-v[be[:,1]],axis=1)
 d=np.load(ROOT/'data/video/espiral.npz');refs=d['rgb'];masks=d['mask'];y,x=np.where(masks[0]);cam=[(x.max()-x.min()+1)/np.ptp(v[:,0]),(y.max()-y.min()+1)/np.ptp(v[:,1]),(x.max()+x.min()+1)/2,(y.max()+y.min()+1)/2];
 if args.video_mold:cam=[333.3333,305.9581,145.,142.]
 w=np.ones(len(v));w[np.linalg.norm(v[:,:2],axis=1)<.052]=0
 radii=[]
 for m in masks:
  y,x=np.where(m);radii.append(float(np.quantile(np.hypot((x-cam[2])/cam[0],(y-cam[3])/cam[1]),.997))+.008)
 rad0=max(np.linalg.norm(v[:,:2],axis=1))+.002;radii=np.maximum.accumulate(np.array(radii)[::-1])[::-1];radii=rad0*radii/radii[0]
 p=v.copy();vel=np.zeros_like(p);angle=0.;rad=rad0;records=[];start=0;sig=hashlib.sha256(v.tobytes()+f.tobytes()+str(("v56b",args.refine,args.explore,args.attempts,args.video_mold)).encode()).hexdigest()
 for cp in sorted(out.glob('frame_*.npz'),reverse=True):
  try:
   with np.load(cp,allow_pickle=False) as ck:
    if str(ck['sig'])!=sig:continue
    p=ck['pos'];vel=ck['vel'];angle=float(ck['angle']);rad=float(ck['rad']);start=int(ck['index']);records=json.loads(str(ck['records']));break
  except Exception:continue
 if not records:
  im,m=render(p,f,cam);a,b=compare(im,m,refs[0],masks[0]);records=[dict(frame=0,iou=a,fold=b,accepted=bool(a>=.95),edge_mean=0.,note="baseline: silhouette gate; fold score reported separately")];Image.fromarray(im).save(out/'frame_000.png');atomic_npz(out/'frame_000.npz',pos=p,vel=vel,angle=angle,rad=rad,index=0,records=json.dumps(records),sig=sig)
 if not args.explore and not records[0]['accepted']:print('Quadro 0 reprovado: calibracao/molde. Nenhum avanco autorizado.');args.frames=1
 for i in range(start+1,min(args.frames,len(refs))):
  best=None;trials=[];goal=float(radii[i]);da=.18 if i<12 else .27 if i<30 else .05
  for j in range(args.attempts):
   static=float((masks[i]&masks[i-1]).sum()/max(1,(masks[i]|masks[i-1]).sum()))>.985
   hold=bool(j==0 and static)
   q=p.copy();u=vel.copy();ang=angle+da*[.55,1.,1.5][j%3];rr=min(rad,max(goal,rad-.025)*[1.,.98][(j//3)%2]);bend=[.35,.65,.85][j%3]
   if hold:ang=angle;rr=rad
   for step in range(0 if hold else 5):
    old=q.copy();q+=u*.72;q[:,2]-=.00035;a=angle+(ang-angle)*(step+1)/5;r=rad+(rr-rad)*(step+1)/5
    wall(q,w,v,a,r)
    for _ in range(9):relax(q,e,L,w,.92);relax(q,be,BL,w,bend);wall(q,w,v,a,r)
    contact(q,v,w,.004 if not (args.refine or args.video_mold) else .003);wall(q,w,v,a,r);u=(q-old)*.55
   im,m=render(q,f,cam);iou,fold=compare(im,m,refs[i],masks[i]);err=float(np.mean(np.abs(np.linalg.norm(q[e[:,0]]-q[e[:,1]],axis=1)/L-1)));score=.7*iou+.3*fold-2*err;flat=bool(feature(refs[i],masks[i]).sum()/max(1,masks[i].sum())<.015);ok=bool(iou>=.95 and (fold>=.85 or (flat and feature(im,m).sum()/max(1,m.sum())<.015)) and err<=.01);rec=dict(frame=i,attempt=j,iou=iou,fold=fold,edge_mean=err,score=score,accepted=ok,flat_reference=flat,hold=hold,angle=ang,radius=rr,bend=bend);trials.append(rec)
   if best is None or (ok,score)>(best[0]['accepted'],best[0]['score']):best=(rec,q,u,im)
   if ok:break
  with (out/'tentativas.jsonl').open('a',encoding='utf8') as g:
   for row in trials:g.write(json.dumps(row)+'\n')
  rec,q,u,im=best;Image.fromarray(im).save(out/f'candidato_{i:03}.png');_,cm=render(q,f,cam);cm=cm.astype(bool);rm=masks[i];overlay=np.zeros((*rm.shape,3),np.uint8);overlay[cm&rm]=[180,180,180];overlay[rm&~cm]=[230,50,55];overlay[cm&~rm]=[40,115,230];Image.fromarray(overlay).save(out/f'erro_{i:03}.png');print(i,rec,flush=True)
  if not rec['accepted'] and not args.explore:break
  p,vel,angle,rad=q,u,rec['angle'],rec['radius'];records.append(rec);atomic_npz(out/f'frame_{i:03}.npz',pos=p,vel=vel,angle=angle,rad=rad,index=i,records=json.dumps(records),sig=sig)
 obj(out/'ultima_malha.obj',p,f,uv,fl);im,_=render(p,f,cam,3);Image.fromarray(im).save(out/'ultima_malha.png');(out/'relatorio.json').write_text(json.dumps(dict(mode='exploratorio' if args.explore else 'estrito',vertices=len(v),faces=len(f),camera=cam,records=records,metrics=audit(p,f,v,e),limitations='PBD CPU; contato entre particulas, nao CCD; nao comprova ausencia de intersecoes. camera ortografica aproximada.'),indent=2));dest=out.parent/('ARTEZAO_V56_RELATORIO_'+out.name+'.zip');tmp=dest.with_suffix('.tmp')
 with zipfile.ZipFile(tmp,'w',zipfile.ZIP_DEFLATED) as z:
  for pth in out.glob('*'):
   if pth.is_file():z.write(pth,pth.name)
 os.replace(tmp,dest)
if __name__=='__main__':main()
