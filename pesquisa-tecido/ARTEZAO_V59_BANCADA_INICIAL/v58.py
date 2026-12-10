"""Experimental guide-driven cloth, fixed topology, real thick panel meshes, 20 candidate paths.
No self-collision certification. Renders are calculated, not generated illustrations.
"""
import sys,json,csv,os
from pathlib import Path
import numpy as np
from PIL import Image,ImageDraw
from bancada import edges,audit,obj
from molde_video import reference_garment
from pinca_v56 import refine,relax,render,compare,feature
from relevo import envelope,lookup,proof,CAM
ROOT=Path(__file__).resolve().parent
IDX=np.array([0,8,10,12,14,15,16,17,18,19,21,22,23,24,25,26,28,30,34,42])
D=np.load(ROOT/'data/video/espiral.npz');refs=D['rgb'];masks=D['mask'];env=np.array([envelope(m) for m in masks]);area=masks.sum((1,2));prog=np.maximum.accumulate(np.clip((area[0]-area)/(area[0]-area[-1]),0,1));prog[-1]=1
v,f,uv,layer,fl=reference_garment();v=np.ascontiguousarray(v,dtype=float);f=np.ascontiguousarray(f,dtype=np.int32);v[:,2]=.008+np.where(layer==0,.018,0)
V,F,UV,LAY,FL=refine(v,f,uv,layer,fl);V=np.ascontiguousarray(V,float);F=np.ascontiguousarray(F,np.int32);e,_=edges(f);E,_=edges(F);L=np.linalg.norm(v[e[:,0]]-v[e[:,1]],axis=1);w=np.ones(len(v));out=ROOT/'resultados';out.mkdir(exist_ok=True)

def setup_shell():
 fs=[];us=[];ls=[];parts=[];maps=[];n=0
 for k in [0,1]:
  pf=F[FL==k];ids=np.unique(pf);mapping=np.full(len(UV),-1);mapping[ids]=np.arange(len(ids));q=mapping[pf];N=len(ids)
  ed=np.r_[q[:,[0,1]],q[:,[1,2]],q[:,[2,0]]];_,inv,c=np.unique(np.sort(ed,axis=1),axis=0,return_inverse=True,return_counts=True);a,b=ed[c[inv]==1].T
  q2=np.r_[q,q[:,::-1]+N,np.c_[b,a,a+N],np.c_[b,a+N,b+N]];fs.append(q2+n);us.append(np.r_[UV[ids],UV[ids]]);ls.append(np.full(len(q2),k));parts.append((ids,q));mapping[ids]+=n;maps.append(mapping);n+=2*N
 m=np.where(maps[0]>=0,maps[0],maps[1]);s=F[FL==2];ok=(m[s]>=0).all(1);fs.append(m[s[ok]]);ls.append(np.full(ok.sum(),2));return parts,np.ascontiguousarray(np.concatenate(fs),dtype=np.int32),np.concatenate(us),np.concatenate(ls).astype(np.int8)
parts,SF,SU,SL=setup_shell()
def shell(dense,th):
 res=[]
 for ids,f0 in parts:
  p=dense[ids];n=np.zeros_like(p);tr=p[f0];a=np.cross(tr[:,1]-tr[:,0],tr[:,2]-tr[:,0]);
  for j in range(3):np.add.at(n,f0[:,j],a)
  n/=np.maximum(np.linalg.norm(n,axis=1,keepdims=True),1e-12);res.append(np.r_[p+n*th/2,p-n*th/2])
 return np.ascontiguousarray(np.concatenate(res),dtype=float)
def dense(q):return np.ascontiguousarray(np.r_[q,q[e].mean(1)],float)
def sm(x):x=np.clip(x,0,1);return x*x*(3-2*x)
x,y=v[:,:2].T;r=np.hypot(x,y);a=np.arctan2(y,x);rho=np.clip(r/np.maximum(lookup(env[0],a),.015),0,1.15)
# Estimate early orientation from the silhouette; maintain continuous positive direction.
angles=np.zeros(len(env));theta=np.linspace(-np.pi,np.pi,256,endpoint=False);r0=env[0]/env[0].mean()
for i in range(1,19):
 options=np.linspace(max(0,angles[i-1]-.025),min(.70,angles[i-1]+.16),55);r1=env[i]/env[i].mean();angles[i]=options[np.argmin([np.mean((lookup(r0,theta-t)-r1)**2) for t in options])]
angles[19:]=np.linspace(angles[18],angles[18]+.30,len(env)-18)[1:]

def guide(p,i):
 g=prog[i];rot=angles[i]*p['rotation'];fold=sm((g-p['onset'])/(1-p['onset']));phase=p['folds']*(a+p['phase']+.40*fold*rho);valley=np.exp(-(np.sin(phase/2)/p['valley'])**2);mount=1-valley
 aa=a+rot+fold*p['twist']*(1-np.minimum(rho,1))**.8+fold*p['lean']*mount*np.minimum(rho*5,1)
 target=rho*lookup(env[i],aa);ww=sm(g/.40)*.90+.10*g;rr=((1-ww)*r+ww*target)*(1-fold*p['squeeze']*valley*sm(rho));height=fold*p['height']*(np.sin(np.pi*np.clip(rho,0,1)*.70)**.8)*mount
 return np.ascontiguousarray(np.c_[rr*np.cos(aa),rr*np.sin(aa),v[:,2]+height+fold*.010*(1-np.minimum(rho,1))])
def run(k):
 j=k//5;l=k%5;p=dict(id=f'V{k+1:02}',folds=[6,7,8,8][j],phase=[.12,.35,-.12,.60][j],rotation=[1.,1.,.9,1.1][j],twist=[1.5,2.,2.3,1.85][j],lean=[.12,.18,.20,.25][j],valley=[.24,.29,.34,.39][j],height=[.05,.075,.10,.13,.155][l],squeeze=[.025,.05,.07,.08,.10][l],onset=[.15,.19,.23,.18][j],thickness=[.006,.008,.010,.006,.008][l],iterations=[3,8,15,26,42][l],anchor=[.18,.12,.085,.05,.025][l]);folder=out/p['id'];folder.mkdir(exist_ok=True)
 q=v.copy();poses=[];records=[];prev=v.copy()
 for i in range(len(refs)):
  g=guide(p,i) if i else v.copy();start=q.copy()
  if i:
   delta=g-prev
   for step in range(2):
    q+=delta/2;goal=prev+delta*((step+1)/2)
    for it in range(p['iterations']):q+=(goal-q)*p['anchor'];relax(q,e,L,w,.9);q[:,2]=np.maximum(q[:,2],p['thickness']/2+.001)
  prev=g;poses.append(q.astype(np.float32))
  if i in IDX:
   den=dense(q);sv=shell(den,p['thickness']);im,m=render(sv,SF,CAM);iou,fold=compare(im,m,refs[i],masks[i]);met=audit(den,F,V,E);flat=feature(refs[i],masks[i]).sum()/max(1,masks[i].sum())<.015
   rec=dict(variant=p['id'],step=int(np.where(IDX==i)[0][0]+1),frame=150+i,time=float(D['time_s'][i]),iou=iou,fold=fold,**met,max_motion_m=float(np.max(np.linalg.norm(q-start,axis=1))),visual_gate=bool(iou>=.95 and (fold>=.85 or flat)),dimension_gate=bool(met['edge_mean']<=.01 and met['edge_p95']<=.03),collision_gate='not tested');records.append(rec);Image.fromarray(im).save(folder/f'{rec["step"]:02}.png')
 np.savez_compressed(folder/'trajetoria.npz',positions=np.array(poses),times=D['time_s'],selected=IDX,params=json.dumps(p));obj(folder/'final.obj',sv,SF,SU,SL);score=float(np.mean([.6*t['iou']+.4*t['fold']-1.3*t['edge_mean'] for t in records]));first=next((t['step'] for t in records if not(t['visual_gate'] and t['dimension_gate'])),None);summary=dict(**p,score=score,mean_iou=float(np.mean([t['iou'] for t in records])),final_iou=records[-1]['iou'],final_fold=records[-1]['fold'],final_edge_mean=records[-1]['edge_mean'],first_rejected=first,physical_approval=False);(folder/'metricas.json').write_text(json.dumps(dict(summary=summary,records=records),indent=2));print(p['id'],round(score,3),round(records[-1]['iou'],3),round(records[-1]['edge_mean'],3),'first rejected',first,flush=True)

def finish():
 data=[json.loads((out/f'V{k+1:02}'/'metricas.json').read_text()) for k in range(20)];rows=sum([t['records'] for t in data],[]);rank=sorted([t['summary'] for t in data],key=lambda x:x['score'],reverse=True)
 for nm,rr in [('metricas_400.csv',rows),('ranking.csv',rank)]:
  with (ROOT/nm).open('w',newline='',encoding='utf8') as h:wr=csv.DictWriter(h,fieldnames=list(rr[0]));wr.writeheader();wr.writerows(rr)
 def sheet(ids,path):
  # Two bands with 10 consecutive states each; large enough to inspect.
  tw,th=180,174;band=(th+21)*(len(ids)+1);im=Image.new('RGB',(tw*10,35+2*band),'#202833');dr=ImageDraw.Draw(im);dr.text((8,9),'V58 | REFERENCIA REAL / MALHAS CALCULADAS | EXPLORATORIO',fill='white')
  for j in range(20):
   for z,name in enumerate(['JOGO']+ids):
    x=j%10*tw;y=35+j//10*band+z*(th+21);pic=Image.fromarray(refs[IDX[j]]) if name=='JOGO' else Image.open(out/name/f'{j+1:02}.png');im.paste(pic.resize((tw,th)),(x,y));dr.text((x+4,y+th+3),f'{name} / {j+1:02}',fill='white')
  im.save(path)
 for k in range(4):sheet([f'V{i+1:02}' for i in range(k*5,k*5+5)],ROOT/f'comparativo_grupo_{k+1}.png')
 sheet([s['id'] for s in rank[:3]],ROOT/'melhores_20_etapas.png')
 board=Image.new('RGB',(288*5,302*5),'#202833');dr=ImageDraw.Draw(board)
 for k,name in enumerate(['JOGO']+[f'V{i+1:02}' for i in range(20)]):
  x=k%5*288;y=k//5*302;pic=Image.fromarray(refs[-1]) if name=='JOGO' else Image.open(out/name/'20.png');board.paste(pic,(x,y));dr.text((x+5,y+280),name,fill='white')
 board.save(ROOT/'20_resultados_finais.png');best=rank[0];p=out/best['id'];q=np.load(p/'trajetoria.npz')['positions'][-1];sv=shell(dense(q),best['thickness']);board=Image.new('RGB',(1728,1723),'#202833');dr=ImageDraw.Draw(board)
 for k,(wi,ob) in enumerate([(False,False),(True,False),(False,True),(True,True)]):board.paste(proof(sv,SF,wi,ob),(k%2*864,k//2*834))
 dr.text((10,1680),f'{best["id"]} | solido/arame | superior/obliqua | {len(sv)} vertices {len(SF)} triangulos',fill='white');board.save(ROOT/'prova_malha.png');np.savez_compressed(out/'topologia.npz',rest=v,faces=f,uv=uv,layer=layer,face_layer=fl,dense_rest=V,dense_faces=F,dense_uv=UV,dense_layer=LAY,dense_face_layer=FL,dense_edges=e,shell_faces=SF,shell_uv=SU,shell_face_layer=SL)
 (ROOT/'relatorio.json').write_text(json.dumps(dict(candidates=20,selected_states=400,calculated_states=860,dense_vertices=len(V),dense_faces=len(F),shell_vertices=len(sv),shell_faces=len(SF),best=best,rank=rank,limitations='Guide-based geometry + edge relaxation. No self collision/CCD. Thickness is geometry, not measured material density. No physical approval. Unity and original OTA not run.'),indent=2));print('FINISHED',best,flush=True)
if __name__=='__main__':
 if len(sys.argv)>1 and sys.argv[1]=='finish':finish()
 else:
  for k in range(int(sys.argv[1]) if len(sys.argv)>1 else 0,int(sys.argv[2]) if len(sys.argv)>2 else 20):run(k)
  if len(sys.argv)==1:finish()
