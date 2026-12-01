# Chapter VI authored project and artifact checkpoint

Workstream B under [#79](https://github.com/snowch/riscv-assembly-lab/issues/79), exactly specified [#83](https://github.com/snowch/riscv-assembly-lab/issues/83) 6.1–6.8. Content, isolated technical fixture and independent native evidence only; no generator/catalogue, shared controller, production assembler/linker, C runtime or route edits. A owns learner integration; C owns actual build/worker tooling. The novel 6.1/6.2 project/artifact UX reference gate remains binding. No learner activation.

## Integration ledger

| Unit | Complete standalone project | Actual fixture result and remaining UX/technical gate |
|---|---|---|
| 6.1 | directives-sections-symbols: start.s + double.s | Actual ET_REL objects, sections incl. NOBITS, local/global binding, external call relocation; linked actual function/scratch; actual before-store zero and post-store result, all fresh signed/modular values. |
| 6.2 | object-unresolved-symbols: repeated complete pair, missing-name and local drafts, independent triple pair | Real assembly success, undefined external and duplicate/local failure on link; actual matching renamed global and fresh inputs. Distinguish old artifact from current failure. |
| 6.3 | pc-relative-relocations: start.s + data.s | Actual R_RISCV_PCREL_HI20 / LO12_I, linked high/low words and actual stepping; fresh data padding; wrong low anchor produces real linker diagnostic. Explicit link-only safe nonexecution fixtures force low +2047, -2048 and negative D; never run unaligned byte definition as LD. |
| 6.4 | linker-relaxation: start.s + increment.s | Actual same assembled objects linked twice with explicit --no-relax / --relax, 8-byte AUIPC/JALR vs 4-byte JAL and real distinct return addresses, same result. Source .option norelax removes code RELAX record and preserves 8 bytes even with linker --relax. No timing claim. |
| 6.5 | elf-headers-segments: repeated complete pair | Actual ELF64 header/entry/section and PT_LOAD; .bss NOBITS and genuine zero-fill prior to store for 8–64-byte scratch sizes. Actual parser verified against independent native readelf fields. Corrupt magic only parser test, no execution. |
| 6.6 | linker-scripts-placement: start.s + explicit layout.ld | Exact approved script works in pinned actual xv6; code entry 0x10000, data 0x12000/0x14000/0x16000, value/buffer actual linked addresses, RX/RW intended flags, real pre/post bytes. Actual overlapping layout link failure, no runtime claim. |
| 6.7 | mixed-project-repair: start.s + calculate.c + add.s | Real separate GNU/TinyCC objects and entry/return/sp; distinct C missing name link error and SUB semantic fault; all fresh actual values. |
| 6.8 | rebuild-exported-source: repeated standalone complete three-file project | Exact test-side file/script/object/ELF hashes and command manifest exported/imported; actual rebuilt pinned runtime check of 4 cases + diagnostic recovery; independent native rebuild and inspection. Learner project export/import/offline/browser replay still not implemented. |

Current approved 6.1/6.2 reference UI requirement: one accessible visible file list/active-file selector, one adjacent execution row, immediate actual current result, secondary compact artifact summary and expanded real object/header/relocation details. All files including actual script and options editable/exportable; no hidden setup or competing primary controls. All files and options must participate in revision identity, undo/draft/reset/import/export/offline. Mark prior artifacts/results historical after any edit or failure. Before successful link there is no actual executable address or PC. Report actual emitted file/stage/line and link errors; no fake C line mapping. Compare only real same-build bytes/addresses, not conceptual reconstruction. Cross-file execution breakpoints need actual emitted source mappings or truthful generic linked debugger. Do not propagate novel project/artifact UI before independent reference approval.

These staged authored JSON files are project manifests and expected predictions, not yet input to generator. Where the default current user.ld applies, integration must expose actual exact script bytes, identity and export; 6.6 explicitly includes editable layout.ld. The separate test-side project builder proves pinned underlying tools and runtime only. Production current controller/worker cannot be assumed to support these multi-file/options workflows. A/C should integrate a single genuine project build and artifact path, not copy proof fixtures as learner controls.

Legacy objective mapping: elf-entry contributes to 6.5 (and 1.3/11.2). c-loops is listed in prior inventory as potential 6.7 reuse; the exact approved mixed-project example does not contain a counted C loop. Architect must resolve residual objective mapping before any retirement. This PR removes no routes or other content, no obsolete migration gate.

## Actual toolchain and independent reproduction

Pinned GNU as, ld and objdump report GNU Binutils 2.46.0.20260210. Exact tested assets SHA256:

- as-new.wasm: 42153e6788cfb8bd93353bd3d86a18ad7e7a9565e259784f42949a321963a2fb
- ld-new.wasm: 6f6931033fdbb4d4c19274e138d88fa7b89a3f65f5febd9e4597037385dc20fc
- objdump.wasm: 194b8229f7ca602626c35873107de001db1501d77eb46a42afc9ea8947f7d4cd
- tcc.wasm: 047bba88a9c036598d8d3e7e76750736e8304dc9b8f0604f4e33ecc3b5217b0d
- runtime WASM: 01dfd10632027eefd1ba7c41eba80fb93402ad4b35ea5eba321725c1cabd5ea3

The test fixture uses explicit GNU as -march=rv64gc -mabi=lp64d -mno-relax -g <file.s> -o <file.o>, TinyCC compile_program [-c, -nostdinc, -fno-common, filename], and GNU ld --no-relax (or explicit --relax) --require-defined=_start -T user.ld or layout.ld <all actual objects> -o project.elf. No injected entry, arbitrary hidden reporter or mutation to learner assembly. Actual ELF headers/objects/relocations extracted from real bytes and compared with independent native readelf and objdump. RV64GC ABI and ELF flags do not promise compressed operations in these examples: actual assembly source uses norvc, observed linked pairs have four-byte instructions unless whole pair is relaxed. The current C compiler emits its own actual instruction sequence.

Independent native tests ran Debian cross GNU Binutils 2.44 and native RISC-V-target GCC 14.2.0 (separate local package extraction, not repository dependency or system change); native GCC uses -march=rv64g -mabi=lp64d -mno-relax -ffreestanding -fno-common -c source.c -o source.o. Same complete files and explicit script/options; independent native output is not claimed byte-identical across versions or compilers. Exact xv6 source is independently rebuilt and inspected but not run as Linux. Separate Linux comparisons explicitly replace only visible xv6 exit sequence with self-contained test-only register/byte assertions and Linux exit syscall 93. Both pinned-tool- and native-tool-produced Linux artifacts execute on independent QEMU 10.0.13. No hidden learner epilogue.

Commands:
- node --test tests/chapter6-authored-content.test.js tests/chapter6-object-runtime.test.js tests/chapter6-project-replay.test.js (pinned actual xv6 runtime/assembly/link/tool checks and file hashes)
- RISCV_NATIVE_PREFIX=riscv64-linux-gnu- RISCV_NATIVE_CC=riscv64-linux-gnu-gcc RISCV_QEMU=qemu-riscv64 node tests/fixtures/chapter6-native.mjs (requires installed native target as/ld/readelf/objdump and GCC, QEMU user-mode; actual available tool paths may differ)
- npm run build:course (existing site routes unchanged)

No unsupported underlying project cases found in this bounded set; invalid cases fail at their specified real stage. This does **not** remove Chapter V exact aggregate linker or other runtime/UX blockers. Browser multi-file/project-artifact reference, current browser guest export/import/offline replay, keyboard/accessibility/viewport themes, live action/error feedback, cancellation and final integrated full CI/exact-head review remain mandatory. No UNIT_READY/READY_FOR_REVIEW or merge.
