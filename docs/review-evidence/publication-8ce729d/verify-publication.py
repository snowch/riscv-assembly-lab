"""Read-only exact current root/immutable and retained modern release verification."""
import concurrent.futures
import hashlib
import json
import pathlib
import sys
import urllib.request
from urllib.parse import urljoin, urlparse

EXPECTED = "8ce729d1168786ed281b9985783eb5d8584fc275"
EXPECTED_ID = "fa8dd45c17442821f606222b792b65e96b7c008d44d207fbde2b5ee1bc50177a"
EXPECTED_HISTORY = {"cf9bdaa95d1fd327cbe75551e69929867b01b84ed806c8673dc2e9d5565a2791",
                    "9d2e8e9a3eba555ecb77068a82a6123d5166072dd05c073a63f905b85f6cb7f6"}
base = sys.argv[1].rstrip("/") + "/"
def read(path):
    url = urljoin(base, path)
    if url.startswith("file:"):
        return pathlib.Path(urlparse(url).path).read_bytes()
    req=urllib.request.Request(url,headers={"Cache-Control":"no-cache"})
    with urllib.request.urlopen(req,timeout=60) as response:
        return response.read()
def manifest(path):
    data=json.loads(read(path))
    files=data["files"]
    assert data["schema"]==1 and len({r["path"] for r in files})==len(files)
    assert all(not r["path"].startswith("/") and ".." not in r["path"].split("/") and len(r["sha256"])==64 and r["bytes"]>=0 for r in files)
    assert sum(r["bytes"] for r in files)==data["bytes"]
    return data
m=manifest("release.json")
print(json.dumps({"kind":"manifest","commit":m["commit"],"id":m["id"],"files":len(m["files"]),"legacyAssets":len(m.get("legacyAssets",[])),"history":m.get("retainedReleases",[])}),flush=True)
if m["commit"]!=EXPECTED:
    sys.exit("BLOCKED: actual release commit is not the accepted #122 merge; do not claim current root integrity")
assert m["id"]==EXPECTED_ID and len(m["files"])==339 and "legacyAssets" not in m
assert set(m["retainedReleases"])==EXPECTED_HISTORY
expected_local=json.loads(pathlib.Path(__file__).with_name("local-built-release.json").read_text())
assert m["files"]==expected_local["files"], "published current inventory differs from exact local build"
versioned=manifest("releases/"+m["id"]+"/release.json")
assert versioned==m,"current root and immutable manifests differ"
tasks=[(kind,prefix+r["path"],r) for kind,prefix in [("current-root",""),("current-immutable","releases/"+m["id"]+"/")] for r in m["files"]]
for id in m["retainedReleases"]:
    prior=manifest("releases/"+id+"/release.json")
    assert prior["id"]==id
    print(json.dumps({"kind":"retained-manifest","commit":prior["commit"],"id":id,"files":len(prior["files"])}),flush=True)
    tasks += [("retained-"+id,"releases/"+id+"/"+r["path"],r) for r in prior["files"]]
def verify(task):
    kind,path,r=task
    try:
        raw=read(path); sha=hashlib.sha256(raw).hexdigest()
        return {"kind":kind,"path":path,"match":len(raw)==r["bytes"] and sha==r["sha256"],"bytes":len(raw),"sha256":sha,"expectedBytes":r["bytes"],"expectedSha256":r["sha256"]}
    except Exception as exc:
        return {"kind":kind,"path":path,"match":False,"error":str(exc)}
counts={}; failures=[]
with concurrent.futures.ThreadPoolExecutor(max_workers=4) as pool:
    for result in pool.map(verify,tasks):
        print(json.dumps(result),flush=True)
        group=counts.setdefault(result["kind"],{"pass":0,"fail":0})
        group["pass" if result["match"] else "fail"]+=1
        if not result["match"]: failures.append(result["path"])
print(json.dumps({"kind":"summary","groups":counts,"failures":failures}),flush=True)
if failures: sys.exit("FAIL: publication file mismatch")
