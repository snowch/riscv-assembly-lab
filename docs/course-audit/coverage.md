# ISA and architecture coverage

Baseline [4babf918](https://github.com/snowch/riscv-assembly-lab/tree/4babf918345b53b868f7be7e392bf739ecd5d4de). Lesson names and case counts are in the [inventory](inventory.md). Coverage describes existing instruction families and scoped gaps. The fixture references point to reproducible corpus checks rather than a claim of conformance. In these tables, **guest** means a real xv6 user program in the bundled functional CPU. **Portable** means the eligible fixtures also execute independently under QEMU user mode via [check-course](../../tools/check-course.js). **Reference** means the [recording check](../../tools/reference-recordings.js) compares the selected microprogram observations on both engines. The xv6-specific tests use the xv6 ABI.

Study and cite the ratified [unprivileged architecture release 20240411](https://github.com/riscv/riscv-isa-manual/releases/tag/20240411) and [privileged architecture release 20240411](https://github.com/riscv/riscv-isa-manual/releases/tag/20240411), including RV64I 2.1, M 2.0, F/D 2.2, C 2.0, Zicsr 2.0, Zifencei 2.0, RVWMO 2.0, Zbb 1.0 and V 1.0. Check exact chapter versions when a lesson is specified, especially the split atomic chapters. Use the [ratified psABI v1.0](https://github.com/riscv-non-isa/riscv-elf-psabi-doc/releases/tag/v1.0) for ABI foundations and record a pinned source for later ABI additions where required. GNU and guest revisions are in [NOTICE](../../site/NOTICE.md).

| Family | Prerequisite | Existing demonstration and independent practice | Verification path | Required gap |
| --- | --- | --- | --- | --- |
| XLEN, x0, aliases, binary/hex, two's complement | Basic programming | Fundamentals, hexadecimal, signed readings, fixed-width negation | Guest / portable | Full-source introduction earlier, explicit 8-bit versus XLEN and RV32 contrast |
| ADD/ADDI/SUB; W forms | Operands, fixed-width patterns | Addition, constants, wraps, carry, signed overflow, word arithmetic | Guest / portable / reference for selected forms | Full-source ADD datapath, systematic sign extension and immediate boundaries |
| AND/OR/XOR, shifts | Binary and masks | Bit masks, set/clear/toggle, logical/arithmetic shifts | Guest / portable / reference for selected forms | Status-byte example, register/immediate shift bounds and W variants |
| SLT/SLTU and branch families | Signed/unsigned readings, PC | Comparisons, branch paths, maximum, counted loops | Guest / portable | Real taken/fall-through observation, required minimum and branch coverage |
| JAL/JALR | PC and labels | Calls and returns, nested calls, recursion | Guest / portable / reference for selected forms | Actual link address and stack visual, indirect jump/target edge cases |
| LUI/AUIPC and immediates | Hex, PC | Building constants; current instruction reference | Guest for lesson, reference recordings for listed cases | Real U-format exercise and PC-relative relocation |
| Load/store widths | Address, byte order, signedness | Memory bytes, loads/stores, widths, narrowing, boundary debugging | Guest / portable, guard cases in guest | Effective address and before/after bytes; alignment across targets |
| Pseudoinstructions | Labels and real instructions | li/la/mv/ret/call in lessons; debugger observes emitted instructions | Guest / portable for eligible fixtures | Exact expansion, relocation, relaxation, mixed-length mapping |
| R/I/S/B/U/J and C encodings | PC, bits, real disassembly | Disassembly and address breakpoints | Guest for baseline non-compressed mapping | Field decode/encode, B/J immediates, C step/breakpoint qualification |
| M multiply/divide | Signed widths and arithmetic | Low/high products, division/remainder, safe scaling | Guest / portable | Full signed/unsigned and W catalogue, required edge-case exercises |
| ABI and GNU tools | Calls, stack, objects | Frames, nested calls, C functions, ELF entry | Guest / portable; TinyCC integration | Separate objects and callers, aggregate ABI, raw objects and relocation, linker scripts |
| F/D and hard-float ABI | Width, representation, ABI | Binary32 bit inspection with integer operations | Guest integer fixtures | Native FP registers/results, binary64, rounding/fflags, calibration and context |
| A, RVWMO, FENCE/FENCE.I | Shared memory and fetch | No verified teaching sequence | No multi-hart evidence in baseline audit | LR/SC, AMOs, races, order, instruction synchronization, model vs observations |
| Zicsr, ECALL/EBREAK, privilege | OS boundary, PC, memory | xv6 write/exit, guard fault and ELF entry | Guest integration | CSR permissions, trap PC/cause, return, timer, page walk and TLB qualification |
| Selected Zbb and RVV | Bit operations / arrays | No canonical lesson | Engine qualification pending | Selected instructions, VL/VTYPE, masks/tails and strip-mined practical tests |

| Architecture topic | Current evidence | Epic requirement / prerequisite |
| --- | --- | --- |
| Architectural state and toolchain | Register snapshots, PC, actual addresses and disassembly, linked ELF and output | Full source first; connect all observations to same execution revision |
| Register file, ALU, control | Actual operands and destination, functional single stepping | Decode/read/execute/write diagram and control signals after recognizing machine state |
| Load/store datapath | Real bounded data and stack bytes, endianness and width fixtures | Effective address, touched byte lanes and sign extension; clearly label model overlays |
| Control flow | Real breakpoints, loop revisits and stepped PC | Branch operands, target, fall-through, and selected path using decoded instruction |
| Stack, calls, ABI | ra/sp, saved bytes, watched values, nested routines | Distinguish inferred frames from observed memory; exercise with independent callers |
| Pipelines, hazards, prediction | No timing or prediction evidence | Publish explicit control and forwarding assumptions after datapath; compare traces |
| Caches, hierarchy, performance | Arrays and architectural addresses only | Locality, lines, policies, CPI and model-based comparisons; independent timing evidence for any measured claims |
| Translation, protection, TLB | Actual guard read/write fault, ELF entry, targeted permission patch | Sv39 fields and page walk, permissions and TLB model after privilege and ELF |
| Privilege, traps, interrupts | xv6 syscalls; booted guest, guard faults | Privilege/CSR evidence, saved state and timer before interrupt-driven labs |
| Devices and bare metal | Real UART output from packaged trip ELF | Minimal boot, initialization, MMIO and timer-driven program |
| Shared memory and coherence | No verified multi-hart curriculum labs | Model interleavings versus observed executions, then coherence/consistency |
| Physical machine | Built RV32 UF2 and SDK integration | Optional hardware only; board-specific transfer and reproducible physical validation |

## Chapter II incremental qualification

Unit 2.10 adds actual JAL/JALR linked PC and link-register observations in complete xv6 programs, including a separate four-case wrong/repaired link exercise, odd register target with bit-zero clearing, and discarded link in x0. The targeted runtime correction is independently checked by native actual instruction tests, actual guest steps and a separate Linux/QEMU assertion epilogue (not learner source or xv6 syscall validation). Scope: the specified non-compressed examples, not a claim of general alignment, C extension, or stack/ABI coverage. See [runtime correction](../runtime-jalr-correction.md).

### Chapter II M-extension evidence (in draft)

The specified RV64 M-extension multiplication and division catalogue is exercised in units 2.12–2.13. Actual xv6 and independent QEMU tests cover MUL, MULH, MULHU, MULHSU, MULW, DIV, REM, DIVU, REMU, DIVW, REMW, DIVUW and REMUW, including signed overflow, zero divisors and word extension. Unit 2.14 combines DIVU with an independently editable loop and full-range unsigned input. These are finite functional checks on the qualified runtime, with independent chapter acceptance pending. See the [runtime qualification entries](runtime.md#chapter-ii-multiplication-qualification).

### Chapter III 3.5 non-UI technical checkpoint (draft)

The specified single-file RV64 LI/LA/CALL program now has opt-in same-build object/linked ELF evidence and finite actual xv6 fixture checks. The independent native readelf comparison and Linux/QEMU assertion checker are separate from learner execution. Relocations retain symbol-table identity and explicit addends; the object-to-linked mapping does not claim applicability when the specified uncompressed, non-relaxed correspondence is absent. The learner-facing unit remains unimplemented under the #76 UX hold; general ELF/linker, multi-object and compressed/relaxed cases remain outside this qualification.

### Chapter X canonical integrated candidate — A and local fetch scope

The eight-unit #106 candidate retains real ordinary one/two-hart shared
word, LR/SC and AMOADD, lock and counter repair observations; conceptual
10.5/10.6 explicitly are not CPU or formal memory-model traces. The
architect's #103 [SPEC_READY 7388733557](https://github.com/snowch/riscv-assembly-lab/issues/103#issuecomment-7388733557)
supersedes the former executable instruction-modification exercise with
a complete **static** one-hart 10.7 program. It retains the local
instruction-fetch synchronization objective, distinguishes the two
prelinked functions and fresh linked source/ELF edits, and explicitly
does not test stale fetch, code mutation, memory protection or
physical/remote cache coherence. Prior technical records remain
historical evidence, not current product claims. See
[Chapter X integration](chapter10-final-integration.md).
No further legacy routes are retired in this batch. Independent exact
chapter/runtime/UX acceptance and publication remain required.

### Chapter XII ordinary typed bare-metal candidate

All seven #108/#111 canonical slots are present in the integrated candidate.
The existing selected one-hart typed profile supports only the explicitly
documented ordinary parameter sets from current visible source/linker and
actual linked ELF; other edits remain build/export-only. No new runtime,
arbitrary device/CSR/memory access or physical-time/ROM claim. The approved
12.6 and 12.7 replacement scope is #108 SPEC_READY 7394742145, with actual
positive preserving trap/return and ordinary count/serial respectively,
and omitted restore/increment explained only conceptually. The 12.2 old
diagnostic remains historical, while ordinary entry/result/zeroing and
conceptual omission retain the teaching objective; final architect ledger
must explicitly resolve that historical negative demonstration, not replay
it. Original 12.3 Link-only diagnostic retained and actually built without
CPU execution. Original source and technical evidence are retained in the
historical archive, not current learner tasks. No additional legacy route
retirement: the separate complete boot-trip-computer calculation still has
unmapped distinct objectives. See [Chapter XII integrated ledger](chapter12-final-integration.md).
Final exact independent technical/UX, full CI, protected merge and
publication gates remain.

### Chapter XIV candidate — independent mastery

All six required new canonical routes are integrated on accepted XIII. No
additional legacy route retirement or replacement is claimed. The 14.1
independently approved common assessment project reference is reused for
ordinary 14.2–14.5; current complete source/linker/options archives and
separate own/reference activities, real diagnostics, literal registers and
bounded linked result observations remain distinct from expected cases.
14.4 actual linked Step count/words/next PC is architecture evidence;
14.5 canonical VII worksheet timing/cache results are conceptual only.

Two owner/reviewer scope decisions explicitly limit hands-on execution.
#109 SPEC_READY 7405140779 replaces live historical 14.3 defective-path
reproduction with non-executable conceptual diagnosis, a genuinely
incomplete assembler-diagnostic scaffold, and actual ordinary corrected
nested-call frame/entry/return/read-bound/guard and fresh-result evidence.
No equivalent live faulty path is claimed. #109 SPEC_READY 7406491783
permits browser execution only for the eleven exact authored positive
14.6 source/linker/ELF pairs. Independently authored own ports keep
complete editable build/export and external QEMU transfer; other browser
edits do not Run. Actual current qualified named output/guard/ABI and
bounded park/UART capture remain distinct from the separate recorded
native QEMU target, physical timing, or a correctness claim from the
marker. These reproducible scope limitations and retained historical
records are part of final [integration ledger](chapter14-final-integration.md)
and require independent final review, exact full CI and publication smoke.

## Final clean-break candidate (after independent integrated XIV merge)

Binding [#76 SPEC_READY 7406513070](https://github.com/snowch/riscv-assembly-lab/issues/76#issuecomment-7406513070), [#115 independent exact XIV approval 7410658240](https://github.com/snowch/riscv-assembly-lab/pull/115#issuecomment-7410658240) and [guarded merge 7410665818](https://github.com/snowch/riscv-assembly-lab/pull/115#issuecomment-7410665818). The 28 legacy candidate retirements choose actual accepted canonical replacements, preserve all 60 original technical records, and retain any residual approved objective in an existing inline follow-up or optional complete-source transfer, never a compatibility route. XIV 14.3 verifies actual ordinary in-range bounds, zero count/no read, nested return restoration and conceptual diagnosis, without running historical invalid accesses or corrupted continuation. 14.6 actual scoped exact qualified pairs and independent own-source export/external named result inspection are distinct from unsupported browser edits; UART alone is progress.

The optional independent record/mask/count/scale transfer uses complete visible source and original fresh cases; the external optional archived boot-threshold/decimal exercise uses explicit source/linker and external QEMU evidence only, not a new browser target. Arm comparison is non-executable, with existing actual RV64 carry/word/predicate evidence. See [final objective mapping](final-clean-break-disposition.md) and [route ledger](ux-route-ledger.csv). Final generator/navigation/offline/test inventory equivalence, exact CI, independent final integrated review and published smoke remain gates; no new target or merge authorization.
