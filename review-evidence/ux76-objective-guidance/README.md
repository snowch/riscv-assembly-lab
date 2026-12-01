# Chapter II follow-up guidance checkpoint

Draft [#118](https://github.com/snowch/riscv-assembly-lab/pull/118) uses the exact product and tests at `ebc048e186d2be7ca89a4d09c11b2190ab4a905e`. Its parent stack includes the exact green Chapter II head `111bdd7126aaef109e06951dff2189d57db1956a`. The generated package identifies the same product commit and contains 339 files. [Release identity](release.json) · [Build log](build.log) · [46 asset pins and reproducible boot checkpoint](assets.log)

Fourteen browser cases exercised the seven existing drafts at 360 and 768 CSS px. They captured 48 actual pauses across correct, faulty and repaired runs, with zero editor/action gap, feedback gap and horizontal overflow. They reopened the same drafts and downloaded the exact edited source. The fifteenth case disconnected the saved release and executed its downloaded guarded-scaling file in a separate Playground project. The duplicate phone offline case was skipped. [Browser log](browser.log)

The guarded-scaling replay ran both faults and repairs at 360, 768, 1024 and 1440 CSS px in both themes. All 48 replays of the actual pause measured zero gaps and overflow. With the branch present, the zero-divisor path observed `t2 = 0` and the detail row identified the skipped product. With the branch removed, the actual register readings included `t3 = 1700` and `t2 = 0xffffffffffffffff`. The separate detail captures used the same exact release. [Eight viewport cases](scale-viewport.log) · [Detailed readings and visible hint](screenshots/)

The pinned native runner passed all eight test groups over 48 specified and retained positive inputs, eight faulty inputs and eight repairs. The independent QEMU replay passed those same case groups with the documented external exit harness. All complete teaching source files and original case outcomes are retained. [Pinned xv6 log](xv6.log) · [Independent QEMU log](qemu.log)

## Replay

From the checked-out product commit, copy the evidence config into the repository root and run the packaged browser suite.

```sh
cp review-evidence/ux76-objective-guidance/playwright.config.js .playwright-objective-guidance.config.js
npm run build
CHROMIUM_PATH=/usr/bin/chromium npx playwright test -c .playwright-objective-guidance.config.js \
  tests/browser/objective-followup.spec.js --fully-parallel --workers=3 --reporter=list
node --test tests/followup-objectives.test.js
RISCV_NATIVE_PREFIX=riscv64-linux-gnu- RISCV_QEMU=qemu-riscv64 python3 tests/fixtures/followup-objectives-qemu.py
```

For the local scaling viewport evidence, copy `viewport.config.js` to `.playwright-objective-geometry.config.js`. In a temporary copy of `objective-followup.spec.js`, replace its viewport selection with `info.project.use.viewport` and resolve the theme from the project name suffix. Run only the guarded-scaling browser case with that configuration. Independent local UX review and exact hosted CI remain pending.
