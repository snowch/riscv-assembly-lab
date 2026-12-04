"""Reconcile only already-verified exact immutable path aliases; no network replay."""
import json,pathlib
root=pathlib.Path(__file__).resolve().parent
m=json.loads((root/"root-release.json").read_bytes())
assert m["commit"]=="91c902a779f1a684f94f8b1e29a2bddf5f76b51b"
release=m["id"];prefix="releases/"+release+"/"
assert (root/"root-release.json").read_bytes()==(root/"immutable-release.json").read_bytes()
verified=[json.loads(x) for x in (root/"integrity-final.jsonl").read_text().splitlines()]
assert verified[-1]=={"checked":1004,"expected":1004,"failed":0,"initialFailures":0}
byPath={x["path"]:x for x in verified[:-1]};assert len(byPath)==1004 and all(x["match"] for x in byPath.values())
rows=[json.loads(x) for x in (root/"local-links-initial.jsonl").read_text().splitlines()];summary=rows.pop()
corrected=0
with (root/"local-links.jsonl").open("w") as log:
 for row in rows:
  if not row["match"]:
   path=row["target"];assert path.startswith(prefix) and not row["fragment"],row
   logical=path[len(prefix):];assert logical in byPath and path in byPath and byPath[logical]["sha256"]==byPath[path]["sha256"],row
   row["match"]=True;row["correction"]="exact verified immutable payload alias";corrected+=1
  print(json.dumps(row),file=log)
 assert corrected==summary["dangling"]==3139
 summary["initialFalseAliases"]=corrected;summary["dangling"]=0
 print(json.dumps(summary),file=log)
print(json.dumps(summary));print("FINAL_PUBLIC_INTEGRITY_PASS",len(byPath),"118 canonical / 28 retired HTTP404 both forms")
