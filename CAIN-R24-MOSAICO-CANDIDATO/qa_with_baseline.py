import argparse,re,shutil,json,hashlib,subprocess
from pathlib import Path
p=Path(__file__).parent;m=json.loads((p/"SOURCE-PATCH.json").read_text());sha=lambda b:hashlib.sha256(b).hexdigest()
a=argparse.ArgumentParser();a.add_argument("--baseline",required=True,type=Path);a.add_argument("--output",required=True,type=Path);q=a.parse_args()
src=q.baseline.resolve(strict=True);out=q.output.resolve()
assert not out.exists() and not out.is_relative_to(src)
assert sha((src/"js/app.js").read_bytes())==m["changed"]["js/app.js"]["before_sha"]
assert sha((src/"js/creative-mosaico-r19.mjs").read_bytes())==m["r19_module_sha"]
out.mkdir();(out/"package.json").write_text('{"type":"module"}');seen=set()
def copy(f):
 f=f.resolve()
 if f in seen:return
 if not f.is_relative_to(src) or f.suffix not in (".js",".mjs"):raise ValueError("Only code modules")
 seen.add(f);dst=out/f.relative_to(src);dst.parent.mkdir(parents=True,exist_ok=True);shutil.copyfile(f,dst)
 for x in re.findall(r'(?:from\s*|import\s*)[\'"](\.{1,2}/[^\'"]+)[\'"]',f.read_text(encoding="utf8")):copy(f.parent/x)
copy(src/"js/validacao-v17.mjs");copy(src/"js/evolucao.mjs");copy(src/"js/creative-mosaico-r19.mjs")
for f in (src/"js/cain-r19").rglob("*.js"):copy(f)
for rel,h in m["new_source"].items():
 if not rel.endswith(".mjs"):continue
 f=p/"new-source"/rel;assert sha(f.read_bytes())==h;dst=out/rel;dst.parent.mkdir(parents=True,exist_ok=True);shutil.copyfile(f,dst)
shutil.copyfile(p/"qa-native-code.mjs",out/"js/qa-native-code.mjs")
r=subprocess.run(["node",str(out/"js/qa-native-code.mjs")],capture_output=True,text=True,encoding="utf8",timeout=30)
if r.returncode:raise RuntimeError(r.stderr[-1000:])
(out/"PROOF.json").write_text(r.stdout,encoding="utf8");print(r.stdout)
