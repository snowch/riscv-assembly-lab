"""Verify the evidence archive describes the actual published smoke, not rehearsal."""
from collections import Counter
from hashlib import sha256
import json
from pathlib import Path
from zipfile import ZipFile

directory = Path(__file__).parent
commit = "317e19c4aa28665cf61a76b7f4811e61f6e7ce23"
release = "d81ef44f1fa3079eb9af4e0d392b171e48191cd00607d613acdee4f886f72988"
base = "https://snowch.github.io/riscv-assembly-lab/"
with ZipFile(directory / "chapter2-published-smoke.zip") as z:
    assert z.testzip() is None, "Corrupt evidence ZIP"
    report = json.loads(z.read("observations.json"))
    assert report["mode"] == "ACTUAL PUBLISHED GITHUB PAGES"
    assert report["base"] == base and report["status"] == "PASS"
    assert report["commit"] == commit and report["release"] == release
    assert report["offlineManifest"] == {"commit": commit, "id": release}
    assert "Downloaded and ready" in report["savedStatus"]
    assert Counter(r["mode"] for r in report["routes"]) == {
        "online": 22, "offline": 22, "online phone": 1
    }
    for mode in ("online", "offline"):
        routes = [r for r in report["routes"] if r["mode"] == mode]
        assert len({r["id"] for r in routes}) == 22
        assert all(r["url"].startswith(base) for r in routes)
        assert sum(r["sourceChecked"] for r in routes) == 14
    assert len(report["files"]) == 17
    assert len(report["observations"]) == 9
    assert report["exportSha256"] == sha256(z.read("exported-digit-repair.s")).hexdigest()
    assert sum(name.endswith(".png") for name in z.namelist()) == 49
    actual = json.loads(z.read("release.json"))
    expected = json.loads(z.read("expected-release.json"))
    offline = json.loads(z.read("offline-release.json"))
    immutable = json.loads(z.read("immutable-release.json"))
    assert actual["commit"] == expected["commit"] == offline["commit"] == commit
    assert actual["id"] == expected["id"] == offline["id"] == immutable["id"] == release
    assert actual["files"] == expected["files"] == offline["files"] == immutable["files"]
    assert len(actual["files"]) == 315
    entries = {f["path"]: f for f in actual["files"]}
    for fetched in report["files"]:
        assert fetched == entries[fetched["path"]]
    assert "MODE ACTUAL PUBLISHED GITHUB PAGES" in z.read("smoke.log").decode()
    assert z.read("smoke.mjs") == (directory / "smoke.mjs").read_bytes()
print("Verified actual published evidence archive metadata, 315 expected payloads, 45 route checks, 49 screenshots and exact export.")
