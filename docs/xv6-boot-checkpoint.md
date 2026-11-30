# xv6 boot checkpoint (#67)

## Goal and boundary

Build & Run previously booted xv6 from the initial ELF entry on every successful assembly or C build. The workers still create separately owned machines for every execution, including every exercise case. A single release-bound checkpoint now bypasses the initial kernel boot; xv6 still initializes its filesystem and starts its shell for each execution. This is deliberately **not** a snapshot of an already-used learner VM, or a fully booted shell with its kernel filesystem cache populated.

Why this boundary matters: the existing loader edits an xv6 image outside the guest. After xv6 has read inode or bitmap blocks, swapping the edited image under it would allow cached data to disagree with the new image. The checkpoint stops before entering the actual guest's `fsinit`, after earlier processor/device/kernel initialization but before any filesystem read or write. The runtime refuses a checkpoint if any disk I/O has occurred or is pending, if the kernel is not at the named point, or if its host terminal queues are not empty. No learner code participates in checkpoint generation.

## Implementation

- The actual pinned RV64 emulator executes the actual xv6 kernel and stops at the linked `fsinit` symbol. The generator drains the actual boot prefix, without synthesizing or replaying that prefix as live serial output.
- Typed state includes CPU registers, CSRs, privilege/translation state, decoder cache, full RAM, device timers, IRQ state, pending UART/device registers, symbol map and other emulator state. RAM is losslessly run-length encoded. Disk contents and empty host terminal queues are omitted. A restored guest receives a newly patched private disk before executing its first filesystem I/O.
- Kernel, pristine disk, WASM and checkpoint hashes must all match the snapshot manifest; missing/mismatched bytes or unsupported hashing uses the original fresh cold boot. Bare-metal execution bypasses the checkpoint path.
- The release builder includes checkpoint artifacts in the normal immutable verified offline release. The host uses the existing release-keyed tool cache; the same worker ownership, cancellation and free-memory mechanisms apply. The snapshot is ~410 KiB; no extra running emulator remains resident. Every execution still allocates its own guest memory and independent filesystem.
- The extra runner status distinguishes restored execution from cold boot. Serial records contain output from the current machine only; they do not replay the skipped boot prefix.

## Reproduce

The original checkpoint-extension locked Rust source and license notices are in `site/sources/riscv-rust-checkpoint-source.tar.gz`; the additional patch against the earlier permission-corrected source is `site/sources/riscv-rust-checkpoint.patch`. See the archive's REBUILD.md. Rust 1.85.1 and wasm-bindgen CLI 0.2.100 reproduce both shipped runtime artifacts byte for byte.

The current #66 JALR-corrected source is `site/sources/riscv-rust-jalr-source.tar.gz`, with `site/sources/riscv-rust-jalr.patch` applied to the checkpoint-extension archive. See [runtime correction](runtime-jalr-correction.md).

From the repository, `node tools/generate-boot-checkpoint.mjs` creates a new checkpoint from the actual bundled runtime/kernel/disk. Update asset-manifest hashes when intentionally replacing matching assets. `npm run check:assets` verifies the pinned hashes and regenerates the checkpoint in memory to confirm it is exactly reproducible. No precomputed learner execution results are distributed.

## Verification

`tests/xv6-checkpoint.test.js` builds real edited ELFs, compares genuine cold/checkpoint output and instruction state, writes and reads an actual guest file then verifies it is absent in subsequent runs, checks the save guard after disk I/O, and checks incompatible snapshot fallback. Browser tests exercise successive real runs and cold fallback in desktop/phone layouts. Existing debugger, stop, offline and course tests remain applicable.

This is a functional emulator, not a cycle-accurate hardware timing model. Any reported startup times are wall-clock observations on the testing machine, not architectural processor timing.

### Startup benchmark

Run `node tools/benchmark-boot-checkpoint.mjs`. It initializes the same WASM runtime once, warms both paths, then alternates five runs apiece on the actual release kernel and pristine filesystem, timing creation/restore through the real shell prompt. On the implementation environment (Node 24, 2026-11-30 UTC):

| Path | Five elapsed samples (ms) | Median |
|---|---|---:|
| Cold xv6 | 1208, 1164, 1130, 1166, 1216 | 1166 ms |
| Restored checkpoint | 696, 667, 671, 640, 655 | 667 ms |

The measured boot-to-shell reduction was 499 ms (43%). This does not include assembly/linking, WebAssembly instantiation, shell command entry or learner execution and is not a user-device guarantee.
