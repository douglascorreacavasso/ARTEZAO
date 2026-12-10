"""2D diagnostic only: affine ICP, not a cloth simulation or evidence of 3D strain."""
from pathlib import Path
import cv2,numpy as np,csv,json
from scipy.spatial import cKDTree
from PIL import Image,ImageDraw
R=Path(__file__).resolve().parent;D=np.load(R/'data/video/espiral.npz');ms=D['mask'];rgb=D['rgb'];ix=[0,8,10,12,14,15,16,17,18]
def c(m):return max(cv2.findContours(m.astype('uint8'),cv2.RETR_EXTERNAL,cv2.CHAIN_APPROX_NONE)[0],key=cv2.contourArea)[:,0,:].astype(float)
a=c(ms[0]);center=a.mean(0);a-=center;X=np.c_[a,np.ones(len(a))];rows=[];board=Image.new('RGB',(288*5, (278+22)*4+32),'#202833');dr=ImageDraw.Draw(board);dr.text((7,8),'DIAGNOSTICO 2D - sobreposicao do contorno, NAO malha 3D',fill='white')
for n,i in enumerate(ix):
 b=c(ms[i])-center;tree=cKDTree(b);M=np.r_[np.eye(2),np.zeros((1,2))]
 for j in range(50):
  v=X@M;_,ii=tree.query(v);_,jj=cKDTree(v).query(b);M=np.linalg.lstsq(np.r_[X,X[jj]],np.r_[b[ii],b],rcond=None)[0]
 v=X@M+center;m=np.zeros_like(ms[i],dtype='uint8');cv2.fillPoly(m,[np.round(v).astype('int32')],1);m=m.astype(bool);ref=ms[i];sing=np.linalg.svd(M[:2])[1];iou=float(np.sum(m&ref)/np.sum(m|ref));rows.append(dict(step=n+1,frame=i+150,iou=iou,axis_max=float(sing[0]),axis_min=float(sing[1]),det=float(np.linalg.det(M[:2])),matrix=json.dumps(M.tolist())))
 pic=np.zeros((*m.shape,3),dtype='uint8');pic[m&ref]=[210,210,210];pic[ref&~m]=[220,60,60];pic[m&~ref]=[45,120,230];xx=n%5*288;yy=32+n//5*600;board.paste(Image.fromarray(rgb[i]),(xx,yy));dr.text((xx+5,yy+280),f'JOGO {n+1:02}',fill='white');board.paste(Image.fromarray(pic),(xx,yy+300));dr.text((xx+5,yy+580),f'ICP 2D {iou*100:.1f}% - nao e malha',fill='white')
board.save(R/'diagnostico_2d.png');
with (R/'diagnostico_2d.csv').open('w',newline='') as f:w=csv.DictWriter(f,fieldnames=list(rows[0]));w.writeheader();w.writerows(rows)
