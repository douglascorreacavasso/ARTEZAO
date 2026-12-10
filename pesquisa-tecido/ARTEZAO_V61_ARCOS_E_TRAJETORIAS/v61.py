"""Kinematic cubic spline control cage. No particle-level free motion. Not a physical contact solver."""
import numpy as np, scipy.sparse as sp, csv,json,sys
from pathlib import Path
from scipy.interpolate import BSpline
from scipy.optimize import minimize
from PIL import Image,ImageDraw
import v58 as m
from bancada import edges,audit,obj
from pinca_v56 import render,compare,feature
from relevo import proof,lookup
from arcguide import arc_guide
R=Path(__file__).resolve().parent;O=R/'resultados61';O.mkdir(exist_ok=True)
N=len(m.v)//2;xy=m.v[:N,:2];F=m.f[m.fl==0];E,_=edges(F);L=np.linalg.norm(xy[E[:,0]]-xy[E[:,1]],axis=1)
base=np.load(R/'data/v58_v05.npz')['positions'];A={int(r['frame'])-150:np.array(json.loads(r['matrix'])) for r in csv.DictReader((R/'data/diagnostico_2d.csv').open())}
def basis(p,n):
 k=3;t=np.r_[np.zeros(k),np.linspace(0,1,n-k+1),np.ones(k)];g=np.array([t[i+1:i+4].mean()*.68-.34 for i in range(n)]);a,b=[BSpline.design_matrix(np.clip((p[:,j]+.34)/.68,0,1),t,k).tocsr() for j in range(2)];ii=(a.indices.reshape(-1,4,1)*n+b.indices.reshape(-1,1,4)).reshape(-1,16);vv=(a.data.reshape(-1,4,1)*b.data.reshape(-1,1,4)).reshape(-1,16);return sp.csr_matrix((vv.ravel(),ii.ravel(),np.arange(0,16*len(p)+1,16)),shape=(len(p),n*n)),g
x,y=xy.T;r=np.hypot(x,y);a=np.arctan2(y,x);rho=np.clip(r/np.maximum(lookup(m.env[0],a),.025),0,1.1)
def sm(t):t=np.clip(t,0,1);return t*t*(3-2*t)
def original_guide(i,folds,height,phase,twist):
 g=m.prog[i];t=sm((g-.23)/.77);phi=folds*(a+phase+.38*t*rho);mount=(.5+.5*np.cos(phi))**.72;aa=a+m.angles[i]+t*twist*(1-np.minimum(rho,1))**1.15+t*.13*mount*np.minimum(rho*4,1);rr=(1-sm(g/.8))*r+sm(g/.8)*rho*lookup(m.env[i],aa);z=.020+t*height*np.sin(np.pi*np.clip(rho,0,1)*.77)**1.05*mount;q=np.c_[rr*np.cos(aa),rr*np.sin(aa),z]
 if i in A:
  px=np.c_[x*m.CAM[0],-y*m.CAM[1],np.ones(N)]@A[i];aff=np.c_[px[:,0]/m.CAM[0],-px[:,1]/m.CAM[1]];w=sm((g-.39)/.20);q[:,:2]=aff*(1-w)+q[:,:2]*w
 return q
def guide(i,folds,height,phase,twist):
 g=m.prog[i];ratio=float(np.sqrt(m.area[i]/m.area[0]));q=arc_guide(xy,g,m.angles[i],ratio,folds,height,phase,twist)
 if i in A:
  px=np.c_[x*m.CAM[0],-y*m.CAM[1],np.ones(N)]@A[i];aff=np.c_[px[:,0]/m.CAM[0],-px[:,1]/m.CAM[1]];w=sm((g-.18)/.30);q[:,:2]=aff*(1-w)+q[:,:2]*w
 return q
front=m.F[m.FL==0];ee=np.sort(np.r_[front[:,[0,1]],front[:,[1,2]],front[:,[2,0]]],axis=1);ii=np.tile(np.arange(len(front)),3);ix=np.lexsort((ee[:,1],ee[:,0]));ee=ee[ix];ii=ii[ix];gg=np.all(ee[1:]==ee[:-1],axis=1);adj=np.c_[ii[:-1][gg],ii[1:][gg]]
def rough(q):
 tr=q[front];nn=np.cross(tr[:,1]-tr[:,0],tr[:,2]-tr[:,0]);nn/=np.maximum(1e-12,np.linalg.norm(nn,axis=1,keepdims=True));ang=np.rad2deg(np.arccos(np.clip(np.sum(nn[adj[:,0]]*nn[adj[:,1]],axis=1),-1,1)));return float(np.quantile(ang,.95)),float(np.mean(ang>20))
CASES=[(14,7,8,.025,.012,.2,.13,.8),(16,7,3,.015,.012,.2,.16,1.2),(18,8,1.2,.012,.014,-.1,.18,1.4),(16,8,5,.018,.012,.1,.18,1.0),(16,7,3,.015,.012,.2,.16,1.2),(18,8,1.5,.010,.014,.1,.17,1.6)]
def run(k,p):
 n,folds,w,stiff,th,phase,height,twist=p;B,g=basis(xy,n);Bd,_=basis(m.V[:,:2],n);eps=.0001;dx=(basis(m.V[:,:2]+[eps,0],n)[0]-basis(m.V[:,:2]-[eps,0],n)[0])/(2*eps);dy=(basis(m.V[:,:2]+[0,eps],n)[0]-basis(m.V[:,:2]-[0,eps],n)[0])/(2*eps);D=(B[E[:,1]]-B[E[:,0]]).tocsr();xx,yy=np.meshgrid(g,g,indexing='ij');C0=np.c_[xx.ravel(),yy.ravel(),np.full(n*n,.020)];ii=np.arange(n*n).reshape(n,n);ids=np.r_[np.stack([ii[:-2,:],ii[1:-1,:],ii[2:,:]],-1).reshape(-1,3),np.stack([ii[:,:-2],ii[:,1:-1],ii[:,2:]],-1).reshape(-1,3)];H=sp.csr_matrix((np.tile([1,-2,1],len(ids)),(np.repeat(np.arange(len(ids)),3),ids.ravel())),shape=(len(ids),n*n));C=C0.copy();folder=O/f'V{k:02}';folder.mkdir(exist_ok=True);rows=[];poses=[];controls=[]
 def mesh(c):
  mid=Bd@c;normal=np.cross(dx@c,dy@c);normal/=np.maximum(np.linalg.norm(normal,axis=1,keepdims=True),1e-12);q=mid+(m.V[:,2]-.017)[:,None]*normal;sv=m.shell(q,th);lift=max(0.,.001-float(sv[:,2].min()));q[:,2]+=lift;sv[:,2]+=lift;return q,sv
 q0,s0=mesh(C0);prev=q0.copy()
 for j,i in enumerate(m.IDX):
  target=guide(i,folds,height,phase,twist);last=C.copy();
  if k>=5:
   blend=.25 if k==5 else .40;target=blend*target+(1-blend)*original_guide(i,folds,height,phase,1.8 if k==5 else 2.1)
  if False:
   source=base if k==4 else np.load(R/"data/v58_v01.npz")["positions"];target=(source[i,:N]+source[i,N:])/2;
  rot=m.angles[i];co,si=np.cos(rot),np.sin(rot);rigid=C0.copy();rigid[:,:2]=C0[:,:2]@np.array([[co,si],[-si,co]])
  if j:
   def fun(flat):
    c=flat.reshape(-1,3);dd=B@c-target;d=D@c;ll=np.maximum(np.linalg.norm(d,axis=1),1e-10);s=ll/L-1;h=H@(c-rigid);tt=c-last;val=np.mean(np.sum(dd*dd,axis=1))/.15**2+w*np.mean(s*s)+stiff*np.mean(np.sum(h*h,axis=1))/.06**2+.025*np.mean(np.sum(tt*tt,axis=1))/.15**2;gr=2*(B.T@dd)/(N*.15**2)+D.T@((2*w/len(E)*s/L/ll)[:,None]*d)+2*stiff*(H.T@h)/(H.shape[0]*.06**2)+.05*tt/(len(c)*.15**2);return val,gr.ravel()
   seed=C.copy()
   if k!=1:
    fit=sp.linalg.spsolve((B.T@B+.035*(H.T@H)+.001*sp.eye(n*n)).tocsc(),B.T@target+.001*C);seed=.45*C+.55*fit
   C=minimize(fun,seed.ravel(),jac=True,method='L-BFGS-B',options={'maxiter':75,'ftol':1e-8,'maxcor':8}).x.reshape(-1,3)
  q,sv=mesh(C);im,mask=render(sv,m.SF,m.CAM);iou,fold=compare(im,mask,m.refs[i],m.masks[i]);met=audit(q,m.F,q0,m.E);p95,frac=rough(q);flat=feature(m.refs[i],m.masks[i]).sum()/m.masks[i].sum()<.015;rec=dict(variant=f'V{k:02}',step=j+1,frame=int(i+150),iou=iou,fold=fold,**met,normal_jump_p95_deg=p95,normal_jump_over20=frac,max_motion_m=float(np.max(np.linalg.norm(q-prev,axis=1))),visual_gate=bool(iou>=.95 and (fold>=.85 or (flat and feature(im,mask).sum()/max(1,mask.sum())<.015))),dimension_gate=bool(met['edge_mean']<=.01 and met['edge_p95']<=.03));rows.append(rec);prev=q.copy();poses.append(sv.astype(np.float32));controls.append(C.copy());Image.fromarray(im).save(folder/f'{j+1:02}.png')
  if j in [3,9,19]:print(k,j+1,round(iou,3),round(met['edge_mean'],3),round(p95,2),flush=True)
 np.savez_compressed(folder/'trajetoria.npz',positions=np.array(poses),controls=np.array(controls),frames=m.IDX);obj(folder/'final.obj',sv,m.SF,m.SU,m.SL);s=dict(variant=f'V{k:02}',grid=n,folds=folds,strain_weight=w,bending_weight=stiff,thickness=th,phase=phase,height=height,twist=twist,mean_iou=float(np.mean([r['iou'] for r in rows])),final_iou=rows[-1]['iou'],final_edge=rows[-1]['edge_mean'],final_rough=rows[-1]['normal_jump_p95_deg'],mean_rough=float(np.mean([r['normal_jump_p95_deg'] for r in rows])),first_rejected=next((r['step'] for r in rows if not(r['visual_gate'] and r['dimension_gate'])),None));(folder/'metricas.json').write_text(json.dumps(dict(summary=s,rows=rows),indent=2))
def finish():
 dat=[json.loads(p.read_text()) for p in sorted(O.glob('V*/metricas.json'))];rank=sorted([d['summary'] for d in dat],key=lambda r:r['mean_iou']-.6*r['final_edge']-.002*r['mean_rough'],reverse=True);rows=sum([d['rows'] for d in dat],[])
 for name,rr in [('ranking.csv',rank),('metricas.csv',rows)]:
  with (R/name).open('w',newline='') as f:w=csv.DictWriter(f,fieldnames=list(rr[0]));w.writeheader();w.writerows(rr)
 best=rank[0];folder=O/best['variant'];d=np.load(folder/'trajetoria.npz');np.savez_compressed(O/'topologia.npz',faces=m.SF,uv=m.SU,face_layer=m.SL)
 for j in [0,3,9,14,19]:obj(folder/f'etapa_{j+1:02}.obj',d['positions'][j],m.SF,m.SU,m.SL)
 tw,th=240,232;board=Image.new('RGB',(tw*5,36+4*3*(th+21)),'#202833');dr=ImageDraw.Draw(board);dr.text((8,8),'V61 | 20 ESTADOS | JOGO / V58 / V61 (EXPLORATORIO)',fill='white');br=[]
 for j,i in enumerate(m.IDX):
  q=m.dense(base[i]);a,b=rough(q);br.append(dict(step=j+1,p95=a,over20=b));im,_=render(m.shell(q,.008),m.SF,m.CAM)
  for z,(label,pic) in enumerate(zip(['JOGO','V58 V05',best['variant']],[Image.fromarray(m.refs[i]),Image.fromarray(im),Image.open(folder/f'{j+1:02}.png')])):
   x=j%5*tw;y=36+j//5*3*(th+21)+z*(th+21);board.paste(pic.resize((tw,th)),(x,y));dr.text((x+5,y+th+3),f'{label} / {j+1:02}',fill='white')
 board.save(R/'comparativo_20.png');board=Image.new('RGB',(288*3,302*((len(rank)+3)//3)),'#202833');dr=ImageDraw.Draw(board)
 for j,name in enumerate(['JOGO']+[r['variant'] for r in rank]):
  x=j%3*288;y=j//3*302;pic=Image.fromarray(m.refs[-1]) if name=='JOGO' else Image.open(O/name/'20.png');board.paste(pic,(x,y));dr.text((x+6,y+280),name,fill='white')
 board.save(R/'variacoes_finais.png');vv=[];ff=[]
 for line in (folder/'final.obj').open():
  if line.startswith('v '):x,y,z=map(float,line.split()[1:]);vv.append((x,-z,y))
  elif line.startswith('f '):ff.append([int(a.split('/')[0])-1 for a in line.split()[1:]])
 vv=np.array(vv);ff=np.array(ff);assert np.max(np.abs(vv-d['positions'][-1]))<1e-7;assert np.array_equal(ff,np.concatenate([m.SF[m.SL==k] for k in [0,1,2]]));board=Image.new('RGB',(1728,850),'#202833');board.paste(proof(vv,ff,False,True),(0,0));board.paste(proof(vv,ff,True,True),(864,0));ImageDraw.Draw(board).text((8,836),f'{best["variant"]} | OBJ reaberto | solido e arame | {len(vv)} vertices {len(ff)} faces',fill='white');board.save(R/'prova_obj.png');(R/'relatorio.json').write_text(json.dumps(dict(best=best,rank=rank,baseline=br,variants=len(rank),states=len(rows),vertices=len(vv),faces=len(ff),obj_max_error=float(np.max(np.abs(vv-d['positions'][-1]))),limitations='CPU; guia por comprimento de arco angular + spline cinematico; sem colisao validada ou material calibrado; comprimento radial nao garantido. Espessura hipotetica. OTA/Unity nao executados. Poses exploratorias apos reprovacao.'),indent=2));print('BEST',best,flush=True)
if __name__=='__main__':
 if len(sys.argv)>1 and sys.argv[1]=='finish':finish()
 else:
  for k in range(int(sys.argv[1]) if len(sys.argv)>1 else 0,int(sys.argv[2]) if len(sys.argv)>2 else len(CASES)):run(k+1,CASES[k])
  if len(sys.argv)==1:finish()
