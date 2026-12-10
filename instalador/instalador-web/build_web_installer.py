"""Compile Windows x64 preview from local web sources, no dependency downloads.
Developer needs Go 1.23+, Python 3, clang only if regenerating the included icon COFF.
"""
from pathlib import Path
import os,subprocess,tempfile,zipfile,hashlib,shutil
root=Path(__file__).resolve().parents[2];src=Path(__file__).resolve().parent
out=root/'instalador'/'saida'/'Instalar-Artezao-Windows-x64.exe';out.parent.mkdir(parents=True,exist_ok=True);env=dict(os.environ,GOOS='windows',GOARCH='amd64',CGO_ENABLED='0',GOTOOLCHAIN='local')
def build(pkg,target):subprocess.run(['go','build','-trimpath','-ldflags=-s -w -H windowsgui','-o',str(target),pkg],cwd=src,env=env,check=True)
with tempfile.TemporaryDirectory() as td:
 tmp=Path(td);launcher=tmp/'Artezao.exe';build('./launcher',launcher)
 shutil.copy2(root/'instalador/TERMOS-DE-USO.txt',src/'setup/termos.txt')
 payload=src/'setup/payload.zip'
 with zipfile.ZipFile(payload,'w',zipfile.ZIP_DEFLATED,compresslevel=9) as z:
  for p in sorted((root/'web').rglob('*')):
   if p.is_file():z.write(p,p.relative_to(root).as_posix())
  for p,n in [(launcher,'Artezao.exe'),(root/'instalador/Artezao.ico','Artezao.ico'),(root/'instalador/TERMOS-DE-USO.txt','TERMOS-DE-USO.txt'),(src/'Desinstalar.ps1','Desinstalar.ps1'),(root/'THIRD_PARTY_NOTICES.md','THIRD_PARTY_NOTICES.md')]:z.write(p,n)
  z.write(root/'docs/MANUAL.md','MANUAL.md')
 with zipfile.ZipFile(payload) as z:assert z.testzip() is None;print('payload:',len(z.namelist()),'files')
 build('./setup',out)
 sha=hashlib.sha256(out.read_bytes()).hexdigest();(root/'instalador'/'saida'/'SHA256SUMS.txt').write_text(f'{sha}  {out.name}\n',encoding='ascii');print(out.name,out.stat().st_size,sha)
