# #99 — bounded Chapter IX compressed-C worker qualification

Scope: 9.1 only, actual mixed-width compressed/full-width integer instructions. This is a technical checkpoint for the selected combined runtime candidate [#98](https://github.com/snowch/riscv-assembly-lab/pull/98), not a learner-route or broad C-extension approval.

## Exact inputs

- Selected runtime source head: `6a553c4737fba116327b57aeb4b21b1fdb35ce56` (#98; independent merge/review pending).
- WASM SHA-256: `cd7b6dea1a60592e8d50905b72ec791f72730fd7d33de926b8be2981b1db3976`.
- Actual xv6 checkpoint SHA-256: `c551d7b8c54691d16d095fb7029a1686e544e36016ba8e9458022043a0de9b86`.
- Complete technical source copies are byte-identical to the B-authored #101 head `84240889fcf080e5b67b28dbfe3fd626a19152e8`, under `content/chapter-9/`. See `tests/fixtures/runtime-compressed-browser/`:
  - starter: `55bf0e7d1c7c77c37ee71d385e4db9e1d85ca3f5f9b47a359f321aaa14996e18`
  - invalid exercise: `1f44d5c2f2c0d842fbbbd8e17d20ad457482d0b9158c5a1bedd641bf74295ef7`
  - repaired exercise: `94a8a1cf028070b87be2d6c870c7db47c8a6aa8a121dabc38e320a44b3920302`

No runtime, compiler, product UI or catalogue is modified by this evidence branch.

## Reproduce

Install the locked JavaScript dependencies and Chromium as in the repository's CI, and use an independent RV64 Linux-user QEMU. From the root:

```sh
node --check tools/check-compressed-production-browser.js
RISCV_QEMU=qemu-riscv64 node tools/check-compressed-production-browser.js
```

The checker serves actual pinned files over loopback and uses only one production `site/course/worker.js` Worker at a time in Chromium. Production assembler/linker/disassembler, WASM runtime and xv6 checkpoint are used. It sends actual Step/Continue and breakpoint instructions, compares emitted snapshots, actual linked ELF bytes and source mapping and actual guest completion. The QEMU reference uses the same source operations, replaces only the xv6 termination sequence with a disclosed **test-only** final register assertion and Linux exit(93), and requires independent exit 0. No hidden learner wrapper/reporter.

## Toolchain identity and target

The selected repository asset manifest pins GNU binutils 2.46.0.20260210 (racerxdl/riscv-online-asm commit `0bc309eb8da8c2573e8f122067c52b815f13090c`). Production `site/build.js` invokes the pinned assembler with `-march=rv64gc -mabi=lp64d -mno-relax -g` and the linker with `--no-relax --require-defined=_start -T user.ld`. Actual linked browser ELF64 little-endian RISC-V headers have `e_flags=0x5` (RVC, double-float ABI), and actual `.riscv.attributes` includes `c2p0`; the full attribute is recorded for every linked case. This identifies the C 2.0 instruction encodings and LP64D ELF target (RISC-V unprivileged specification C 2.0, RISC-V psABI LP64D). It does not test all C opcodes, FP registers or hard-float calling convention. The reference uses QEMU 10.0.13 RV64 Linux-user with C explicitly enabled, not xv6 ABI emulation.

An independently repeated Node build with the pinned GNU pipeline yielded the same starter ELF SHA-256 as the Chromium worker (`ccd6fa26a1803edcd7bd6f0e6360b2919f6da1903577bc2222226eb9ebe5cc48`). GNU readelf 2.44 independently reported entry `0x10000`, flags `RVC, double-float ABI` and the architecture attribute in the accompanying raw evidence. Relevant source attributes: `rv64i2p1_m2p0_a2p1_f2p2_d2p2_c2p0_zicsr2p0_zifencei2p0_zmmul1p0_zaamo1p0_zalrsc1p0_zca1p0_zcd1p0`.

## Bounded outcome

Actual linked base A = 0x10000. Actual production-worker PC and t0 samples:

| Current complete source | PC offsets after Steps | Observed signed t0 after Steps |
| --- | --- | --- |
| 7, 5, -2 (starter) | 2, 6, 8 | 7, 12, 10 |
| 3, 4, -1 | 2, 6, 8 | 3, 7, 6 |
| -5, 7, 2 | 2, 6, 8 | -5, 2, 4 |
| 31, -16, -32 | 2, 6, 8 | 31, 15, -17 |
| Repaired 32, 5, -2 | 4, 8, 10 | 32, 37, 35 |

Starter actual linked little-endian address-order bytes at A, A+2, A+6: `9d 42`, `93 82 52 00`, `f9 12`. Repaired bytes at A, A+4, A+8: `93 02 00 02`, `93 82 52 00`, `f9 12`. Source lines 6, 8, 10 for both exact complete programs; no hidden source line offset. Raw snapshots record actual linked disassembly, PC/step trace and current register values. Emulator trace may label decompressed operations as ADDI; the linked disassembly and bytes verify widths, not the trace mnemonic alone. Initial t0 was the actual nonzero guest value, not a synthesized initial zero.

- Invalid `c.li t0,32`: real assembler `program.s:6: Error: illegal operands`; no linked build or execution snapshot.
- Actual mixed selection `A+4,A+6`: debugger allows only linked instruction boundary A+6, pauses there with t0=12, then Step A+8 yields 10. Interior-only selection is rejected before execution. This establishes debugger instruction-boundary policy, not an ISA assertion about CPU legality at every halfword.
- The edited 3,4,-1 Worker was terminated after actual Step at A+2, t0=3 without done. Fresh starter named-result Worker then paused at A+8, t0=10 and completed independently (technical Worker lifecycle only, not proof about product reset/cache/race UI).
- Seven independent runs restored the real checkpoint and continued to a separate actual guest completion marker. The canceled edited Worker also restored the checkpoint. The real independent QEMU assertions passed the four exact source variants and repair, five total.

Full raw snapshots, diagnostics and QEMU results are in `docs/review-evidence/compressed-browser-6a553c4/production-worker.log`; the independent linked ELF metadata is alongside.

## Remaining gates

This is a genuine **technical** 9.1 checkpoint on #98's exact selected artifact, not a standalone course publication or broad compressed-C qualification. #98 is still subject to independent exact-head merge/release. The actual 9.1 learner route does not yet exist on that head: integrated route-local source editor/debugger wiring, visible mixed-width model, real product reset/cancel/stale/draft/undo/export/import and service-worker offline replay, accessibility and viewport/action proof remain A's local 9.1 novel UX and integrated gate. Repeat targeted evidence on final integrated head; final full CI and independent exact-head review/publication smoke remain mandatory. No general ISA C qualification, Zbb/V qualification or FP context repair is implied.
