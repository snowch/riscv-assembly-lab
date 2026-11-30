# Chapter III 3.7 technical qualification

Implementation commit `7759d9da8f0b0e67ee84522dc13df79f70fd82f9` on the Chapter III integration branch, based on main `27489088735ec828db4b186b80becb883bf86069`. The complete `starter.s` matches the [approved unit 3.7 specification](https://github.com/snowch/riscv-assembly-lab/issues/70#issuecomment-7280270022).

Run `node --test tests/datapath.test.js` at the product commit. The four tests cover 16 genuine xv6 runs: two worked paths, two edited LD offsets (including actual linked `lesson_data+8` with LD -8), six specified repaired BNE cases and six wrong BEQ cases. The tests check actual ELF bytes and GNU disassembly for ADD, LD and branch, source-resolved PCs, declared data and actual guest memory samples before LD, destination changes, unchanged registers, no branch register writes, x0 link discard, actual result checkpoint and shell return. The assembler also rejects an out-of-range LD immediate. The log includes observed PCs, actual sampled data and actual t3/t4/t5.

Run `node tools/check-datapath-reference.js` with native QEMU available on PATH, or set `RISCV_QEMU` to its binary. The same teaching instruction bodies run under a separate Linux assertion/exit epilogue, checking actual source guards, sum, load value and branch result. Six incorrect BEQ programs must take the dedicated wrong-path exit after passing guard checks. Local versions: Node 24.22.3, QEMU 10.0.13.

The evidence contains the full Node/native protocol log, independent QEMU result and release/asset verification. Verify file checksums from this directory using `sha256sum -c SHA256SUMS`.

The architectural tests cover the specified instruction subset. The 3.7 datapath model, learner route, integrated UX and #44/#45 reference gates require later acceptance.
