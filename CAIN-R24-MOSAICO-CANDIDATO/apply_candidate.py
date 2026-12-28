import argparse,json,hashlib,shutil
from pathlib import Path
p=Path(__file__).parent;m=json.loads((p/"SOURCE-PATCH.json").read_text(encoding="utf8"));sha=lambda b:hashlib.sha256(b).hexdigest()
a=argparse.ArgumentParser();a.add_argument("--baseline",required=True,type=Path);a.add_argument("--output",required=True,type=Path);z=a.parse_args();root=z.baseline.resolve(strict=True);out=z.output.resolve()
if out.exists() or out.is_relative_to(root):raise ValueError("Output must be isolated and new")
raw=(root/"js/app.js").read_bytes();assert sha(raw)==m["changed"]["js/app.js"]["before_sha"]
assert sha((root/"js/creative-mosaico-r19.mjs").read_bytes())==m["r19_module_sha"]
changed=raw.replace(b"creative-mosaico-r19.mjs",b"creative-mosaico-r24.mjs").replace(b"CAIN R19",b"CAIN R24")
dollar=bytes([36]);changed=changed.replace(b"CAIN R24: "+dollar+b"{batch.proposals.length}",dollar+b"{batch.engine}: "+dollar+b"{batch.proposals.length}")
assert sha(changed)==m["changed"]["js/app.js"]["after_sha"]
raw_sw=(root/"sw.js").read_bytes();assert sha(raw_sw)==m["changed"]["sw.js"]["before_sha"]
new_sw=raw_sw.replace(b"37-1-cain-candidate",b"37-2-cain-candidate").replace(b'"./js/creative-mosaico-r19.mjs",',b'"./js/creative-mosaico-r24.mjs","./js/mosaic-r24-planner.mjs","./js/creative-mosaico-r19.mjs",')
assert sha(new_sw)==m["changed"]["sw.js"]["after_sha"]
for rel,h in m["new_source"].items():assert sha((p/"new-source"/rel).read_bytes())==h and not (root/rel).exists()
(out/"js").mkdir(parents=True);(out/"js/app.js").write_bytes(changed);(out/"sw.js").write_bytes(new_sw)
for rel,h in m["new_source"].items():
 dst=out/rel;dst.parent.mkdir(parents=True,exist_ok=True);shutil.copyfile(p/"new-source"/rel,dst);assert sha(dst.read_bytes())==h
print("PASS incremental code only; no installation")
