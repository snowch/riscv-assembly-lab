# Chapter II post-merge smoke replay — 6075732

This evidence-only branch starts at the exact architect-merged main commit
`607573215f69269adaf38b9ed37ee0d4fe2a34f2` (PR #94).
The local rehearsal does **not** satisfy the published smoke gate. The
public site must report that commit in its actual release manifest before
running the live checks. No product code or learner-facing content changes.

## Replay

Use a clean worktree of the merge commit with its dependencies installed.
Copy the two spec files into `tests/browser/` and the Playwright config
into the worktree root. For a local rehearsal, build the release with
`npm run build && npm run check:assets`, serve `.build/site` at port 4315,
and set `CHAPTER_SMOKE_BASE=http://127.0.0.1:4315/`.

For actual deployment, first run the read-only check:

```sh
python3 verify-release.py https://snowch.github.io/riscv-assembly-lab/
```

From the exact product worktree, run:

```sh
CHAPTER_SMOKE_BASE=https://snowch.github.io/riscv-assembly-lab/ \
CHAPTER_SMOKE_PROXY="$HTTPS_PROXY" NODE_EXTRA_CA_CERTS="$CODEX_PROXY_CERT" \
CHROMIUM_PATH=/usr/bin/chromium npx playwright test \
  --config=.playwright-published-ch2.config.js --workers=1 --reporter=line
```

Only set the proxy and CA variables when required by the execution environment.
Every smoke test checks the expected release commit; the public verification
script independently checks manifest identity, SHA-256 and byte lengths for
all 14 Chapter II HTML/source pairs and selected shared/runtime assets.
The offline test starts on the saved release and follows actual canonical
navigation, runs the actual full source, repairs a failing digit-count case,
downloads the repaired program, and imports/runs that file offline. Desktop
and phone online cases cover actual changed inputs and result/readings, live
stepping, error recovery, adjacent primary action and observation, and actual
program transfer. The second offline project's duplicate is intentionally
skipped.

The local release manifest and integrity log are preserved for reproducibility.
The observed public manifest is recorded in the live integrity log; a mismatch
is a blocker, not a successful published check.

Local rehearsal completed at 2026-12-02 00:11:58 UTC: **33 passed, 1 duplicate offline skip**. All 14 routes, actual changed observations, repaired digit count, imported opening original 21 and edited 15, recovery and offline transfer passed. All 28 lesson HTML/source records and eight shared/runtime files verified. Screenshots and raw browser log are local only. Main deployment CI 46773811647 remained in progress at the last public check.
