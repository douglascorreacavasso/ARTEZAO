"""Early-motion registration, constant topology, fixed camera, no generated images."""
import numpy as np, cv2, json,csv
from pathlib import Path
from scipy.optimize import least_squares
from scipy.spatial import cKDTree
from scipy.spatial.transform import Rotation
from PIL import Image,ImageDraw
import v58 as old
from bancada import edges,audit,obj
from pinca_v56 import render,compare,feature
R=Path(__file__).resolve().parent; O=R/'v59_resultados';O.mkdir(exist_ok=True)
CAM=old.CAM; sx,sy,cx,cy=CAM
refs=old.refs;masks=old.masks;indices=old.IDX[:9]
def contour(mask):
 c,_=cv2.findContours(mask.astype('uint8'),cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_NONE);return max(c,key=cv2.contourArea)[:,0,:].astype(float)+.5
C0=contour(masks[0]); P0=np.c_[(C0[:,0]-cx)/sx,(cy-C0[:,1])/sy,np.full(len(C0),.026)]
def unproject(p,k):
 q=p.copy();q[:,:2]/=(1-k*q[:,1,None]);return q
def motion(p,x,axis):
 ang,tx,ty,tiltx,tilty,curv=x;q=p.copy();z=q[:,2]-.017;c,s=np.cos(axis),np.sin(axis);u=c*q[:,0]+s*q[:,1];w=-s*q[:,0]+c*q[:,1]
 if abs(curv)>1e-8:
  b=curv*u; U=np.sin(b)/curv-z*np.sin(b);Z=(1-np.cos(b))/curv+z*np.cos(b);q=np.c_[c*U-s*w,s*U+c*w,Z+.017]
 rot=Rotation.from_euler('xyz',[tiltx,tilty,ang]).as_matrix();return (q-[0,0,.017])@rot.T+[tx,ty,.017]
def proj(p,k):
 q=p.copy();q[:,:2]/=(1+k*q[:,1,None]);return q
def pix(p,k):
 q=proj(p,k);return np.c_[q[:,0]*sx+cx,cy-q[:,1]*sy]
SE,_=edges(old.SF)
def fit(k,bend,axis,th):
 base=unproject(old.V,k);shell0=old.shell(base,th);scont=unproject(P0,k);x=np.zeros(6)
 for j,i in enumerate(indices):
  target=contour(masks[i]);tree=cKDTree(target);prev=x.copy()
  def residual(xx):
   z=x.copy();z[:len(xx)]=xx;points=pix(motion(scont,z,axis),k);_,ind=tree.query(points);_,ind2=cKDTree(points).query(target)
   return np.r_[(points-target[ind]).ravel(),(points[ind2]-target).ravel(),2*(z-prev)]
  if j:
   n=6 if bend else 3
   # Coarse angular initialization avoids a near-zero trust region on static early frames.
   candidates=np.linspace(max(-.15,old.angles[i]-.23),min(1.1,old.angles[i]+.23),23)
   def initial_score(a):
    z=x.copy();z[0]=a;points=pix(motion(scont,z,axis),k);return np.mean(tree.query(points)[0]**2)+np.mean(cKDTree(points).query(target)[0]**2)
   x[0]=min(candidates,key=initial_score)
   if bend and abs(x[5])<.001:x[5]=.05
   lo=np.array([-1.2,-.09,-.09,-.30,-.30,-3.]);hi=-lo
   sol=least_squares(residual,x[:n],bounds=(lo[:n],hi[:n]),max_nfev=45,ftol=2e-5,x_scale=np.array([.2,.02,.02,.2,.2,1.])[:n]);x[:n]=sol.x
  q=motion(base,x,axis);s=motion(shell0,x,axis);lift=max(0.,.001-float(s[:,2].min()));q[:,2]+=lift;s[:,2]+=lift
  im,m=render(proj(s,k),old.SF,CAM);iou,fold=compare(im,m,refs[i],masks[i]);met=audit(q,old.F,base,old.E);smet=audit(s,old.SF,shell0,SE)
  flat=feature(refs[i],masks[i]).sum()/masks[i].sum()<.015;vg=iou>=.95 and (fold>=.85 or (flat and feature(im,m).sum()/max(1,m.sum())<.015));dg=met['edge_mean']<=.01 and met['edge_p95']<=.03
  yield dict(step=j+1,frame=int(i+150),time=float(old.D['time_s'][i]),iou=iou,fold=fold,visual_gate=bool(vg),dimension_gate=bool(dg),shell_edge_mean=smet['edge_mean'],shell_edge_p95=smet['edge_p95'],**met,theta_deg=float(np.rad2deg(x[0])),curvature=float(x[5]),lift_m=lift),im,s,x.copy()
def main():
 summaries=[];allrows=[]
 for n,(k,bend,axis) in enumerate([(k,b,a) for k in [.0,.12,.24,.36,.48] for b,a in [(False,0),(True,0),(True,np.pi/4),(True,np.pi/2)]]):
  name=f'V{n+1:02}';folder=O/name;folder.mkdir(exist_ok=True);rows=[];poses=[];params=[]
  for rec,im,s,p in fit(k,bend,axis,.008):
   rec.update(variant=name,perspective=k,bend=bend,axis=axis);rows.append(rec);poses.append(s);params.append(p);Image.fromarray(im).save(folder/f'{rec["step"]:02}.png')
  first=next((r['step'] for r in rows if not(r['visual_gate'] and r['dimension_gate'])),len(rows)+1);np.savez_compressed(folder/'trajetoria.npz',positions=np.array(poses,dtype=np.float32),params=np.array(params),frames=indices);allrows+=rows;summary=dict(variant=name,perspective=k,bend=bend,axis=axis,first_rejected=first,step4_iou=rows[3]['iou'],step4_edge=rows[3]['edge_mean'],mean_iou=float(np.mean([r['iou'] for r in rows])),step9_iou=rows[-1]['iou']);summaries.append(summary);print(summary,flush=True)
  (folder/'metricas.json').write_text(json.dumps(rows,indent=2))
 rank=sorted(summaries,key=lambda r:(r['first_rejected'],r['step4_iou'],r['mean_iou']),reverse=True)
 for name,rows in [('ranking.csv',rank),('metricas.csv',allrows)]:
  with (R/name).open('w',newline='') as f:w=csv.DictWriter(f,fieldnames=list(rows[0]));w.writeheader();w.writerows(rows)
 best=rank[0];folder=O/best['variant'];d=np.load(folder/'trajetoria.npz');np.savez_compressed(O/'topologia.npz',faces=old.SF,uv=old.SU,layer=old.SL)
 for j in [0,3,5,8]:obj(folder/f'etapa_{j+1:02}.obj',d['positions'][j],old.SF,old.SU,old.SL)
 board=Image.new('RGB',(288*5,35+2*3*300),'#202833');dr=ImageDraw.Draw(board);dr.text((8,8),'V59 | JOGO / V58 V05 / V59 MELHOR | geometria calculada',fill='white')
 for j,i in enumerate(indices):
  xx=j%5*288;yy=35+j//5*3*300
  for z,(label,pic) in enumerate([('JOGO',Image.fromarray(refs[i])),('V58 V05',Image.open(R/'data/prev'/f'{j+1:02}.png')),(best['variant'],Image.open(folder/f'{j+1:02}.png'))]):
   board.paste(pic,(xx,yy+z*300));dr.text((xx+5,yy+z*300+280),f'{label} / {j+1:02}',fill='white')
 board.save(R/'comparativo.png');(R/'relatorio.json').write_text(json.dumps(dict(best=best,rank=rank,frames=indices.tolist(),limitations='Fixed perspective calibration and kinematic broad cylindrical bend; no deep folds, no self-collision certification. Only first nine reference stages; later poses exploratory. CPU.'),indent=2))
if __name__=='__main__':main()
