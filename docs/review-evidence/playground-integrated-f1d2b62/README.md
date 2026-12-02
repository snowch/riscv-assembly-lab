# Playground exact main integration — 2967aba

PR #122 exact product head 2967aba346ac66c87b0198355bd8712d4919c005,
accepted main f1d2b62a6711dadc10dbded32c6c0250d7c1ef71 (#118).
Clean integration delta is exactly all 33 accepted main paths, each
byte-identical to main. No standalone site/playground or regression source
delta from the previous independently reviewable candidate; all main
ledger rows preserved and accepted objective source/observer/generator/
route paths identical to current main. Ordinary 82 routes; exact build,
339 verified files, 46 pins and reproducible xv6 checkpoint pass.

Actual exact local packaged browser result **40 passed / 12 deliberate
duplicate viewport/offline skips**, zero failures. Includes previous 25
applicable Playground/transfer/current arithmetic checks plus all 14
actual desktop/phone seven-objective wrong/right/repair cases and one
actual local saved-release exact source offline transfer. Both actual
distant keyboard Step cases maintain outer scroll (desktop 0→0/editor 1776,
phone 191→191/editor 3187); eight actual imported-program width/theme
profiles, zero source/action gap, 1/10px feedback gaps, 52px header,
zero overflow. All 48 objective measured gaps/overflow zero. 179 fresh
screenshots, raw exact logs and current local manifest included. Exact
Node offline publisher/project/execution 16/16 passed. Initial command
mistook the publisher test filename (no test executed); corrected exact
offline-release.test.js and full scoped Node suite all passed.

Reproduce:
```sh
CHROMIUM_PATH=/usr/bin/chromium npx playwright test \
 --config=.playwright-playground-final.config.js --workers=1 --reporter=line \
 tests/browser/program-transfer.spec.js tests/browser/playground.spec.js \
 tests/browser/arithmetic-chapter.spec.js tests/browser/objective-followup.spec.js \
 --grep 'Playground reference|complete Playground stepping|transfer the actual lesson|transfer and independent source|standalone workspace runs|invalid setup and imports|stepping a complete program through its exit|2.3 actual arithmetic|2.4 genuine carry|approved complete follow-up|the saved release runs and transfers'
node --test tests/offline-release.test.js tests/playground-projects.test.js tests/playground-execution.test.js
```

Exact full hosted CI 46803799727 in progress. No previous green transferred;
no READY_FOR_REVIEW until new exact and predecessor publication gates.
No product implementation or merge in this restack.
