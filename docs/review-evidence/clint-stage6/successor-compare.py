#!/usr/bin/env python3
"""Read-only recorded evidence comparison, not a new emulator execution."""
from pathlib import Path
import hashlib
import json
import subprocess
import tarfile
import tempfile

folder = Path(__file__).resolve().parent
root = folder.parents[2]
baseline = "eaf7da44dc3e968a395d61b84aa71c23255410e2"
predecessor = "8e8d7e0cdca22da9ae74e09eae89bc33d6674497"
sources = root / "site/sources"
direct = sources / "riscv-rust-fp-direct-observation-source.tar.gz"
stage6 = sources / "riscv-rust-clint-pending-source.tar.gz"
patch = sources / "riscv-rust-clint-pending.patch"

def file_tree(path):
    return {str(f.relative_to(path)): f.read_bytes()
            for f in path.rglob("*") if f.is_file()}

with tempfile.TemporaryDirectory() as t:
    a, b = Path(t) / "direct", Path(t) / "stage6"
    a.mkdir(); b.mkdir()
    for src, dest in ((direct, a), (stage6, b)):
        with tarfile.open(src) as archive:
            archive.extractall(dest, filter="data")
    before, after = file_tree(a), file_tree(b)
    assert before.keys() == after.keys() and len(after) == 27
    changed = {k for k in before if before[k] != after[k]}
    assert changed == {"src/device/clint.rs", "src/cpu.rs", "REBUILD.md"}
    subprocess.run(["patch", "--batch", "-p1", "-i", str(patch)],
                   cwd=a, check=True, stdout=subprocess.DEVNULL)
    assert file_tree(a) == after
    print("Actual source patch: 27/27 identical files after applying; 24/27 untouched; only", ", ".join(sorted(changed)))
for f in (direct, stage6, patch):
    print(hashlib.sha256(f.read_bytes()).hexdigest(), f.name)

def records(name, prefix):
    return [json.loads(s[len(prefix):]) for s in (folder.parent / name).read_text().splitlines() if s.startswith(prefix)]

def paired(a, b, keys):
    ma = {tuple(x[k] for k in keys): x for x in a}
    mb = {tuple(x[k] for k in keys): x for x in b}
    assert len(ma) == len(a) and len(mb) == len(b) and ma.keys() == mb.keys()
    return [(v, mb[k]) for k, v in ma.items()]

life = paired(records("fp-context-stage4/lifecycle.log", "LIFECYCLE "),
              records("clint-stage6/wide-regressions.log", "LIFECYCLE "), ("mode", "name"))
assert len(life) == 36
assert all(all(a[k] == b[k] for k in ("pc", "raw")) for a, b in life)
assert sum(len(a["raw"]) for a, _ in life) == 1188
print("Lifecycle 36/36 PCs and 1188 raw values identical; actual schedules differ (switches/yields/timer-delta):",
      *(sum(a[k] != b[k] for a, b in life) for k in ("switches", "yields", "timerYieldsSincePrevious")))
for i, mode in ((1, "cold"), (2, "restored")):
    run = [json.loads(line) for line in (folder.parent / "fp-system-qemu-lifecycle" / f"qemu-system-run{i}.jsonl").read_text().splitlines()]
    actual = [b for _, b in life if b["mode"] == mode]
    assert len(run[1:-1]) == len(actual) == 18
    for a, b in zip(actual, run[1:-1], strict=True):
        assert a["name"] == b["name"] and int(a["pc"], 16) == int(b["pc"], 16)
        assert [int(v, 16) for v in a["raw"]] == [int(v, 16) for v in b["raw"]]
        if b["name"].endswith("_timer"):
            assert b["timerSincePrevious"] > 0
    assert run[-1]["passed"] and run[-1]["rawChecks"] == 594
print("Independent recorded system QEMU 36 PCs / 1188 raw values match stage6 directly.")

node = paired(records("fp-direct-stage5/direct-node.log", "DIRECT "),
              records("clint-stage6/wide-regressions.log", "DIRECT "), ("name",))
assert len(node) == 5 and all(a == b for a, b in node)
assert sum(len(a["raw"]) + 1 for a, _ in node) == 165
print("Direct Node 5/5 complete positive snapshots, 165 raw register/FCSR values, exactly identical.")

def browser(name):
    return [r for r in records(name, "DIRECT_WORKER ") if r["mode"] in ("cold", "restored", "fresh-edited")]
browser_pairs = paired(browser("fp-direct-stage5/direct-browser.log"), browser("clint-stage6/wide-browser.log"), ("mode", "name"))
assert len(browser_pairs) == 21
for a, b in browser_pairs:
    assert {k:v for k,v in a.items() if k != "fp"} == {k:v for k,v in b.items() if k != "fp"}
    assert {k:v for k,v in a["fp"].items() if k != "runId"} == {k:v for k,v in b["fp"].items() if k != "runId"}
    assert a["fp"]["runId"] != b["fp"]["runId"]
assert sum(len(a["fp"]["registers"]) + 1 for a, _ in browser_pairs) == 693
print("Direct browser 21/21 positive snapshots, 693 raw register/FCSR values; solely fresh runId differs.")

def abi(name):
    return [r for r in records(name, "ACTUAL_ABI ") if not r["calleeSaveViolation"]]
abi_pairs = paired(abi("hard-float-abi-921336f/native-and-qemu.log"), abi("clint-stage6/abi-replay.log"), ("compiler", "label"))
assert len(abi_pairs) == 8
assert all({k:v for k,v in a.items() if k != "elfSHA256"} == {k:v for k,v in b.items() if k != "elfSHA256"} for a,b in abi_pairs)
print("LP64D 8/8 positive cases: raw rows, actual guest return, saved fs0 all match; separately linked ELF SHA differs in",
      sum(a["elfSHA256"] != b["elfSHA256"] for a,b in abi_pairs), "cases.")

# Keep previous exact proof sources/files byte-identical, without executing their fixtures.
proof_paths = ["docs/runtime-fp-*", "docs/runtime-hard-float-abi.md", "docs/review-evidence/fp*",
               "docs/review-evidence/hard-float-abi-921336f", "tests/fixtures/runtime-fp-*",
               "tests/fixtures/runtime-hard-float", "tests/fp-*.test.js", "tests/hard-float-abi.test.js",
               "tools/check-fp*", "tools/check-hard-float*", "tools/hard-float-browser-worker.js"]
subprocess.run(["git", "diff", "--quiet", baseline, "--", *proof_paths], cwd=root, check=True)
subprocess.run(["git", "diff", "--quiet", predecessor, "--", "site/vendor/runtime", "site/images", "site/sources", "site/course/worker.js"], cwd=root, check=True)
print("Prior FP proof paths identical to #102; stage6 artifacts/worker unchanged from #116 predecessor.")
retained_paths = [
    "docs/runtime-hard-float-abi.md", "docs/review-evidence/hard-float-abi-921336f/",
    "tests/fixtures/runtime-hard-float/", "tests/hard-float-abi.test.js",
    "tools/check-hard-float-abi.js", "tools/check-hard-float-browser.js",
    "tools/hard-float-browser-worker.js", "docs/review-evidence/fp-system-qemu-lifecycle/"
]
retained = subprocess.check_output(["git", "ls-tree", "-r", "--name-only", baseline, "--", *retained_paths], cwd=root, text=True).splitlines()
assert len(retained) == 18
subprocess.run(["git", "diff", "--quiet", baseline, "--", *retained], cwd=root, check=True)
print("Independently retained #112/#123 exact proof files: 18/18 byte-identical.")
