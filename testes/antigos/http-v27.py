"""Verifica recursos completos, dependências locais e API em servidor real; sem browser."""
import json, pathlib, re, subprocess, sys, time, urllib.request, urllib.error, socket
root=pathlib.Path(__file__).resolve().parents[1]; web=root/'web'; files=[p for p in web.rglob('*') if p.is_file()]
imports=0
for p in list((web/'js').glob('*'))+list((web/'vendor/three/addons').rglob('*.js')):
 if p.suffix not in ['.js','.mjs']:continue
 for x in re.findall(r'''(?:\bfrom\s*|\bimport\s*\(\s*|\bimport\s+)['"]([^'"\n]+)['"]''',p.read_text(encoding='utf-8')):
  if x.startswith('.'): assert (p.parent/x).exists(),(p.name,x)
  elif x=='three':assert (web/'vendor/three/three.module.min.js').exists()
  elif x.startswith('three/addons/'):assert (web/'vendor/three/addons'/x.removeprefix('three/addons/')).exists()
  else:continue
  imports+=1
with socket.socket() as sock:sock.bind(('127.0.0.1',0));port=sock.getsockname()[1]
s=subprocess.Popen([sys.executable,str(root/'servidor.py'),'--porta',str(port),'--sem-navegador'],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
try:
 base=f'http://127.0.0.1:{port}/'
 for i in range(60):
  try:
   with urllib.request.urlopen(base+'api/saude',timeout=1) as r: health=json.load(r);break
  except OSError:time.sleep(.1)
 else:raise RuntimeError('servidor não abriu')
 assert health['ok'] and isinstance(health['gep'],bool)
 for f in files:
  with urllib.request.urlopen(base+f.relative_to(web).as_posix(),timeout=5) as r:
   assert r.status==200 and r.read()==f.read_bytes()
   if f.suffix in ('.js','.mjs'):assert r.headers.get_content_type() in ('text/javascript','application/javascript'),f
 with urllib.request.urlopen(base+'api/projetos') as r:assert isinstance(json.load(r),list)
 with urllib.request.urlopen(base+'api/grafo') as r:assert isinstance(json.load(r),dict)
 print(json.dumps({'arquivos_http':len(files),'imports_locais':imports,'api_get':3,'escopo':'integridade HTTP, não navegador'},ensure_ascii=False))
finally:s.terminate();s.wait(timeout=5)
