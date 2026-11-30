# Chapter III 3.6 runtime qualification

This evidence covers implementation commit `a19b572ed77fe9686911e2f14ba6da95510baf36` on draft PR #71, based on main `27489088735ec828db4b186b80becb883bf86069`. The [unit 3.6 specification](https://github.com/snowch/riscv-assembly-lab/issues/70#issuecomment-7278928681) supplies the complete program in `starter.s`. Its bytes match the test fixture.

Run `node --test tests/fetch-next-pc.test.js` for 16 genuine xv6 executions. This covers two worked paths, six required repaired BNE inputs, one optional wrap input, and seven wrong BEQ paths. The tests compare words in the emitted ELF and GNU disassembly, resolve PCs from source and linked symbols, check every integer register before and after the branch, check the discarded JAL link, and verify shell return. The log records actual ADD, next and result PCs and observed register values. A separate assembler check verifies that an illegal branch operand is rejected.

Run `node tools/check-fetch-next-pc-reference.js` with QEMU on PATH or set `RISCV_QEMU` to a local `qemu-riscv64`. The checker executes the same teaching body with a Linux assertion and exit epilogue. For the seven wrong BEQ paths, QEMU must return the dedicated wrong-path status after the source-register and sum checks succeed. The local versions were Node 24.22.3 and QEMU 10.0.13.

`full-node.log` records the full Node regression including the focused xv6 tests and the native background protocol. `qemu.log` records the independent QEMU result. `build-assets.log` gives the verified release build, pinned assets and xv6 boot checkpoint. Use `sha256sum -c SHA256SUMS` in this directory to check the files.

The current milestone covers architectural instruction boundaries. Learner-facing 3.6 model, viewport evidence and integrated acceptance belong to the Chapter III retrofit under #76.
