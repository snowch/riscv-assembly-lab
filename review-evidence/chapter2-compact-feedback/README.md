# Chapter II result feedback correction

Product head: `879c936fd0e23abb2a577fbddca3543ede35a998` (tree `04b0c76980a301dafd93f2ff79c2eab24a11e81b`), addressing independent reviewer comment 7305815308 on PR #94.

Four direct Chromium tests at 360×800 and 768×1024, light and dark, each run the actual complete source through default ADD, fresh differing destination ADD, equal-value ADD, discarded x0 write at the result checkpoint, edited shift exercise (two outputs), and edited division exercise (four outputs). They check genuine results, prior/current detail, explicit stale and error clearing, direct no-post-action-scroll visibility, and normal finish/stop. All 24 measurements reported 0px source/action gap, 0px action/result gap, and 0px horizontal overflow.

The packaged replay was built immediately before the commit from the same source tree. The release recorded the former Git HEAD while building the working tree. The exact committed rebuild has the same release ID and every one of the same 338 file records (paths, lengths and hashes); only build metadata changed. Both release manifests and a machine-readable identity comparison are included. The screenshots are unscrolled direct viewport captures made by Playwright after the real action, not constructed model views.

To replay, check out the product head, run `npm ci && npm run build && npm run check:assets`, copy the provided Playwright config to the repository root as `.playwright-ch2-compact.config.js`, and run:

```sh
CHROMIUM_PATH=/usr/bin/chromium npx playwright test --config=.playwright-ch2-compact.config.js tests/browser/arithmetic-compact-feedback.spec.js --project=desktop --workers=1 --reporter=line
```

Use Playwright's installed Chromium by omitting CHROMIUM_PATH where appropriate. This is targeted implementation evidence; full exact-head hosted CI and independent review remain required.

Pinned runtime checks: `node --test tests/arithmetic-chapter.test.js tests/integer-prerequisites.test.js` passed 11/11, including actual initial/after arithmetic values, read-before-write, x0, wrap and independent fresh cases, and the new explicit activity register-set test.

The exact committed packaged release also passed **25/25 phone regressions** for arithmetic, word/mask/shift/compare, independent exercises and stale/error recovery, division/multiply observations, and all 12 Chapter II reference routes. The exact committed release manifest is included along with the raw regression log.

```sh
CHROMIUM_PATH=/usr/bin/chromium npx playwright test --config=.playwright-ch2-compact.config.js tests/browser/arithmetic-chapter.spec.js tests/browser/integer-prerequisites.spec.js tests/browser/division.spec.js tests/browser/multiply-halves.spec.js tests/browser/chapter2-reference.spec.js --project=phone --workers=1 --reporter=line
```
