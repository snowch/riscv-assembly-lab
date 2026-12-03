# Chapter VIII bounded local FP reference — #100

Implementation candidate `8446daaa185477b03fd02b274a95e69b7dd91074`,
restacked over independently accepted Chapter VII main
`dc9ec80ba99a2899e52d07faa987cc7ee5fc3651`. This is local implementation
evidence for the novel 8.3/8.4 composition gate, **not independent UX approval,
chapter acceptance, or default route activation**. Scope is ordinary positive
FP execution using the already selected direct User FPR interface, not a claim
of all F/D behavior or runtime/target qualification.

## Reproduce

```sh
node tools/build-course.js --review-fp
node tools/build-site.mjs
python3 -m http.server 4628 --bind 127.0.0.1 --directory .build/site
# separate shell
BASE_URL=http://127.0.0.1:4628 ARTIFACTS=/tmp/fp-reference-evidence node tools/check-fp-reference-browser.mjs
```

The opt-in build packaged 101 lessons and 422 verified files (59.3 MB).
An ordinary default generation restores 99 lessons and the accepted catalogue
and pages byte-for-byte, with neither FP route registered. The runtime bytes
and existing Chapter VII model/trace semantics were preserved.

## Actual positive browser observations

- 8.3 baseline: ft0 `0xffffffff3fc00000`, ft1
  `0xc004000000000000`, fflags 0. Named current linked source/destination
  byte windows have the expected four- and eight-byte patterns and adjacent
  data unchanged. The individual normal FLW/FLD/FSW/FSD steps show these
  changes as they happen. On fresh ordinary source data edits ft0
  `0xffffffffbf000000`, ft1 `0x3ff8000000000000`; actual stored bytes
  `00 00 00 bf` and `00 00 00 00 00 00 f8 3f`.
- 8.4 binary32 halfway: ft2 `0xffffffff3f800000`, ft3
  `0xffffffff3f800001`, NX=1; actual integer cross-checks include
  s1=`0x000000003f800000` and s3=`0x000000003f800001`.
  Binary64 halfway: ft2 `0x3ff0000000000000`, ft3
  `0x3ff0000000000001`, NX=1. Individual normal RNE Step changed the
  direct ft2 reading and fflags from 0 to 1.
- Edited/stopped source invalidates live raw and detail readings; current
  download contains the actual edited complete source. Restore, manual
  breakpoints and normal actions use the existing shared workbench. Actual
  Run-to-result on both local routes succeeds after the release is downloaded
  and Chromium is offline.
- The independent conceptual prediction on 8.4 selects the correct upper
  neighbor for RUP before any machine run; no live machine result appears.
- Accepted VII regression smoke: actual `data-hazards-forwarding` records
  three consecutive instructions, linked load_begin / inspect_result,
  t4=17, and an explicit trace-to-model action.

## Scoped viewport evidence

See [actual screenshots and raw logs](../review-evidence/chapter8-fp-reference-local/).
Both desktop 1440×1000 themes show the actual adjacent result and action.
At true 360×800, editor height 240 px and action gap 9 px; initial Run
bottom is 705 px (8.3) / 681 px (8.4), no horizontal overflow. On the
result pause the four normal actions share one adjacent row; actual raw
result is visible. Full detail/flags and the separate conceptual model
are below and progressively disclosed. Screens are genuine Chromium views.

Targeted local Node 18/18 (VIII production model, FP identity/boxing/linked
byte observations, canonical navigation, VII production models); local
QEMU course check unavailable because qemu-riscv64 is not installed. No
hosted CI or independent gate is waived. Additional authored activities,
8.5/8.6 and full chapter activation remain separate required work.

## Narrow correction for the second bounded UX review

The previous evidence above remains historical. The corrected product
`83e7be9d84b9648668caff44cb12ee793f13c3d7` is a strictly local FP-only
observer, summary, CSS and test/harness change over `bcf4eaca`
([review findings](https://github.com/snowch/riscv-assembly-lab/pull/100#issuecomment-7370246262)).
It uses the same current identity-checked architectural FP snapshot and
its current memory window; no change to worker, controller, runtime,
source, catalogue, release or publication paths.

- The adjacent 8.4 common summary now shows the actual pause and accrued
  fflags including NX in the first row, followed by distinct RNE/ft2 and
  RUP/ft3 teaching register slots. Binary32 is shortened only after checking
  actual NaN-boxed upper bits; unshortened raw64, decoded readings, frm and
  actual saved integer flag cross-checks (s0/s2) remain in Details. Before
  a linked instruction, the compact and detailed readings explicitly
  distinguish current contents which may be incoming from a result
  checkpoint. The slot labels are teaching labels, not evidence of modified
  source operands or rounding modes.
- The adjacent 8.3 summary shows actual ft0 and ft1 plus both destination
  rows, from the already captured current linked byte windows (not the FP
  bits or predicted patterns). An ordinary traced one-instruction
  FSW/FSD step labels its named destination as stored only if its linked
  operand, current base register and actual bounded window identify the
  same address; the bytes remain the direct current memory observation.
  If a window is unavailable it is labelled unavailable. Full addresses,
  other memory, raw64, decode and integer cross-checks remain in Details.
- No extra execution bar or smaller editor code font. The compact summary
  retains its common accessible heading (visually redundant heading
  clipped), current status and detail link. The normal source, Run, Step
  and current observation stay adjacent.

[Corrected actual viewport captures and raw console output](../review-evidence/chapter8-fp-reference-visible/)
were produced from an opt-in release built from the exact product commit
above, then collected in an evidence-only commit. The default generation
produces 99 lessons, 416 verified files (59.0 MB), with both opt-in routes
absent and the existing generated index and lessons byte-for-byte unchanged.
The review build packages 101 lessons, 422 verified files (59.3 MB).
Independent reference acceptance and complete exact-head CI remain gates;
this is not broad Chapter VIII acceptance or learner route activation.

The exact-product browser harness checked eight normal 360×800 Run cases
(two routes × two themes × default IBM Plex Sans/Mono and alternate
Arial/Liberation Mono) and all actual text-line bounding rectangles,
not merely the parent's top. Maximum action bottom / primary row bottom:
8.3 **656.77 / 790.75 px**, 8.4 **680.97 / 777.14 px**.
Eight incoming pauses and twenty normal FLW/FLD/FSW/FSD/FADD successor
pauses were checked at the same four profile combinations. Maximum Step
bottom **419.97 px**, maximum primary row bottom **633.88 px**.
The capture script asserts each text rectangle remains within its actual
viewport and checks actual current result values, flagged state, and
stored named windows. No detail-table scroll was used for these captures.
The script also asserts the current named-byte rows respond to edited
paired data and checks saved RNE/RUP flags in full Details. Retained
scoped Node checks: 24/24 passed (including the two new observer tests).
The same exact-product harness completed (exit 0) all six 768/1024/1440
Run cases with per-text-line geometry, actual S and D result/flag values,
source edit/current identity/clear/export, and both positive Runs after
downloaded release and offline context. No unexpected browser page errors.
