# Chapter VII integrated local verification — 3 December 2026

This is implementation evidence, not independent approval, release publication or hosted CI. Compatible explicit parent stack: accepted Chapter VI `e52ffb300c169a5a184581474775b1f81c344c99`, #132 exact candidate `b98763cc347085f2b29c4537dd497f614d900fb3`; prior Chapter VII local authored/model candidate `29bb6cf18b5db376a329774282fb858287aff90e`. The reference composition approval is #95 comment 7362441617; full integrated review is separate. Recheck current main and exact full hosted CI before marking review-ready.

## Actual and conceptual checks

- Seven executable units: 7.1, 7.2, 7.3, 7.4, 7.9, 7.10, 7.11. Complete editable assembly, real linked user program, actual checkpoint and trace where specified. Current-source SHA-256 verified independently; changed source, debug/run/reset and abandoned/superseded observations cannot present stale capture. Explicit linked symbol and disassembly identity. Captured LD effective address/bytes and actual branch target/fallthrough are linked/current trace observations, not hardware performance measurements. 7.11 attempts a complete faulty SUB program then a complete corrected ADD program, checking result and capture before the separate model. All model operations leave actual execution state untouched.
- Bold distinction between actual observations and assumed pedagogical model. Four pure-model units 7.5–7.8 expose no executable runner and start no worker. Literal cold predictor, locality, cache mapping/LRU and write policy vectors checked independently, including keyboard, reset, backward step, persistence and current observation visible.
- Actual browser matrix: 15 passed, 1 deliberate duplicate-phone offline skip (desktop performs real offline saved immutable release exercise). Four full viewport widths (360, 768, 1024, 1440) × light/dark for hazard, stride and integrated estimate, all zero overflow. Phone actual primary action remains above initial fold; observed result and actions checked beside the active source in the browser. See `actual-browser.txt` and labelled PNGs. Geometry after scrolling to model may put the editor above the current viewport; those measurements are not first-load/action measurements.
- Independent pure browser tests: 8/8 light + 8/8 dark, native phone and desktop, no hidden viewport scaling or horizontal overflow. Current Next/result lower bounds at 360×800 for 7.5–7.8 are 675/777, 646/713, 646/764, 650/772 respectively. See `pure-browser-*.txt` and labelled screenshots.
- Actual fixture Node/xv6 and QEMU: 25 authored actual cases, with independent expectations; QEMU 25/25. Final combined authored, model, navigation and actual trace Node checks: 34/34. See `node.txt`. True execution is distinct from numerical model calculations.
- Complete native browser inventory: 818 prior retained, 24 added = 842, no missing. Existing browser identities unchanged. No CI waiver; this local matrix is targeted, not the full eight-job aggregate.

## Reproducible commands

```sh
npm run build:course
npm run build
node --test tests/chapter7-authored-content.test.js tests/chapter7-model-fixtures.test.js tests/chapter-navigation.test.js tests/chapter7-actual-traces.test.js
RISCV_QEMU=qemu-riscv64 node tests/fixtures/chapter7-qemu.mjs
CHAPTER7_ACTUAL_MATRIX=1 npx playwright test tests/browser/chapter7-actual-models.spec.js --workers=2
CHAPTER7_PURE_THEME=light npx playwright test tests/browser/chapter7-pure-models.spec.js
CHAPTER7_PURE_THEME=dark npx playwright test tests/browser/chapter7-pure-models.spec.js
npx playwright test tests/browser/chapter-navigation.spec.js
```

The local browser runs used installed Chromium with an isolated HTTP server on the same generated site, and the actual offline test separately served the built immutable release. The native inventory uses the repository reporter. Production workflows use the immutable package and isolated browser shards. No new runtime or browser controller, no hidden source, no new retired routes, no Mermaid.
