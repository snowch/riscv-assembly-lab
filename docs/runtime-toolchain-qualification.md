# Pinned multi-object toolchain qualification (#90)

Workstream C, independent technical-only packet for #81/#89 and #83, from main `c0d12db6cd4d50792afec82a07ee68488d0087e6`. No shared controller, catalogue, product worker, runtime or learner content changes. All inputs are explicit technical fixtures under `tests/fixtures/runtime-toolchain-qualification/`. The Chapter V aggregate files are byte-identical to #89 at `d16ced69976664aee33cf743a3e750dfcde70a74`; Chapter VI files are the architect's literal code blocks from #83 comment 7295634203 (including the identifying comments). This is not full chapter or product multi-file UX approval.

## 5.7 aggregate project: BLOCKED / SPEC_REQUIRED

The approved two-source project remains unbuildable on the pinned browser toolchain. Production `site/course/compiler.js` calls TinyCC WASM with `-c -nostdinc -fno-common record.c`. The actual object is 1232 bytes, ELF64 LE RISC-V ET_REL / flags 0x4 (double-float ABI **tag**, not full FP qualification), SHA-256 `d3de851466d5445dbe9be9a220f275af090d10dc02fcbf6c4d641a71953f459e`. Independent GNU readelf 2.44 reports one `.rela.text` relocation at **0xdc**, R_RISCV_CALL_PLT -> global undefined `memset`, in `pair_shift`. The actual pinned GNU ld rejects the exact two objects: `record.c:(.text+0xdc): undefined reference to memset`. Real Chromium technical worker independently reproduced the same object hash and linker failure.

The pinned source archive clarifies why: `tccgen.c:7234–7248` (`init_putz`) emits a memory-zeroing helper for automatic aggregate initialization, and `libtcc.c:options_f` does not list `freestanding` or `builtin`. Its `TCC_OPTION_O` handling calls `atoi`, while the pinned Zig WASM wrapper's `zig/tcc-wasm.zig:784` includes an `atoi` panic stub, consistent with the observed optimization-option trap (not an independently traced stack). The existing product adapter options have not changed.

| Diagnostic raw WASM options (same exact C source) | Observed result |
| --- | --- |
| Default product flags | Undefined memset; link fails |
| `-fno-builtin -Wunsupported` | Byte-identical object; link fails |
| `-ffreestanding -Wunsupported` | Byte-identical object; link fails |
| `-nostdlib` | Byte-identical object; link fails |
| `-O0`, `-O2` | WASM throws unreachable; no valid object from either probe |

No flag-only remedy was qualified. The existing ordinary build path must not inject helpers into complete programs.

**Architect decision options** (diagnostic, not learner changes):

1. **Smallest demonstrated source alternative**: keep exactly two complete files and same `struct Pair` by-value parameter/return and integer ABI objective; in `pair_shift`, replace aggregate initialization with explicit assignments `struct Pair q; q.x=p.x+1; q.y=p.y-1; return q;`. The test-only source transformation is explicit in the qualification script, not a build-time product transformation. This removes all undefined symbols (object SHA `b57a5a44ffc05e6c62fb9ad914c790b50d0e8546e2ef13ffb06625ec2c6b6168`); actual pinned guest and independent QEMU pass the starter and all five prescribed fresh cases, with layout 160408 and expected x/y return registers. Recommend architect explicitly approve this source revision, including matching exercise variant, if aggregate-initializer syntax itself is not an objective. Then B updates visible learner source and independently requalifies exact source; no unapproved substitution.
2. Keep original initializer, but explicitly approve a visible, editable, exported helper source file, its exact symbol/function contract and build command, with actual ABI and independent tests. B's disclosed support-object diagnostics already show this can execute. Additional pedagogical scope/implementation/test burden; never silently link it.
3. If original exact two files and initializer must remain, qualify a different/rebuilt compiler capable of producing a self-contained correct object from that source. Separate technical specification, pinned reproducible build/license provenance, compiler/ABI/guest/browser regression and full integration. The current option probes do not establish such a fix.

Until architect decides, 5.7 exact source remains blocked. Neither successful diagnostic nor valid ELF flags imply broad C, LP64D/FP, or production multi-file support.

## Chapter VI: bounded actual technical primitives

Run `RISCV_QEMU=/path/to/qemu-riscv64 RISCV_READELF=readelf node tools/check-pinned-toolchain.js`. All objects are compiled or assembled separately from explicit sources using real pinned WASM wrappers. Linker arguments are explicit; source, script, object and ELF hashes recorded. Actual xv6 execution steps at linked symbols with raw CPU reads and genuine guest shell return; independent Linux QEMU 10.0.13 uses the same instruction bodies with explicit test-only register assertions and Linux exit epilogue, never as an xv6 ABI claim. Independent GNU readelf validates actual object headers/symbols/relocations and matches decoded PT_LOAD offset/vaddr/paddr/filesz/memsz/flags/alignment fields. No malformed or invalid layout execution.

| Scope | Actual bounded evidence |
| --- | --- |
| 6.1/6.2/6.5 | Two separate ET_REL objects, local input, external undefined/defined function, NOBITS scratch; actual _start entry and zero bytes before store, s1=42 and actual stored 42; missing symbol link rejection. Native readelf agrees with actual section and load headers. |
| 6.3 | Actual high/low relocations from separate objects; linked P=0x10000, A=0x11000, D=4096, H=1, L=0; actual AUIPC/ADDI state matches, LD result37. Wrong paired low reference rejected. Four additional link-only explicit layouts force D=+2047,+2048,-2048,-2049 and produce H/L = (0,2047),(1,-2048),(0,-2048),(-1,2047). The link-only artifacts are **not executed**. |
| 6.4 | Identical objects carrying CALL_PLT/RELAX linked with --no-relax and --relax. The actual call sequence is 8-byte AUIPC/JALR (PC 0x10004, return 0x1000c, target 0x1001c) versus 4-byte JAL (PC 0x10004, return 0x10008, target 0x10018). At actual target ra=return_here, returns to actual PC, result8. Source .option norelax prevents relaxation even with linker --relax. |
| 6.6 | Explicit custom linker script with code at 0x10000 and data at 0x12000/0x14000/0x16000, values 19/0/99. Actual value and buffer addresses, pre-store zeros and post-store known bytes. Independent readelf matches code RX and data RW PT_LOAD metadata (data file/memory sizes 8/24), not a claim of protection enforcement. Deliberate overlapping script rejected by GNU ld; not executed. |
| 6.7 | Three explicit objects (GNU/TinyCC/GNU), actual C undefined add_pair resolved against assembly; actual result15 and genuine guest return. |

**15 real WASM+xv6 executions, 13 independent QEMU comparisons**, comprising 6 + 6 diagnostic-only aggregate cases and 9 + 7 scoped VI cases respectively. Four additional sign-boundary link-only ELF fixtures. These are bounded technical checks, not exhaustive chapter fresh-case acceptance, native GNU rebuild parity, broad ISA or optimization support.

## Actual browser technical replay

Run `node tools/check-pinned-toolchain-browser.js` after installing the existing Playwright dependency and Chromium. A local test-only Worker runs the actual pinned WASM assembler, linker, TinyCC and CPU, and existing checkpoint/guest filesystem functions. Exact visible file bytes, per-file object hashes and linked ELF hashes recorded. Chromium 141.0.7390.37 reproduces the exact aggregate blocker, and completes four successful projects: relaxed + nonrelaxed near calls, exact custom layout, three-object mixed C/assembly. Each restores a real checkpoint, observes actual register/PC/memory and genuine shell return. The two call builds have identical object hashes and same ELF hashes as the Node qualification. This is deliberately *not* the product worker, editor, file picker or UX; no product multi-file build capability has been implemented or approved.

## Integration boundaries

The current product builder assembles one primary source and its existing internal object path; it hardcodes `-mno-relax` and `--no-relax`. The technical harness directly calls the real tools with the specified explicit objects/options. It shows the pinned tools can support these bounded cases (not that the current product exposes them). Future approved A/B implementation needs all actual editable/exportable files and options, build/artifact identity, diagnostics, cancellation & stale-state validation, and novel #83 project/artifact UX review before rollout. No silent tool flag change, hidden model, reporter, wrapper or support-library injection. Final integrated exact-head full CI and independent review remain required. No self-merge.

Exact logs, pins and commands: [review evidence](review-evidence/toolchain-c0d12db/).
