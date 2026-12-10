"""Offline geometric correction of Newton snapshots; not a dynamic cloth solver or collision proof."""
import argparse,json,zipfile,io
from pathlib import Path
import numpy as np
from scipy import sparse
from scipy.sparse.linalg import factorized
from bancada import garment,edges,audit,obj
from observador import render,normalize,compare
from PIL import Image

def correct(p,v,f,radius=.163,steps=220,guide=.12,bending=0.0):
    p=np.asarray(p,dtype=np.float64).copy(); n=len(p); e,_=edges(f); m=len(e)
    A=sparse.coo_matrix((np.tile([1.,-1.],m),(np.repeat(np.arange(m),2),e.ravel())),shape=(m,n)).tocsr(); At=A.T.tocsr()
    L=np.linalg.norm(A@v,axis=1); w=np.clip((.008/np.maximum(L,.001))**.5,.5,3.)
    q=np.full(n,guide+.03); graph=At@A; degree=graph.diagonal(); lap=sparse.diags(1/np.maximum(degree,1))@graph; solve=factorized((At@sparse.diags(w)@A+sparse.diags(q)+bending*(lap.T@lap)).tocsc()); p0=p.copy()
    for i in range(steps):
        alpha=min(1.,(i+1)/(steps*.55)); bound=(1-alpha)*max(np.linalg.norm(p0[:,:2],axis=1).max(),radius)+alpha*radius
        r=np.linalg.norm(p[:,:2],axis=1); target=p.copy(); outside=r>bound
        target[outside,:2]*=(bound/np.maximum(r[outside],1e-9))[:,None]; target[:,2]=np.maximum(target[:,2],.0015)
        target[outside,2]+=np.minimum((r[outside]-bound)*.20,.012)
        d=A@p; dn=np.linalg.norm(d,axis=1); projected=d*(L/np.maximum(dn,1e-12))[:,None]; rhs=At@(w[:,None]*projected)+guide*target+.03*p
        p=np.column_stack([solve(rhs[:,j]) for j in range(3)]); p[:,2]=np.maximum(p[:,2],.0015)
    return p.astype(np.float32)

def main():
    ap=argparse.ArgumentParser();ap.add_argument('report',type=Path);ap.add_argument('--out',type=Path,default=Path('V55_ajustes'));ap.add_argument('--steps',type=int,default=180);args=ap.parse_args()
    args.out.mkdir(parents=True,exist_ok=True); v,f,uv,layer,fl,*_=garment(); e,_=edges(f); ref=normalize(Image.open(Path(__file__).parent/'data/referencia_recortada.png')); results=[]
    with zipfile.ZipFile(args.report) as z:
        for case in ['03','06','07']:
            p=np.load(io.BytesIO(z.read(case+'/frame_00480.npz')),allow_pickle=False)['pos']; before=audit(p,f,v,e); im=render(p,f,0); im.save(args.out/f'{case}_antes.png'); before.update(visual=compare(ref,im)[0]['score'],width_m=float(np.ptp(p[:,0])),depth_m=float(np.ptp(p[:,1])))
            for rad,bend in [(.18,0),(.158,0),(.158,.35)]:
                tag=f'{case}_{int(rad*1000)}'+('_flex' if bend else ''); x=correct(p,v,f,rad,args.steps,bending=bend); after=audit(x,f,v,e); im=render(x,f,0); im.save(args.out/f'{tag}_depois.png'); render(x,f,30).save(args.out/f'{tag}_obliqua.png'); after.update(visual=compare(ref,im)[0]['score'],width_m=float(np.ptp(x[:,0])),depth_m=float(np.ptp(x[:,1])))
                obj(args.out/f'{tag}.obj',x,f,uv,fl); np.savez_compressed(args.out/f'{tag}.npz',pos=x,faces=f,uv=uv,layer=layer); results.append(dict(case=case,radius=rad,bending=bend,before=before,after=after)); print(tag,after,flush=True)
    (args.out/'metricas.json').write_text(json.dumps(results,indent=2))
if __name__=='__main__':main()
