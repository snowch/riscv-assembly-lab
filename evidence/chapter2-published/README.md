# Chapter II published-release smoke preparation — #66

**Preparation only; no published acceptance is asserted until the real Pages run passes.**

- Merged commit: `317e19c4aa28665cf61a76b7f4811e61f6e7ce23` (PR #69).
- Expected release: `d81ef44f1fa3079eb9af4e0d392b171e48191cd00607d613acdee4f886f72988`.
- Required main check/deploy: https://github.com/snowch/riscv-assembly-lab/actions/runs/46421754334
- Actual live base: https://snowch.github.io/riscv-assembly-lab/

## Run after successful deployment

Use a clean checkout/worktree of this evidence branch. Install dependencies with `npm ci` if absent; use Chromium (the command accepts `CHROMIUM_PATH`, defaults to `/usr/bin/chromium`). The evidence branch adds only this procedure, not course source. Rebuild the expected release locally with the **merged** commit metadata (not the evidence branch SHA):

```sh
COURSE_COMMIT=317e19c4aa28665cf61a76b7f4811e61f6e7ce23 npm run build
node evidence/chapter2-published/smoke.mjs
```

The script defaults exclusively to the actual public Pages URL, verifies the root manifest exact commit and release, compares all 315 file entries against the merged build, verifies 17 fetched immutable payload hashes (14 Chapter II HTML routes, catalogue, checkpoint and runtime WASM), then exercises actual online navigation from Chapter I through all 14 new routes, checks complete expanded source and a single debugger control, steps actual branch on a phone, saves the real release in a fresh browser, disables network and traverses the complete Chapter I–II journey. It checks true paused signed and unsigned register results, branch and loop paths, arithmetic, multiply/divide, digit repair and exact export plus independent draft restoration, manual completion and legacy next route. It captures actual desktop/tablet/phone geometries and both themes. Output goes to `.artifacts/chapter2-published-smoke`, or an explicit `EVIDENCE_DIR`. `observations.json` records mode, routes, runtime readings, release identity, exact export digest and status; failures are retained. The program exits nonzero on any failed check.

Using `--rehearsal http://127.0.0.1:4247/` is explicitly for a local packaged-build rehearsal and produces **NOT PUBLISHED EVIDENCE** in a separate destination. The rehearsal on 30 Nov 2026 succeeded: 22 ordered online and 22 ordered offline routes (8 + 14), additional phone real branch, 17 payload hashes, 9 recorded observed snapshots, 49 screenshots and exact source export with SHA-256 `6e42731de575495765164d6e39cd90359e55ad3d7290576bd00702f14d297a5b`. No full pre-merge suite rerun. This is only a procedure validation. The actual public release must be checked separately after deployment, including root/immutable cache identity.

## Post-deploy evidence handoff

Preserve the actual live script, `observations.json`, fetched/expected/immutable/offline manifests, exact exported source, screenshots and command output. ZIP with a SHA-256 checksum; verify archive integrity. Upload through a evidence-only GitHub Actions artifact on this branch, referencing the actual deployed commit and release. Report PUBLISHED_SMOKE_READY on #66 / #69 with the evidence links and limitations; architect owns published acceptance. Never label local rehearsals as live. #70 remains blocked until independent acceptance.

## Actual published result — PASS, 30 Nov 2026

Main check and Pages deploy 46421754334 completed successfully. CI logs record 112 Node tests and 353 browser passes, 7 intentional duplicate-project skips. Actual public smoke ran 13:22:51–13:25:11 UTC, not against a local server, and all assertions passed. Root, immutable and saved-release manifests agree with the expected merged build on 315 file entries. Seventeen actual immutable payload bytes were hash-verified; the saved release reported “Up to date. Downloaded and ready to use offline.”

The fresh online context traversed all 22 ordered Chapter I–II routes and next legacy route; the phone's actual branch observed fall-through. A new saved-release context then disabled Chromium networking, used a previously unvisited page, traversed the same 22 routes, and verified genuine result assertions in all 14 Chapter II units. Examples: t2=0x3a, signed -5 (0xfffffffffffffffb), carry=1/overflow=0, branch fall-through, loop visit counter=2/accumulator=1, multiply low=-6/high=-1, divide quotient=-2/remainder=-1. The independent digit-counter faulty zero returns zero, repaired zero returns one with input still zero, and the exact exported source matches the visible repair (SHA-256 `6e42731de575495765164d6e39cd90359e55ad3d7290576bd00702f14d297a5b`). The independent alternate draft is preserved, manual completion works, and the next legacy route is reachable.

49 actual screenshots include desktop/tablet/phone at 360,768,1024,1440 CSS pixels and both themes; representative desktop branch, tablet loop and phone repaired digit-counter observed-state screenshots were inspected visually. All geometry assertions passed. The archive includes the actual executing script, observations, four manifests, exact export, screenshots, smoke log and selected main CI log lines. ZIP SHA-256 `4d6add39a023eaac7204234fae672a5b720fc4ae96834fac291e6cc39a42cf35` verified via `sha256sum -c SHA256SUMS` plus `python3 verify-archive.py`. The workflow uploads these as evidence-only. No physical hardware, cycle accuracy, exhaustive accessibility or human learner outcomes claimed. Independent published acceptance remains architect-owned.
