"""Read-only current Pages integrity, exact expected hosted release ID."""
import concurrent.futures, hashlib, json, pathlib, sys, urllib.request
from urllib.parse import urljoin
base = sys.argv[1].rstrip("/") + "/"
expected_id = sys.argv[2]
expected = "45484dc09a5756c35274136181a7acd2e7d28fe2"
removed = {"register-reuse","instruction-order","zero-register","hexadecimal","signed-readings","building-constants","word-arithmetic"}
def read(path):
    req=urllib.request.Request(urljoin(base,path),headers={"Cache-Control":"no-cache"})
    with urllib.request.urlopen(req,timeout=60) as resp:
        return resp.read()
body=read("release.json")
m=json.loads(body)
assert m["commit"]==expected and m["id"]==expected_id, "BLOCKED: current release differs from hosted exact build"
assert len({f["path"] for f in m["files"]})==len(m["files"])
assert sum(f["bytes"] for f in m["files"])==m["bytes"]
assert all(not f["path"].startswith("lessons/"+r+"/") for f in m["files"] for r in removed)
assert read("releases/"+m["id"]+"/release.json")==body
expected_catalogue=json.loads(pathlib.Path(__file__).with_name("expected-catalogue.json").read_bytes())
assert json.loads(read("course/catalog.json"))==expected_catalogue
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
