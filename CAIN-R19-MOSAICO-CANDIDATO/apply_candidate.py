"""Apply only to a new isolated copy of the exact baseline; never install."""
import argparse,hashlib,pathlib,shutil,json
p=pathlib.Path(__file__).parent; d=json.loads((p/'SOURCE-PATCH.json').read_text(encoding='utf8'));sh=lambda b:hashlib.sha256(b).hexdigest()
a=argparse.ArgumentParser();a.add_argument('--baseline',required=True,type=pathlib.Path);a.add_argument('--output',required=True,type=pathlib.Path);q=a.parse_args();s=q.baseline.resolve(strict=True);o=q.output.resolve();assert s.is_dir() and not o.exists() and not o.is_relative_to(s),'isolated output required'
for n,v in d['changed'].items():assert sh((s/n).read_bytes())==v['before_sha'],'baseline changed: '+n
for n,v in d['new_source'].items():assert sh((p/'new-source'/n).read_bytes())==v and not (s/n).exists(),'source collision: '+n
assert not any(x.is_symlink() or x.is_junction() for x in s.rglob('*')),'reparse source refused'
shutil.copytree(s,o/d['subdirectory']);root=o/d['subdirectory']
for n,v in d['changed'].items():
 f=root/n;lines=f.read_bytes().decode('utf8').replace('\r\n','\n').splitlines(keepends=True)
 for op in reversed(v['operations']):lines[op['start']:op['end']]=op['replacement']
 text=''.join(lines);payload=(text.replace('\n','\r\n') if v['output_line_ending']=='CRLF' else text).encode('utf8');assert sh(payload)==v['after_sha'],n;f.write_bytes(payload)
for n,h in d['new_source'].items():
 f=root/n;f.parent.mkdir(parents=True,exist_ok=True);shutil.copyfile(p/'new-source'/n,f);assert sh(f.read_bytes())==h
shutil.copyfile(p/'qa_native_browser.py',o/'qa_native_browser.py');print('Verified source overlay; no install or live write')
