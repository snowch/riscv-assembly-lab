"""Read-only exact deployed X root + immutable payload identity; no pre-deploy smoke."""
import concurrent.futures,hashlib,json,os,pathlib,re,time,urllib.request
from urllib.parse import urljoin
root=pathlib.Path(__file__).resolve().parent
base="https://snowch.github.io/riscv-assembly-lab/"
commit=os.environ["EXPECTED_COMMIT"]
assert re.fullmatch(r"[0-9a-f]{40}",commit)
expected=json.loads((root/"expected-release.json").read_bytes())
release=expected["id"]
assert release=="b796b9591158f32683a78673792ed8a93e975fdd89296e3041223ece29168537"
def get(path):
 req=urllib.request.Request(urljoin(base,path),headers={"Cache-Control":"no-cache"})
 with urllib.request.urlopen(req,timeout=60) as res:return res.read()
manifest=get("release.json");m=json.loads(manifest)
assert (m["commit"],m["id"])==(commit,release),("BLOCKED: exact X deployment not served",m["commit"],m["id"])
assert m["files"]==expected["files"]
assert len({f["path"] for f in m["files"]})==len(m["files"])==466
assert sum(f["bytes"] for f in m["files"])==m["bytes"]
immutable=get("releases/"+release+"/release.json");assert immutable==manifest
(root/"root-release.json").write_bytes(manifest);(root/"immutable-release.json").write_bytes(immutable)
catalogue=json.loads(get("course/catalog.json"));assert catalogue==json.loads((root/"expected-catalogue.json").read_bytes())
assert len(catalogue)==118 and len({x["module"] for x in catalogue})==21
ids=["two-harts-shared-word","reservation-retry","atomic-add","lock-acquire-release","rvwmo-message-passing","coherence-consistency","fence-i-local","shared-counter-repair"]
assert [x["id"] for x in catalogue if x["module"]=="chapter-10"]==ids
assert all("lessons/"+x+"/index.html" in {f["path"] for f in m["files"]} for x in ids)
print(json.dumps({"commit":commit,"release":release,"payloads":len(m["files"]),"catalogue":len(catalogue),"x":ids}),flush=True)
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
verified={};failed=[]
with (root/"integrity-initial.jsonl").open("w") as log, concurrent.futures.ThreadPoolExecutor(max_workers=4) as pool:
 for task,item in zip(tasks,pool.map(verify,tasks)):
  print(json.dumps(item),file=log,flush=True)
  if item["match"]:verified[item["path"]]=item
  else:failed.append(task)
with (root/"integrity-retry.jsonl").open("w") as log:
 for task in failed:
  for attempt in range(1,6):
   row=verify(task);row["attempt"]=attempt
   print(json.dumps(row),file=log,flush=True)
   if row["match"]:verified[row["path"]]=row;break
   time.sleep(attempt)
with (root/"integrity-final.jsonl").open("w") as log:
 for path,_ in tasks:
  if path in verified:print(json.dumps(verified[path]),file=log)
 print(json.dumps({"checked":len(verified),"expected":len(tasks),"failed":len(tasks)-len(verified),"initialFailures":len(failed)}),file=log)
assert len(verified)==len(tasks)==932
assert json.loads(get("release.json"))["commit"]==commit
print("PUBLIC_X_INTEGRITY_PASS",len(verified))
