"""Fixed-camera temporal comparison. Reference ROI: 288x278. No per-frame rescaling."""
import argparse,json,zipfile,csv
from pathlib import Path
import numpy as np
from PIL import Image
from scipy import ndimage as ndi
ROOT=Path(__file__).resolve().parent

def mask_image(arr):
    a=np.asarray(arr,dtype=np.int16); m=(a.min(2)>140)&(np.ptp(a,axis=2)<65)
    m[:,:3]=False;m[:,-3:]=False
    lab,_=ndi.label(m); counts=np.bincount(lab.ravel());counts[0]=0
    if not counts.max(): return np.zeros(m.shape,bool)
    return ndi.binary_fill_holes((lab!=0)&(counts[lab]>=max(12,counts.max()*.025)))

def align_sequence(ref,cand):
    """Monotone DTW with anchored ends. Costs include silhouette and area relative to initial frame."""
    ref=np.asarray(ref,bool);cand=np.asarray(cand,bool)
    if ref.shape[1:]!=cand.shape[1:] or not len(cand) or not ref[0].any() or not cand[0].any():raise ValueError('ROI incompatível ou primeira imagem sem tecido')
    n,m=len(ref),len(cand);r=ref.sum((1,2));c=cand.sum((1,2)); cost=np.empty((n,m));iou=np.empty_like(cost)
    for i in range(n):
        inter=(cand&ref[i]).sum((1,2));union=c+r[i]-inter;iou[i]=inter/np.maximum(1,union)
        cost[i]=.75*(1-iou[i])+.25*np.minimum(1,np.abs(c/c[0]-r[i]/r[0]))
    dp=np.full((n+1,m+1),np.inf);dp[0,0]=0; prev=np.zeros((n,m),np.int8)
    for i in range(n):
        for j in range(m):
            v=[dp[i,j],dp[i,j+1]+.03,dp[i+1,j]+.03];k=int(np.argmin(v));dp[i+1,j+1]=cost[i,j]+v[k];prev[i,j]=k
    i,j=n-1,m-1;path=[]
    while i>=0 and j>=0:
        path.append((i,j));k=prev[i,j];i-=k!=2;j-=k!=1
    path.reverse(); return path,iou,cost

def main():
    p=argparse.ArgumentParser();p.add_argument('--technique',choices=['espiral','faixa_horizontal','faixa_vertical'],default='espiral');p.add_argument('--images',type=Path);p.add_argument('--self-test',action='store_true');p.add_argument('--output',type=Path,default=ROOT/'ARTEZAO_V54_AUDITORIA_TEMPORAL.zip');a=p.parse_args()
    d=np.load(ROOT/'data'/'video'/(a.technique+'.npz'));ref=d['mask'];times=d['time_s'];
    if a.self_test:
        path,iou,cost=align_sequence(ref,ref);assert np.allclose([iou[i,j] for i,j in path],1); path2,iou2,cost2=align_sequence(ref,np.repeat(ref[:1],len(ref),axis=0));s=float(np.mean([iou2[i,j] for i,j in path2]));assert s<.95; print('Autocomparacao 1.0, controle estatico',s);return
    if not a.images: p.error('Informe --images PASTA com quadros em ordem, ROI 288x278 ou captura 288x540')
    files=sorted(x for x in a.images.iterdir() if x.suffix.lower() in ('.png','.jpg','.jpeg'));frames=[]
    for f in files:
        im=Image.open(f).convert('RGB');
        if im.size==(288,540):im=im.crop((0,120,288,398))
        if im.size!=(288,278):raise ValueError(f'{f.name}: tamanho {im.size}, esperado 288x278 ou 288x540; nao redimensionar individualmente')
        frames.append(mask_image(im))
    path,iou,cost=align_sequence(ref,frames); records=[dict(ref_index=int(i),ref_time_s=float(times[i]),candidate=files[j].name,iou=float(iou[i,j]),cost=float(cost[i,j])) for i,j in path]; flags=[r for r in records if r['iou']<.8]; data=dict(technique=a.technique,mean_iou=float(np.mean([r['iou'] for r in records])),first_divergence=flags[0] if flags else None,alignment=records,limitations='silhueta 2D; nao mede colisao 3D, vincos internos ou conservacao de area fisica; camera fixa obrigatoria')
    with zipfile.ZipFile(a.output,'w',zipfile.ZIP_DEFLATED) as z:
        z.writestr('auditoria.json',json.dumps(data,indent=2,ensure_ascii=False));
        for k,(i,j) in enumerate(path):
            overlay=np.zeros((*ref.shape[1:],3),np.uint8);overlay[ref[i]&frames[j]]=[160,160,160];overlay[ref[i]&~frames[j]]=[235,45,45];overlay[frames[j]&~ref[i]]=[45,120,235];import io;b=io.BytesIO();Image.fromarray(overlay).save(b,format='PNG');z.writestr(f'erros/{k:04}.png',b.getvalue())
    print(a.output)
if __name__=='__main__':main()
