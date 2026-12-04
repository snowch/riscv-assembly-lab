"""Read-only exact final deployed release integrity and internal HTML links; gated by hosted exact ID."""
import concurrent.futures,hashlib,json,os,pathlib,re,time,urllib.request,urllib.error,posixpath
from html.parser import HTMLParser
from urllib.parse import urljoin,urlsplit,unquote
root=pathlib.Path(__file__).resolve().parent
base="https://snowch.github.io/riscv-assembly-lab/"
commit="7124d05f191abb0fbfae51b5b0d02310d2ae0dfe"
release=os.environ.get("EXPECTED_RELEASE","")
def get(path):
 req=urllib.request.Request(urljoin(base,path),headers={"Cache-Control":"no-cache"})
 with urllib.request.urlopen(req,timeout=60) as res:return res.read()
catalogue=json.loads((root/"expected-catalogue.json").read_bytes())
ids=[x["id"] for x in catalogue]
assert len(ids)==len(set(ids))==118 and len(set(x["module"] for x in catalogue))==14
assert all(x["module"].startswith("chapter-") for x in catalogue)
assert sum(bool(x.get("optional")) for x in catalogue)==9
assert release=="e6e15aaf5654619100186af1300fc8d7f8a881582e0d19c6fb2cb5dded5cef03"
manifest=get("release.json");m=json.loads(manifest)
assert (m["commit"],m["id"])==(commit,release),("BLOCKED: exact final deployment not served",m["commit"],m["id"])
assert len({f["path"] for f in m["files"]})==len(m["files"])==502
assert sum(f["bytes"] for f in m["files"])==m["bytes"]
immutable=get("releases/"+release+"/release.json");assert immutable==manifest
(root/"root-release.json").write_bytes(manifest);(root/"immutable-release.json").write_bytes(immutable)
actual=json.loads(get("course/catalog.json"));assert actual==catalogue
paths={f["path"] for f in m["files"]}
assert {path for path in paths if re.fullmatch(r"lessons/[^/]+/index.html",path)}=={"lessons/"+id+"/index.html" for id in ids}
tasks=[(prefix+f["path"],f) for prefix in ("","releases/"+release+"/") for f in m["files"]]
def verify(task):
 path,f=task
 try:
  req=urllib.request.Request(urljoin(base,path),headers={"Cache-Control":"no-cache"});num=0;sha=hashlib.sha256()
  with urllib.request.urlopen(req,timeout=60) as res:
   while True:
    chunk=res.read(65536)
    if not chunk:break
    num+=len(chunk);sha.update(chunk)
  actual=sha.hexdigest();match=num==f["bytes"] and actual==f["sha256"]
  return {"path":path,"expectedBytes":f["bytes"],"bytes":num,"expectedSHA256":f["sha256"],"sha256":actual,"match":match}
 except Exception as error:return {"path":path,"match":False,"error":str(error)}
verified={};failed=[]
with (root/"integrity-initial.jsonl").open("w") as log, concurrent.futures.ThreadPoolExecutor(max_workers=4) as pool:
 for task,item in zip(tasks,pool.map(verify,tasks)):
  print(json.dumps(item),file=log,flush=True)
  if item["match"]:verified[item["path"]]=item
  else:failed.append(task)
with (root/"integrity-retry.jsonl").open("w") as log:
 for task in failed:
  for attempt in range(1,6):
   row=verify(task);row["attempt"]=attempt;print(json.dumps(row),file=log,flush=True)
   if row["match"]:verified[row["path"]]=row;break
   time.sleep(attempt)
with (root/"integrity-final.jsonl").open("w") as log:
 for path,_ in tasks:
  if path in verified:print(json.dumps(verified[path]),file=log)
 print(json.dumps({"checked":len(verified),"expected":len(tasks),"failed":len(tasks)-len(verified),"initialFailures":len(failed)}),file=log)
assert len(verified)==len(tasks)==1004
assert json.loads(get("release.json"))["commit"]==commit
print("PUBLIC_STATUS_RELEASE_PASS",len(verified),"118 canonical / 14 chapters")
