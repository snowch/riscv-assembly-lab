# #71 Chapter III published smoke preparation — 6a79235

Architect independently merged accepted exact bb07fa4c1d8b1e31cdbb12283a7fef259adfceb6 as main
6a79235a3201afebf4a8d0a53506896dd5f84717. Local exact main build: 91 lessons,
371 files, release 9d62b368dc0fd1932528006dae94ba631c3faa1f2448650620f445195b7ea41a.
The release ID equals the prior exact accepted PR package content ID; commit
metadata is the actual main merge. The public release was still 8ce729d when
this was prepared. **No actual publication smoke or acceptance yet.**

After main workflow 46854423835 succeeds and the live root manifest identifies
the exact merge, execute the read-only fail-closed public verifier:
```sh
python3 verify-publication.py https://snowch.github.io/riscv-assembly-lab/ > published-integrity.ndjson
```

Reuse the accepted current tests for real positive edited observations in all
nine Chapter III routes, 3.9 actual source download/import/run, and a genuine
public release download/disconnect and offline 3.8/3.9 result/trace. The test
copies only adapt directly selected routes to the public base prefix, assert
exact release metadata before each test, and replace the selected offline
test's local HTTP package server with the actual public download. The added
navigation test checks the actual catalogue and all nine ordered links and
editor presence. Do not execute unselected historical local helper tests.
Syntax and exact selection of 11 tests checked without running against an old
or substituted release. Copy included `published-*.spec.js` files into the
exact accepted checkout's tests/browser and config file into the checkout root:
```sh
CHAPTER_SMOKE_BASE=https://snowch.github.io/riscv-assembly-lab/ \
CHAPTER_SMOKE_PROXY="$HTTPS_PROXY" NODE_EXTRA_CA_CERTS="$CODEX_PROXY_CERT" \
CHROMIUM_PATH=/usr/bin/chromium npx playwright test \
 --config=.playwright-published-chapter3.config.js --project=desktop --workers=1 --reporter=line \
 --grep 'published ordered Chapter III|Chapter III shared field reference|3.5 edited actual build|3.6 actual edited fall-through|3.7 actual edited LD offsets|3.8 unknown edited memory|3.8 and 3.9 actual saved release|3.9 complete edited source'
```

The actual public release must match through the smoke; report exact evidence
or exact blocker. No product code changes, independent acceptance or merging.

## Actual published smoke — 2026-12-02 10:56–11:02 UTC

Main check/deploy 46854423835 SUCCESS. Actual live release exact main
6a79235 and release 9d62b368, 371 files, manifest identity repeated
before each browser test. Public integrity: 371 current root and 371
immutable, 339+339 retained; 1420 unique payloads verified across initial
run and exact retries. Two HTTP 503s on retained paths were retried only,
with matching hashes/lengths; original errors and logs retained. No
current or unresolved byte mismatch.

Actual Chrome desktop: 10 of 11 passed on first run, all nine ordered
routes and genuine edited register/branch/linked-object/memory/model
observations, 3.9 exported exact edited source and actual imported t2=20.
Offline first download interrupted and paused (actual status/error snapshot
retained; no offline result claimed from that attempt). Retried only that
case in a fresh context after the parallel integrity scan completed,
using the actual public download with a conditional normal reload/resume
if paused. The retry did not need the conditional reload and passed in
45.2s: disconnected actual 3.8 ADD=12, 3.9 first faulty subtraction -4,
repaired loop 12. No synthetic served site. All 11 distinct checks now
pass; 19 actual screenshots and raw logs retained. Prior approved full
viewport matrices are not duplicated here.
Exact retry command (same environment/config as above):
```sh
npx playwright test tests/browser/published-chapter3-final-units-retry.spec.js \
 --config=.playwright-published-chapter3.config.js --project=desktop --workers=1 --reporter=line \
 --grep '3.8 and 3.9 actual saved release'
```
No product changes or independent acceptance; architect must review publication.
Browser log trailing spaces removed solely for Git whitespace hygiene; assertions and reported results unchanged.
