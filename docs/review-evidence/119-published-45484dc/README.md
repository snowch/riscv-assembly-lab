# Actual #119 published helper smoke (prepared, not yet executed)

Exact accepted main 45484dc09a5756c35274136181a7acd2e7d28fe2. Full main deployment required: https://github.com/snowch/riscv-assembly-lab/actions/runs/46989135876. Deterministic job 143850970000 reported release `8306503c7573b03eaa9debf59cffc7e5a099817de144154a446f16f356f11aba`, manifest package SHA256 79c62eb09132ae401e7b51aeb10ad8a5c948601c8c4e42a90709d947c1dc1598 and 727 package paths. **Do not run until main deploy is successful AND live root matches.**

Exact source copies from accepted main are fixture inputs only. Published spec adapts accepted browser tests without changing product files. Normal and edited output (including empty and no LF), actual JAL/RET PC/RA and a0=10 before exit, current helper vs primary draft restore and exact exported source, actual saved live release offline with SW and post-edit byte output/export, desktop/phone normal/return, desktop saved offline. Read-only verifier checks root and immutable payload hashes/lengths and exact catalogue, preserving seven previously retired routes. This is an implementation publication test, not independent approval.

Reproduce only once current deployment live:
```
cd /dev/shm/riscv-119-live-smoke-45484dc
python verify-current-publication.py https://snowch.github.io/riscv-assembly-lab/ 8306503c7573b03eaa9debf59cffc7e5a099817de144154a446f16f356f11aba > published-integrity.jsonl
CHAPTER_SMOKE_BASE=https://snowch.github.io/riscv-assembly-lab/ CHAPTER_SMOKE_PROXY="$HTTPS_PROXY" CHROMIUM_PATH=/usr/bin/chromium TMPDIR=/dev/shm node node_modules/playwright/cli.js test --config=.playwright-published.config.js --workers=1 --reporter=line > published-browser.log 2>&1
```
No browser execution or publication proof before the matching deployment is verified. Temp files go to /dev/shm due low overlay disk.
