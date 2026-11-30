# #76 bounded composition checkpoint — draft #78

Architect [SPEC_READY](https://github.com/snowch/riscv-assembly-lab/issues/76#issuecomment-7292674484). Exact final draft head `06c8ba4caa89fd89dc5018f350584e46a204a57c` (product code `4637961e1cff2af05bc1bc98d8b4db4110b856d0`; diagnostics test-only commit `876f300d3c93ad52d86617e297bf53ec0439d6ff`; final ledger-only commit). Main `c0d12db6cd4d50792afec82a07ee68488d0087e6`. The tested built release and final exact-head manifest have the SAME 333 payload paths, hashes, sizes and release ID `423b98bd660c7011d05891b2d05b9a10df87afc91b523d4f42eacedbdb3e7a90`; see release-equivalence.json. Four generated lesson routes revised, no complete starter/exercise source changes, no new course rollout. #75 actual controller adoption remains outstanding.

## Initial composition

32 native initial viewport/theme/route captures, all at scroll=0. Header and target readable **nonblank** source-line count met in every case, zero horizontal overflow. Shared reference header is compact with original controls, visible runner state, accessible icon names and chapter navigation; duplicate current breadcrumb visually suppressed on narrow pages, not removed from accessible navigation. Read bits/signed model capped at 360px; explanation and model use a single aligned responsive band above code, phone stacked. Optional scratch practice and single exercise entry follow initial workbench; state and all program semantics retained. Read bits caption distinguishes model 8 bits from actual RV64; actual editor/action and result remain adjacent.

| Route | 360×800 editor top / lines | 768×1024 | 1024×900 | 1440×1000 |
| --- | --- | --- | --- | --- |
| Read bits | 737 / 2 | 555 / 10 | 506 / 10 | 512 / 10 |
| Signed readings | 744 / 1 | 711 / 11 | 638 / 11 | 644 / 11 |
| Hello World | 438 / 10 | 363 / 14 | 314 / 14 | 320 / 14 |
| ADD | 456 / 10 | 393 / 10 | 320 / 10 | 326 / 10 |

Both themes pass, raw measured values in initial-geometry.json. Read bits previous published editor starts 1448/1101/1012/1025px, zero initial editor pixels; now all targets met. The changes are focused on composition and visual hierarchy, not merely shrinking controls.

[Tablet initial light](viewports/composition-read-bits-768-light-top.png) · [Desktop dark](viewports/composition-read-bits-1440-dark-top.png) · [Phone initial](viewports/composition-read-bits-360-light-top.png) · [Tablet actual edited result](viewports/ux76-read-bits-768-light-direct.png). Complete unscaled captures in viewports/.

## Actual execution and regressions

- Final reference browser suite: **27 passed (4.8m)** including 8 initial-composition cases, existing real reference and number-reading behavior, model keyboard/scratch and moved practice, independent exercise and stale/error/repair. All four routes actually edited and executed at each of 8 viewport/theme combinations.
- Actual assembler diagnostics matrix: **8 passed (44.8s)**, four routes at each width and theme (32 actual errors), screenshots; no false target stdout. Separate real saved release offline test: **1 passed (28.5s)**, actual edited execution on all four reference routes offline.
- 102 action geometry records (0px action gap, at most 10px result gap, zero overflow); all 70 direct states have action, actual outcome and source simultaneously visible (minimum 278px source). 38 action-scroll rows. 230 unscaled browser screenshots.
- 7 focused Node tests passed, including exact all-pattern weights and genuine GNU/RV64 cases. Final build 333 verified payloads, 82 canonical lesson routes; 38 pinned assets and boot checkpoint pass. Full exact-head hosted CI pending; no green-CI claim.
- Preliminary first browser invocation omitted the normal Playwright pre-acknowledged runner-intro storage setting. Three actual-run tests waited at the real first-run dialog; invocation stopped, raw log and failure contexts retained. Corrected runner config restores the established test setting, no product change. Entire final targeted suite passed. Hello World first-use no modal remains distinct, actual output test preserved.

## Isolated 3.1 validation

Preview uses exact #71 head `415fcbde846f9169f9dc42f16052f992f539a5f4` plus shared reference/composition changes and minimal temporary 3.1 opt-in; detached preview commit `f83e393a2699a8f23cda7331b04c0c7d0f9551af`. Reconstruct tree by applying preview31/preview.patch to exact #71 head (git apply --check verified); tree identity in preview31/tree.txt. No change to remote #71, no new product branch or learner-facing rollout. Preview-only test and config retained separately. Build 345 verified payloads/86 lessons.

Eight actual preview viewport/theme tests passed (54.3s): at initial scroll=0, ≥12 readable nonblank source lines, header visible, no overflow; actual edit 7→8, real linked word 0x006283b3, Step yields actual t2 99→13, visible current PC and immediate result, one action row adjacent (0px gap, 360px source visible), actual assembler error. Initial, edited, actual step and error screenshots per case. [Tablet initial](preview31/preview31-768-light-top.png) · [Actual edited step](preview31/preview31-768-light-actual.png).

Independent composition review requested before broad rollout. No UNIT_READY, CHAPTER_READY, Stage B completion or merge claim.
