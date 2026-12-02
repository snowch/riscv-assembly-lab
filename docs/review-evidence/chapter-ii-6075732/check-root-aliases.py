import json,hashlib,urllib.request,concurrent.futures
from pathlib import Path
from urllib.parse import urljoin
base="https://snowch.github.io/riscv-assembly-lab/"
manifest=json.loads(Path(__file__).with_name("published-release.json").read_text())
version_id=manifest["id"]
def get(path):
 with urllib.request.urlopen(urllib.request.Request(urljoin(base,path),headers={"Cache-Control":"no-cache"}),timeout=45) as r:
  return r.read(),dict(r.headers)
catalog=json.loads(get("releases/"+version_id+"/course/catalog.json")[0])
ids=[i["id"] for i in catalog if i["module"]=="chapter-2"]
shared={"course/catalog.json","index.html","runner-host.js","course/lesson.js","course/arithmetic-observation.js","course/live-step-summary.js","vendor/runtime/riscv_emu_rust_wasm.js","vendor/runtime/riscv_emu_rust_wasm_bg.wasm"}
records=[r for r in manifest["files"] if r["path"] in shared or any(r["path"].startswith("lessons/"+i+"/") for i in ids)]
def check(r):
 try:
  data,headers=get(r["path"]); h=hashlib.sha256(data).hexdigest()
  ok=len(data)==r["bytes"] and h==r["sha256"]
  return {"path":r["path"],"match":ok,"expectedBytes":r["bytes"],"actualBytes":len(data),"expectedSha256":r["sha256"],"actualSha256":h,"etag":headers.get("ETag",headers.get("etag")),"age":headers.get("Age",headers.get("age"))}
 except Exception as e:return {"path":r["path"],"match":False,"error":str(e)}
with concurrent.futures.ThreadPoolExecutor(max_workers=4) as pool:
 results=list(pool.map(check,records))
print(json.dumps({"commit":manifest["commit"],"id":version_id,"checks":results},indent=2))
