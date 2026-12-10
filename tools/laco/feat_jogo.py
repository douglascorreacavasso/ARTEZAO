# Extrai as medidas dos 7 quadros do jogo (contorno, vincos, sombras) para o laço comparar.
import json, math, sys
from PIL import Image
import numpy as np
from collections import deque
def comp(mask):
    H,W=mask.shape;seen=np.zeros_like(mask);best=None
    for y in range(0,H,3):
        for x in range(0,W,3):
            if mask[y,x] and not seen[y,x]:
                q=deque([(y,x)]);seen[y,x]=1;pix=[]
                while q:
                    a,b=q.popleft();pix.append((a,b))
                    for c,d in ((a+1,b),(a-1,b),(a,b+1),(a,b-1)):
                        if 0<=c<H and 0<=d<W and mask[c,d] and not seen[c,d]:seen[c,d]=1;q.append((c,d))
                if best is None or len(pix)>len(best):best=pix
    m=np.zeros_like(mask);
    for a,b in best:m[a,b]=1
    return m
def feats(M,Y):
    ys,xs=np.nonzero(M);A=len(xs);cy,cx=ys.mean(),xs.mean();rho=math.sqrt(A/math.pi)
    ang=np.arctan2(ys-cy,xs-cx);dist=np.hypot(ys-cy,xs-cx)
    R=[0.0]*36
    for a,d in zip(((ang+math.pi)/(2*math.pi)*36).astype(int)%36,dist):R[a]=max(R[a],d/rho)
    med=float(np.median(Y[M>0]));S=[]
    for rr in (.35,.6,.85):
        v=[]
        for k in range(72):
            t=k/72*2*math.pi;y=int(round(cy+math.sin(t)*rr*rho));x=int(round(cx+math.cos(t)*rr*rho))
            v.append(Y[y,x]/med if 0<=y<M.shape[0] and 0<=x<M.shape[1] and M[y,x] else 1.0)
        f=np.abs(np.fft.rfft(np.array(v)-np.mean(v)))[1:13];S+=list((f/(f.sum()+1e-9)).round(4))
    dark=float((Y[M>0]<.75*med).mean())
    return dict(area=A,R=[round(r,4) for r in R],S=[float(s) for s in S],dark=round(dark,4))
out=[]
for i in range(7):
    im=np.asarray(Image.open(f'{sys.argv[1]}/q{i}.png').convert('RGB')).astype(float)/255
    mx,mn=im.max(2),im.min(2);mask=((mn>.55)&(mx-mn<.18)).astype(np.uint8)
    mask[int(mask.shape[0]*.72):]=0  # tira a mão/infinito da parte de baixo
    M=comp(mask);Y=im.mean(2);f=feats(M,Y);out.append(f);print(i,f['area'],f['dark'],file=sys.stderr)
json.dump(out,open(sys.argv[2],'w'))
