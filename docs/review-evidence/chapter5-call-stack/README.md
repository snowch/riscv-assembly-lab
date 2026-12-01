# Chapter V call-and-stack browser worker proof

This evidence branch contains unchanged complete source and lesson configurations from the Chapter V draft at `207c0200aea7539e00cbf846c6880aff0172014b`. The tests use current main `fffc1c617f7de00968538db6e8e81111dfeb3fe3` and run the production browser Session and worker through the pinned GNU assembler/linker and xv6 runtime. The test alters only visible complete source for each case, with no injected caller or reporting code.

## Actual observations

- The starter leaf call at PC `0x10008` entered `add_pair` at `0x1001c`, wrote and returned to actual `ra=0x1000c`, preserved `sp=0x12fe0` and copied 12 to t2. Edited inputs returned 11 and −2. The latter run also verified the caller's s0 sentinel.
- In the nested starter the xv6 initial sp was `0x12fe0`. After reserving 16 bytes, step of the save instruction wrote the actual outer return address to `0x12fd8` as `0c 00 01 00 00 00 00 00`. Inner JAL set ra to `0x10030` while the saved bytes stayed unchanged. The restore reloaded the actual outer return address, the frame was released, and the caller received 24. Three distinct repaired callers returned 18, −4 and 52 at their own linked return PCs and preserved sp and s0.
- The browser's Inspect action resampled the same saved slot without changing PC, pause ID, ra or sp. After frame release, the current sp-relative watch was at `0x12fe8`, distinct from the earlier saved slot. The bare worker delivers raw snapshots. The lesson composition should present earlier frame bytes only as a past observation, keep unavailable bytes distinguishable from zero, and treat pedagogical frame bounds as annotations.
- The exact omitted-save source failed to reach its actual linked caller within the bounded attempt. The production worker reported `unreachable` after its recorded last pause at `0x1003c`. That is the observed outcome for this exact build and run.

## Reproduce

Run `npx playwright test tests/browser/chapter5-call-stack-worker.spec.js --project=desktop --workers=1` with the repository dependencies and Chromium installed. The probe covers the production Session/worker protocol, so it runs once rather than repeating across device viewports. The browser run uses the already-authored source and real debugger messages as data. The local UI, preview, responsive action checks, stale/undo and saved-release learner checks, and independent #45 acceptance remain separate.
