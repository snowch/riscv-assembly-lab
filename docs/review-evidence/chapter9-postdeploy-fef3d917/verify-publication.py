"""Read-only exact deployed Pages root + immutable payload identity."""
import concurrent.futures,hashlib,json,pathlib,urllib.request
from urllib.parse import urljoin
root=pathlib.Path(__file__).resolve().parent
base="https://snowch.github.io/riscv-assembly-lab/"
commit="fef3d9172e1a57e43826a1d440077c0b72b1dddc"
release="aafec7dd30506ac608f3a8392e858c285ab5f1ec3c2740ccc51c191c81618b4d"
def get(path):
 req=urllib.request.Request(urljoin(base,path),headers={"Cache-Control":"no-cache"})
 with urllib.request.urlopen(req,timeout=60) as res:return res.read()
manifest=get("release.json");m=json.loads(manifest)
assert (m["commit"],m["id"])==(commit,release),(m["commit"],m["id"])
expected=json.loads((root/"expected-release.json").read_bytes())
assert m["files"]==expected["files"],"exact prior tested payload differs"
assert len({f["path"] for f in m["files"]})==len(m["files"])==441
assert sum(f["bytes"] for f in m["files"])==m["bytes"]
immutable=get("releases/"+release+"/release.json");assert json.loads(immutable)==m
(root/"root-release.json").write_bytes(manifest);(root/"immutable-release.json").write_bytes(immutable)
catalogue=json.loads(get("course/catalog.json"));assert catalogue==json.loads((root/"expected-catalogue.json").read_bytes())
assert len(catalogue)==110 and len({x["module"] for x in catalogue})==20
ids=["compressed-mixed-width","zbb-bit-operations","vector-length","vector-load-add-store","vector-mask-strip-mining","scalar-vector-add"]
assert [x["id"] for x in catalogue if x["module"]=="chapter-9"]==ids
assert all("lessons/"+x+"/index.html" in {f["path"] for f in m["files"]} for x in ids)
print(json.dumps({"commit":commit,"release":release,"payloads":len(m["files"]),"catalogue":len(catalogue),"ix":ids}),flush=True)
tasks=[(prefix+f["path"],f) for prefix in ("","releases/"+release+"/") for f in m["files"]]
def verify(task):
 path,f=task
 try:
  req=urllib.request.Request(urljoin(base,path),headers={"Cache-Control":"no-cache"})
  num=0;sha=hashlib.sha256()
  with urllib.request.urlopen(req,timeout=60) as res:
   while True:
    chunk=res.read(65536)
    if not chunk:break
    num+=len(chunk);sha.update(chunk)
  actual=sha.hexdigest()
  return {"path":path,"expectedBytes":f["bytes"],"bytes":num,"expectedSHA256":f["sha256"],"sha256":actual,"match":num==f["bytes"] and actual==f["sha256"]}
 except Exception as error:return {"path":path,"match":False,"error":str(error)}
failed=0
with concurrent.futures.ThreadPoolExecutor(max_workers=4) as pool:
 for item in pool.map(verify,tasks):
  print(json.dumps(item),flush=True);failed+=not item["match"]
print(json.dumps({"checked":len(tasks),"failed":failed}),flush=True)
assert not failed
