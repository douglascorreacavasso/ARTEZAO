"""Publica apenas os recursos públicos. Sem --web, monta a página raiz e a versão anterior."""
import argparse,json,re,shutil
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
def build(web=None,repo=None,tag=None,out=None):
    if out is None: raise ValueError('Saída obrigatória')
    out=Path(out).resolve()
    if out.exists():raise FileExistsError('Use uma pasta de saída nova')
    if web is not None:
        web=Path(web).resolve()
        if not re.fullmatch(r'[\w.-]+/[\w.-]+',repo or '') or not re.fullmatch(r'v[\w.-]+',tag or ''):raise ValueError('repo/tag inválido')
        if not (web/'index.html').is_file() or not (web/'Build').is_dir() or not any((web/'Build').iterdir()):raise ValueError('Build Web incompleto')
        if out==web or web in out.parents:raise ValueError('Saída dentro da build')
    elif repo or tag:raise ValueError('repo/tag exigem build Web')
    out.mkdir(parents=True)
    for name in ('index.html','README.md','.nojekyll'):
        shutil.copy2(ROOT/name,out/name)
    shutil.copytree(ROOT/'site',out/'site')
    shutil.copytree(ROOT/'web',out/'web')
    for name in ('Instalar-Artezao-Web-x64.exe','SHA256SUMS.txt'):
        if (ROOT/name).is_file():shutil.copy2(ROOT/name,out/name)
    # Documentação e prints públicos; não incluir backups, fontes de desenvolvimento ou testes.
    (out/'docs').mkdir()
    for p in (ROOT/'docs').glob('*.md'):
        shutil.copy2(p,out/'docs'/p.name)
    shutil.copy2(ROOT/'docs/vitrine-ilustracoes.jpg',out/'docs/vitrine-ilustracoes.jpg')
    shutil.copytree(ROOT/'docs/prints',out/'docs/prints')
    d={'status':'source-only'}
    if web is not None:
        shutil.copytree(web,out/'jogar')
        release=f'https://github.com/{repo}/releases/tag/{tag}'
        d={'status':'preview','tag':tag,'web':'./jogar/','release':release,'windows':f'https://github.com/{repo}/releases/download/{tag}/Artezao-Instalador-Windows-x64.exe'}
    (out/'release.json').write_text(json.dumps(d,indent=2),encoding='utf-8')
if __name__=='__main__':
    p=argparse.ArgumentParser();p.add_argument('--web');p.add_argument('--repo');p.add_argument('--tag');p.add_argument('--out',required=True);a=p.parse_args();build(a.web,a.repo,a.tag,a.out)
