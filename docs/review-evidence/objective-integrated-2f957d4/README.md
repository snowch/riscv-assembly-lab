# Objective followups integrated exact-head regression

PR #118 remains draft. Exact product head:
`2f957d41d9183e292eb93a2b6a5c0bf3fa6bc7c3`.
Accepted main: `607573215f69269adaf38b9ed37ee0d4fe2a34f2` (Chapter II, #94).
Merge cleanly introduced only the five accepted arithmetic observer/test
files; source, objective guidance, catalogue and branch observers were not
changed. Exact build and asset checks passed (339 verified files, 46
pinned assets and reproducible xv6 checkpoint); tracked generated diff zero.

Prior independently reviewable scoped correction evidence:
https://github.com/snowch/riscv-assembly-lab/tree/f9aa05f542411521cae9062f1447f8bdb14949ac/docs/review-evidence/ux76-objective-branch-correction
(19 browser passes/1 duplicate skip, 9 native, 48+8+8+8 QEMU, 80 geometry).
This branch records the integrated exact-head regression, not a new UX
approval. Exact build release manifest is included. Replay from the exact
product worktree with the included config copied to the root:

```sh
CHROMIUM_PATH=/usr/bin/chromium npx playwright test \
  --config=.playwright-objective-correction.config.js --workers=1 --reporter=line \
  --grep 'approved complete follow-up|optional actual linked branch|saved release runs|arithmetic result-first|Chapter II reference: (add-subtract|shift-and-sign|branch-next-pc|divide-and-remainder)|Chapter II actual result exercise'
```

Exact hosted CI:
https://github.com/snowch/riscv-assembly-lab/actions/runs/46775588679.
The actual published #94 smoke remains separate; independent objective
review and green full CI remain required before any ready/merge handoff.

Exact integrated local browser run completed at 2026-12-02 00:17 UTC: **33 passed, 5 intentional skips** (4 desktop-only compact viewport duplicates and one desktop-only offline duplicate), zero failures. Actual result source edits/wrong/repair, branch inspection/actual next PC, cancellation, current errors and stale recovery, offline transfer and accepted Chapter II compact regressions passed. The log and screenshots identify the fresh local release, not published evidence.
