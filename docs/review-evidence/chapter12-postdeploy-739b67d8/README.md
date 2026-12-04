# Chapter XII publication smoke — implementation evidence (not independent acceptance)

UTC 2026-12-04. Current independently guarded merge PR #111 to main
`739b67d866e2ab32ce0f36c3e4f51cb6276d0ec7`, exact approved PR head
`31dea01f0055f5ffb901eba0c59c9cdc6afb7642`. Review scope: #108.
Exact [main workflow 47261681382](https://github.com/snowch/riscv-assembly-lab/actions/runs/47261681382)
all 11 jobs successful including stable check, package and deploy.

Public root and immutable release manifest are byte-identical and both report
`6e3728180a7243d200de35c6820c8aa4e6c8788a2bb2bc0dfc343708c04a8caf`,
511 unique payloads, 64893312 bytes. The hosted deterministic and package jobs
report the identical release ID and 1025 current package files (two payload
copies, two manifests, service worker); no local duplicate build was done. All
1022 root/immutable declared payload length and SHA-256 checks passed on the
first attempt. Public catalogue equals exact merged-main canonical JSON with
131 lessons and 23 modules; seven Chapter XII routes in order, 14 authored
source/linker files byte-identical to exact merged-main Git blobs. Previously
retired XI routes remain absent (404); XII retires no further route.

Actual browser smoke against that exact public release, mobile 360×800, no
horizontal overflow, visible source identity and actual linked ELF hash at
each current Run, ordinary supported authored cases only:

- 12.1: direct ELF entry, aligned SP, matching source pointers, actual UART
  Hello, UART! and newline, bounded final park.
- 12.2: fresh ordinary -1 data copy into allocated run_data and explicit zero
  result; no omitted zero diagnostic executed.
- 12.3: ordinary -1 linked marker and scratch. Real current source/options ZIP
  and ELF download validated, Stop clears current result; no failed link replay.
- 12.4: fixed authored LSR sample and mask, actual B and newline UART, no
  arbitrary device probes.
- 12.5: fresh DELTA 100, actual s0 3, s1 103, s2 103, bounded park/disarm
  all-ones compare; pending is not interrupt delivery.
- 12.6: ordinary sentinels 7/9 preserved, actual t2 8 and t3 0 restored,
  saved/resumed PC equal and 32-byte frame, actual captured machine timer
  cause and compare disarm. No corrupted restore branch exercised.
- 12.7: online COUNT 3, DELTA 10000, 3 actual IRQ entries and literal s0/s1/s2
  each 3, actual final UART 1/2/3 newlines. Fresh disconnected after installed
  exact release, canonical Next from XI through all seven routes with source
  identity, COUNT 1/DELTA 100000, actual IRQ and s0/s1/s2 each 1, actual final
  UART byte count 2 and text 1 plus newline. Both actual source/options ZIP and
  ELF downloads validated against live current hashes. All-ones actual park
  compare and no additional entry in bounded 1000 execution cycles.

No physical timing, arbitrary device, reset ROM, unrestricted runtime,
fault or negative diagnostic execution claim. Prior accepted viewport matrix,
bounded capability and separate native qualification remain linked from exact
merged audit `docs/course-audit/chapter12-final-integration.md`; not repeated
here. This smoke does not broaden approved runtime scope.

Evidence: hosted-proof.json; root/immutable manifest, integrity-final.jsonl
(and initial/retry), exact-main-source-comparison.json, browser.log/offline.log,
screenshots and actual ordinary project/ELF downloads. Harness guards exact
public identity before use. Offline installed on first normal learner attempt.
Browser and offline stderr were empty. Reproduce read-only on same exact
release only, from a checkout with installed Playwright and Chromium:
`PROJECT_WORKSPACE=/absolute/repo/site/course/project-workspace.js node browser-smoke.mjs`
and separately with `OFFLINE=1`; integrity script needs
`EXPECTED_COMMIT=739b67d866e2ab32ce0f36c3e4f51cb6276d0ec7`.

Independent architect owns PUBLISHED_ACCEPTED and closure.
