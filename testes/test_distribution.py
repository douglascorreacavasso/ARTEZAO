"""Static/packaging tests only. Does not execute Unity, ISCC, or GitHub Actions."""
import importlib.util,json,re,tempfile,unittest
from pathlib import Path
import yaml
ROOT=Path(__file__).resolve().parents[1]
spec=importlib.util.spec_from_file_location('sitebuilder',ROOT/'Distribuicao/montar_site.py');m=importlib.util.module_from_spec(spec);spec.loader.exec_module(m)
class Tests(unittest.TestCase):
 def test_legacy(self):
  base=ROOT;self.assertTrue((base/'web/index.html').exists());self.assertTrue((base/'testes/resultado_v32.json').exists());self.assertTrue((base/'docs/MANUAL.md').exists());self.assertGreaterEqual(len(list((base/'docs/prints').rglob('*.png'))),100)
 def test_root(self):
  for name in ['index.html','.nojekyll','README.md','CHANGELOG.md','CONTRIBUTING.md','SECURITY.md','THIRD_PARTY_NOTICES.md','.gitignore','web/index.html','testes/v32.mjs','servidor.py','Instalar-Artezao-Web-x64.exe','SHA256SUMS.txt','GERAR_INSTALADOR.ps1','Assets','Packages','ProjectSettings']:
   self.assertTrue((ROOT/name).exists(),name)
  self.assertIn('<base href="./web/">',(ROOT/'index.html').read_text());self.assertIn('id="grade-atelies"',(ROOT/'index.html').read_text());self.assertFalse((ROOT/'ARTEZAO.bat').exists())
  with tempfile.TemporaryDirectory() as t:
   out=Path(t)/'public';m.build(out=out)
   self.assertEqual(json.loads((out/'release.json').read_text())['status'],'source-only')
   for n in ['index.html','web/index.html','site/site.js','Instalar-Artezao-Web-x64.exe','SHA256SUMS.txt','docs/MANUAL.md','.nojekyll']:
    self.assertTrue((out/n).is_file(),n)
   for n in ['Assets','testes','servidor.py','dados','.github','jogar']:
    self.assertFalse((out/n).exists(),n)
 def test_iss(self):
  s=(ROOT/'Distribuicao/Artezao.iss').read_text(encoding='utf-8-sig');self.assertIn('Source: "..\\Builds\\Windows\\*"',s);self.assertIn('recursesubdirs',s);self.assertIn('Filename: "{app}\\Artezao.exe"',s);self.assertNotIn('ARTEZAO.bat',s);self.assertNotIn('[UninstallDelete]',s);self.assertTrue((ROOT/'Distribuicao/Artezao.ico').is_file())
 def test_workflows(self):
  paths=list((ROOT/'.github/workflows').glob('*.yml'));self.assertGreaterEqual(len(paths),3)
  for p in paths:
   d=yaml.load(p.read_text(),Loader=yaml.BaseLoader);self.assertIn('on',d);self.assertIn('jobs',d)
  d=yaml.load((ROOT/'.github/workflows/compilar-unity.yml').read_text(),Loader=yaml.BaseLoader);self.assertEqual(d['on']['workflow_dispatch']['inputs']['publicar']['default'],'false');self.assertEqual(d['jobs']['release']['needs'],['unity','instalador']);self.assertIn('inputs.publicar',d['jobs']['pages']['if'])
  for x in d['jobs']['unity']['strategy']['matrix']['include']:
   self.assertIn(x['method'].split('.')[-1]+'()', (ROOT/'Assets/Editor/ArtezaoBuild.cs').read_text())
 def test_site(self):
  self.assertEqual(json.loads((ROOT/'release.json').read_text())['status'],'source-only')
  with tempfile.TemporaryDirectory() as t:
   p=Path(t);w=p/'web';w.mkdir();(w/'index.html').write_text('fixture')
   with self.assertRaises(ValueError):m.build(w,'owner/repo','v33.0.0-preview.1',p/'site')
   (w/'Build').mkdir();(w/'Build/fixture.data').write_bytes(b'test fixture, not Unity')
   with self.assertRaises(ValueError):m.build(w,'../../evil','v33.0.0',p/'site')
   m.build(w,'owner/repo','v33.0.0-preview.1',p/'site');a=json.loads((p/'site/release.json').read_text());self.assertEqual(a['windows'],'https://github.com/owner/repo/releases/download/v33.0.0-preview.1/Artezao-Instalador-Windows-x64.exe');self.assertTrue((p/'site/jogar/Build/fixture.data').is_file());self.assertTrue((p/'site/.nojekyll').is_file())
   with self.assertRaises(FileExistsError):m.build(w,'owner/repo','v33.0.0',p/'site')
if __name__=='__main__':unittest.main(verbosity=2)
