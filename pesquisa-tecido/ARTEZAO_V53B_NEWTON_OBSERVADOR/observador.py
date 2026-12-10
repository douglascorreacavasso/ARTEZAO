"""Independent visual/trajectory audit. Not OTA executable, not a semantic AI."""
import argparse, io, json, zipfile, math, datetime
from pathlib import Path
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as ndi
ROOT=Path(__file__).resolve().parent
SIZE=192

def normalize(im):
    a=np.asarray(im.convert('RGB')).astype(float)/255
    # white/gray textile on yellow stage, excluding dark stage marks
    mask=(np.ptp(a,axis=2)<.23)&(a.mean(2)>.30)
    lab,n=ndi.label(mask); counts=np.bincount(lab.ravel()); counts[0]=0
    if not n: raise ValueError('Tecido claro nao encontrado sobre fundo amarelo')
    # keep meaningful fragments, not isolated pixels
    mask=counts[lab]>=max(5,counts.max()*.012); mask &= lab!=0
    ys,xs=np.nonzero(mask); x0,x1=xs.min(),xs.max()+1; y0,y1=ys.min(),ys.max()+1
    w,h=x1-x0,y1-y0; factor=160/max(w,h); nw,nh=max(1,round(w*factor)),max(1,round(h*factor))
    rgb=Image.fromarray(np.uint8(a*255)).crop((x0,y0,x1,y1)).resize((nw,nh),Image.Resampling.LANCZOS)
    m=Image.fromarray(np.uint8(mask[y0:y1,x0:x1])*255).resize((nw,nh),Image.Resampling.NEAREST)
    out=Image.new('RGB',(SIZE,SIZE),(255,212,12)); mm=Image.new('L',(SIZE,SIZE)); xy=((SIZE-nw)//2,(SIZE-nh)//2); out.paste(rgb,xy,m); mm.paste(m,xy)
    return np.asarray(out)/255.,np.asarray(mm)>0,dict(original_bbox=[int(x0),int(y0),int(x1),int(y1)],aspect=w/h,fragments=int(np.sum(counts>=max(5,counts.max()*.012))))

def features(a,m):
    gray=a.mean(2); inside=ndi.distance_transform_edt(m)>4
    # Extend local textile gray beyond silhouette to avoid treating background contrast as a fold.
    nearest=ndi.distance_transform_edt(~m,return_distances=False,return_indices=True); g=gray[tuple(nearest)]
    smooth=ndi.gaussian_filter(g,1.15); gy,gx=np.gradient(smooth); mag=np.hypot(gx,gy)
    ridge=(mag>.020)&inside
    coarse=(np.abs(ndi.gaussian_filter(g,1)-ndi.gaussian_filter(g,5))>.035)&inside
    yy,xx=np.indices(m.shape); r=np.hypot(xx-(SIZE-1)/2,yy-(SIZE-1)/2); center=(r<24)&inside
    return dict(ridge=ridge,coarse=coarse,inside=inside,mag=mag,gray=g,center=center,edge_density=float(ridge.sum()/max(inside.sum(),1)),center_density=float((ridge&center).sum()/max(center.sum(),1)),contrast=float(np.std(g[inside])) if inside.any() else 0.)

def dice(a,b):return float(2*np.sum(a&b)/max(np.sum(a)+np.sum(b),1))
def tolerant(a,b,tol=3):
    if not a.any() or not b.any():return 0.
    p=float(np.mean(ndi.distance_transform_edt(~b)[a]<=tol)); r=float(np.mean(ndi.distance_transform_edt(~a)[b]<=tol)); return 2*p*r/max(p+r,1e-9)

def compare(ref,im):
    a,m,info=normalize(im); ra,rm,_=ref; f=features(a,m); rf=features(ra,rm)
    iou=float((m&rm).sum()/max((m|rm).sum(),1)); e=tolerant(f['ridge'],rf['ridge']); broad=tolerant(f['coarse'],rf['coarse'],5)
    den=1-min(1,abs(f['edge_density']-rf['edge_density'])/max(rf['edge_density'],.03)); cen=1-min(1,abs(f['center_density']-rf['center_density'])/max(rf['center_density'],.03)); contrast=1-min(1,abs(f['contrast']-rf['contrast'])/max(rf['contrast'],.04))
    score=.20*iou+.30*e+.20*broad+.12*den+.10*cen+.08*contrast
    reasons=[]
    if iou<.85: reasons.append('contorno divergente')
    x0,y0,x1,y1=info['original_bbox']
    if x0==0 or y0==0 or x1==im.width or y1==im.height: reasons.append('possivel corte no enquadramento')
    if e<.65: reasons.append('vincos internos divergentes')
    if broad<.60: reasons.append('distribuicao de pregas divergente')
    if f['edge_density']<.65*rf['edge_density']:reasons.append('poucos vincos visiveis / superficie lisa')
    if f['edge_density']>1.65*rf['edge_density']:reasons.append('excesso de vincos / ruido')
    if cen<.70:reasons.append('miolo divergente')
    if contrast<.60:reasons.append('contraste / iluminacao divergente')
    # overlay missing and extra fold edges; not a depth map
    overlay=np.uint8(a*255); missing=rf['ridge']&(ndi.distance_transform_edt(~f['ridge'])>3) if f['ridge'].any() else rf['ridge']; extra=f['ridge']&(ndi.distance_transform_edt(~rf['ridge'])>3)
    overlay[ndi.binary_dilation(missing,iterations=1)]=[235,55,65];overlay[ndi.binary_dilation(extra,iterations=1)]=[35,120,235]
    return dict(score=float(score),silhouette_iou=iou,fold_match=e,broad_fold_match=broad,edge_density=f['edge_density'],reference_edge_density=rf['edge_density'],center_similarity=cen,contrast_similarity=contrast,screening_flags=reasons,**info),Image.fromarray(overlay)

def render(v,f,tilt=0):
    # Orthographic painter preview: depth-sorted triangles, not exact occlusion rasterizer.
    import matplotlib;matplotlib.use('Agg')
    from matplotlib.figure import Figure
    from matplotlib.backends.backend_agg import FigureCanvasAgg
    from matplotlib.collections import PolyCollection
    a=np.deg2rad(tilt); rot=np.array([[1,0,0],[0,np.cos(a),-np.sin(a)],[0,np.sin(a),np.cos(a)]])
    p=v@rot.T; tri=p[f]; order=np.argsort(tri[:,:,2].mean(1)); norm=np.cross(tri[:,1]-tri[:,0],tri[:,2]-tri[:,0]); norm/=np.maximum(np.linalg.norm(norm,axis=1,keepdims=True),1e-12)
    shade=.46+.53*np.abs(norm@np.array([.25,-.35,.9028])); colors=np.repeat(shade[:,None],3,axis=1)
    fig=Figure(figsize=(3,3),dpi=100,facecolor='#ffd40c'); canvas=FigureCanvasAgg(fig); ax=fig.add_axes([0,0,1,1],facecolor='#ffd40c'); ax.add_collection(PolyCollection(tri[order,:,:2],facecolors=colors[order],edgecolors='none',antialiased=False)); lo=p[:,:2].min(0); hi=p[:,:2].max(0); center=(lo+hi)/2; rad=max((hi-lo).max()*.58,.01); ax.set_xlim(center[0]-rad,center[0]+rad);ax.set_ylim(center[1]-rad,center[1]+rad);ax.set_aspect('equal');ax.axis('off');canvas.draw();return Image.fromarray(np.asarray(canvas.buffer_rgba()).copy()).convert('RGB')

def save_comparison(items,output):
    n=len(items); cols=4; rows=math.ceil(n/cols); sheet=Image.new('RGB',(cols*218,rows*245),(27,37,48)); draw=ImageDraw.Draw(sheet)
    for i,(name,im) in enumerate(items):
        x=(i%cols)*218; y=(i//cols)*245; image=im.copy();image.thumbnail((208,208));sheet.paste(image,(x+(218-image.width)//2,y+4));draw.text((x+6,y+215),name[:36],fill='white')
    sheet.save(output)

def audit_frames(folder,out,ref):
    from bancada import garment,edges,audit
    from scipy.spatial import cKDTree
    v,f,uv,layer,fl,seam,op,n=garment(); e,_=edges(f); results=[]; pictures=[]
    for case in sorted(folder.glob('*')):
        if not case.is_dir():continue
        frames=[]
        for p in sorted(case.glob('frame_*.npz')):
            try:
                with np.load(p,allow_pickle=False) as ck: frame=int(ck['frame']); pos=ck['pos']; sig=str(ck['sig'])
                if pos.shape==v.shape and np.isfinite(pos).all():frames.append((frame,p,sig))
            except Exception:continue
        if not frames:continue
        sig=frames[-1][2];frames=[q for q in frames if q[2]==sig]; chosen=np.unique(np.linspace(0,len(frames)-1,min(13,len(frames))).round().astype(int)); rec=[]; prev=None; last=None
        for j in chosen:
            frame,p,_=frames[j]; pos=np.load(p,allow_pickle=False)['pos']; m=audit(pos,f,v,e)
            dist=cKDTree(pos[layer==1]).query(pos[layer==0])[0]; m.update(frame=frame,nearest_other_layer_p05_m=float(np.quantile(dist,.05)),near_other_layer_fraction=float(np.mean(dist<.0008)))
            if prev is not None: m['sampled_displacement_max_m_per_frame']=float(np.linalg.norm(pos-prev,axis=1).max()/max(frame-last,1))
            prev=pos;last=frame;rec.append(m)
        pos=prev; camera=[]
        for angle in (0,15,30):
            im=render(pos,f,angle); s,overlay=compare(ref,im);s['tilt_degrees']=angle;camera.append(s);im.save(out/f'{case.name}_vista_{angle}.png');overlay.save(out/f'{case.name}_erros_{angle}.png')
            if angle==0:pictures.append((case.name+' | '+str(round(s['score'],3)),im))
        gates=[]
        if max(m['edge_mean'] for m in rec)>.01:gates.append('comprimento medio > 1%')
        if max(m['area_mean'] for m in rec)>.02:gates.append('area media > 2%')
        if any(m['degenerate'] or m['below_ground'] for m in rec):gates.append('triangulos degenerados ou abaixo da mesa')
        results.append(dict(case=case.name,latest_frame=last,sampled_frames=rec,available_frames=len(frames),camera=camera,physical_flags=gates,status='reprovado_nas_amostras' if gates else 'inconclusivo_sem_auditoria_exata_de_colisao'))
    if pictures:save_comparison([('REFERENCIA',Image.open(ROOT/'data/referencia_recortada.png'))]+pictures,out/'comparativo.png')
    return results

def main():
    p=argparse.ArgumentParser();p.add_argument('--legacy',nargs='*',type=Path,default=[]);p.add_argument('--smoke',action='store_true');p.add_argument('--images',nargs='*',type=Path,default=[]);p.add_argument('--out',type=Path,default=None); args=p.parse_args();out=args.out or ROOT/'V53B_observador'/datetime.datetime.now().strftime('%Y%m%d_%H%M%S_%f');out.mkdir(parents=True,exist_ok=True)
    ri=Image.open(ROOT/'data/referencia_recortada.png');ref=normalize(ri); entries=[]; pictures=[('REFERENCIA',ri)]
    for path in args.legacy:
        with zipfile.ZipFile(path) as z:
            for n in sorted(z.namelist()):
                if not(n.startswith('modelos/') and n.endswith('.png') and '_erro_' not in n):continue
                im=Image.open(io.BytesIO(z.read(n))); s,overlay=compare(ref,im); key=path.stem+'_'+Path(n).stem;overlay.save(out/(key+'_erros.png'));entries.append(dict(source=path.name,model=n,**s));pictures.append((path.stem[8:11]+' '+Path(n).stem[:2]+' '+str(round(s['score'],3)),im))
    for i,path in enumerate(args.images):
        im=Image.open(path); s,overlay=compare(ref,im);overlay.save(out/f'captura_{i:03}_erros.png');entries.append(dict(source='captura_manual',model=path.name,**s));pictures.append((path.name,im))
    if entries:save_comparison(pictures,out/'comparativo_legado.png')
    physical=audit_frames(ROOT/'V53_progresso'/('teste' if args.smoke else 'casos'),out,ref)
    if not entries and not physical:raise SystemExit('Nenhum resultado encontrado. Execute a bancada ou informe --legacy ZIP.')
    report=dict(method='comparacao visual normalizada; sem prova de escala absoluta, profundidade ou colisao; limiares heuristicos',legacy=entries,newton=physical)
    (out/'auditoria.json').write_text(json.dumps(report,indent=2,ensure_ascii=False),encoding='utf8')
    dest=ROOT/'ARTEZAO_V53B_AUDITORIA.zip';tmp=dest.with_suffix('.tmp')
    with zipfile.ZipFile(tmp,'w',zipfile.ZIP_DEFLATED) as z:
        for file in sorted(out.glob('*')):
            if file.is_file():z.write(file,file.name)
        z.write(ROOT/'data/referencia_recortada.png','referencia_recortada.png')
    tmp.replace(dest);print(f'Auditoria: {len(entries)} imagens antigas; {len(physical)} casos Newton. {dest}')
if __name__=='__main__':main()
