# Local Chapter X cumulative runtime integration — C lane

Existing local typed profile base `db3e487c1815d4dcbfa39b449ce8388453bf44b1`,
accepted main `dc9ec80ba99a2899e52d07faa987cc7ee5fc3651`. This is a **local
runtime-only integration** for #106, not canonical activation, merge
approval or general runtime qualification. It preserves the independently
accepted cumulative [#121 candidate](https://github.com/snowch/riscv-assembly-lab/tree/73cb92a10662a54854f8ccf3462d4fe51c3be29d/docs/technical-prototypes/chapter10-multihart)
exact `73cb92a10662a54854f8ccf3462d4fe51c3be29d`, with
[independent disposition](https://github.com/snowch/riscv-assembly-lab/pull/121#issuecomment-7375729701)
and [exact hosted CI](https://github.com/snowch/riscv-assembly-lab/actions/runs/47083624079)
success. The prior #121 source/patch, positive actual two-hart and selected
single-hart proof stays available by exact immutable reference; no
duplicate prototype or competing production workspace.

Only the exact accepted JS/WASM, new locked source/patch, matching
checkpoint manifest, asset pins and provenance change in production
paths. Prior selected stage6 source, FP/context/CLINT provenance,
kernel/disk and checkpoint binary bytes remain. The actual regenerated
fsinit checkpoint was verified with `node tools/generate-boot-checkpoint.mjs --check`
and all 58 pinned assets passed `node tools/check-assets.js`.

- Candidate WASM:
  `0ba28484098f7392088466d0e5f698d660ec29f330fc92875f8522e49d4982cc`.
- Glue: `e1e8382399922827d38f7c37e4f5337f55db2a5cbfe408b118d65733c8edf26f`.
- Checkpoint bytes:
  `262630ac50ceb1c0d7dd720000ac03d2bede0c122420fec3f11d94ae54d9196a`
  (unchanged, manifest binds exact new runtime).
- Default generated catalogue remains 99 lessons, no Chapter X routes.
  Local packaged asset inventory includes the new exact runtime/checkpoint
  pins, 413 verified files. No deploy/release activation.

## Scoped actual production-worker regression

Replayed only positive current-source execution using the existing shared
worker and actual integrated asset, not another runtime/controller:

- Existing `tools/check-fp-context-production-browser.js`: actual cold
  and restored xv6, five actual linked pauses per mode, 165 raw FPR/FCSR
  observations each (330 total), guest completion and current identity.
- New `tools/check-stage6-hartpair-positive-worker.mjs`: actual direct
  positive S arithmetic FPR reads including boxed ft2/ft3 and NX, matching
  current run/PC/pause/program/ELF identity, actual guest completion.
- Exact positive compressed C-extension source from Chapter IX draft
  `d0a880d484c08de366410034184286921e2609b9`; actual selected Step PCs
  0x10000→0x10002→0x10006→0x10008, t0 7/12/10 and fresh ordinary edit
  3/7/6. No off-boundary execution, invalid instruction or source change
  to active Chapter IX.
- Actual shared mixed assembly/C project linked and ran in xv6 with
  direct D/LP64D return fa0=7.0, actual current run identity and completion.
- Existing shared typed bare-metal one-hart 12.1 UART program produced
  actual complete 'Hello, UART!' plus newline and linked park event.
- Existing positive timer counter fixture produced actual three timer
  interrupts (s0=3) and consumed ticks (s1=3) at linked checkpoint; normal
  Continue/worker completion with actual observed '1\n2\n3'. The current
  explicit bounded UART park drain applies only to qualified boot-print
  and is not claimed for timer; its final newline may remain pending.

[Actual worker logs and raw observations](../review-evidence/chapter10-cumulative-runtime-local/)
include source SHA-256 and Chromium version. Reproduce from this local
tree with installed Playwright Chromium; read the exact positive IX
source from the immutable commit, not an active worktree:

```sh
git show d0a880d484c08de366410034184286921e2609b9:content/chapter-9/compressed-mixed-width.s > /tmp/chapter9-positive.s
node tools/check-stage6-hartpair-positive-worker.mjs /tmp/chapter9-positive.s
node tools/check-fp-context-production-browser.js
```

This is focused positive runtime regression, not a broad prior suite or
full CI. No fault, invalid access or instruction-modification cases were
executed. Independent review disposition remains necessary for applicable
outstanding scope. No production typed-project/controller/generator paths
were changed by C. The existing two-hart request remains closed in A's
typed worker until coordinated actual HartPair session, peer identity,
current state, cancellation, archive and canonical offline/UX integration.
VIII/IX active branches must not be restacked or superseded for this change;
wait for coordinated accepted bases and exact full CI before any canonical
activation or remote integration.
