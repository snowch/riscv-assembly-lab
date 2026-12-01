# Combined-source FP + misaligned LD runtime candidate (#96)

This is a single coherent **draft technical integration candidate** under #79 and the independent #88 disposition (comment 7296743073). The exact branches were reviewed/qualified individually, but their generated WASM files compete; choosing either would discard the other source correction. This candidate incorporates both source histories and uses a newly rebuilt binary. It is not a merge of either GitHub PR or a review approval.

- Current main base: `c0d12db6cd4d50792afec82a07ee68488d0087e6`.
- FP #85 exact `097a9ad81abf84b6dd8f87707ca1ead5ab89b71e`: stage 1 raw representation/NaN boxing and scoped addition/conversion, stage 2 deterministic scoped division and exception boundaries.
- LD #88 exact `dd754e41fc71c494bf538da43ddcf83ca0cf6b41`: bounded misaligned main-memory doubleword composition correction. Its independent hosted CI succeeded before this integration; that result does not qualify the new combined head.
- Both histories, earlier source archives, patches, notices, and exact evidence remain available. Their individual technical reports describe their historical candidate binaries, not the combined release.

## Source integration and reproducibility

Extract the FP stage-2 locked archive; apply the exact `src/memory.rs` hunk of the #88 incremental patch; append combined provenance to REBUILD.md. The combined archive and incremental patch are now the manifest's source of truth. `sh tools/check-combined-runtime-source.sh` verifies the entire combined source tree equals the stage-2 tree with that exact memory patch applied (excluding only the combined REBUILD provenance). The actual combined CPU and memory files are respectively byte-identical to the exact FP and LD archives; FP lock/manifests and dependency notices/extended licences are retained.

Build from the combined extracted source using locked Rust 1.85.1 and wasm-bindgen 0.2.100:

```sh
cargo +1.85.1 test --locked -p riscv_emu_rust --lib
cargo +1.85.1 build --locked --release --target wasm32-unknown-unknown -p riscv_emu_rust_wasm
wasm-bindgen --target web --no-typescript --out-dir web-final target/wasm32-unknown-unknown/release/riscv_emu_rust_wasm.wasm
```

The combined JS wrapper is unchanged; the new WASM SHA256 is `cd7b6dea1a60592e8d50905b72ec791f72730fd7d33de926b8be2981b1db3976` (distinct from both earlier binaries). Clean independent extraction rebuilt both byte-identically. The actual xv6 kernel was executed to `fsinit` to generate the runtime-bound boot checkpoint with `node tools/generate-boot-checkpoint.mjs`. Its checkpoint bytes happen to match the FP-only candidate (`c551d7b8c54691d16d095fb7029a1686e544e36016ba8e9458022043a0de9b86`), but were actually regenerated; the metadata is bound to the combined WASM. Kernel/disk are unchanged. All 46 pinned assets and real checkpoint reproducibility pass; release build emits 339 verified files (55.2 MB), existing 82 lesson routes/18 modules unchanged.

## Exact combined-runtime requalification

Run the unchanged strict standalone check modes (QEMU path explicit):

```sh
RISCV_QEMU=/path/to/qemu-riscv64 node tools/check-fp-representation.js
RISCV_QEMU=/path/to/qemu-riscv64 node tools/check-fp-division.js
RISCV_QEMU=/path/to/qemu-riscv64 node tools/check-misaligned-ld.js
node tools/check-fp-production-browser.js
node tools/check-misaligned-ld-browser.js
npm run check:assets
```

- **FP stage 1:** 56/56 actual cold WASM+xv6 and 56/56 independent QEMU cases (364 separate QEMU memory-byte assertions). **FP division:** 134/134 actual cold guest and 134/134 independent QEMU (800 separate memory-byte assertions). Checked-in complete sources, actual PC/current registers, fflags/frm, actual memory bytes, genuine guest return. Linux test-only expectations and syscall epilogue explicitly disclosed, not a guest-ABI claim.
- **Actual production browser worker:** the new test-only Playwright checker runs the unchanged production `site/course/worker.js` in real Chromium 141.0.7390.37 with exact complete source and pinned tools/runtime. The static expected vectors are exported from the existing checkers without running or substituting learner sources; all 190 real pause snapshots match linked symbol PC, pause identity, integer-register observations (actual FMV results/CSRs) and memory bytes. Both projects restored the actual checkpoint and reached Done after real Continue actions. Their actual ELF SHA256 values match the cold Node runs. This is real production worker replay of the qualified vectors, not a direct FPR observation API, new product controls, learner UX acceptance, or browser UI approval.
- **LD 4.4:** all seventeen offsets, QEMU independent, existing guard fault unchanged; real-browser Step/Continue cases cover offsets 1,4,7,8,12. Exact original #86 B script at `cb9c256315bac856ed70324631ec53cc279a8cd5` separately extracted unchanged, linked to combined candidate tools/site in isolated scratch, all four target cases pass. The original B branch is not edited or activated.
- Native locked library: 38 passed, 11 inherited ignored. Persistent focused CI smoke for both FP fixtures and the LD regression remains included. Current combined targeted Node suite 32/32 passed (both FP and LD persistent smoke, actual integer/multiply/jump/debugger/C/playground, restored and cold checkpoint, and offline release regression).

All raw outputs, exact source/runtime/ELF hashes, actual commands, checkpoint and independent extraction rebuild in [review evidence](review-evidence/combined-runtime-c0d12db/).

## Integration and remaining gates

This new draft preserves both source proposals for one independent exact-head review. Do not merge the competing #85/#88 artifacts over it, nor merge this candidate over a changed baseline without source integration and requalification. Independent architect may choose this candidate or still sequence earlier submissions, but either route must preserve both source patches and regenerate. No branch/PR is merged by implementation.

Only the scoped current instruction behaviors are qualified. Other FP opcodes/edge rounding/flags/traps, guest FP lifecycle/FS policy, hard-float ABI, direct raw FPR debugger and corresponding independent final browser/full-CI gates remain; no FP learner rollout. No broader misalignment, atomicity or physical-target support. The #73/#86 integrated Chapter IV 4.4 and #44 novel LD/ST reference, final release smoke and chapter acceptance remain independently gated. No A/B product, controller, curriculum or generator edits.
