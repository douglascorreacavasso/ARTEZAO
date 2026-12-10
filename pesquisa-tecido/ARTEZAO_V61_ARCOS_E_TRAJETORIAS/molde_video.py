"""Experimental shirt pattern reconstructed from the observed silhouette, not original game mesh."""
import numpy as np
from scipy.spatial import Delaunay
from scipy import ndimage as ndi
from bancada import edges
from pathlib import Path
ROOT=Path(__file__).resolve().parent

def reference_garment():
 d=np.load(ROOT/'data/video/espiral.npz');mask=d['mask'][0];H,W=mask.shape
 # boundary pixels and staggered interior samples; independent front/back panels
 boundary=mask & ~ndi.binary_erosion(mask); yy,xx=np.where(boundary);b=np.c_[xx+.5,yy+.5]; b=b[(np.arange(len(b))%2)==0]
 yy,xx=np.indices(mask.shape);inside=ndi.distance_transform_edt(mask)>2;keep=inside&(yy%3==0)&((xx+(yy//3)%2)%3==0);y,x=np.where(keep);p=np.unique(np.r_[b,np.c_[x+.5,y+.5]],axis=0)
 f=Delaunay(p).simplices; tri=p[f]; samples=np.concatenate([tri.mean(1)[:,None,:],(tri+np.roll(tri,1,axis=1))/2],axis=1); ij=np.floor(samples).astype(int);valid=mask[ij[:,:,1],ij[:,:,0]].all(1);f=f[valid];used=np.unique(f); remap=np.full(len(p),-1);remap[used]=np.arange(len(used));p=p[used];f=remap[f];
 # pixel coordinates mapped onto a near-flat garment; fixed camera from source silhouette
 x,y=p.T;v2=np.c_[(x-145)/333.3333,(142-y)/305.9581];tr=v2[f]; cross=(tr[:,1,0]-tr[:,0,0])*(tr[:,2,1]-tr[:,0,1])-(tr[:,1,1]-tr[:,0,1])*(tr[:,2,0]-tr[:,0,0]);f[cross<0]=f[cross<0][:,::-1];n=len(p)
 e,c=edges(f);bd=e[c==1];px,py=p[bd].mean(1).T
 # approximate seam/opening classification; cuff and neckline boundaries require future manual inspection
 opening=(py>230)|((px>119)&(px<169)&(py<58))|((px<69)&(py>88)&(py<126))|((px>218)&(py>88)&(py<126))
 keys=set(map(tuple,bd[~opening]));direct=np.array([q for q in np.r_[f[:,[0,1]],f[:,[1,2]],f[:,[2,0]]] if tuple(sorted(q)) in keys]);a,b=direct.T
 top=np.c_[v2,np.full(n,.012)];bot=np.c_[v2,np.full(n,.004)];strips=np.r_[np.c_[b,a,a+n],np.c_[b,a+n,b+n]];ff=np.r_[f,f[:,::-1]+n,strips];uv=np.c_[x/W,1-y/H];fl=np.r_[np.zeros(len(f)),np.ones(len(f)),np.full(len(strips),2)].astype(np.int8)
 return np.r_[top,bot],ff.astype(np.int32),np.r_[uv,uv],np.r_[np.zeros(n),np.ones(n)].astype(np.int8),fl
