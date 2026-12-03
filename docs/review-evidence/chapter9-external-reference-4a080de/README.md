# Chapter IX external-only workflow and bounded 9.3 novel reference

Product `4a080de48096c060244949af34982e81cb88f65d`, on the existing
#101 branch and the retained 9.1 refinement evidence. The independently
accepted core 9.1 reference remains opt-in and unchanged in behavior.
All existing authored Linux and xv6 sources are retained. This is a
local scoped external-target/novel 9.3 review candidate, NOT a capability
approval, canonical activation, CHAPTER_READY, general vector register
or OS context claim.

## Actual external toolchain and ordinary source observations

Native GNU assembler/linker/readelf/objdump 2.44, QEMU Linux-user 10.0.13,
GNU GDB 17.2 (RV64 capable). The verified procedure builds the exact
complete visible Linux source (no hidden program/reporter), using explicit
`-march=rv64gc_zbb` or `-march=rv64gcv`, LP64D, `-mno-relax` and
`--no-relax`. The scalar comparator uses RV64GC. Native readelf identifies
ELF64 RISC-V, LP64D and actual Zbb1.0/V1.0 attributes. The external procedure
uses a private local Unix-domain QEMU debugger socket; GDB reads actual
registers and named data from the normal source breakpoint or iteration
line, then Continue reaches a normal Linux exit. No browser execution.

[Actual native tool/ELF/disassembly/GDB log](native-positive.log) (trailing whitespace only normalized; original SHA-256 `f0a2e31af82b2052a3cfbfe3cbfe694998942ffa435a9f0760022cb0585e8209`):
12 verified ordinary observations, 10 original-source/target combinations
plus two explicit e64,m1 configuration calibrations. The local source
fixture identities and actual observed counterpart are bound by
`tests/chapter9-external-observations.test.js` (1/1), independently of
the optional native tool executable. Reproduction tool (not a duplicate
runtime or default browser test):
`tools/check-chapter9-external-positive.py` with native GNU prefix,
QEMU and RV64-capable GDB as documented there. Actual tool versions are
in the log; command names on the learner page are conventional installed
tool names. The tested GDB executable supports `riscv:rv64`. No claim of
binary identity across host debug paths.

| Unit | Actual bounded result |
| --- | --- |
| 9.2 | Raw t0 8000000000000001, rotate 1, CPOP 2 / CLZ 0 / CTZ 0 / ROR c000000000000000; actual scalar baseline CPOP 2, CTZ 0 |
| 9.3 | VLEN128: vlenb16, returned/CSR vl4, vtype0xd0; VLEN256: vlenb32, actual vl8 and vtype0xd0; separate one-source-edit e64,m1 configuration records vl2/4, vtype0xd8, scoped ELEN64 legal setting only |
| 9.4 | Actual vl4, source arrays unchanged, actual output 11, 18, −27, −2147483648 (raw 80000000), guard unchanged in both profiles |
| 9.5 | Actual per-iteration vl/offset/remaining 4/0/11, 4/16/7, 3/32/3 for VLEN128; 8/0/11, 3/32/3 for VLEN256. Actual final data 7,0,2,9,5,2,7,0,8,9,0, remaining0/offset44 and guard unchanged |
| 9.6 | Repaired complete original reference, both actual named 11-word outputs all 12, a3=0 and distinct guards unchanged, both profiles |

Earlier 63 independent Linux QEMU numerical cases remain retained,
including fresh inputs and appropriate bounds; no need to repeat them
to generate more historical evidence. Exact actual direct-vector/tail
sentinel preservation and OS context are not established. The pointer-scale
repair variant is explicitly held (not executable/downloadable in this
preview) pending an approved safe exercise; ordinary valid buffer/length
cases retain their intended content. No fault or invalid-memory experiment
is requested, and no prior failed configuration was replayed. The reviewed
complete no-startup source needs the exact qualified no-relax tool flags.

## Browser preview and source edits

Local opt-in `node tools/build-course.js --review-chapter-nine-external`
then `node tools/build-site.mjs`. Actual source-only browser UI shares the
existing CodeMirror source editor and draft identity without an execution
controller/worker or fake Run. Full Linux source, draft/import/restore,
current source download, explicit verified external commands. Actual
recorded prior observations are labelled not live and distinct from the
learner's current edited source. The **only** novel vector visualization
is 9.3's explicitly conceptual grouped-element-slot specification range;
9.4–9.6 use ordinary external source/task/recorded data without a new
vector-lane pattern. 9.6 deliberate reference remains gated by a source
attempt; source edit is explicitly not proof of correctness.

[Exact product packaged browser log](ix-external-final-browser.log):
10/10 pass + 6 intentional duplicate skips; 9.3 true 360/768/1024/1440
light/dark, ordinary source edit, exact current download/import, separate
draft restore/undo/reload and actual retained offline page editing without
browser execution. No unexpected page errors or worker execution.
Actual initial editor-to-download gap 8.64 px, no page horizontal
overflow, primary action fully visible all four widths; true360
download bottom 760.25/800. Model controls/range/slot measurements are
visible in all requested viewports, with screenshot of actual recorded
and conceptual distinctions. Twenty-four actual viewport screenshots,
release manifest and checksum list are in this directory.

Ordinary generation restores exactly 99 accepted lessons/18 modules,
canonical generated route/catalogue diff empty, all IX preview routes
absent. The preview has 105 lessons/19 modules. No default activation,
new competing runtime, shared-controller edit or CI waiver.

## Remaining acceptance gates

Independent scoped 9.3 novel UX and external workflow/target review
required before any wider vector UI propagation. Existing 9.1 final
refinements are retained separately with actual Step/source repair/import/
offline/viewport evidence from the approved core. Required cumulative C
qualification, wider integrated IX UX and current exact full CI,
review and protected merge/publication remain. The 9.5 held direct tail
and safe repair variant require independent disposition; unqualified
browser vector/Zbb, OS vector context or physical timing/functional trace
counts are not inferred. No self-merge/closure or final chapter ready
claim.
