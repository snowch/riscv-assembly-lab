# Chapter VI live release smoke

Implementation publication evidence only, not independent acceptance. Parent exact main e52ffb300c169a5a184581474775b1f81c344c99, independently approved Chapter VI head 80098ab233c7a9841aab11c344dfe2a883071b33. Hosted main run 47014236900 green all eight verification jobs, fail-closed aggregate, exact package and deploy. Aggregate 818=701 expected+117 intended skips. Current Pages manifest matches the hosted package's release ID 7dbb46cb150ff39a02da044956fe037f2a90169e07fc826b71370a3eeae05333.

At 02:29–02:32 UTC 2026-12-03, read-only verifier fetched root/immutable manifest, checked exact current accepted catalogue (90 lessons/18 modules) and all 379 root + 379 immutable files by bytes/SHA256 (57,118,182 bytes per copy), 758 unique successful matches, zero failures. Seven previously retired routes remain absent. Manifest SHA256 f694d50071b0b151dbc25820e0895ee4d6877a61912150ca4e7ca3039c02179d.

Actual public Chromium desktop and 360px phone: 7 passed and one deliberate duplicate offline-phone skip. 6.2 actual selected missing/external/local repair tasks, real failed link followed by repaired input 5 -> 10, separate triple 5 -> 15. 6.4 actual source norelax 0 -> 1, no RELAX record and actual 8-byte call. 6.8 three actual objects + exact ELF evidence ZIP and source reimport identical build identity, actual s1=18. Genuine saved public immutable offline release: edited all three visible source/linker files, linked/relinked same objects, current ELF download hash, source archive options, actual s1=14, stop, reimport, same result and restored options; browser network explicitly offline and service worker controlling. See raw logs/screens and exact adapted tests.

Reproduce only while the hosted release above is exact current:
```sh
cd harness
# Use installed Playwright 1.56.1 dependencies (npm ci using the repository's exact package-lock.json).
python verify-current-publication.py https://snowch.github.io/riscv-assembly-lab/ 7dbb46cb150ff39a02da044956fe037f2a90169e07fc826b71370a3eeae05333 > published-integrity.jsonl
mkdir -p .artifacts
CHAPTER_SMOKE_BASE=https://snowch.github.io/riscv-assembly-lab/ CHAPTER_SMOKE_RELEASE=7dbb46cb150ff39a02da044956fe037f2a90169e07fc826b71370a3eeae05333 CHAPTER_SMOKE_PROXY="$HTTPS_PROXY" CHROMIUM_PATH=/usr/bin/chromium TMPDIR=/dev/shm node node_modules/playwright/cli.js test --config=.playwright-published.config.js --workers=1 --reporter=line
```
No production files changed; no new PR, no self-approval. Independent publication acceptance and issue closure remain reviewer-owned.
