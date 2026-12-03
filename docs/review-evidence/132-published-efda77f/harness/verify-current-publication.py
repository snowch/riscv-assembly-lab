"""Read-only current Pages integrity, exact expected hosted release ID."""
import concurrent.futures, hashlib, json, pathlib, sys, urllib.request
from urllib.parse import urljoin
base = sys.argv[1].rstrip("/") + "/"
expected_id = sys.argv[2]
expected = "efda77f22cc58ccaad409d159f14fc2b1c997a4c"
removed = {"register-reuse","instruction-order","zero-register","hexadecimal","signed-readings","building-constants","word-arithmetic","addition","constants-and-inputs"}
def read(path):
    req=urllib.request.Request(urljoin(base,path),headers={"Cache-Control":"no-cache"})
    with urllib.request.urlopen(req,timeout=60) as resp:
        return resp.read()
body=read("release.json")
m=json.loads(body)
assert m["commit"]==expected and m["id"]==expected_id, "BLOCKED: current release differs from hosted exact build"
assert len({f["path"] for f in m["files"]})==len(m["files"])==375
assert sum(f["bytes"] for f in m["files"])==m["bytes"]
assert all(not f["path"].startswith("lessons/"+r+"/") for f in m["files"] for r in removed)
assert read("releases/"+m["id"]+"/release.json")==body
expected_catalogue=json.loads(pathlib.Path(__file__).with_name("expected-catalogue.json").read_bytes())
assert json.loads(read("course/catalog.json"))==expected_catalogue
assert len(expected_catalogue)==88
assert len({x["module"] for x in expected_catalogue})==17
assert all(x["id"] not in removed for x in expected_catalogue)
pathlib.Path(__file__).with_name("published-release.json").write_bytes(body)
print(json.dumps({"commit":m["commit"],"id":m["id"],"files":len(m["files"]),"history":m.get("retainedReleases",[])}),flush=True)
tasks=[(prefix+r["path"],r) for prefix in ("","releases/"+m["id"]+"/") for r in m["files"]]
def verify(task):
    path,r=task
    try:
        data=read(path);sha=hashlib.sha256(data).hexdigest()
        return {"path":path,"bytes":len(data),"sha256":sha,"match":len(data)==r["bytes"] and sha==r["sha256"]}
    except Exception as exc:
        return {"path":path,"match":False,"error":str(exc)}
failed=0
with concurrent.futures.ThreadPoolExecutor(max_workers=4) as pool:
    for result in pool.map(verify,tasks):
        print(json.dumps(result),flush=True);failed+=not result["match"]
print(json.dumps({"checked":len(tasks),"failed":failed}),flush=True)
assert failed==0
