"""Read-only release identity and content verification for the approved Chapter II merge."""
import hashlib
import json
import sys
import urllib.request
from urllib.parse import urljoin
from pathlib import Path

EXPECTED_COMMIT = "607573215f69269adaf38b9ed37ee0d4fe2a34f2"
base = sys.argv[1].rstrip("/") + "/"

def get(path):
    if base.startswith("file:"):
        return Path(urljoin(base, path).removeprefix("file://")).read_bytes()
    req = urllib.request.Request(urljoin(base, path), headers={"Cache-Control": "no-cache"})
    with urllib.request.urlopen(req, timeout=45) as response:
        return response.read()

manifest = json.loads(get("release.json"))
print("Release:", manifest["commit"], manifest["id"], len(manifest["files"]), flush=True)
if manifest["commit"] != EXPECTED_COMMIT:
    sys.exit("BLOCKED: published release is not the approved Chapter II merge")
records = {record["path"]: record for record in manifest["files"]}
def verify(path):
    raw = get(path)
    assert len(raw) == records[path]["bytes"] and hashlib.sha256(raw).hexdigest() == records[path]["sha256"], path
    print("Verified", path, len(raw), records[path]["sha256"], flush=True)
    return raw

catalog = json.loads(verify("course/catalog.json"))
lessons = [entry["id"] for entry in catalog if entry["module"] == "chapter-2"]
assert len(lessons) == 14, lessons
paths = [path for path in records if any(path.startswith("lessons/" + lesson + "/") for lesson in lessons)]
for path in ["index.html", "runner-host.js", "course/lesson.js", "course/arithmetic-observation.js", "course/live-step-summary.js", "vendor/runtime/riscv_emu_rust_wasm.js", "vendor/runtime/riscv_emu_rust_wasm_bg.wasm"] + paths:
    verify(path)
print("Verified Chapter II artifact identity and", len(paths), "lesson files.", flush=True)
