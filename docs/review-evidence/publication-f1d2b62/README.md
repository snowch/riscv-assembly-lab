# Exact post-merge #118 objective publication replay — f1d2b62

Architect independently merged #118 e4ab1fe233281a29281fc8bd6e0611707f2e250e
as main f1d2b62a6711dadc10dbded32c6c0250d7c1ef71. Exact product trees
are identical. This is evidence-only, not a product change or a deployment.

Local exact build/assets/checkpoint passed. The computed asset ID is
cf9bdaa95d1fd327cbe75551e69929867b01b84ed806c8673dc2e9d5565a2791,
339 current files. Read-only publisher preparation fetched actual prior
public release manifests/files and retained 9d2e8e9 / 199c878. Independent
verifier compared all entries to exact build and checked 339 current root,
339 current immutable, 338 + 338 retained immutable paths: 1,354/1,354,
no wrong bytes or aliases. Raw local build, manifest and verifier evidence
included. This is NOT public smoke.

Initial live check: previous f58a0cec68e8a27573f7d2e60c82dd5a83f24602
still published; #118 [main check/deploy 46798065788](https://github.com/snowch/riscv-assembly-lab/actions/runs/46798065788) pending.
Verify only when the live manifest identifies exact f1d2; the verifier fails
closed on wrong SHA and additionally compares the exact locally built current
inventory, root/immutable manifests, all retained bytes.

## Actual replay when exact release observed
Run the verifier from this directory:
```sh
python3 verify-publication.py https://snowch.github.io/riscv-assembly-lab/ > published-integrity.ndjson
```
Copy the included test into tests/browser and config into the root of an exact
f1d2 checkout (or evidence-only descendant with identical site/content). Run:
```sh
CHAPTER_SMOKE_BASE=https://snowch.github.io/riscv-assembly-lab/ \
 CHAPTER_SMOKE_PROXY="$HTTPS_PROXY" NODE_EXTRA_CA_CERTS="$CODEX_PROXY_CERT" \
 CHROMIUM_PATH=/usr/bin/chromium npx playwright test \
 --config=.playwright-published-objective.config.js --workers=1 --reporter=line
```
The 20 discovered cases include 14 actual desktop/phone seven-objective
right/wrong/repair tests, 4 actual linked branch inspection cases and one
saved-release offline exact-source export/import/replay test (one duplicate
offline skip). Each test verifies the actual public exact manifest first.
Public offline explicitly downloads the real deployed release and disconnects;
there is no local HTTP substitute. Retain actual outputs, screenshots,
source/result geometry and exact manifests. No current live smoke claim until
observed; no merge by implementation.

## Actual published result — 2026-12-02 UTC
The previous blocker resolved after main check/deploy 46798065788 succeeded.
Actual live f1d2b62 / cf9bdaa was observed before and after every applicable
test (20 actual per-test manifest readbacks including duplicate offline skip).
Independent root/current immutable and both retained immutable size/SHA-256
checks passed 1,354/1,354, no alias records, exact current inventory compared
with the local build and both current manifests identical.

Actual live desktop/phone replay finished **19 passed / 1 duplicate
offline skip, zero failures (6.9 min)**. All seven objectives real
right/wrong/repair, 48 measured result/action geometries with zero gap
and overflow, 18 real linked taken/fall-through branch observations and
32 related viewport/action checks, stale/error/recovery and genuine
downloaded/disconnected saved release guarded-scaling transfer (205
exact source bytes, reimport actual t2=0 and normal completion). No
local server substitution or synthetic update. 95 actual screenshots,
raw logs, observed manifest and main CI steps included. No new product
changes or merge; independent published evidence review remains.
