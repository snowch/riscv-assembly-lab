#!/usr/bin/env python3
"""Compare exact QEMU architectural samples with the prior WASM lifecycle."""
import json
import pathlib

folder = pathlib.Path(__file__).resolve().parent
wasm = [json.loads(line.split(" ", 1)[1])
        for line in (folder.parent / "fp-context-stage4/lifecycle.log").read_text().splitlines()
        if line.startswith("LIFECYCLE ")]
qemu = [[json.loads(line) for line in (folder / f"qemu-system-run{i}.jsonl").read_text().splitlines()]
        for i in (1, 2)]
assert qemu[0][0]["identity"] == qemu[1][0]["identity"]
assert len(wasm) == 36
for mode, run in zip(("cold", "restored"), qemu, strict=True):
    rows = run[1:-1]
    assert len(rows) == 18
    for a, b in zip([r for r in wasm if r["mode"] == mode], rows, strict=True):
        assert a["name"] == b["name"] and int(a["pc"], 16) == int(b["pc"], 16)
        assert [int(v, 16) for v in a["raw"]] == [int(v, 16) for v in b["raw"]]
        if b["name"].endswith("_timer"):
            assert b["timerSincePrevious"] > 0
    summary = run[-1]
    assert summary["passed"] and summary["rawChecks"] == 594
    assert summary["childWaitStatuses"] == [0, 0] and summary["finalExitStatus"] == 0
    assert len(set(summary["childPids"])) == 2 and len(set(summary["childSlots"])) == 1
print("QEMU two runs: all 36 linked sample PCs and 1188 raw values match the prior cold/restored WASM evidence; actual timer and exit assertions passed.")
