# Chapter XI 11.8/11.9 requested assessment correction

Draft PR #107 product commit `2ed79ced6e1d80fc06baade7237305bf01cd9b6f` is scoped to the review at prior green `89788aa665c6e534c0108ac285fb48afdb08e005` (comment 7321449706). The draft's existing runtime base is merged #98 `6524addde99b0098876df803287ec0cf4dd1af27`. Current main `fffc1c617f7de00968538db6e8e81111dfeb3fe3` was inspected. No shared workbench, runtime or catalogue integration is in this change. All canonical assembly source files are unchanged.

## Pure 11.8 model

The authored config points at the reusable `content/chapter-11/tlb-model.js` timeline and supplies explicit conceptual mappings and actions. Tests import the module from that config. The local model is fully associative, capacity two and oldest-to-newest LRU. Invalidation matches all supplied selectors. ASID-only retains the other ASID, VPN-only clears both ASIDs for that VPN while preserving another VPN in a separate two-entry case, combined selection leaves the nonmatching entry, and no selectors removes both. A hit refreshes recency before the third mapping evicts the least recently used entry. Back reconstructs the pre-eviction cache order and prior stale mapping/edit states; Reset starts with empty cache and counters and original mappings. These are conceptual model states and counters. Real architectural invalidation may be broader. Rendering and actual privileged diagnostic/trace acceptance remain pending.

## Actual 11.9 assessment

The Node tests build complete, editable authored programs and use the pinned actual xv6 guest. No harness code is added to learner source. The unchanged TODO user's trace reaches real write service 16 at PC 0x10044 with length six, has zero conversion stores and returns count six at inspect_result; the observed six bytes remain zero. Repaired default, fresh printable, wrong-bound and repaired wrong-bound cases check both observed bytes/count and actual printable output. Wrong z{a@ produces 5a 5b 41 40 and count four, repaired produces 5a 7b 41 40 and the same count. Raw 00 ff checks only actual paused memory and count two.

The boundary trace single-steps the linked user words from _start to the first ECALL. For every decoded user store, it captures the actual effective address and operand, performs the real instruction, and reads the actual stored bytes. Length 32 records exactly 32 byte stores at linked PC 0x1004c and linked addresses 0x11020 through 0x1103f, each actual value 0x41. Write is service 16, and resuming at the actual returned instruction then stepping copies the actual result count into s0. The exit path is separately traced and contains no stores. Length 33 visits 13 actual user PCs, bypasses the linked write_result and inspect_result labels, has no stores, reaches the exit ECALL at 0x10084 with a7=2 and a0=1, and actually completes. The shell marker confirms completion; process exit status itself is not exposed.

A separate Chromium production Session/worker replay uses the authored observation config, unchanged complete source and visible edits. It verifies actual t1-relative watched bytes and s0 count at the linked inspect_result pause for TODO/reference/wrong/raw cases, then an actual invalid exit service and completion. This probe does not activate the route. The eventual co-primary compact result must bind the linked output symbol of the current artifact to the actual t1 before displaying its bounded watches. The browser probe verifies register-relative watches; the Node proof independently resolves the exact named symbol. Rendering, current source invalidation, explicit reference reveal/export, viewport and offline acceptance remain gated.

The current runtime treats zero as the no-output-byte sentinel. Neither the raw pair nor the unfinished program's empty terminal is a verified raw terminal stream. Printable checks retain actual stdout. No hidden reporter, fabricated trace, or real hardware hit/miss claim.

## Reproduce

- `node --test tests/chapter11-authored.test.js tests/chapter11-model.test.js tests/chapter11-user-runtime.test.js`
- `npx playwright test tests/browser/chapter11-ascii-worker.spec.js --project=desktop --workers=1` with Chromium and normal dependencies. The local run used only a separate port and system Chromium.
- `npm run build:course` (82 existing routes; no generated site delta).

Logs include actual runtime PCs, store addresses and observed byte records, model transitions and browser worker observations.
