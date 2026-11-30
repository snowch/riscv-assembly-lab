# Chapter II units 2.1–2.2 targeted evidence

Evidence-only branch, never merge. Reviewed implementation candidate: f06504e3e34c5e8a036883015f2595757b66f587 (PR #69, issue #57, Chapter II #66). Captured 30 November 2026, approximately 04:48–04:49 UTC, with actual Node and Chromium runs on the candidate, no mock runtime.

ZIP contains 16 full-page screenshots (2 units × 360/768/1024/1440 px × light/dark) of actual observed registers and independent scratch state. Also contains build, Node and browser logs.

- npm run build: 70 lessons, 277 verified files.
- node --test tests/number-readings.test.js tests/chapter-navigation.test.js: 6 passed, 0 failed.
- CHROMIUM_PATH=/usr/bin/chromium npx playwright test tests/browser/number-readings.spec.js tests/browser/chapter-navigation.spec.js --workers=2: 11 passed, 1 intentional skip (offline journey executed once in desktop project). Actual offline run of 2.1 and navigation to 2.2 verified. Desktop source and register panel side by side, mobile/tablet stacked; no horizontal page overflow.
- Full integrated GitHub workflow 46355513882 still running at capture. This is a unit checkpoint, not final chapter acceptance.
