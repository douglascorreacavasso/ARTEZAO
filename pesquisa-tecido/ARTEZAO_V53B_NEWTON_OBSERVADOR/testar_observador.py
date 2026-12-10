import tempfile,json
from pathlib import Path
import numpy as np
from PIL import Image,ImageDraw
from observador import normalize,compare,audit_frames,ROOT
from bancada import garment,atomic_npz
r=Image.open(ROOT/'data/referencia_recortada.png'); ref=normalize(r)
ident,_=compare(ref,r); assert ident['score']>.999
flat=Image.new('RGB',(167,167),(255,212,12));ImageDraw.Draw(flat).ellipse((10,10,157,157),fill=(235,235,235));d,_=compare(ref,flat);assert d['score']<.5 and d['fold_match']==0
v,f,*_=garment()
with tempfile.TemporaryDirectory() as t:
 root=Path(t); case=root/'cases'/'fixture';case.mkdir(parents=True); out=root/'out';out.mkdir()
 for frame,p in [(1,v),(2,v.copy()),(3,v*1.2)]:atomic_npz(case/f'frame_{frame:05}.npz',pos=p,vel=np.zeros_like(p),frame=frame,sig='fixture')
 (case/'frame_00004.npz').write_bytes(b'corrupted')
 a=audit_frames(root/'cases',out,ref);assert len(a)==1 and a[0]['latest_frame']==3 and len(a[0]['camera'])==3 and a[0]['physical_flags'];assert a[0]['sampled_frames'][0]['edge_mean']<1e-6
 print(json.dumps({'reference_self':ident['score'],'flat_disk':d['score'],'synthetic_checkpoint_test':a[0]['status'],'latest_valid_frame':a[0]['latest_frame']},indent=2))
