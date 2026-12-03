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
