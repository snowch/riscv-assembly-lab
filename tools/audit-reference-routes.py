#!/usr/bin/env python3
"""#76 inventory: exact main and chapter draft inputs, no acceptance inference."""
import csv,json,re,subprocess
from pathlib import Path
MAIN="27489088735ec828db4b186b80becb883bf86069"
DRAFT="f0e6b8ce81549c28ac82a62d787e42debf9d4a0f"
def git_read(sha,path):
    return subprocess.check_output(["git","show",f"{sha}:{path}"],text=True)
def catalog(sha): return json.loads(git_read(sha,"site/course/catalog.json"))
main,draft=catalog(MAIN),catalog(DRAFT)
mainids={x["id"] for x in main}
assert mainids<=set(x["id"] for x in draft)
inventory={}
for line in Path("docs/course-audit/inventory.md").read_text().splitlines():
    match=re.match(r"\| \[.*?\]\(../../site/lessons/([^/]+)/index.html\) \| (.*)",line)
    if match:
        cells=[x.strip() for x in match[2].split("|")]
        inventory[match[1]]=f"{cells[1]} → {cells[2]} (inventory proposal; not an accepted retirement)"
refs={"hello-world","read-bits","add-inside-processor","one-pattern-two-readings"}
rows=[]
for entry in draft:
    id=entry["id"];sha=MAIN if id in mainids else DRAFT
    html=git_read(sha,f"site/lessons/{id}/index.html")
    match=re.search(r'<script type="application/json" id="lesson-data">([\s\S]*?)</script>',html)
    lesson=json.loads(match[1]) if match else {}
    if id=="hello-world": activity,action,evidence="stdout","Build & Run","Actual stdout and practical completion"
    elif id=="take-program-outside": activity,action,evidence="conceptual/transfer","Download / external run","Actual export and qualified external execution"
    elif id in {"read-bits","decimal-digit-counter"}: activity,action,evidence="result breakpoint","Run to result","Actual named checkpoint register values"
    elif lesson.get("numberReadings") or entry["module"]=="chapter-1" or entry["module"]=="chapter-3":
        activity,action,evidence="instruction-step","Start stepping or debug; Step instruction","Actual PC and relevant registers at each pause"
    elif lesson.get("language")=="c": activity,action,evidence="C/compiler","Build & Run","Actual linked output or reported result"
    elif lesson.get("memory") or "memory" in entry["module"] or "array" in entry["module"]:
        activity,action,evidence="memory/step","Run or Step","Actual address, bytes and registers"
    elif lesson.get("kind")=="program": activity,action,evidence="complete program","Task-specific run or debug (audit)","Actual stdout or named checkpoint, confirm during retrofit"
    else: activity,action,evidence="legacy fragment","Build & Run / check fresh cases","Actual current-source case result; preserve saved access"
    shell="legacy Hello template" if id=="hello-world" else "transfer template" if id=="take-program-outside" else "generated unified workbench"
    issue="Detached old action row and source/feedback separation; inspect chrome and live state per route" if shell!="transfer template" else "Verify direct action/evidence and stable export links"
    if id=="read-bits": issue="Owner P0: full-width bit controls, fold chrome, detached toolbar, normal Run clears live result"
    required="Phase A reference candidate; measure and independently review" if id in refs else "Audit/retrofit after UX_REFERENCE_APPROVED; preserve objectives/draft"
    if id=="read-add-bits": required="Draft 3.1 validation of approved shell required before propagation"
    rows.append([id,f"/lessons/{id}/",entry.get("unit","legacy"),entry["module"],"main+draft" if id in mainids else "draft #71 only",activity,action,evidence,shell,issue,required,inventory.get(id,"Canonical required route; no retirement proposed" if not entry.get("legacy") else "No accepted replacement; retain"),"None at baseline; reference tests pending","needs redesign"])
with Path("docs/course-audit/ux-route-ledger.csv").open("w",newline="") as f:
    w=csv.writer(f,lineterminator="\n");w.writerow(["id","route","unit","module","presence","activity","primary action target","expected evidence","baseline shell","baseline issue / inspection","required fix","replacement/disposition","viewport/action evidence","status"]);w.writerows(rows)
print(f"Main {len(main)}; draft {len(draft)}; union {len(rows)}; legacy proposals {len(inventory)}")
