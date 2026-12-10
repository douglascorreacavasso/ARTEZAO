"""Validate stored trajectories and OBJ connectivity; not a collision test."""
import json,hashlib
from pathlib import Path
import numpy as np
R=Path(__file__).resolve().parent
T=np.load(R/'resultados/topologia.npz'); F=T['shell_faces']; N=len(T['shell_uv']); counts=[]
for i in range(1,21):
 p=R/'resultados'/f'V{i:02}'; d=np.load(p/'trajetoria.npz'); a=d['positions']; assert a.shape==(43,len(T['rest']),3) and np.isfinite(a).all(); vs=[]; fs=[]
 for line in (p/'final.obj').open():
  if line.startswith('v '):vs.append([float(s) for s in line.split()[1:]])
  elif line.startswith('f '):fs.append([int(s.split('/')[0])-1 for s in line.split()[1:]])
 f=np.asarray(fs); assert len(vs)==N and len(f)==len(F) and f.min()>=0 and f.max()<N
 # OBJ exporter groups triangles by layer. Compare that same ordering.
 expected=np.concatenate([F[T['shell_face_layer']==k] for k in range(3)])
 assert np.array_equal(f,expected)
 counts.append(dict(variant=p.name,states=len(a),vertices=N,faces=len(f),fixed_connectivity=True,sha256=hashlib.sha256((p/'final.obj').read_bytes()).hexdigest()))
(R/'verificacao_obj.json').write_text(json.dumps(counts,indent=2));print('Verified',len(counts),'OBJ files and 860 poses; no collision certification.')
