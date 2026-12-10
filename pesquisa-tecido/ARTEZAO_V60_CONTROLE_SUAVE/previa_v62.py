"""Piloto regional V62. Execute: python previa_v62.py CAMINHO_ARTEZAO_V61. Sem solver de colisao."""
from pathlib import Path
import sys,json,hashlib
import numpy as np, scipy.sparse as sp
from scipy.optimize import minimize
from PIL import Image,ImageDraw,ImageFont
R=Path(sys.argv[1]); O=Path(__file__).resolve().parent; sys.path.insert(0,str(R/'pesquisa-tecido/ARTEZAO_V61_ARCOS_E_TRAJETORIAS'))
import v61 as old, v58 as m
from pinca_v56 import render,compare
from relevo import lookup,proof
from bancada import edges,obj
M=R/'web/malhas-v61'; meta=json.loads((M/'manifest.json').read_text()); f=np.fromfile(M/'faces.bin',dtype='<u4').reshape(-1,3).astype(np.int32); uv=np.fromfile(M/'uv.bin',dtype='<f4').reshape(-1,2); assert np.array_equal(f,m.SF)
def decode(name):
 b=(M/meta['models'][name]['file']).read_bytes(); assert hashlib.sha256(b).hexdigest()==meta['models'][name]['sha256']; q=np.frombuffer(b,dtype='<i2').reshape(20,-1,3)*meta['quantum']; return np.ascontiguousarray(q[:,:,[0,2,1]]*[1,-1,1])
base=decode('v61-v05'); control=decode('v60-v05')
n=16; B,g=old.basis(old.xy,n); Bd,_=old.basis(m.V[:,:2],n); eps=.00015
DX=(old.basis(m.V[:,:2]+[eps,0],n)[0]-old.basis(m.V[:,:2]-[eps,0],n)[0])/(2*eps); DY=(old.basis(m.V[:,:2]+[0,eps],n)[0]-old.basis(m.V[:,:2]-[0,eps],n)[0])/(2*eps)
ids=np.arange(0,old.N,3); X=DX[ids]; Y=DY[ids]; Bs=B[ids]; N=len(ids)
xx,yy=np.meshgrid(g,g,indexing='ij'); C0=np.c_[xx.ravel(),yy.ravel(),np.full(n*n,.020)]; C=C0.copy(); ii=np.arange(n*n).reshape(n,n); hids=np.r_[np.stack([ii[:-2,:],ii[1:-1,:],ii[2:,:]],-1).reshape(-1,3),np.stack([ii[:,:-2],ii[:,1:-1],ii[:,2:]],-1).reshape(-1,3)]; H=sp.csr_matrix((np.tile([1,-2,1],len(hids)),(np.repeat(np.arange(len(hids)),3),hids.ravel())),shape=(len(hids),n*n)); HC=H@C0
x,y=old.xy.T; r=np.hypot(x,y); a=np.arctan2(y,x); rho=np.clip(r/np.maximum(lookup(m.env[0],a),.025),0,1.05)
def guide(i):
 g0=float(m.prog[i]); s=old.sm(g0); t=old.sm((g0-.10)/.90); grip=np.exp(-(r/.09)**2); theta=a+m.angles[i]+1.30*t*grip+.65*t*(1-rho); phase=8*(a+.42*t*rho+.10); ridge=1-np.exp(-(np.sin(phase/2)/.46)**2); rr=(1-s)*r+s*rho*lookup(m.env[i],theta); z=.020+t*.155*np.sin(np.pi*np.clip(rho,0,1)*.81)*ridge; q=np.c_[rr*np.cos(theta),rr*np.sin(theta),z]
 if i in old.A:
  pix=np.c_[x*m.CAM[0],-y*m.CAM[1],np.ones(len(x))]@old.A[i]; aff=np.c_[pix[:,0]/m.CAM[0],-pix[:,1]/m.CAM[1]]; blend=old.sm((g0-.15)/.38); q[:,:2]=aff*(1-blend)+q[:,:2]*blend
 return q
# Same thickness as V61-V05. Regional field, not particle-level free motion.
def mesh(c):
 mid=Bd@c; norm=np.cross(DX@c,DY@c); norm/=np.maximum(np.linalg.norm(norm,axis=1,keepdims=True),1e-12); q=mid+(m.V[:,2]-.017)[:,None]*norm; sv=m.shell(q,.012); sv[:,2]+=max(0,.001-sv[:,2].min()); return sv
E,_=edges(f); refL=np.linalg.norm(base[0,E[:,0]]-base[0,E[:,1]],axis=1)
def metrics(q,im,mask,i):
 le=np.linalg.norm(q[E[:,0]]-q[E[:,1]],axis=1); e=np.abs(le/np.maximum(refL,1e-10)-1); io,fo=compare(im,mask,m.refs[i],m.masks[i]); return dict(iou=io,fold=fo,edge_mean=float(e.mean()),edge_p95=float(np.quantile(e,.95)))
poses=[]; imgs={k:[] for k in ['JOGO','V60-V05','V61-V05','V62-PILOTO']}; rows=[]
for j,i in enumerate(m.IDX):
 target=guide(i)[ids]; last=C.copy()
 if j:
  def fun(z):
   c=z.reshape(-1,3); u=X@c; v=Y@c; p=Bs@c-target; h=H@c-HC; dt=c-last; s1=(u*u).sum(1)-1; s2=(v*v).sum(1)-1; sh=(u*v).sum(1); w=2.8; bend=.028; wt=.018
   val=np.mean((p*p).sum(1))/.15**2+w*np.mean(s1*s1+s2*s2+2*sh*sh)+bend*np.mean((h*h).sum(1))/.06**2+wt*np.mean((dt*dt).sum(1))/.15**2
   gr=2*(Bs.T@p)/(N*.15**2)+4*w/N*(X.T@(s1[:,None]*u+sh[:,None]*v)+Y.T@(s2[:,None]*v+sh[:,None]*u))+2*bend*(H.T@h)/(H.shape[0]*.06**2)+2*wt*dt/(len(c)*.15**2); return val,gr.ravel()
  fit=sp.linalg.spsolve((Bs.T@Bs+.05*(H.T@H)+.003*sp.eye(n*n)).tocsc(),Bs.T@target+.003*last); seed=.8*last+.2*fit; C=minimize(fun,seed.ravel(),jac=True,method='L-BFGS-B',options={'maxiter':80,'ftol':1e-9,'maxcor':8}).x.reshape(-1,3)
 q=mesh(C); poses.append(q.astype(np.float32)); imgs['JOGO'].append(Image.fromarray(m.refs[i])); row={'step':j+1,'frame':int(i)+150}
 for name,geom in [('V60-V05',control[j]),('V61-V05',base[j]),('V62-PILOTO',q)]:
  im,mask=render(geom,f,m.CAM); imgs[name].append(Image.fromarray(im)); row[name]=metrics(geom,im,mask,i)
 rows.append(row); print(j+1,row['V62-PILOTO'],flush=True)
np.savez_compressed(O/'malhas_v62_piloto.npz',positions=np.array(poses),faces=f,uv=uv,reference_frames=m.IDX); (O/'metricas.json').write_text(json.dumps(rows,indent=2))
font=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',20); bold=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',24)
def sheet(stages,path):
 tw,th=288,278; left=165; top=65; rh=th+14; im=Image.new('RGB',(left+tw*len(stages),top+rh*len(imgs)+10),'#202833'); d=ImageDraw.Draw(im);d.text((12,10),'ARTESÃO | comparação de malhas reais — piloto sem aprovação',font=bold,fill='white')
 for k,j in enumerate(stages):d.text((left+k*tw+12,38),f'Etapa {j+1:02}',font=font,fill='white')
 for z,(name,pics) in enumerate(imgs.items()):
  yy=top+z*rh;d.text((10,yy+15),name,font=font,fill='white')
  for k,j in enumerate(stages):im.paste(pics[j],(left+k*tw,yy))
 im.save(path)
for k in range(4):sheet(list(range(k*5,k*5+5)),O/f'comparativo_{k+1:02}.png')
sheet([0,2,6,12,19],O/'resumo.png')
im=Image.new('RGB',(864*3,875),'#202833'); d=ImageDraw.Draw(im)
for k,(name,q) in enumerate([('V60-V05',control[-1]),('V61-V05',base[-1]),('V62-PILOTO',poses[-1])]):
 im.paste(proof(q,f,False,True),(k*864,35));d.text((k*864+12,5),name,font=bold,fill='white')
im.save(O/'obliqua_final.png'); obj(O/'v62_piloto_final.obj',poses[-1],f,uv,m.SL)