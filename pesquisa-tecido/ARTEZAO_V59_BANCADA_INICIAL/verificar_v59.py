"""Read exported OBJ and check exact topology/positions against saved states."""
from pathlib import Path
import json,numpy as np
from PIL import Image,ImageDraw
from relevo import proof
R=Path(__file__).resolve().parent;best=json.loads((R/'relatorio.json').read_text())['best']['variant'];folder=R/'v59_resultados'/best;d=np.load(folder/'trajetoria.npz');t=np.load(R/'v59_resultados/topologia.npz');F=t['faces'];layer=t['layer'];expected=np.concatenate([F[layer==k] for k in [0,1,2]])
report={}
for i in [1,4,6,9]:
 p=folder/f'etapa_{i:02}.obj';v=[];f=[]
 for line in p.open():
  if line.startswith('v '):v.append([float(x) for x in line.split()[1:]])
  elif line.startswith('f '):f.append([int(x.split('/')[0])-1 for x in line.split()[1:]])
 v=np.array(v);v=v[:,[0,2,1]];v[:,1]*=-1;f=np.array(f);err=float(np.max(abs(v-d['positions'][i-1])));assert np.array_equal(f,expected) and err<1e-7
 report[str(i)]={'vertices':len(v),'triangles':len(f),'max_abs_coordinate_error_m':err,'topology_match':True}
 if i==4:
  board=Image.new('RGB',(1728,2*834+48),'#202833');dr=ImageDraw.Draw(board)
  for j,(w,o) in enumerate([(False,False),(True,False),(False,True),(True,True)]):board.paste(proof(v,np.ascontiguousarray(f,dtype=np.int32),w,o),(j%2*864,j//2*834))
  dr.text((10,1685),f'OBJ reaberto | {best} / etapa 04 | {len(v)} vertices / {len(f)} triangulos | solido / arame',fill='white');board.save(R/'prova_obj_etapa04.png')
(R/'verificacao_obj.json').write_text(json.dumps(report,indent=2));print(report)
