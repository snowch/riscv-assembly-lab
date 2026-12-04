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
| 6.7 | mixed-project-repair: start.s + calculate.c + add.s; secondary separate counted-loop/start.s + counted.c | Real separate GNU/TinyCC objects and entry/return/sp; distinct C missing name link error and SUB semantic fault; all fresh actual values. Secondary authored C test-before-body, incorrect <=, repair and independent inclusive-sum drafts with actual linked branch/backward/return PCs, no new route. |
| 6.8 | rebuild-exported-source: repeated standalone complete three-file project | Exact test-side file/script/object/ELF hashes and command manifest exported/imported; actual rebuilt pinned runtime check of 4 cases + diagnostic recovery; independent native rebuild and inspection. Learner project export/import/offline/browser replay still not implemented. |

Current approved 6.1/6.2 reference UI requirement: one accessible visible file list/active-file selector, one adjacent execution row, immediate actual current result, secondary compact artifact summary and expanded real object/header/relocation details. All files including actual script and options editable/exportable; no hidden setup or competing primary controls. All files and options must participate in revision identity, undo/draft/reset/import/export/offline. Mark prior artifacts/results historical after any edit or failure. Before successful link there is no actual executable address or PC. Report actual emitted file/stage/line and link errors; no fake C line mapping. Compare only real same-build bytes/addresses, not conceptual reconstruction. Cross-file execution breakpoints need actual emitted source mappings or truthful generic linked debugger. Do not propagate novel project/artifact UI before independent reference approval.

These staged authored JSON files are project manifests and expected predictions, not yet input to generator. Where the default current user.ld applies, integration must expose actual exact script bytes, identity and export; 6.6 explicitly includes editable layout.ld. The separate test-side project builder proves pinned underlying tools and runtime only. Production current controller/worker cannot be assumed to support these multi-file/options workflows. A/C should integrate a single genuine project build and artifact path, not copy proof fixtures as learner controls.

Legacy objective mapping: elf-entry contributes to 6.5 (and 1.3/11.2). The previous c-loops residual objective is addressed by the approved [secondary 6.7 specification](https://github.com/snowch/riscv-assembly-lab/issues/83#issuecomment-7326715640) and a separate complete visible counted C loop project. Primary three-object repair remains unchanged. Replacement is **not accepted** until actual local/integrated UI and curriculum review; do not retire c-loops yet. This PR removes no routes or other content, no obsolete migration gate.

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
- node --test tests/chapter6-authored-content.test.js tests/chapter6-object-runtime.test.js tests/chapter6-project-replay.test.js tests/chapter6-counted-loop.test.js (pinned actual xv6 runtime/assembly/link/tool checks and file hashes)
- RISCV_NATIVE_PREFIX=riscv64-linux-gnu- RISCV_NATIVE_CC=riscv64-linux-gnu-gcc RISCV_QEMU=qemu-riscv64 node tests/fixtures/chapter6-native.mjs (requires installed native target as/ld/readelf/objdump and GCC, QEMU user-mode; actual available tool paths may differ)
- npm run build:course (existing site routes unchanged)

No unsupported underlying project cases found in this bounded set; invalid cases fail at their specified real stage. This does **not** remove Chapter V exact aggregate linker or other runtime/UX blockers. Browser multi-file/project-artifact reference, current browser guest export/import/offline replay, keyboard/accessibility/viewport themes, live action/error feedback, cancellation and final integrated full CI/exact-head review remain mandatory. No UNIT_READY/READY_FOR_REVIEW or merge.


## Bounded refinement checkpoint (architect #93 scoped review)

[Required exact review](https://github.com/snowch/riscv-assembly-lab/pull/93#issuecomment-7326726118): authored 6.3 task gives exact data insertion/value and P/A/representable D/H/L distinction; actual high/low linked words, exact unmodified starter and invalid low anchor/rebuild recovery. 6.4 same assembled object bytes/hash pair, separately hashed linked ELF identities, call widths and actual ra/return PCs; supplied decrement draft and explicit source norelax unchanged. 6.5 independently tests exact original 8-byte starter and authored 24-byte exercise at input 21, locating and decoding the actual linked SD before store; genuine pre/post byte reads and segment headers. 6.6 exact separate starter/0x14000 exercise script, real t0/t1 and two buffer doublewords; overlapping script diagnostic and valid rebuild recovery. Current browser UI requirements are recorded in the authored task/observation, not implemented or claimed.

Secondary 6.7 uses the exact two visible files and separate exercise/reference C drafts approved on #83. The actual pinned compiler emits one unsigned branch in counted_total and two backward jump edges; tests identify real linked word, actual branch target/fall-through, repeated PC visits and return edge, without assuming a register assignment or one source line per instruction. Starter (4,3) yields s1=12 (4 taken condition branches plus one not taken) and <= edit yields 15. At bound (1000,1), correct/repaired result 1000 vs incorrect 1001, distinct captured branch counts follow actual linked paths; inclusive sum corrected 500500 vs faulty 499500. All actual caller entry/return and normal exit checked. Native GCC is independently rebuilt and checked for results/actual artifacts, not asserted to generate the same loop form or instruction counts.

No shared browser worker/project editor, generator activation, retirement, compatibility-only adapter, or hidden learner support. Novel multi-file UI, actual current-file export/import/offline and full integrated chapter acceptance remain gated.

## Shared Chapter V backend extension (post-merge #129)
Accepted Chapter V #89 remains the single project backend; this scoped VI
adapter extends `site/course/project-builder.js`, not a second worker/editor.
Call the existing `buildProject({ entry, files, buildOptions }, assets, factories)`
with complete named visible .s/.c files and exactly one named .ld included in
`files`. Typed options are `{march:"rv64gc",mabi:"lp64d",assemblerRelax:boolean,
linkerRelax:boolean,linkerScript:<exact .ld filename>}`; the two fixed
architecture names may be omitted and default to the named profile. The
assembler setting applies to GNU as (TinyCC keeps its actual fixed flags).
For current pinned script exercises, include the exact current user.ld
text as a visible file, not an injected replacement. The fixed V input
without buildOptions keeps its existing script and metadata/command contract.

`assembleProject(input, assets, factories)` returns a private in-session handle
over one snapshot and its captured actual objects; `inspectAssembledProject(handle)`
reads actual ELF64 ET_REL section/symbol/RELA metadata and SHA-256 from those
objects, before there is any executable or runtime PC. `linkProject(handle,
{linkerRelax:true|false})` relinks those identical captured objects with the
visible script. No global object reuse across project edits. Link results
include `project.artifact` with exact per-file/source and per-object hashes,
actual header/section/segment/symbol/relocation records and ELF hash;
full commands are already in `project.commands`. Existing worker
`built.project` transport can carry this metadata when explicit options
are supplied; no learner activity currently supplies them. Header integer
fields are exact decimal strings, not inferred addresses or permissions.
No file-aware C source mapping is claimed.

Targeted normal shared-backend qualification exercises actual 6.1/6.2
build-only metadata against earlier pinned-object outputs, 6.3 actual
HI/LO relocation and linked register reading/replay, 6.4 same captured
objects linked twice with observed 8-byte versus 4-byte call, true ra/PC
return and s1, 6.6 starter/edited layout script with actual PT_LOAD
metadata and before/after memory, and 6.7 mixed C/assembly. Existing V
normal builder checks are retained. The earlier independent VI native
and QEMU evidence remains distinct; no new native/toolchain qualification
claim is made here.

Remaining A integration: a single shared editor/file+options draft,
fingerprint and exact source archive including the .ld/options, explicit
normal build-only/relink worker action (opaque handle must remain in that
worker/generation), actual selected build/result observations/error and
stale lifecycle, local 6.1/6.2 artifact UX reference, then approved remaining
activities, genuine export/import/offline/cancel/viewports and canonical
route/objective ledger. No route activation, broader runtime support,
whole-chapter readiness or merge at this scoped backend checkpoint.

## Local shared artifact reference integration (6.1 / 6.2 only)

One common project editor now uses the shared backend and actual dedicated worker
session. Named .ld files are editable in the same file picker and plain-text
editor; GNU as and GNU ld relaxation choices are explicitly boolean, while
the qualified RV64GC/LP64D profile is fixed. Each activity stores its own
file drafts and option draft/restore history, and the current fingerprint
includes all named files and options. Explicit ZIP export contains the exact
file set plus project-options.json (schema/entry/typed options); the same
existing bounded ZIP reader validates the full set before any draft changes.
Fixed V projects retain their exact source-only archive shape. Named
file:line diagnostics focus the actual corresponding file; object offsets
are not presented as C/source-line mappings.

Actual secondary Assemble objects only and link/relink actions use the same
session and captured object handles, not a competing editor or VM. An
assembled-only stage shows real ET_REL sections, symbols, relocation records
and source/object digests, without a linked executable or CPU observation.
The link-only stage adds actual ELF header/sections/segments/symbols and
exact linked ELF download; no CPU observation. Run to result preserves
the approved primary adjacent action. A same-session relink may preserve
identical captured objects when only linker relaxation changes; any source
or assembler setting change discards the capture. Stale artifacts cannot be
represented as current. Actual local label addresses for writable NOBITS
sections are included for explicit projects, without inferring memory extent.

The historical two-route preview above was approved in 7359768322. The current integrated candidate defaults to all eight VI routes; no public activation until independent guarded merge.

## Integrated chapter candidate

Independent 6.1/6.2 bounded UX_REFERENCE_APPROVED (7359768322) authorizes the existing shared artifact pattern across VI. All eight ordered units now activate together in this PR candidate on #131 accepted main. The catalogue retains all seven retirements and all current legacy objectives; elf-entry and c-loops remain until separately accepted replacement/retirement disposition. Actual visible .ld files and typed build options are current source, not hidden wrappers. The 6.8 build-evidence ZIP includes actual source/options, object bytes, ELF, commands and actually loaded tool hashes; it is not the source import format. Current linked labels and actual run/step remain distinct from computed PC-relative readings. All new browser checks are included in the native full CI inventory. No publication or independent chapter acceptance is claimed until exact full CI, independent review and deployment smoke.
