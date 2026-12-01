# Standalone Playground reference evidence

Product PR [#122](https://github.com/snowch/riscv-assembly-lab/pull/122) is at `5ef8c6f7ea1ed1fe9f2e748668459ce825faa15a`. The compiled package used for the viewport and regression runs is from `6e860121d3c91f3c874acee012e0f26e7dd4aac5`. The final commit changes only `tests/browser/program-transfer.spec.js` to isolate the assembler request from the offline cache during the cancellation test. The served files are identical. [Architect scope](https://github.com/snowch/riscv-assembly-lab/issues/76#issuecomment-7303364405)

Eight fresh Chromium contexts downloaded the actual Chapter I transfer source, imported it through the Playground file picker, edited the complete program to `4 + 8 + 3`, and started debugging at the real source breakpoint. The compact observation showed actual `t2 = 15`, the current linked PC and the next instruction. Each run stepped to a different actual PC, retained 15, and continued to exit with the result identified as a last pause. All four viewport widths and both themes passed. The editor/action gap was 0 px, the observation gap was 1 px stacked and 10 px beside the editor, and document overflow was 0 px. The editor header measured 52 px. The editor, active action and complete summary were visible together after each pause. [Metrics](geometry.log) · [16 before/result screenshots](screenshots/) · [Viewport results](viewport-results.log)

The current draft test verified that editing a paused project stops that execution, marks its earlier build and removes the live result. The real invalid directive then produced diagnostics without expanding Tools. The learner opened those diagnostics explicitly and exported and reopened the same complete source. A separate check held an actual assembler request, cancelled preparation, and verified fresh stdout before and after another edit. The test blocks the service worker for the held request only. The saved-offline test separately ran the real project with the service worker enabled. [Cancellation results](cancellation.log) · [Seven focused transfer/Playground regressions](regression.log)

The packaged build includes 338 verified release files. The focused regressions also covered the full 1.7-to-1.8 transfer on desktop and phone, actual assembly/C/complete-program runs, fullscreen and saved-release execution. Independent UX review and full hosted CI remain pending. [Built release identity](release.json)

## Replay

```sh
cp review-evidence/ux76-playground/playwright.config.js .playwright-playground-final.config.js
npm run build
CHROMIUM_PATH=/usr/bin/chromium npx playwright test -c .playwright-playground-final.config.js \
  tests/browser/program-transfer.spec.js --project desktop --grep 'Playground reference'
```
