"""Reabre OBJ e renderiza diretamente dos dados lidos do arquivo."""
from pathlib import Path
import hashlib,json,numpy as np
from PIL import Image,ImageDraw
from relevo import proof
R=Path(__file__).resolve().parent; P=R/'resultados'
def read_obj(path):
 v=[];f=[]
 for line in path.read_text().splitlines():
  a=line.split()
  if not a:continue
  if a[0]=='v':v.append(list(map(float,a[1:4])))
  if a[0]=='f':f.append([int(x.split('/')[0])-1 for x in a[1:]])
 v=np.array(v);return np.c_[v[:,0],-v[:,2],v[:,1]],np.array(f,dtype=np.int32)
report={};board=Image.new('RGB',(1728,1748),'#202833');draw=ImageDraw.Draw(board)
for row,k in enumerate([2,3]):
 fn=P/f'V{k}_final.obj';v,f=read_obj(fn);d=np.load(P/f'V{k}_trajetoria.npz');assert np.isfinite(d['positions']).all();assert np.isfinite(v).all();assert f.min()==0 and f.max()<len(v);assert np.array_equal(f,d['faces']);err=float(abs(v-d['positions'][-1]).max());assert err<1e-6
 report[f'V{k}']=dict(vertices=len(v),faces=len(f),quadros=len(d['positions']),max_delta_obj_npz=err,sha256_obj=hashlib.sha256(fn.read_bytes()).hexdigest())
 for col,wire in enumerate([False,True]):
  im=proof(v,f,wire=wire,oblique=True);im.save(P/f'V{k}_OBJ_reaberto_{"arame" if wire else "solido"}.png');x=col*864;y=row*874;draw.text((x+10,y+12),f'V{k} | OBJ REABERTO | {"ARAME" if wire else "SOLIDO"} | VISTA OBLIQUA',fill='white');board.paste(im,(x,y+40))
board.save(R/'prova_obj_reaberto.png');(P/'verificacao.json').write_text(json.dumps(report,indent=2));print(json.dumps(report,indent=2))
