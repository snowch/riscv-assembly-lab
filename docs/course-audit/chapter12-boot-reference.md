# 12.1 typed direct ELF-entry and UART reference (local candidate)

This is an opt-in, local-only first reference for the existing Chapter XII PR #111. Neither the chapter nor this PR has been activated, approved for propagation, or offered for merge. The isolated local integration merge 147fe2d842f136bad73112b97e2d9c6203e26399 preserves selected Chapter X b64f9b08b518b03cf2f6fc7d5aecc17230597daa and authored Chapter XII be2c2461e3ddf85217d9e4089cee4c2cfa137580. Selected Chapter X is a prerequisite, not a merged predecessor at the time of this trial. No changes to the remote branches.

Product tested: d1d70bc75bf233006d76d1a4531d1a06ecdc4702 (including d854c1c3936af47b2fabd0195a025bb413539bf0 and compact normal feedback correction). Evidence-only commit retains the exact screenshots and logs in ../review-evidence/chapter12-boot-local/ with SHA256SUMS.

## Scope and provenance

Original 12.1 complete authored lesson.s (SHA-256 8a47b381183ed3bf3b36f3169c482923cf8f3203a821c70f72c7c4ca7e7a5804) and lab.ld (d077259f906f552e1ca8c9308c809969231467cda2811c96eea9ec0f54b2d107) remain unchanged. Reuse the common typed explicit bare-metal one-hart project controller, editor, build pipeline, archive and active-operation identity. Ordinary printable message edits in the unchanged reviewed program/linker and the approved two-byte form execute; other current source/linker edits remain editable and build-only, not silently run under a different profile. The observer uses the actual worker's existing normal browser entry and bounded UART drain; no extra arbitrary memory access, reset-ROM capture, physical-time claim, or timer/privileged/fault experiment. The recorded historical external QEMU boot evidence in #113 is distinct from the browser's actual direct ELF entry, confirmed independently for this selected stack in #111 comment 7389721064. The UI expressly labels this distinction.

## Positive actual observations

The initial program loaded into the browser at actual PC 0x80000000. Normal Run paused at actual 0x8000002c; s0 and s1 both 0x8000005d and sp=0x80001060 (16-byte aligned). Actual UART at checkpoint was 12 bytes, "Hello, UART!". Continue reached actual park 0x80000048 then PC 0x8000004c after the existing bounded 1000-cycle drain, with 13 bytes including the newline. Neither is described as an OS exit or physical transmission timing. Worker identity ties this pause and final observation to the current operation, project and ELF (starter ELF sha256 0a5632975cdfbbb3be56fde6193aa2dccf76ea854df5c1b94363b5b9c9b00290). The zero-length checkpoint and final stream are genuinely observed zero bytes, not a placeholder.

Fresh complete builds and normal actual Run/Continue:
- A with newline: checkpoint 1 byte, final 2.
- Empty: checkpoint 0, final 0.
- RV64 with newline: checkpoint 4, final 5.
- Approved direct two-byte declaration: checkpoint 1, final 2.

Actual project ZIP re-import retains every source byte, explicit linker and typed options, recomputes current project result and runs again. Actual ELF download SHA-256 equals the displayed linked artifact. Stop clears observation; editing a paused source clears stale identity and a fresh run observes the new bytes. Downloaded coherent site release and a genuinely disconnected browser reload ran the fresh A case. No page errors.

## Checks and viewport

- `node --test tests/chapter12-typed-boot-reference.test.js`: 1/1 positive typed source/artifact test (five actual builds).
- `node tools/build-course.js --review-baremetal`: 119 lessons / 22 modules, first reference only. `COURSE_COMMIT=d1d70bc75bf233006d76d1a4531d1a06ecdc4702 node tools/build-site.mjs`: 470 verified files, 62.5 MB.
- Served the built output on local port 4702; `CHROMIUM_PATH=$(command -v chromium) ARTIFACTS=/tmp/boot-proof node tools/check-chapter12-typed-boot-browser.mjs` passed, including actual offline, archive and state assertions. Retained exact final captures and output.
- Genuine 360x800 viewport both light/dark, no horizontal overflow, normal font, source initially expanded and Tools closed. Initial editor bottom 575.33, normal Run/Debug top 584.33 (9px gap) and both bottom 624.33. At normal pause, scroll 202, Run action bottom 422.33, final visible register/identity text row bottom 788.45. At normal completion action row remains together, result rows bottom 691.25 within the same viewport. Desktop positive edit/archive/Stop/reset exercised at 1440x1000. Offline narrow proof retained. Build-only actions remain within Tools after normal operation; no font shrink or extra toolbar.
- Regenerated default without review option: 118 lessons / 21 modules, default catalogue/index/all generated routes byte-identical to selected Chapter X b64f9b08; no boot-print route emitted. No other Chapter XII UI routes propagated.

Pending: independent scoped 12.1 novel UX and runtime acceptance, selected Chapter X predecessor decision/merge and current-main integration, remaining Chapter XI/XII and independent publication gates. No full hosted CI on this local candidate, no READY_FOR_REVIEW, no production deployment, and no remote push. Retained proof is for this exact scoped local stack only.

## Scoped remote-review delivery on accepted X

After Chapter X independent merge, integrate exact main 97441f96a098e554ec52b0300ab4a78470f437bb. The merge changes only the accepted 10.8 answer disclosure source/generated page/test/evidence; all 12.1 authored source, builder/controller/worker, generator, runtime vendor and previously tested boot observation code are unchanged. The approved first-reference proof from d1d70bc7 remains applicable; no repetition of unchanged actual execution. Regenerated opt-in page embedded lesson-data SHA-256 3e9a4ec3ab3d3a7903b811e3bcc5bc95ad7fbaa4b8f75f1e7910839fd49ff429 matches the prior browser-tested packaged page exactly (package immutable asset URLs differ by design from generated source). The opt-in source page is retained alongside eight actual screenshots/logs/checksums as `docs/review-evidence/chapter12-boot-local/boot-print.review-page.html` for independent source inspection, not as an active course route. Targeted 12.1 Node 1/1 passed after restack. Default generation restored 118 lessons/21 modules, catalogue/index/all lesson pages byte-identical to accepted X main; no 12.1 active route or wider XII propagation. No XI edits or activation. Scoped first-reference review per #111 comment 7393205937; final accepted-XI integration and current full CI still required.
