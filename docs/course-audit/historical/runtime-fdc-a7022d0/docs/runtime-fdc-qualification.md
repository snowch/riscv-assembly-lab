# Workstream C: first bounded F/D/C qualification (#80)

Parent [#39](https://github.com/snowch/riscv-assembly-lab/issues/39) and latest owner decision [#79](https://github.com/snowch/riscv-assembly-lab/issues/79). Measurements are against main `c0d12db6cd4d50792afec82a07ee68488d0087e6`; all checked runtime/toolchain/guest files match the manifest. This is a capability report, **not approval of general floating-point or compressed instruction support**. No product, generator, shared controller, new curriculum or teaching claim changed.

## Provenance and reproduction

- Assembler/linker/disassembler: pinned GNU binutils WASM 2.46.0.20260210, upstream adapter commit `0bc309eb8da8c2573e8f122067c52b815f13090c`; assembler uses `-march=rv64gc -mabi=lp64d -mno-relax`. These flags only permit assembly, not whole-ISA runtime conformance.
- Pinned patched Rust emulator (`riscvRust` base `8ee69d7a5dc7ef6d8b2bda96bf86d2923f2cf176`); locked archive `site/sources/riscv-rust-jalr-source.tar.gz` includes targeted corrections and pre-filesystem checkpoint. Guest pinned source `snowch/xv6-lab` commit `021d59ebe9112af3ebd1fd7823c3d70e94b85895`. See `asset-manifest.json` and `site/NOTICE.md`.
- Raw actual WebAssembly execution via `tools/course-runner.js` (cold boot fresh real xv6 kernel and filesystem, actual complete source), not a live browser UX test. `buildLesson` calls the pinned WASM assembler, linker and GNU disassembler; the script verifies exact source, linked symbols, raw instruction bytes, line mapping and real PC/register/memory state. The successful and mismatched guest cases reach `inspect_result`, then the guest executes its own complete exit path and the shell prints the real completion marker. For the blocked case, no completed observation is invented.
- Independent **Linux** user-mode QEMU 10.0.13 (Debian 1:10.0.13+ds-0+deb13u1): same instruction/data body, and an explicit test-only replacement of the xv6 exit block with integer assertions and Linux `exit` syscall 93. QEMU does not validate xv6 syscall/guest context behavior. The test epilogue is plainly in the checker; original fixtures are complete visible source and unchanged for the guest run.

With Node.js and `qemu-riscv64` on PATH:

```
RISCV_QEMU=qemu-riscv64 node tools/check-fdc-capabilities.js
```

Override `RISCV_QEMU` with a local binary path. No browser or installed compiler required. The script emits actual linked records and per-fixture `passed`, `mismatch`, or `blocked` classification, plus QEMU exit status and ELF hashes. Known blocked/mismatch findings deliberately do not turn a successful evidence collection into an all-green support assertion. Any unexpected numerical outcome, direct runtime failure outside the recorded missing FADD.S, unresolved symbol, bad actual data, or QEMU assertion failure throws. If a known mismatch is fixed, the report records `passed`; requalify before promoting to a teaching claim.

[Raw qualification log](review-evidence/runtime-fdc-c0d12db/qualification.log) and [checked manifest hashes](review-evidence/runtime-fdc-c0d12db/pinned-assets.log) retain the actual evidence. See [checksums](review-evidence/runtime-fdc-c0d12db/SHA256SUMS).

## Results

Eight distinct source bodies assembled and linked with the pinned WASM tools, then ran independently in QEMU with passing explicit assertions. Pinned WASM+xv6: 5 match the reference, 2 genuine mismatches, 1 genuine runtime blocker.

| Fixture | Actual pinned guest | Independent QEMU reference |
|---|---|---|
| `mixed-length` | `c.li`, 32-bit `addi`, `c.addi` real byte lengths 2/4/2. PCs `0x10000`, `0x10002`, `0x10006`, `0x10008` (linked, not fixed in test). t0=7,12,10; exit and shell marker observed. Source-line/symbol selectors resolve exact boundaries and reject interior halfword. | t0=10; Linux exit 0 |
| `fp-single-move` | FLW/FSW/FMV.X.W copy binary32 -1.5: t1=t2 `0xffffffffbfc00000`, memory `00 00 c0 bf`, shell returns. | same |
| positive single move | +1.5: t1=t2 `0x000000003fc00000`, memory `00 00 c0 3f`, shell returns. | same |
| `fp-double-add` | FLD/FADD.D/FSD/FMV.X.D: 1.5+2.25=3.75; t1=t2 `0x400e000000000000`, memory `00 00 00 00 00 00 0e 40`, shell returns. | same |
| negative double input | 2.5+(-1.0)=1.5; t1=t2 `0x3ff8000000000000`, shell returns. | same |
| `fp-single-box` | Mismatch: positive FLW followed by whole-register FMV.X.D gives `0x000000003fc00000` (also FSD exposes zero high word). | Architecturally required NaN-boxed `0xffffffff3fc00000`; Linux exit 0 |
| `fp-double-round-up` | Mismatch: explicit FADD.D `rup`, 1.0+2^-53 produces `0x3ff0000000000000`; shell returns. | rounding toward +infinity requires `0x3ff0000000000001`; Linux exit 0 |
| `fp-single-add` | Blocked: actual FADD.S `53 71 10 00` at linked PC `0x10010` throws `WebAssembly.RuntimeError: unreachable`; checkpoint not reached. | 1.5+2.25=3.75, t1=t2 `0x40700000`; Linux exit 0 |

## Source-level capability inventory (not execution qualification)

Inspection of pinned archive, `src/cpu.rs`: compressed decoder distinguishes 16- and 32-bit instructions; normal tick advances PC by 2 or 4. It contains explicit compressed cases and some TODOs, including compressed alternate-mode forms and exception PC handling. The above mixed-width fixture establishes only these three encodings, actual breakpoint and source-line primitive mapping, with a halfword-aligned full instruction. It does not establish all compressed loads/stores, branches/jumps, RV32-specific forms, mixed-width exception/return or browser UI behavior.

The CPU has `f: [f64; 32]`; `FADD.D` computes Rust floating-point addition without using the instruction rounding mode in this operation, matching observed RUP mismatch. `FLW` converts a sign-extended word to raw `f64` bits, matching observed positive NaN-boxing mismatch. The instruction table includes several D operations and single transfers/conversions; `FADD.S` handler is absent from inspected table. `fcsr` helpers exist, but operation-specific TODOs remain. The WASM interface provides `read_register`, `read_pc`, memory access; no direct floating register sampling method is exposed. Our FP results are deliberately observed through real FMV.X.W/D and integer memory loads, not fake floating register rendering. Guest `kernel/proc.h` trapframe and `kernel/trampoline.S` save/restore integer state; `kernel/start.c` and `kernel/trap.c` contain no FP state initialization/restoration. The fresh single-process fixtures do not qualify hard-float ABI context across processes or interrupts. Do not imply otherwise. Full F/D semantics, NaN propagation, rounding modes, fflags, FMA semantics, context isolation and actual FP register observations all remain unqualified.

| Future capability | Static observation only | Next bounded checks |
|---|---|---|
| A scalar | table includes LR.W/D, SC.W/D, AMOADD/AND/OR/SWAP/MAXU.W/D; reservation field TODO | aligned word/doubleword, LR/SC success/failure, aq/rl semantics with independent reference, separate multi-hart/concurrency investigation |
| Privilege/traps | CSR op handlers, MRET/SRET/SFENCE.VMA; targeted permission fixes in manifest | explicit permitted benign trap/return/CSR target checks and actual cause/PC comparisons; broader architectural compliance not assumed |
| Vector | no VADD/VSET handler found in inspected table | exact assembler/ELF acceptance and independent QEMU version/configuration, engine support assessment before any RVV claim |
| Timing/cache/pipeline | functional interpreter | conceptual models only until independently qualified actual timing/observation pathway |

## Disposition requested

The architect can reuse this bounded compressed C path after local relevant UX/reference review; broader encodings need separate fixtures. **Do not mark F, D or hard-float Chapter VIII runtime qualified**: current scalar probes prove actual partial execution and actual correctness defects. Architect may specify an independent supported Linux/QEMU path and model-only/bit-reading material meanwhile, or approve a distinct runtime engineering repair plan (F/S arithmetic, representation/NaN-boxing, rounding/fflags, guest context, actual observation API). C can continue isolated A or additional C qualification while waiting. No learner-facing pattern, unsupported feature claim, merge or legacy compatibility work in this evidence-only branch. Addresses in the report are actual observed linked locations, not lesson constants.
