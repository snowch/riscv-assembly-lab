# Chapter IV exact-main public verification
Main merge 8e2877d5c5b91df478caf90541fe6faf018663e1, exact independent candidate
0abd17f5455226eec556ec3dca2573ec16daabfb. Main run 46905979662 still pending
at preparation. Local exact package 90 lessons/18 modules, 373 files,
content ID 93c72dd1472b3f3d737fe86f66121232147b5eda9949ec899feba5deb134bd10.
Current public commit still 6a79235; verifier fail-closed. No claim of IV
publication, no duplicated local browser matrix. Run only after actual public
release manifest matches exact main and hosted deploy green:
```sh
python3 review-evidence/publication-8e2877d/verify-publication.py https://snowch.github.io/riscv-assembly-lab/ > review-evidence/publication-8e2877d/published-integrity.ndjson
CHAPTER_SMOKE_BASE=https://snowch.github.io/riscv-assembly-lab/ CHAPTER_SMOKE_PROXY="$HTTPS_PROXY" NODE_EXTRA_CA_CERTS="$CODEX_PROXY_CERT" CHROMIUM_PATH=/usr/bin/chromium npx playwright test --config=.playwright-published-chapter4.config.js --project=desktop --workers=1 --reporter=line
```
12 selected tests: nine ordered routes and actual observations; safe aligned
4.4 edited data, 2.11 early-zero, 4.5 exclusive count; actual public saved
release, offline edited record + exact export and reload replay.
Each test rejects a mismatched manifest. The browser copies are selected
existing acceptance assertions with public base and concise screenshot scope,
not an independent re-review. Exact local expected package and the copied
scripts are in this directory. Keep actual browser and integrity logs after
deployment; notify architect for independent publication acceptance.

## Actual published smoke — 2026-12-02 16:04–16:10 UTC

Main check/deploy 46905979662 completed SUCCESS. Actual public release
exact main 8e2877d5c5b91df478caf90541fe6faf018663e1 and content ID
93c72dd1472b3f3d737fe86f66121232147b5eda9949ec899feba5deb134bd10.
Read-only integrity verified all 373 root and 373 immutable payloads plus
371 and 339 retained payloads (1,456 matched; zero failures). The local exact
expected file inventory and public root/immutable manifests match.

Actual Chromium 12/12 selected initial tests passed with exact release identity
before each test: all nine ordered routes, addresses/values, real eight-byte
load/store, widths/sign, aligned in-object edited source, bounded array and
exclusive-count, shortened reverse array and intact guards, bounded strings
including capacity rejection, selected record fields and actual changes,
separate deliberate library solution, 2.11 early-zero secondary, and an actual
saved public release download/disconnect, edited record execution, exact export,
reload and re-execution offline. No unsafe access experiment executed.
One further focused approved widened-unsigned secondary test passed directly
on the same public release: selected unsigned 4294967295, count 8, total
34359738360, exact edited source export. All 13 distinct checks passed; 12
actual screenshots, raw identity/integrity/browser logs retained. No retry,
no substitute locally served release or duplicated local viewport matrix.
For independent publication acceptance, not independent review by implementer.
#104/11.7 remains required and is not covered or retired by this smoke.
