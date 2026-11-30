"""Verify public release identity, manifest, each current route and every versioned payload."""
import concurrent.futures
import hashlib
import json
import os
from pathlib import Path
import urllib.request

base = os.environ["REFERENCE_BASE"]
commit = "c0d12db6cd4d50792afec82a07ee68488d0087e6"
out = Path(os.environ["REFERENCE_EVIDENCE"])
out.mkdir(parents=True, exist_ok=True)

def get(url):
    with urllib.request.urlopen(url, timeout=60) as r:
        return r.read()

raw = get(base + "release.json")
manifest = json.loads(raw)
assert manifest["commit"] == commit, (manifest["commit"], commit)
expected_manifest = os.environ.get("REFERENCE_EXPECTED_MANIFEST")
if expected_manifest:
    expected = json.loads(Path(expected_manifest).read_text())
    assert expected["commit"] == commit
    assert expected["id"] == manifest["id"], (expected["id"], manifest["id"])
    assert expected["files"] == manifest["files"], "release payload list differs from exact merged local build"
release = manifest["id"]
versioned = base + "releases/" + release + "/"
assert json.loads(get(versioned + "release.json")) == manifest
(out / "release.json").write_bytes(raw)
items = manifest["files"]

def verify(item):
    path = item["path"]
    data = get(versioned + path)
    assert len(data) == item["bytes"], path
    assert hashlib.sha256(data).hexdigest() == item["sha256"], path
    return item

with concurrent.futures.ThreadPoolExecutor(max_workers=6) as pool:
    checked = list(pool.map(verify, items))
(out / "payload-checks.json").write_text(json.dumps(checked, indent=2))
by_path = {item["path"]: item for item in items}
for route in ("read-bits", "hello-world", "add-inside-processor", "one-pattern-two-readings"):
    data = get(base + "lessons/" + route + "/")
    item = by_path["lessons/" + route + "/index.html"]
    assert len(data) == item["bytes"] and hashlib.sha256(data).hexdigest() == item["sha256"], route
    html = data.decode()
    assert 'name="gpu-release" content="' + release + '"' in html, route
    assert 'mermaid' not in html.lower(), route
    print("Pinned route:", route)
print("Exact release", commit, release, "verified", len(checked), "payloads")
