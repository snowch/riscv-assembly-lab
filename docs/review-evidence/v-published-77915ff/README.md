# Chapter V actual publication smoke — 2 December 2026, 20:46–20:48 UTC

Implementation-side evidence for #89 / #81 / #45, not independent approval. No product changes.

- Actual published main: 77915ffc8386e1ce5e24f1df84a3935e378e5079.
- Hosted exact-main run [46961090927](https://github.com/snowch/riscv-assembly-lab/actions/runs/46961090927): all 8 verification jobs, fail-closed stable check, package and deploy green. Aggregate: 782 listed, 668 expected passed, 114 declared skips, 0 unexpected/flaky; 391 tests per project.
- Hosted deterministic job 143749018352 recorded release ID 81c51c9ecc273681015caee4834aff2fc70b49d2fba695d99789131b72a64f77 and build manifest SHA256 47fcb0098a9e9cf73976042d15d09ba75e54646589259322fb6f3bc15afda4ac. Actual root manifest agrees with exact SHA and hosted release ID; root and immutable manifests agree. No claim of an additional independent local exact build.
- verify-publication.py against actual GitHub Pages: 376 root + 376 immutable + 373 prior immutable + 371 second-prior immutable = 1,496 file hashes/lengths matched; zero failures. No legacyAssets field. Raw results and served manifest here.
- Actual public Chromium at 1440×1000: five cases passed in 1.9 minutes. Eight ordered routes through Chapter V with visible complete editable source; genuine C/assembly repair, diagnostic, stop/stale recovery, per-file undo and exact ZIP; offline saved immutable release and edited project execution (actual s1=-4, adjacent geometry gap 0); genuine three-file aggregate call/return and record bytes; fresh zero and bounded positive statistics, output watches, unchanged guards and exact ZIP.
- Browser tests reuse exact-main Chapter V assertions; only public-base routing, exact-release precondition and immutable download helper changed (see patch), plus the separate journey check. The fixtures, site helper and browser tests at product head 0d1de6fc403db4e936d8d1841684cf33e57e5b77 are identical to main for these paths. No locally served runtime or mocked execution. Config uses system Chromium and optional transport proxy, with no credentials included.

Reproduce by applying public-base.patch to the exact-main test in a temporary copy, copying the navigation test and config beside their counterparts and running:

    CHAPTER_SMOKE_BASE=https://snowch.github.io/riscv-assembly-lab/ CHROMIUM_PATH=/usr/bin/chromium node node_modules/playwright/cli.js test --config=.playwright-published.config.js --project=desktop --workers=1 --reporter=line --grep 'published eight ordered Chapter V|real project repair/link-error/stale/stop recovery|saved immutable release offline project|5.7 exact three-file project positive actual aggregate|5.8 fresh actual zero and bounded positive count'
    python verify-publication.py https://snowch.github.io/riscv-assembly-lab/

The independent architect retains publication acceptance and issue closure authority.
