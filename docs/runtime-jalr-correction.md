# JALR target bit zero (#66, unit 2.10)

The architect's complete odd-address JALR experiment genuinely failed on the pinned checkpoint runtime: actual next PC 0x10009, decoded expected target 0x10008. The initial xv6 regression failed and both desktop/phone browser runs failed while stepping the odd target; the four independent broken/repaired link cases passed. Native actual instruction regression reproduced expected 0x80000010 versus observed 0x80000011. Root cause: `src/cpu.rs` JALR used wrapping addition without clearing bit zero.

Targeted correction: compute `(rs1 + sign-extended immediate) & ~1` after wrapping addition; leave original link calculation and destination write unchanged. Native regression runs actual encoded JALR with odd/even sums, positive and negative immediate, rd=rs1 and rd=x0. Thirty native tests passed, eleven existing ignored. The actual unit checks exact GNU-linked PC and actual pre/post register readings, including all four broken/repaired input pairs and the odd target. Independent QEMU checks use the same complete program body, replacing only its xv6 exit block with explicit test assertions and Linux exit (11 cases); no assertion harness appears in learner code. The qualification is scoped; no complete ISA/alignment or hardware timing claim.

## Source and reproduction

The previous checkpoint archive and patch remain pinned. Apply [JALR patch](../site/sources/riscv-rust-jalr.patch) to the previous archive, or extract the [complete current locked source](../site/sources/riscv-rust-jalr-source.tar.gz). Use Rust 1.85.1 and wasm-bindgen 0.2.100 with the commands in REBUILD.md. The original MIT licences and dependency notices are retained.

- Previous WASM SHA-256: e320b51ebb318e8f15fac1eaaa56103602c8b30a78fda35bdf4f88527c90ac4e
- Fixed WASM SHA-256: 01dfd10632027eefd1ba7c41eba80fb93402ad4b35ea5eba321725c1cabd5ea3
- The JS glue is byte-identical. Regenerate the checkpoint from actual xv6; the pre-filesystem checkpoint bytes are unchanged (419708 bytes, SHA-256 41def4bb3ddeebc6c435510bcd4435837fd7ba393324c538e7ef8f6d05bc3048), but the manifest now binds the new WASM hash. `npm run check:assets` verifies hashes and regenerates actual checkpoint bytes.

A clean extraction of the earlier archive followed by `patch -p1` and the locked release/wasm-bindgen build reproduced both shipped artifacts byte-for-byte.
