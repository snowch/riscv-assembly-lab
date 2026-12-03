#!/usr/bin/env python3
"""Compare only same-source ordinary positive recorded observations; no runtime execution."""
import json
import sys
from pathlib import Path

root = Path(__file__).resolve().parent
current = json.loads(Path(sys.argv[1]).read_text())
builds = {b["id"]: b for b in current["builds"]}
prior = [
    *json.loads((root / "chromium-observations.json").read_text())["rows"],
    *json.loads((root / "chromium-synchronization-observations.json").read_text())["rows"],
]
qemu = [
    json.loads(line)
    for line in (root / "qemu-synchronization-observations.jsonl").read_text().splitlines()
    if line
]
hexint = lambda value: int(value, 0) if isinstance(value, str) else value
rows = []
for row in current["pairRows"]:
    assert row["id"] in {"amo-base", "amo-edit", "lost-update", "lr-sc", "lock"}
    b = builds[row["id"]]
    compatible = [
        p for p in prior
        if p.get("sourceSHA256") == b["sourceSHA256"]
        and p.get("order") == [0, 1]
        and p.get("final") is not None
    ]
    assert compatible
    for p in compatible:
        assert hexint(p["final"]) == int(row["final"])
        assert p["steps"] == row["steps"]
        assert hexint(p.get("resultPC") or p["actualHart0PC"]) == int(row["pc"])
        if row["id"].startswith("amo") and "observations" in p:
            assert [str(hexint(event["old"])) for event in p["observations"]] == row["oldValues"]
    refs = [
        p for p in qemu
        if p.get("executedSourceSHA256") == b["sourceSHA256"]
        and p.get("linkerSHA256") == b["linkerSHA256"] and p.get("reached") is True
    ]
    assert refs
    for p in refs:
        assert hexint(p["final"]) == int(row["final"])
        assert hexint(p["actual_hart0_pc"]) == int(row["pc"])
        assert hexint(p["linked_result"]) == int(row["pc"])
    rows.append({
        "id": row["id"], "sourceSHA256": b["sourceSHA256"],
        "currentELFSHA256": b["elfSHA256"], "currentResult": row["final"],
        "linkedResultPC": row["pc"], "currentSteps": row["steps"],
        "matchingAcceptedBrowserRows": len(compatible),
        "matchingRecordedQemuRows": len(refs),
        "recordedQemuELFSHA256": sorted({p["elfSHA256"] for p in refs}),
    })
single = builds["single-hart-lr-sc"]
single_row = next(r for r in current["singleHartBaseline"] if r["id"] == single["id"])
single_refs = [
    p for p in qemu
    if p.get("executedSourceSHA256") == single["sourceSHA256"]
    and p.get("linkerSHA256") == single["linkerSHA256"] and p.get("reached") is True
]
assert single_refs
for p in single_refs:
    assert hexint(p["final"]) == int(single_row["cumulative"]["word"])
    assert hexint(p["actual_hart0_pc"]) == int(single_row["cumulative"]["pc"])
print(json.dumps({
    "scope": "Historical same-source accepted positive evidence comparison; QEMU not rerun",
    "pairRows": rows, "singleHartMatchingRecordedQemuRows": len(single_refs),
}, indent=2))
