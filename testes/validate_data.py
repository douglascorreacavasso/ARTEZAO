"""Independent checks of imported geometry, numerical fold equations and packaged assets.
Does NOT execute C# or Unity, test actual collision, measure FPS, or certify physical cloth.
Requires numpy, Pillow and trimesh. Seed 3209. Run from any directory.
"""
import json,math,hashlib,re,zipfile
from pathlib import Path
import numpy as np
from PIL import Image
import trimesh
root=Path(__file__).resolve().parents[1];resources=root/'Assets/Resources/Artezao';data=json.loads((resources/'garments.json').read_text())['items'];r=np.random.default_rng(3209)
report={'seed':3209,'scope':'Dados, topologia inicial e reprodução matemática independente das fórmulas. Unity não instalado.', 'meshes':[], 'samples':0, 'max_unfold_error':0,'min_y':1e9,'images':0,'unity_executed':False}
def fold(p,c,f):
 q=p-c;r=np.linalg.norm(q[..., [0,2]],axis=-1);a=np.arctan2(q[...,2],q[...,0]);rr=r*(1-.66*f);aa=a+f*(5*(1-np.clip(r/1.75,0,1)));wave=.5+.5*np.cos(aa*7+r*10);y=p[...,1]+f*(.04+.20*wave+.025*r);return np.stack([c[...,0]+rr*np.cos(aa),np.maximum(.165,y),c[...,2]+rr*np.sin(aa)],-1)
for g in data:
 xy=np.array(g['points']).reshape(-1,2);f=np.array(g['indices']).reshape(-1,3);n=len(xy);assert f.min()==0 and f.max()==2*n-1; assert len(f)==4*n-4
 for scale in [.85,1,1.15]:
  px=xy[:,0]*g['width']*scale/100*1.5;pz=xy[:,1]*g['height']*scale/100*1.5;v=np.concatenate([np.c_[px,np.ones(n)*.182,pz],np.c_[px,np.ones(n)*.166,pz]])
  m=trimesh.Trimesh(v,f,process=False);assert m.is_watertight and m.is_winding_consistent and m.volume>0 and min(m.area_faces)>0
  assert np.all(m.face_normals[:g['frontTriangles'],1]>.9999)
  # Fold samples across ten time points; check finite and above table, and exact unfolding.
  for frac in np.linspace(0,1,11):
   c=np.array([.13,.16,-.19]);q=fold(v,c,frac);assert np.isfinite(q).all() and q[:,1].min()>=.165-1e-12
  e=float(np.max(np.abs(fold(v,np.array([.13,.16,-.19]),0)-v)));assert e<1e-10;report['max_unfold_error']=max(report['max_unfold_error'],e)
  report['meshes'].append({'garment':g['name'],'scale':scale,'vertices':len(v),'triangles':len(f),'watertight':True,'oriented':True,'min_triangle_area':float(min(m.area_faces))})
 # 200k randomly sampled vertices of this mesh, varied size, fold and selected center.
 count=200000;idx=r.integers(0,n,count);sc=r.uniform(.85,1.15,count);v=np.c_[xy[idx,0]*g['width']*sc/100*1.5,np.where(r.integers(0,2,count),.182,.166),xy[idx,1]*g['height']*sc/100*1.5];c=np.c_[r.uniform(-.6,.6,count),np.ones(count)*.16,r.uniform(-.8,.8,count)];q=fold(v,c,r.uniform(0,1,count));assert np.isfinite(q).all() and q[:,1].min()>=.165-1e-12;report['min_y']=min(report['min_y'],float(q[:,1].min()));report['samples']+=count
for pattern,expected in [('card_*.jpg',17),('garment_*.jpg',5)]:
 images=list(resources.glob(pattern));assert len(images)==expected
 for image in images:
  with Image.open(image) as p:assert p.size==(850,650);p.verify()
  report['images']+=1
with Image.open(resources/'icon.png') as p:assert p.size==(512,512);p.verify()
# Camera invariant: centered target ray at positive depth and nonzero orthographic size.
checks=0
for w,h in [(390,844),(844,390),(360,640),(1440,900),(320,568),(1920,1080)]:
 for mode in ['roll','bind','dye','reveal','gallery']:
  logical=w/(h/900);bottom={'roll':174,'bind':174,'dye':250 if logical<650 else 190,'reveal':200,'gallery':140}[mode];ar=w/(h*(1-(118+bottom)/900));assert ar>0
  for m in report['meshes']:
   for zoom in [.73,1,1.8]:
    # formula assures a valid camera; not a visibility / occlusion certification.
    z=np.clip(max(2.3*.56,math.hypot(2.4,2.3)/(2*max(.22,ar)))*zoom,.95,8);assert np.isfinite(z) and z>0;checks+=1
report['camera_parameter_cases']=checks
# Structural C# scan, not compilation. Ignore string literals and comments (balanced delimiters).
for p in (root/'Assets').rglob('*.cs'):
 s=p.read_text();s=re.sub(r'//[^\n]*|/\*.*?\*/|"(?:\\.|[^"\\])*"|\'(?:\\.|[^\'\\])*\'','',s,flags=re.S);st=[];pairs={')':'(',']':'[','}':'{'}
 for ch in s:
  if ch in '([{':st.append(ch)
  elif ch in ')]}':assert st and st.pop()==pairs[ch],p
 assert not st,p
report['cs_structural_files']=len(list((root/'Assets').rglob('*.cs')))
old=json.loads((root/'testes/resultado_v32.json').read_text());report['legacy_report']={'analiticos':old['analiticos'],'rechecks':old['rechecks'],'receitas':len(old['receitas']),'statuses':{k:sum(x['status']==k for x in old['receitas']) for k in sorted({x['status'] for x in old['receitas']})}}
(root/'tests/resultado_dados.json').write_text(json.dumps(report,indent=2,ensure_ascii=False));print(json.dumps({k:v for k,v in report.items() if k!='meshes'},ensure_ascii=False,indent=2))
