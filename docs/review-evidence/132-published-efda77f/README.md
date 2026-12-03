# Coordinated #132 live publication smoke

Implementation publication evidence only, not independent acceptance. Parent exact accepted main efda77f22cc58ccaad409d159f14fc2b1c997a4c; approved head b98763cc347085f2b29c4537dd497f614d900fb3. Hosted main run 47030243309 green eight verification jobs, aggregate, exact package and deploy. Aggregate 818 = 701 expected + 117 intended skips, no unexpected/flaky. The hosted exact package release ID 2d4686efd64034186fa3b8a4254cfe609b728af5c22b14ee98a1178eb82ae0ef (753 package paths) matched the actual live Pages manifest.

At 04:20–04:22 UTC 2026-12-03, read-only live verifier matched exact main catalogue (88 lessons, 17 modules, including 56 canonical), root and immutable manifest, all 375 root + 375 immutable payload lengths and SHA256 hashes (56,825,557 bytes per copy), 750/750 unique matches, no failures. Current manifest SHA256 9138bcbf527a6fcca35762a88c5bfcd25183bf0e2eb4c6d43d5e249d8270a8ee. Both newly retired and all seven previously retired route IDs absent from current catalogue/manifest; all nine actual root lesson URLs returned HTTP 404. The prior immutable releases remain retained as intended.

Actual live Chromium desktop and true 360×800 phone: 7 passed, 1 deliberately duplicate offline-phone skip (1.6m). Optional guide still exposes canonical complete source and preserves progress/draft/undo; actual guide entry opens canonical add-subtract and the optional link remains available. Paused help popup and full source action preserve PC and source, restores real editor focus, actual stepped t2=12 and genuine Finished. Actual canonical toolbar Y816.5 at 360 (<850), gap=0 and no overflow. Helper/primary switch verified guidance hidden/restored and actual separate current source; helper has current message/count/stdout cases and hint, no primary arithmetic experiment while selected. Actual normal edited output four cases (“Lab ready\n”, “Code runs\n”, empty, “A”), byte-exact 233-byte source export, actual saved immutable release offline with edited source and real output “A” (1 UTF-8 byte, no LF), current helper-specific guidance, real SW controlling and browser network offline. Actual helper result bottom 616.546875/800 at true 360, gap=0, no overflow. See screenshots, raw logs and actual adapted tests.

Reproduce only while exact hosted current main release is live:
```sh
cd harness
# Use installed Playwright 1.56.1 dependencies (npm ci using exact root package-lock.json).
python verify-current-publication.py https://snowch.github.io/riscv-assembly-lab/ 2d4686efd64034186fa3b8a4254cfe609b728af5c22b14ee98a1178eb82ae0ef > published-integrity.jsonl
python verify-retired-root.py https://snowch.github.io/riscv-assembly-lab/
mkdir -p .artifacts
CHAPTER_SMOKE_BASE=https://snowch.github.io/riscv-assembly-lab/ CHAPTER_SMOKE_RELEASE=2d4686efd64034186fa3b8a4254cfe609b728af5c22b14ee98a1178eb82ae0ef CHAPTER_SMOKE_PROXY="$HTTPS_PROXY" CHROMIUM_PATH=/usr/bin/chromium TMPDIR=/dev/shm node node_modules/playwright/cli.js test --config=.playwright-published.config.js --workers=1 --reporter=line
```
No product edits, new PR or self-approval. Independent review of actual publication remains required.
