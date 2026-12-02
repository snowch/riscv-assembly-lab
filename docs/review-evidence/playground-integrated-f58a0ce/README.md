# Playground exact main integration — 7c310c3

PR #122 rematerialized as draft on accepted #124 main
`f58a0cec68e8a27573f7d2e60c82dd5a83f24602`, exact product head
`7c310c328361de93d79af411f7ce45c7ad98db42`.
Previous exact candidate 352d6c0 independently reviewable, hosted 490
browser passed/64 skips. Merge delta is exactly the seven accepted
publisher/protocol/ledger/test paths, no site or standalone regression
source delta; all fourteen accepted Chapter II ledger rows match main
exactly. Current standard build, 338 verified assets, 46 pins and
reproducible checkpoint, new publisher Node tests 2/2 pass.

Prior immutable correction/actual evidence:
- [36-scope regression replay](https://github.com/snowch/riscv-assembly-lab/tree/4a863ec4402b76379b55bf50db9e57693a1bcf6e/review-evidence/ux76-playground-scope)
- [Prior exact integrated #122 evidence](https://github.com/snowch/riscv-assembly-lab/tree/d77721add277b4729485fe56052ddd70893162fa/docs/review-evidence/playground-integrated-352d6c0)

Exact current targeted packaged browser regression command (copy the included
config to the exact product worktree root):

```sh
CHROMIUM_PATH=/usr/bin/chromium npx playwright test \
 --config=.playwright-playground-final.config.js --workers=1 --reporter=line \
 tests/browser/program-transfer.spec.js tests/browser/playground.spec.js \
 tests/browser/arithmetic-chapter.spec.js \
 --grep 'Playground reference|complete Playground stepping|transfer the actual lesson|transfer and independent source|standalone workspace runs|invalid setup and imports|stepping a complete program through its exit|2.3 actual arithmetic|2.4 genuine carry'
```

Hosted exact full CI: https://github.com/snowch/riscv-assembly-lab/actions/runs/46790130786.
Prior exact green is not transferred. #124 actual published exact root
integrity remains separately blocked while main deploy runs. Independent
exact-head review/merge and subsequent actual published Playground gate
remain. No product edits or user-facing propagation in this integration.

Exact current targeted local run completed: **25 passed / 11 intentional
duplicate viewport/offline skips**, zero failures, including all eight
actual reference width/theme imported-sum cases, two real distant keyboard
Step focus/scroll cases, transfer/save/offline, current stale/error/cancel,
complete-program stdout and accepted Chapter II arithmetic. Raw log and
selected exact actual viewport captures included. Build generated no
tracked diff. The current packaged asset ID equals the previous exact
product because the accepted merge changed no site file.
