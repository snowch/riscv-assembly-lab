# Playground integrated focus correction

Exact product head: `352d6c0f537436a2b60888c902034aa178e9623a`
(PR #122, draft, based on accepted main `607573215f69269adaf38b9ed37ee0d4fe2a34f2`).

Hosted run 46764449941 on prior head `26e3bf2873475835641520899abb56f20953f807`
reported 458 passes, 60 skips and two failures: desktop and phone both lost
the Step button's keyboard focus after a genuine paused worker step in
`complete Playground stepping preserves outer scroll and scope across
project switches`. The prior scoped regression repair no longer failed.
This change tracks a pending user-activated Debug/Step action and restores
focus only when the true next pause has an enabled Step, without scrolling
or stealing focus from another focused control. Terminal state and scope
changes clear the pending action; no global shared-controller change.
The existing focused regression remains and a consecutive keyboard-Step
focus assertion was added.

The first replay (integrated source before final commit, six actual tests,
desktop and phone repeated three times each) passed; the preserved raw log
and actual screenshots are labeled accordingly. The exact committed build
passed npm run build and npm run check:assets (82 lessons, 338 verified
files, 46 pinned assets and reproducible xv6 checkpoint).

The exact committed integrated matrix runs against the fresh local release
manifest included here. Copy the config to the root of an exact product
worktree and run:

```sh
CHROMIUM_PATH=/usr/bin/chromium npx playwright test \
  --config=.playwright-playground-final.config.js --workers=1 --reporter=line \
  tests/browser/program-transfer.spec.js tests/browser/playground.spec.js \
  tests/browser/arithmetic-chapter.spec.js \
  --grep 'Playground reference|complete Playground stepping|transfer the actual lesson|transfer and independent source|standalone workspace runs|invalid setup and imports|stepping a complete program through its exit|2.3 actual arithmetic|2.4 genuine carry'
```

Hosted exact-head full CI: https://github.com/snowch/riscv-assembly-lab/actions/runs/46776076987.
No local test is independent architect approval, published smoke or a CI waiver.

Exact integrated local browser result at 2026-12-02 00:17 UTC: **25 passed, 11 intentional duplicate/explicit-matrix skips**, zero failures. Eight width/theme reference cases exercised real imported sum, and both desktop and phone consecutive Step focus and unchanged outer scroll passed on the committed release. Raw logs and selected exact screenshots retained.
