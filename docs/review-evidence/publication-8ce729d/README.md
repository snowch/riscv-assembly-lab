# #122 actual publication smoke preparation — 8ce729d

Architect independently merged exact 2967aba346ac66c87b0198355bd8712d4919c005
as main 8ce729d1168786ed281b9985783eb5d8584fc275. Exact local build
manifest fa8dd45c17442821f606222b792b65e96b7c008d44d207fbde2b5ee1bc50177a
(339 files). This is **preparation**, not actual public smoke or acceptance.
The live manifest was still the previously accepted f1d2b62 release when
prepared. Main check/deploy 46835329188 is the actual publication gate.

After the live release identifies exact 8ce729d, run the read-only verifier
from this evidence directory:
```sh
python3 verify-publication.py https://snowch.github.io/riscv-assembly-lab/ > published-integrity.ndjson
```
The verifier fails closed on any other release, checks exact local current
inventory, root/immutable identities and all current/retained bytes. Expected
history is the preceding current cf9bdaa and first older retained 9d2e8e9,
as stated by the actual existing retention policy.

Copy the included test file into tests/browser and config into the root
of an exact 8ce729d checkout (or evidence-only descendant with identical
product paths). It reuses the exact accepted existing Playwright assertions
for actual imported current result, error/stale/cancel and distant keyboard
Step. Only public URL routing, fail-closed release assertion, and replacement
of local HTTP offline harness with actual public download/disconnect changed.
Run:
```sh
CHAPTER_SMOKE_BASE=https://snowch.github.io/riscv-assembly-lab/ \
 CHAPTER_SMOKE_PROXY="$HTTPS_PROXY" NODE_EXTRA_CA_CERTS="$CODEX_PROXY_CERT" \
 CHROMIUM_PATH=/usr/bin/chromium npx playwright test \
 --config=.playwright-published-playground.config.js --workers=1 --reporter=line \
 --grep 'Playground reference|complete Playground stepping|actual saved public release'
```
No synthetic served site or predeployment smoke claim. The cancellation
test holds the actual assembler request and then continues the real request;
the offline test downloads the real deployed release and disconnects.
After actual results, append exact manifest/CI/logs/screenshots and submit
PUBLISHED_SMOKE for independent architect acceptance; no self-merge.
