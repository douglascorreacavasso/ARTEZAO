"""Exporta as seis trajetórias V65 calculadas para o carregador web V61.
Sem vídeo pessoal; --calcular reconstrói as poses na CPU.
"""
from pathlib import Path
import argparse, hashlib, json, os, sys
import numpy as np
ROOT = Path(__file__).resolve().parents[1]
LAB = ROOT/'pesquisa-tecido'/'ARTEZAO_V60_CONTROLE_SUAVE'
NAMES = ['LEVE','MEDIO','FORTE','PROGRESSIVO','PONTAS_LIVRES','ALINHADO']
parser=argparse.ArgumentParser(description=__doc__)
parser.add_argument('--origem',type=Path,default=LAB/'resultados65')
parser.add_argument('--calcular',action='store_true')
a=parser.parse_args(); source=a.origem.resolve()
if a.calcular:
    os.environ['ARTEZAO_V65_OUT']=str(source)
    sys.path.insert(0,str(LAB))
    import v65_uniforme as lab
    for spec in lab.VARS:
        lab.run_variant(spec)
web=ROOT/'web'/'malhas-v61'; mf=web/'manifest.json'; manifest=json.loads(mf.read_text()); quantum=manifest['quantum']; n=manifest['vertices']
assert len((web/'faces.bin').read_bytes())==manifest['triangles']*12
assert len((web/'uv.bin').read_bytes())==n*8
sys.path.insert(0,str(LAB)); import v58 as model
assert np.array_equal(np.fromfile(web/'faces.bin',dtype='<u4').reshape(-1,3),model.SF)
assert np.allclose(np.fromfile(web/'uv.bin',dtype='<f4').reshape(-1,2),model.SU,atol=1e-7,rtol=0)
for i,name in enumerate(NAMES,1):
    folder=source/f'V65_{i:02}_{name}'; id=f'v65-v{i:02}'
    with np.load(folder/'trajetoria.npz',allow_pickle=False) as data:
        p=data['positions']; frames=data['frames'].tolist()
    assert p.shape==(20,n,3) and np.isfinite(p).all(),id
    p=p[:,:,[0,2,1]].astype('float64'); p[:,:,2]*=-1
    codes=np.rint(p/quantum); assert np.max(np.abs(codes))<=32767,id
    raw=codes.astype('<i2').tobytes(); err=float(np.max(np.abs(codes*quantum-p)))
    assert err<=quantum/2+1e-10
    (web/(id+'.bin')).write_bytes(raw)
    manifest['models'][id]={'file':id+'.bin','version':65,'variant':name,'frames':20,'referenceFrames':frames,'maxQuantizationErrorM':err,'sha256':hashlib.sha256(raw).hexdigest()}
    print(id,len(raw),err)
mf.write_text(json.dumps(manifest,indent=2)+'\n')
