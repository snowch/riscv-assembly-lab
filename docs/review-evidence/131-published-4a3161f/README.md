# Actual seven-route retirement publication smoke

Implementation-side evidence for merged #131; no independent acceptance claim. Exact public main 4a3161f8298bdfd2c11708f66b206f404c7e2923, release d545c65aed0c1542fbac1576da584cda95285c1054739fbc5aa94cd8747e781f, hosted main full CI/package/deploy run 46977842162 green (782 listed, 668 expected, 114 existing skips, 0 unexpected/flaky). Hosted deterministic package SHA256 b5d5b4991a49d12cf3487807cd31649d2a21efae3fe369f21faebea6cb992aeb, same exact release ID.

Actual public current root and immutable manifest identical. All 362+362=724 current payload SHA256/length checks pass. Current canonical catalogue equals accepted exact main, 82 entries (48 canonical), seven retired roots and corresponding current immutable paths HTTP404, absent manifest/home/menu/reference data; prior immutable history deliberately remains.

Actual Chromium 1/1 (35.5s). Downloaded current immutable release using normal UI, network disabled, service worker control and exact release metadata. Navigated all eight opening lessons and read-bits via Next and checked exact 82-entry menu/current link and no retired links. Actual offline Run read-bits t2=0x000000000000003a, normal Continue Finished. Initial smoke harness omitted the existing navigation enabled wait and pressed while default button disabled; corrected only the test wait and reran full browser smoke. Raw both logs retained. No code change, legacy compatibility or closure claim.

Reproduce:
- python verify-current-publication.py https://snowch.github.io/riscv-assembly-lab/ d545c65aed0c1542fbac1576da584cda95285c1054739fbc5aa94cd8747e781f
- CHAPTER_SMOKE_BASE=https://snowch.github.io/riscv-assembly-lab/ CHROMIUM_PATH=/usr/bin/chromium node node_modules/playwright/cli.js test --config=.playwright-published.config.js --project=desktop --workers=1 --reporter=line (copy project Playwright config/package as in the exact main, optional transport proxy).
