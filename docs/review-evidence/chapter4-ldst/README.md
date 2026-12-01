# Chapter IV 4.2 production-worker proof

This evidence branch contains the three unchanged 4.2 files from the authored Chapter IV draft at `cb9c256315bac856ed70324631ec53cc279a8cd5` and a browser test that starts the production Session and worker with that complete source, current main `fffc1c617f7de00968538db6e8e81111dfeb3fe3`, real GNU assembly and link, and pinned xv6 execution. It adds no route or workbench integration.

## Observed results

The starter linked `lesson_data` at `0x11000`. The actual pause PCs were `0x10008` before LD, `0x1000c` after LD and before SD, and `0x10010` after SD. The LD set `t1` to `0x1122334455667788` and left all watched bytes unchanged. The SD changed the destination to `88 77 66 55 44 33 22 11` while preserving the source, guard and register. The browser also stepped source edits for load offset 0, the three specified independent fresh patterns, signed offset −8, a relocated data symbol, and an unsupported-for-4.2 LW whose generic debugger result remained real. The zero-pattern case demonstrates an executed SD with no difference in the eight destination values.

The watch probe found that a missing `lesson_data` symbol sets `hasDataSymbol=false` while the generic worker can still return bytes from the writable-segment fallback. To bind the 4.2 model, the chapter must verify the exact named symbol and suitable range in the current build, use actual pause snapshots, and gate on decoded linked LD/SD instructions. If the symbol is absent or the instruction has a different width, give the generic observation without a named-symbol model. Out-of-range memory returned `null` per byte. An out-of-bounds request, an unsupported width, and a ninth submitted watch produced no watch records.

## Integration limits

The UI, current-source invalidation and reset/undo, compact diagram, responsive viewport and offline learner journey remain for the independently reviewed local #44 reference. The fixture exercises a production worker directly and supplies no evidence of a new user-facing UI. For the chosen aligned starter, mark the addressed span from the actual decoded Step and distinguish changed byte values from unchanged values. A value comparison alone gives no evidence of physical memory traffic.

The separate 4.4 log replays the unchanged #86 alignment qualification on the current merged #98 runtime. The previously failing offset 4 returns `05 06 07 08 09 0a 0b 0c` at the actual pause. This is bounded target evidence. #44 and integrated Chapter IV UX acceptance remain open.

## Reproduce

With the normal dependencies and Chromium installed, run `npx playwright test tests/browser/chapter4-ldst-worker.spec.js --project=desktop --workers=1`. The probe is worker-protocol coverage and runs in the desktop project once. For the 4.4 log, take the full #86 draft and current main together and run `node tests/fixtures/chapter4-alignment-qualification.mjs`.
