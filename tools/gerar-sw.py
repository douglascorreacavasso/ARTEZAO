"""Regera a lista de arquivos offline do web/sw.js (celular sem internet). Uso: python tools/gerar-sw.py"""
from pathlib import Path
import re,datetime
web=Path(__file__).resolve().parents[1]/'web';sw=web/'sw.js'
arqs=['./']+sorted('./'+p.relative_to(web).as_posix() for p in web.rglob('*') if p.is_file() and p.name!='sw.js' and not p.name.startswith('.') and not (p.parent.name=='malhas-v61' and p.suffix=='.bin'))
s=sw.read_text(encoding='utf-8')
s=re.sub(r'const CACHE=PREFIX\+"[^"]*";','const CACHE=PREFIX+"'+datetime.date.today().strftime('%Y%m%d')+'";',s)
s=re.sub(r'const ASSETS=\[.*?\];','const ASSETS='+repr(arqs).replace("'",'"')+';',s,flags=re.S)
sw.write_text(s,encoding='utf-8');print(len(arqs),'arquivos no cache offline')
