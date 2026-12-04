"""Read-only exact final deployed release integrity and internal HTML links; gated by hosted exact ID."""
import concurrent.futures,hashlib,json,os,pathlib,re,time,urllib.request,urllib.error,posixpath
from html.parser import HTMLParser
from urllib.parse import urljoin,urlsplit,unquote
root=pathlib.Path(__file__).resolve().parent
base="https://snowch.github.io/riscv-assembly-lab/"
commit="91c902a779f1a684f94f8b1e29a2bddf5f76b51b"
release=os.environ.get("EXPECTED_RELEASE","")
def get(path):
 req=urllib.request.Request(urljoin(base,path),headers={"Cache-Control":"no-cache"})
 with urllib.request.urlopen(req,timeout=60) as res:return res.read()
def catalogue_inventory():
 catalogue=json.loads((root/"expected-catalogue.json").read_bytes())
 previous=json.loads((root/"pre-clean-catalogue.json").read_bytes())
 ids=[x["id"] for x in catalogue];retired=[x["id"] for x in previous if x["id"] not in ids]
 assert len(ids)==len(set(ids))==118 and len(set(x["module"] for x in catalogue))==14
 assert all(x["module"].startswith("chapter-") for x in catalogue)
 assert sum(bool(x.get("optional")) for x in catalogue)==9 and len(retired)==28
 assert {x["id"]:x for x in previous if x["id"] in ids}=={x["id"]:x for x in catalogue}
 return catalogue,ids,retired
if os.environ.get("INVENTORY_ONLY")=="1":
 catalogue,ids,retired=catalogue_inventory()  # Note: release guard stays mandatory only in live mode.
 print(json.dumps({"canonical":len(ids),"chapterCount":14,"required":109,"optional":9,"retired":retired}))
 raise SystemExit
assert re.fullmatch(r"[0-9a-f]{64}",release),"Set release ID independently from SUCCESS exact main deterministic and package jobs."
catalogue,ids,retired=catalogue_inventory()
manifest=get("release.json");m=json.loads(manifest)
assert (m["commit"],m["id"])==(commit,release),("BLOCKED: exact final deployment not served",m["commit"],m["id"])
assert len({f["path"] for f in m["files"]})==len(m["files"])==502
assert sum(f["bytes"] for f in m["files"])==m["bytes"]
immutable=get("releases/"+release+"/release.json");assert immutable==manifest
(root/"root-release.json").write_bytes(manifest);(root/"immutable-release.json").write_bytes(immutable)
actual=json.loads(get("course/catalog.json"));assert actual==catalogue
paths={f["path"] for f in m["files"]}
assert {path for path in paths if re.fullmatch(r"lessons/[^/]+/index.html",path)}=={"lessons/"+id+"/index.html" for id in ids}
assert all(not f.startswith("lessons/"+id+"/") for f in paths for id in retired)
with (root/"retired-root-routes.jsonl").open("w") as log:
 for route in retired:
  for suffix in ("/","/index.html"):
   path="lessons/"+route+suffix
   try:
    req=urllib.request.Request(urljoin(base,path),headers={"Cache-Control":"no-cache"})
    with urllib.request.urlopen(req,timeout=60) as res:status=res.status
   except urllib.error.HTTPError as exc:status=exc.code
   print(json.dumps({"route":path,"status":status}),file=log,flush=True)
   assert status==404,("Retired root route must be absent",path,status)
class Links(HTMLParser):
 def __init__(self):super().__init__(convert_charrefs=True);self.targets=set();self.links=[]
 def handle_starttag(self,tag,attrs):
  a=dict(attrs)
  for name in ("id","name"):
   if a.get(name):self.targets.add(a[name])
  for name in ("href","src","poster","action"):
   if a.get(name):self.links.append((tag,name,a[name]))
 def handle_startendtag(self,tag,attrs):self.handle_starttag(tag,attrs)
html={}
tasks=[(prefix+f["path"],f) for prefix in ("","releases/"+release+"/") for f in m["files"]]
def verify(task):
 path,f=task
 try:
  req=urllib.request.Request(urljoin(base,path),headers={"Cache-Control":"no-cache"});num=0;sha=hashlib.sha256()
  html_body=bytearray() if path.endswith(".html") and not path.startswith("releases/") else None
  with urllib.request.urlopen(req,timeout=60) as res:
   while True:
    chunk=res.read(65536)
    if not chunk:break
    num+=len(chunk);sha.update(chunk)
    if html_body is not None:html_body.extend(chunk)
  actual=sha.hexdigest();match=num==f["bytes"] and actual==f["sha256"]
  if match and html_body is not None:
   p=Links();p.feed(html_body.decode("utf8"));html[path]=p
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
assert set(html)=={f for f in paths if f.endswith(".html")}
dangling=[]; count=0; external=0
with (root/"local-links.jsonl").open("w") as log:
 for page,parsed in sorted(html.items()):
  # Same-origin repo-local href/src/poster/action references, plus fragments
  # of HTML targets. External origins and non-HTTP schemes are not traversed.
  for tag,attribute,value in parsed.links:
   target=urlsplit(urljoin(base+page,value)); origin=urlsplit(base)
   if target.netloc!=origin.netloc or target.scheme not in ("https","http") or not target.path.startswith(origin.path):
    external+=1;continue
   relative=unquote(target.path[len(origin.path):])
   if not relative or relative.endswith("/"):relative+="index.html"
   elif relative not in paths and relative+"/index.html" in paths:relative+="/index.html"
   logical=relative.removeprefix("releases/"+release+"/")
   ok=logical in paths and (relative==logical or relative in verified)
   fragment=unquote(target.fragment)
   if ok and fragment and logical in html:ok=fragment in html[logical].targets
   row={"page":page,"tag":tag,"attribute":attribute,"value":value,"target":relative,"fragment":fragment,"match":ok}
   print(json.dumps(row),file=log)
   count+=1
   if not ok:dangling.append(row)
 summary={"htmlPages":len(html),"localReferences":count,"externalOrNonRepoNotTraversed":external,"dangling":len(dangling)}
 print(json.dumps(summary),file=log);print(json.dumps(summary),flush=True)
assert not dangling,("Dangling public local references (inspect raw link audit)",dangling[:10])
assert json.loads(get("release.json"))["commit"]==commit
print("FINAL_PUBLIC_INTEGRITY_PASS",len(verified),"118 canonical / 28 retired")
