# Chapter I release smoke at `fffc1c6`

The independent architect accepted Chapter I at `775b0f2ac22d3c78b4cd37aa7ace3088f5c88f22`. GitHub merged the same product tree into main at `fffc1c617f7de00968538db6e8e81111dfeb3fe3`. The smoke harness checks the served release manifest against the full merge SHA before each browser journey. [Independent acceptance and merge](https://github.com/snowch/riscv-assembly-lab/pull/78#issuecomment-7302171759) · [Pages workflow](https://github.com/snowch/riscv-assembly-lab/actions/runs/46585730942)

The smoke uses fresh Chromium contexts at 1440 × 1000 and 390 × 844. It follows the eight Chapter I routes and performs real edits, builds, runs, steps, and transfers through normal learner controls. The independent auto-saved release test downloads the course, disconnects the browser and runs edited Hello and a complete sum. Its duplicate phone case is skipped by design.

| Unit | Observed browser check |
| --- | --- |
| 1.1 | The three successive stdout strings match the actual edits. An invalid directive produces a genuine `hello.s:1` diagnostic. Restoring the complete source returns exact stdout. |
| 1.2 | Actual paused PC advances by four bytes, with registers `t0=3`, `t1=4`, `t2=7`, then Continue finishes. |
| 1.3 | The browser displays the linked ELF and actual instruction bytes. `li` expands into two instructions and the observed result is `t2=4098`. |
| 1.4 | The `write` syscall exposes its actual arguments and output, followed by normal exit. |
| 1.5 | The model leaves the live PC untouched. Stepping the actual `add` writes `t2=12`. |
| 1.6 | Folding and expanding preserve the complete source while actual Step updates PC and registers. |
| 1.7 | Two complete inputs produce `21` and `7`. The planted fault yields `16`, a one-operand repair yields `21`, and an extra instruction moves the actual result PC. |
| 1.8 | The downloaded file and imported source agree byte-for-byte. The imported program’s highlighted source line and actual PC agree with the linked instruction. After an edit, the imported project observes `t2=15` and reopens the persisted source. |
| Offline | After saving the release, edited Hello emits `Chapter I offline check` and a separate complete sum pauses with `t2=21` while disconnected. |

The local rehearsal served the production build from the exact merge commit and passed all three applicable cases. Across 24 desktop and phone screenshots, there was zero document overflow. The 20 lesson-editor checkpoints recorded a 0 px toolbar/editor gap. The imported Playground measured 42 px at both viewport sizes. The 1.8 transfer guide has no editor. [Local browser log](local-browser.log) · [Measured geometry](local-geometry.csv) · [Selected local screenshots](local-screenshots/)

## Run the published smoke

From the evidence branch with Chromium available, copy the two files into Playwright’s ordinary entry points. The default browser installed by Playwright also works.

```sh
cp docs/review-evidence/chapter-i-fffc1c6/playwright.config.js .playwright-published-I.config.js
cp docs/review-evidence/chapter-i-fffc1c6/published-chapter-I-smoke.spec.js tests/browser/published-chapter-I-smoke.spec.js
npm ci
npx playwright install chromium
CHAPTER_SMOKE_BASE=https://snowch.github.io/riscv-assembly-lab/ \
  npx playwright test -c .playwright-published-I.config.js --workers=2 --reporter=list
```

Each checkpoint records viewport size and document overflow. Where the active view exposes a lesson or Playground toolbar and editor, the browser logs their document rectangles and the vertical gap between them. Playwright saves full-page PNGs to `.artifacts/`.
