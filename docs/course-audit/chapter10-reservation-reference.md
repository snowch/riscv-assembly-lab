# Separate local 10.2 normal reservation/retry reference

Base exact #106 `94e277ee04052e6e4bac7893b4eeb9bbc671c4e3`,
[independent corrected 10.1/10.3 reference disposition](https://github.com/snowch/riscv-assembly-lab/pull/106#issuecomment-7380319788).
This is **local only, a separate 10.2 normal-operation reference for
independent UX/technical disposition**, not propagation, canonical release,
chapter acceptance or merge approval. The existing corrected 10.1/10.3
references remain independently scoped. No runtime rewrite; exact previously
accepted cumulative HartPair, shared typed project and existing
controller/workbench remain. No new workspace or hidden source.

## Local reproduction

```sh
node tools/build-course.js --review-hartpair --review-reservation
node tools/build-site.mjs
python3 -m http.server 4676 --bind 127.0.0.1 --directory .build/site
# separate shell:
BASE_URL=http://127.0.0.1:4676 ARTIFACTS=/tmp/reservation-reference \
  node tools/check-hartpair-reservation-reference-browser.mjs
```

The additional `--review-reservation` flag is explicit: prior
`--review-hartpair` remains 101 lessons with only 10.1/10.3.
The 10.2 preview is 102 lessons, 422 verified files (59.6 MB); default
generation restores the existing 99-lesson catalogue and pages exactly,
with zero Chapter X routes. The authored complete `lesson.s` and visible
`lab.ld` remain unchanged, expanded in the same editor, typed MODE 1 and
COUNT bounds. Regular Run and Start debugging share the approved adjacent
action row. No separate diagnostic or single-hart activity is enabled
by this reference.

## Genuine current observations

At exact normal starter Run-to-result, the selected actual serialized
schedule records both hart LR reads 0, H0 SC status 0 (RAM 0→1) and actual
peer reservation cleared, H1 SC nonzero (RAM remains 1), fresh H1 LR
reads 1, H1 SC status 0 (RAM 1→2), and actual both done words. The actual
observed nonzero status in this execution is 1, **not a promised failure
code or retry count**. Values are from the worker's architectural
snapshots and shared linked RAM, not predicted from source/count.
The immediate summary is last actual LR/SC and shared RAM, separate from
raw register detail and actual current reservations. Count 0 explicitly
shows no LR/SC observed. Details expose actual SC candidate/status,
before/after RAM and actual peer reservation-clear events.

The A worker retains strict equality of paused peer PC, clock, registers
and CSR snapshot. Only the specific actual successful ordinary SC on the
named shared counter may clear the peer's previously active matching
reservation flag; peer address and all other observed peer state remain
held. This is legal shared-state synchronization, not peer execution,
physical concurrent timing or a full memory model. Both harts stop at a
pause; the same selected Step and hart picker are used. Actual selected
H0 LR reservation then SC status 0/RAM 0→1 were observed while H1 stayed at
linked entry PC, with same-editor keyboard navigation to visible LR/SC.

## Actual test evidence

- Chromium full focused reference harness PASS through 360×800,
  768×900, 1024×900 and 1440×1000, light/dark, initial and normal result
  geometry, no horizontal overflow. At 360 initial Run bottom 657.92;
  both adjacent primary actions visible, actual result rows and peer
  picker within 800px (picker bottom 792.03). Complete source shown.
- Actual fresh ordinary counts 0/5/17 from 0 yield 0/10/34;
  count 3 initial 7 yields 13. Separate same-source ordinary modulo wrap
  case initial -1/count 1 yields 1, actual successful changes -1→0→1.
  All recorded successful SCs incremented and nonzero SCs preserved RAM;
  each normal nonzero SC was followed by actual fresh LR.
- Actual selected LR/SC steps, peer hold, Stop/stale clearing, source
  restore, exact typed project ZIP export/reimport, ordinary edit and
  recovery, verified packaged offline normal Run/Continue passed.
- Short existing 10.1 and 10.3 result regressions retained, and the
  default production worker browser test was extended with an actual
  normal 10.2 case. Focused desktop run passed four actual cases
  (lost-update, two AMO cases, reservation retry). No full hosted CI
  rerun or independent approval claimed.
- [Representative actual screenshots and raw logs](../review-evidence/chapter10-reservation-local/)
  are retained here. The complete 23 screenshot matrix and current
  raw geometry log are also in retained local
  `/dev/shm/chapter10-reservation-evidence` (avoid duplicating the full
  binary set under disk pressure).

Next: independent scoped 10.2 reference disposition; preserve separate
normal single-hart and other independently gated coverage, then only
approved 10.4–10.8 integration. No lock UI propagation or additional
runtime scope claimed here. Coordinate one restack only after #101
accepted integration, retain current full exact-head CI and final
independent integrated UX/runtime review and publication gates. No
canonical X activation, merge or remote push on this local checkpoint.
