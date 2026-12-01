# Standalone complete Playground: requested scope correction

Product head `26e3bf2873475835641520899abb56f20953f807` is the draft #122 correction of architect comment 7307202757.

The standalone app now explicitly opts in to the adjacent composition **only for complete-program projects**. Shared lesson and current non-complete project layouts retain their accepted original toolbar, primary action, diagnostics auto-disclosure and earlier-build labeling. Switching projects moves and restores the same control nodes. The complete-program compact error action opens the real diagnostics tab; keyboard activation of the actual line button returns focus to the editable source. Edited source clears current readings/preview and states it must be re-run; manual stop is distinct. Only first-pause or necessary terminal/error feedback is revealed, not every manual Step.

The prior hosted job 142469432141 recorded 36 genuine regressions (none intentionally accepted): 14 shared toolbar/geometry, 9 primary-action, 10 hidden diagnostics, 2 stale-state wording, and 1 outer-scroll. `prior-failures-classified.txt` preserves each original test/failure and category from the exact hosted log. The two regex files select those previous failure titles without changing their assertions.

The exact packaged release, recorded in release.json, contains 338 verified files. Eight direct actual imported-sum viewport/theme cases passed at 360/768/1024/1440, with 0px action/editor gap, 1/10px feedback gap, 52px editor header, and zero overflow. Both complete-program distant-Step cases kept the outer page scroll unchanged (desktop 0→0, phone 191→191), scrolling the actual editor to the executed distant line (1776/3187px). The direct matrix also verifies real error/diagnostic/focus/recovery, stale/stop, source export/reopen and cancellation plus actual current complete-program stdout. 16 passed, 10 duplicate scenarios skipped by existing explicit matrix/cancellation conditions. Screenshots are direct captures of actual actions, not mockups.

Replay on this product SHA with `npm ci && npm run build && npm run check:assets`. Copy playwright.config.js from this evidence directory to the product root as .playwright-playground-final.config.js, then:

```sh
CHROMIUM_PATH=/usr/bin/chromium npx playwright test --config=.playwright-playground-final.config.js tests/browser/program-transfer.spec.js tests/browser/program-layout.spec.js tests/browser/tool-context.spec.js --grep 'reference labels stale|complete Playground stepping|stepping to a distant source|compact observations stay|Playground reference runs|Playground reference cancels|saved release' --workers=1 --reporter=line
```

Full hosted CI and independent review remain required.

Separate exact packaged transfer/storage/focus/offline replay: 7 passed / 1 existing duplicate offline skip. The actual imported 1.8 file, edited 15 result, export/copy/reopen and saved-release offline execution are preserved.

```sh
CHROMIUM_PATH=/usr/bin/chromium npx playwright test --config=.playwright-playground-final.config.js tests/browser/program-transfer.spec.js --grep 'transfer the actual lesson file|import dismissal|storage blocked|saved offline release' --workers=1 --reporter=line
```

**All 36 former hosted failures passed on this exact packaged release** without any changes to their tests: 29 desktop and 7 phone. The former errors are listed/classified individually in prior-failures-classified.txt, and the exact replay logs and selection regex files are included. The eight selected accepted-lesson before/action captures show genuine Hello, bit interpretation, ADD and number reading observations without changed primary actions or geometry. All old failure assertions remain intact. No skipped case from the 36-test replay.

Run the same selectors on the product SHA with the packaged configuration:

```sh
CHROMIUM_PATH=/usr/bin/chromium npx playwright test --config=.playwright-playground-final.config.js --project=desktop --grep "$(cat prior-desktop-tests.regex)" --workers=1 --reporter=line
CHROMIUM_PATH=/usr/bin/chromium npx playwright test --config=.playwright-playground-final.config.js --project=phone --grep "$(cat prior-phone-tests.regex)" --workers=1 --reporter=line
```
