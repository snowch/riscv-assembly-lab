# Course engineering roadmap

Parent [epic #39](https://github.com/snowch/riscv-assembly-lab/issues/39) and [audit #40](https://github.com/snowch/riscv-assembly-lab/issues/40). The course baseline is [4babf918345b53b868f7be7e392bf739ecd5d4de](https://github.com/snowch/riscv-assembly-lab/tree/4babf918345b53b868f7be7e392bf739ecd5d4de). Main advanced to 02cbc7a5380798c816b5fe8955882c0f17320b16 during the audit with only agent protocol documentation added. At that baseline, the [published course](https://snowch.github.io/riscv-assembly-lab/) and canonical generator started with focused addition; the complete xv6 lesson appeared late in progression. Optional Hello World already uses editable full source. The intended curriculum order and acceptance criteria come from the epic and architect decisions.

- [Lesson-by-lesson inventory and proposed dispositions](inventory.md)
- [ISA and architecture coverage](coverage.md)
- [Runtime support and evidence boundaries](runtime.md)

## Prerequisites

The current authoring contract assumes basic C programming and no assembly. The epic requires basic programming or an optional primer and assumes no architecture or OS expertise. The existing navigation is linear and offers an independent Playground; it does not enforce the conceptual graph. This graph transcribes engineering and teaching prerequisites implied by the epic. The architect approves module outcomes and exact entry/exit criteria before implementation.

| Part | Entry prerequisite | Evidence at exit from the binding plan |
| --- | --- | --- |
| I. Meet the machine | Basic programming or approved primer | Run and edit a complete program, inspect real state, build/debug an independent three-number sum and export it |
| II. Integer assembly | I; run and inspect code | Solve decimal digit count with boundary tests; interpret width and signedness |
| III. Instructions and processor | I–II; PC, operands, flow | Decode and trace a real loop, explain datapath and next PC |
| IV. Memory and data | I–III; hex, width, offsets | Independent array/string routines with guards and boundaries |
| V. Functions and ABI | I–IV; JAL/JALR, stack memory | Independent min/max/sum library with a separate caller |
| VI. Building executables | I.3 and V; instructions, symbols and ABI | Repair multi-object link and reproduce exported build with GNU tools |
| VII. Processor performance | III–IV; datapath, branch and array trace | Compare forwarding and cache configurations on the array-sum trace |
| VIII. Floating point | II, IV–V; representation and ABI; qualified execution path | Native calibration with rounding and exceptional test cases |
| IX. Extensions | III for compressed PC, II for bit operations, IV for vector arrays; qualified engines | Demonstrate mixed-width stepping and scoped extensions, including scalar/vector array correctness where approved |
| X. Concurrency | III–IV and VII; fetch, memory and model assumptions; qualified multi-hart engine | Repair shared counter and verify multi-hart behavior |
| XI. xv6 and privilege | I, IV, VI; OS, memory, ELF | Build independent output utility; explain trap and protection using actual evidence |
| XII. Bare metal | IV–VI and XI; ABI, ELF and privilege | Boot reproducible UART timer-interrupt counter |
| XIII. Physical hardware (optional) | II, IV–V and XII concepts; I.8 offers preview | Build and verify optional RV32 timer/LED/button work against board-specific requirements |
| XIV. Independent mastery | Prior core work; optional board path independent | Build/link/debug/test from blank source and explain execution, performance assumptions and porting |

## Review gates and proposed work breakdown

| Work package | Engineering dependency and boundary |
| --- | --- |
| [#40 Baseline and roadmap](https://github.com/snowch/riscv-assembly-lab/issues/40) | Documentation. Architect reviews inventory mappings before they become curriculum work. |
| [#41 Opening 1.1](https://github.com/snowch/riscv-assembly-lab/issues/41) | Approved specification; start after #40 merges. Reuse full-source workbench and existing Hello World assets. |
| [#62 Chapter I](https://github.com/snowch/riscv-assembly-lab/issues/62) | Owner-approved one chapter integration PR #63, foundations #41/#47/#51 already merged; implement #48, #49, #43, #52, #53 and #54 in order with UNIT_READY checkpoints. #55 integrated acceptance before merge and smoke verification afterward. Canonical chapter catalogue/navigation, full editable source and integrated CI. |
| [#64 optional Pico 2 LED](https://github.com/snowch/riscv-assembly-lab/issues/64) | Architect-approved split from #54; separate build and physical evidence for the exact non-W C adapter. Not a Chapter I merge blocker; no firmware download until qualification. |
| [#43 ADD](https://github.com/snowch/riscv-assembly-lab/issues/43) | 1.5 depends on approved ordered opening predecessors and exact ADD spec. Post the exact ADD reference checkpoint before propagating its UX; continue independent work while awaiting architect feedback. |
| [#44 LD/ST](https://github.com/snowch/riscv-assembly-lab/issues/44), [#42 branch/loop](https://github.com/snowch/riscv-assembly-lab/issues/42), [#45 call/stack](https://github.com/snowch/riscv-assembly-lab/issues/45) | Spec requests can proceed separately. Implementation waits for any shared contracts and relevant predecessors to merge unless architect explicitly approves isolation. |
| Core II–VI and reference pattern rollout | Split by unit or one coherent fixture/interaction; scale only after all four reference experiences receive architect approval. Reuse actual tests for compatible examples; no unapproved mapping. |
| Runtime qualification | Separate focused evidence issues for C instruction length, native F/D and guest context, atomics/multi-hart, privilege and selected Zbb/RVV. Design approval and targeted independent checks precede runtime-dependent lesson claims. |
| Processor performance and advanced labs VII–X | Separate pipeline/branch/cache models from any execution adapters. Require qualified engine evidence for native extension/concurrency work. |
| XI–XIII | Split guest and bare-metal work by privilege, MMIO, timer/trap and build targets. Optional Pico 2 artifacts and physical verification have separate evidence. |
| XIV, migration and final audit | Preserve stable lesson routes where feasible, existing downloads, offline release coherence and saved projects. Independent architect audit of lessons, checkpoints and exact merged evidence closes the epic. |

## Reuse and technical constraints

Chapter I navigation is generated from [course-navigation](../../tools/course-navigation.js): eight ordered opening lessons under Chapter 1 — Meet the machine and 60 preserved earlier lessons, with stable lesson URLs and module anchors. Its catalogue is checked against the offline release manifest.

Canonical data are loaded by [course-data](../../tools/course-data.js) and rendered by [build-course](../../tools/build-course.js). Use the checked-in generated site and [release build](../../tools/build-site.mjs) together when validating routes and offline assets. Preserve content copyright and [runtime provenance](../../site/NOTICE.md).

Reuse the [workbench controller](../../site/course/workbench-controller.js), [editor](../../site/course/editor.js), [debugger](../../site/course/debugger.js), [unified layout](../../site/course/unified-layout.js) and [Playground projects](../../site/playground/projects.js). Keep execution and visualization data tied to the actual built source and observed PC. Existing pauses carry registers/bytes and object/disassembly context; model stages need a separate representation. Back/reset semantics require qualified snapshots or deterministic replay. Teach the actual paused observation point. New executable lessons use complete editable source expanded by default, without hidden setup or reporter; same-source folding is optional. Preserve legacy reporter-backed projects and unrelated lessons until migrated, and preserve storage, undo, downloads, cancellation and offline worker release versions.

The legacy focused-addition branch is the historical merged [PR #2](https://github.com/snowch/riscv-assembly-lab/pull/2). Current canonical addition and its shared runtime on main are the starting point. The [architect's SVG design reference](https://github.com/snowch/riscv-assembly-lab/blob/808971d433782523b93fb0bbd26769dc1d2c8ea1/docs/review-assets/riscv-curriculum-ux.svg) is the reference for later implementation review. Current main has no open implementation PR for any of the four reference tasks as of this audit.

## Baseline verification

Local Node 24.22.3: npm ci, build:editor, check:assets (32 pinned assets), build:course (60 lessons in 16 modules), generated diff check, and npm test (53 tests and the native background-protocol check) passed. [Exact baseline CI run](https://github.com/snowch/riscv-assembly-lab/actions/runs/45941396500) also passed independent QEMU reference/counter/corpus checks, Playwright and Pages deploy; the CI browser-previews artifact provides baseline renders. QEMU user mode was not installed locally. Local tests reproduce actual edited assembly execution, whole-program execution without instrumentation, debugger sampling, C compilation and guest guard-page faults. No new learner-facing changes were made in the audit.

Baseline boundaries include late complete source, no verified native FP guest context, no multi-hart evidence, no cycle timing, no interactive stdin and no attached board execution. Tablet/360 px diagram geometry and detailed accessibility are future reference acceptance checks. The current automated browser viewport presets are 390 and 1440 px; do not assume they cover the complete epic acceptance matrix.

## Chapter II implementation checkpoint

- Chapter I merged/deployed at 2a0418f54b8ddcdd1e9117372f79ce0e03be7f9a; #55 independent published acceptance is recorded.
- [#57](https://github.com/snowch/riscv-assembly-lab/issues/57) authorizes 2.1–2.2 as isolated ordered prerequisites. Canonical routes `read-bits`, `one-pattern-two-readings`; legacy hexadecimal, signed-readings and twos-complement remain available, with their distinct saved draft keys.
- [#66](https://github.com/snowch/riscv-assembly-lab/issues/66) supplies 2.3–2.4 and coordinates Chapter II on the same draft PR. Later units require the exact architect specifications. #42 branch/loop, #44 memory and #45 function reference gates remain binding.
- Real checkpoint observation at inspect_result, manual explicit source-case inputs and independent actual regression runs avoid hidden reporter or harness. Optional same-source folding reuses the Chapter I implementation. Scratch state is mathematical only. Neither the example, comparison nor exercise changes another draft.

- Units 2.3–2.4 add `add-subtract` and `carry-overflow`, actual linked arithmetic-step observations, explicit immediate range diagnostics, separate unsigned carry and signed overflow indicators, and independent source-case/exercise drafts. Older arithmetic routes remain usable. Chapter II units 2.5–2.8 now have architect specifications on #66 and follow the 2.3–2.4 checkpoint; reference UX gates still apply.

- At the architect’s 2.3–2.4 intermediate UX checkpoint, shortened initial action before the shared toolbar, moved instruction teaching alongside observed steps, omitted redundant complete-program setup labels, and prioritized actual key registers at the named result boundary with expandable full observations. No broad rollout: Chapter II retains the #42 branch/loop and #44/#45 reference gates, while #55 published Chapter I evidence is independently accepted.

- #66 units 2.5–2.8 use compact actual-state teaching and independent complete source: W/ADDIW, register and immediate masks, SLL/SRL/SRA including immediate forms and RV64 count boundaries, and SLT/SLTU/SLTI/SLTIU. Exact actual before/after readings drive grouped word, low-byte mask and high/low shift views; no cycle claim or separate interactive substitute. Actual cases include sign extension, upper bits, signed immediates, zero/effective-zero shifts, wrong exercise repairs and genuine assembler errors. Next reference boundary 2.9/2.11 (#42) remains independently gated; no broad propagation.

- #42 reference 2.9: exact complete signed-minimum source, branch opcode/registers and target decoded from real linked B-type bytes, actual next PC captured only after one observed machine step, target and fall-through marked non-colour with responsive custom SVG. Named done result, separate BGE repair and comparison drafts, both paths, equality, signed/unsigned companion comparisons and stale fallback. This is a reference checkpoint only; independent UX approval is required before reuse in loop 2.11 or broad course rollout.
- Intermediate #66 review: live compact mobile step summary under the existing toolbar (actual current operands and captured last destination before/after, concise derived-bit interpretation/link), scoped to arithmetic and branch reference. Detailed observations and full expanded source remain; actual result handling unchanged. In-flight chapter single-step keeps keyboard focus with an explicit command guard. Dual-result browser checks for 2.7/2.8 and explicit manual exercise verification wording. Integrated independently merged #68 release-bound boot checkpoint; retest restored/cold fallback, cancellation, offline and chapter actual execution.

- #42 reference review: live branch summary includes actual current PC, decoded condition, interpreted captured operands, both candidates and observed next PC/path. Guidance uses actual resolved configured breakpoints rather than assuming a named done label survives edits; regression includes renamed label and coincident candidate addresses. Desktop operand rows tightened. The architect accepted 2.9 at b92619b2b384cfd8e9b075bed739ed2b8ca79650, explicitly permitting bounded reuse for 2.11 only after 2.10; loop reference remains independently gated.

- #66 unit 2.10: complete JAL/JALR worked and separate independent link-repair programs; compact table of actual captured current/next PCs and link before/after, decoded J/I-format calculation, x0 discard, and actual bit-zero experiment. Real odd-address failure exposed the JALR emulator defect; corrected targeted ISA semantics, locked source and pinned release checkpoint manifest, with native, actual xv6 and independent QEMU regressions. See [runtime correction](../runtime-jalr-correction.md). Intermediate review required; 2.11 loop next.

- #42 unit 2.11 adds the complete 1-through-N loop and BGE repair on the Chapter II branch. The two-path reference uses linked loop and done breakpoints, worker pause identities and actual step traces. The visit browser displays the captured counter, accumulator and branch evidence while the live PC remains tied to the current debugger pause. Test the specified inputs from zero through 100, a self-targeting branch, source edits, cancellation and an offline release. Request independent loop reference acceptance before propagation.

- #66 unit 2.10 review refinements explain the untouched starter’s observed pre-JAL t0 alongside its first link reading and describe JALR’s sign-extended immediate. The compact current state stays near the source and the jump history spans the available workbench width, with whole hexadecimal values. Independent review of the refinements is pending.

- #66 unit 2.12 qualifies the five specified multiply instructions in the bundled xv6 runtime and QEMU. The complete examples group captured register halves in a mathematical high:low view and use the existing arithmetic workbench. The separate repair exercises distinguish the unsigned high-half mistake from the word-width mistake. Division qualification and the digit-count unit follow after applicable review findings.

- #66 unit 2.13 adds complete divide/remainder programs with eight qualified instructions, actual signed/unsigned and word pairs, mathematical relation checks and a distinct signed-pair repair exercise. Qualification includes zero divisors and 32-bit and 64-bit signed overflow. The branch remains in draft for unit 2.14 and integrated independent acceptance.

- #66 unit 2.14 completes the specified fourteen-unit Chapter II sequence. The independent scaffold, optional blank draft, separate reference and zero-boundary repair share the existing source editor, exact linked breakpoints and manual register checks. The runtime evidence exercises all twelve inputs, alternative loop, actual faulty variants and branch visits. The saved-release journey includes the repair, exact source export and next preserved route. Integrated exact-head CI and independent chapter acceptance remain required.

## Chapter III implementation checkpoint

- Chapter II independently approved, merged and published at `317e19c4aa28665cf61a76b7f4811e61f6e7ce23`; [#66 published acceptance](https://github.com/snowch/riscv-assembly-lab/issues/66#issuecomment-7280242515) closes its gate. [#70](https://github.com/snowch/riscv-assembly-lab/issues/70) specifies units 3.1–3.9 in that order on one chapter branch; #44/#45 remain binding.
- 3.1 `read-add-bits`: complete editable ADD program and separate independent target-word exercise. Decoder takes actual GNU linked bytes at the current PC, checks single mapped instruction and R-format ADD opcode/function fields, exposes all 32 bits, address-ordered bytes, register index/alias mapping, actual before/after register readings and current next PC. Unsupported instruction or ambiguous mapping uses actual generic state, not an invented decode. Source edit, stop, finish and new build clear observations. Qualification uses independently encoded expected words, genuine xv6 step and completion, wrong/correct fresh cases, QEMU Linux assertion epilogue, accessible field selection and packaged offline runtime. Field-selection pattern independently accepted; current-PC summary and restart wording refined.
- 3.2 `read-immediate-offsets`: complete I/S encoding source and separate independent repair draft. ADDI/LD/SD only; signed 12-bit reconstruction and linked S fragments, decoded address from observed base, actual readbacks and unchanged SD source. No memory datapath or width/alignment instruction beyond this bounded preview. No broad pattern rollout.
- 3.3 `read-pc-relative-offsets`: complete forward-tested count, separate backward-BNE comparison and independent repair drafts; read linked B/J bit fragments, signed displacement including implicit zero, calculated PC-relative target/link, actual next PC/link and final guards.
- 3.4 `read-upper-immediates`: linked LUI/AUIPC word, upper immediate/sign bit and marked appended zeros, calculated direct or current-PC-relative destination compared with actual before/after registers and PC. Separate complete repair draft. Units 3.5–3.9 were authored independently; all five are now canonical draft routes (see newer checkpoint below).
- 3.5 runtime qualification and authored content (`pseudo-instructions-and-linking`): opt-in capture of the real same-build relocatable object, ELF64 section/symbol/RELA parsing and bounded GNU object-to-linked instruction correspondence; exact LI/LA/CALL fixtures and actual xv6 steps. See [runtime qualification](runtime.md#chapter-iii-pseudo-instruction-and-object-qualification). The #79 owner decision permits independent authored content and runtime work now; shared UI integration remains gated by the relevant reference decision.
- 3.6 runtime qualification exercises linked ADD, BEQ/BNE, both branch paths, all specified fresh inputs and optional wrap, with genuine xv6 steps and independent QEMU fixture execution. Authored content `fetch-to-next-pc` staged; model and route integration remain pending. See [runtime qualification](runtime.md#chapter-iii-instruction-fetch-and-next-pc).
- 3.7 runtime qualification covers actual linked ADD, LD and BEQ/BNE steps, source preservation, actual data samples at positive and negative load offsets, and the specified fresh/wrong cases. Authored content `single-cycle-datapath` staged; model activation and integrated UX work pending. The #44/#45 reference gates remain local to novel patterns. See [runtime qualification](runtime.md#chapter-iii-37-datapath-instruction-qualification).
- 3.8 technical qualification supplies the pure conceptual model schedules (4/5/3 periods), unknown-load handling, timing arithmetic and fresh architectural fixtures reusing 3.7. Authored content `multi-cycle-execution` staged with separate complete sources; timeline/model controls and actual viewport review remain pending. See [runtime qualification](runtime.md#chapter-iii-38-multi-cycle-schedule-qualification).
- 3.9 technical qualification covers actual linked ADD/SUB, R/I/B/J decode, chronological single-step loops with repeated PCs, seven fresh repair/fault cases and independent ISA execution. Authored content `independent-loop-decode` staged, including faulty, repaired reference and blank practice. Prediction/trace UI and complete integrated UX remain pending for 3.5–3.9. See [content integration handoff](chapter3-content-integration.md). See [runtime qualification](runtime.md#chapter-iii-39-independent-loop-qualification).

## Current delivery checkpoint — 1 December 2026

The #79 clean-break plan supersedes historical compatibility and sequential requirements above. Keep one canonical course. The #78 bounded reference composition was accepted for I/II reuse, but the integrated Chapter I exact-head independent review and CI remain mandatory. Chapter I 1.2–1.7 now reuse the common shell, including genuine stepping/checkpoint, live current result, optional same-source folding and current project parity; 1.8 remains a real source transfer rather than another runner. See the route ledger and #78 exact-head handoffs, then complete Chapter II and apply the accepted shell in III. No route is marked independently accepted solely by a local matrix.

B has authored the Chapter III and IV batches (draft #71/#86) independently, and is preparing V under #81/#45. C has scoped FP qualification/repair (#82/#85) and a technical fix for Chapter IV's misaligned-load defect (#87/#88); the combined pinned runtime must be rebuilt and independently requalified before activation, not swapped in by an unreviewed artifact. Local novel memory and call/stack reference gates, full integrated tests/CI, independent exact-head review and published smoke remain binding. Retire legacy routes only as objectives and required exercises are covered or explicitly approved for retirement.

The Chapter III draft #71 now stacks the approved reference shell integration on #94 and uses the shared adjacent action/live result for the four existing field-selection routes (3.1–3.4). The remaining five staged authored units are not active routes; local novel model/observer decisions and integrated review remain mandatory. The generated course has 86 routes at this intermediate head; earlier legacy objective retirement still follows the #79 ledger rather than compatibility retention.

The 3.5 local reference draft activates only the specified pseudo-instruction/object-linking route (87 catalogue routes), using actual same-build decoded records and the common adjacent workbench. Novel local independent review plus exact integrated acceptance remain pending. 3.6–3.9 authored technical content stays staged and no model/trace controls are propagated.

3.5 local object/linked reference was independently accepted at #71 87e308c. 3.6 now activates the canonical fetch-to-next-PC route as a local candidate, using actual linked instruction and paused register state plus separate conceptual stage predictions. The shared shell is unchanged; independent local model gate and complete chapter integrated evidence remain before 3.7–3.9 propagation/merge.


### Chapter III 3.8–3.9 local checkpoint

The architect accepted the 3.7 local datapath at #71 comment 7328314141 and permitted specified 3.8–3.9 work. The chapter draft now activates all nine canonical units (91 generated course routes). 3.8 models non-overlapped periods and conceptual latches without advancing the real machine; actual Step evidence is separate. 3.9 provides an independent prediction/reveal activity and bounded chronological actual paused trace, recording Continue gaps as unobserved. Both are local candidates, pending independent exact-head review; no newer #94 integration, publish or merge is claimed.


### Chapter III accepted-main integration

The independent architect merged #94 at `607573215f69269adaf38b9ed37ee0d4fe2a34f2` ([handoff](https://github.com/snowch/riscv-assembly-lab/issues/39#issuecomment-7329890705)). Draft #71 integrates that exact main: the newly accepted Chapter II arithmetic observation and tests coexist with the nine canonical Chapter III routes. Generation remains one catalogue. Published Chapter II smoke is a separate A activity; no Chapter III merge, independent local 3.8/3.9 approval or final acceptance is claimed here. The full integrated current-head evidence and exact hosted CI are independently reviewed before merge.


The bounded initial 3.9 composition correction at 3008ba6 was independently accepted. Draft #71 now integrates accepted #124 main f58a0cec preserving the current release-integrity publisher and fourteen Chapter II published-smoke ledger entries. This is an integration checkpoint only; broader 3.8–3.9 and full chapter exact-head review remain. Separate A publication smoke remains independently scoped.

### Current Chapter IV objective-completion gate

Architect [7335274265](https://github.com/snowch/riscv-assembly-lab/issues/73#issuecomment-7335274265)
clears the selected-runtime positive alignment data for local integration,
not the inaccessible-address activity or final activation. The same
decision resolves the identified IV objective mapping holds through one
4.5 secondary widened-unsigned/indexed complete program, a separate
2.11 early-zero secondary repair, UTF-8 byte-count evidence, and retained
source-based positive regressions. All are coordinated in the existing
review branch; no legacy route can retire before accepted replacements
and publication. The canonical default catalogue is unchanged during
local review. Independent integrated review, full CI and published
checks remain mandatory.

### Completion-first Chapter IV canonical candidate (2 December)

Architect [7339860063](https://github.com/snowch/riscv-assembly-lab/issues/73#issuecomment-7339860063)
authorizes the coordinated 4.1–4.9/2.11 canonical activation and mapped
route removals, superseding the local-only IV hold above. All ten named
legacy route dispositions are in the route ledger, with technical corpus
retained. **Required #104/11.7 actual inaccessible-page investigation** is
relocated from 4.4, not accepted or retired; 4.4 teaches the specified
alignment/bounds/accessibility distinction and existing genuine normal-data
alignment and guarded repair. No new fault-result activity or fabricated
diagnostic is introduced in IV. Final predecessor III integration, exact
independent review/CI, guarded merge and published replacement evidence
remain required. Candidate activation is not publication or final retirement
acceptance.

### Completion-first Chapter V canonical candidate (2 December)

#86 independently merged at main `8e2877d5`; its publication remains pending.
Architect [7349042011](https://github.com/snowch/riscv-assembly-lab/pull/89#issuecomment-7349042011)
permits coordinated current-base V integration. Reuse the independently approved
5.6 project reference, and the accepted bounded 5.7 repair composition from
[7349082464](https://github.com/snowch/riscv-assembly-lab/pull/89#issuecomment-7349082464).
All eight V units activate together in the candidate; the explicit #81 objective
map replaces nine old active learner routes, with technical fixtures retained.
The required debug-return-address objective and C-loop/saturation routes remain
active until their separately required XIV and VI outcomes are accepted.
Current standalone Playground C function functionality retains an explicit
independent example, without a link or alias to the retired lesson.
Exact candidate tests, independent integrated acceptance, guarded merge and actual
published smoke remain mandatory; no final acceptance is claimed here.

### Chapter VI integration (#93)

6.1/6.2 reference accepted in 7359768322; integrate all eight VI units in one candidate on accepted #131 main. Shared artifact shell keeps exact current source/options and real build/run observations. Legacy elf-entry and c-loops remain pending independent objective disposition, not compatibility redirects. Exact integrated CI, independent review, guarded merge and published smoke remain mandatory.

## Chapter VII integrated delivery checkpoint

[#91](https://github.com/snowch/riscv-assembly-lab/issues/91) is implemented as one eleven-unit candidate on existing [#95](https://github.com/snowch/riscv-assembly-lab/pull/95), on an explicit compatible stack with #132's cleanup and accepted VI. [Integrated ledger](chapter7-content-integration.md) records actual current-source trace identity and conceptual model boundaries, no new legacy route retirement. Seven complete executable programs use the existing workbench; four model-only units do not start a CPU. The approved local 7.2/7.7 reference is reused. Current exact-head integrated full CI, independent acceptance and published verification remain required. #116 runtime restack uses the same single shared integration lane, not a duplicate runtime/editor.

## Chapter VIII integrated delivery checkpoint

[#97](https://github.com/snowch/riscv-assembly-lab/issues/97) is now a single
six-route canonical candidate on existing [#100](https://github.com/snowch/riscv-assembly-lab/pull/100).
The independent 8.3/8.4 reference and exact 8.5 process-context specification
are retained. [Context and integration evidence](chapter8-process-context.md)
covers actual same-source cold/restored guest, browser worker, independent
compatible native system QEMU and current-source context action/feedback.
The superseded integer-only FP route's representation and extraction
objectives map to 8.1/8.3/2.7/4.3, with original source/cases retained; no
alias or compatibility route. The selected runtime qualification remains
scoped. Full exact-head hosted CI, independent integrated acceptance,
guarded merge and published replacement checks remain mandatory.

### Chapter IX integrated candidate

The architect unblocked #101 after Chapter VIII merged at
`0bffcc06798fa79e296488bd9f747b8b03ac0241` (comment 7377255494).
All six specified IX units join the canonical navigation in this review
candidate. 9.1 uses the selected production browser/xv6 compressed C
execution path. 9.2–9.6 are explicitly external-only Linux RV64 activities
with complete editable source, actual qualified GNU/QEMU/GDB observations
and local download/restore/import/offline; V is bounded to the documented
profiles, not browser or OS-vector-context support. The exact 9.5 safe
zero-stride and store-preservation disposition is #99 comment 7374315668.
Prior #82/#105 technical archives are retained with their original provenance;
they are not current runtime gates. No additional legacy route is retired
in this batch: no approved IX mapping calls for removing an active route,
and all 60 original technical source/challenge fixtures remain retained.
Independent exact-head integrated acceptance, full CI, protected merge and
published smoke are required before describing IX as delivered.

### Chapter X integrated candidate

[#103](https://github.com/snowch/riscv-assembly-lab/issues/103) / existing
[#106](https://github.com/snowch/riscv-assembly-lab/pull/106) now integrates
all eight canonical units on independently accepted IX. Existing shared
project editor, selected ordinary actual hart observations and explicit
conceptual order models remain one course. The architect's 10.7
[replacement disposition](https://github.com/snowch/riscv-assembly-lab/issues/103#issuecomment-7388733557)
is static instruction fetch and FENCE.I between two prelinked functions,
not the former instruction-modification experiment. The coverage ledger
and historical provenance distinguish retained scope and changed learner
demonstration. No additional legacy route retirement. Exact full CI and
independent acceptance, protected merge, published smoke and closure
remain mandatory; see [integration](chapter10-final-integration.md).

### Chapter XII integrated candidate

[#108](https://github.com/snowch/riscv-assembly-lab/issues/108) / existing
[#111](https://github.com/snowch/riscv-assembly-lab/pull/111) on accepted XI
combines all seven canonical bare-metal activities after scoped 12.1 and
12.6 UX reference dispositions. The common selected typed one-hart
visible project, actual current linked observations and ordinary bounded
supported input profiles remain the sole browser route. No unrestricted
bare-metal or physical-time claim, and external QEMU records stay distinct
from direct browser ELF entry. The current 12.7 count task is ordinary
fresh prediction with separate conceptual omitted increment explanation,
not a deliberate non-progress run. See [final integrated ledger](chapter12-final-integration.md).
No additional legacy retirement, public activation, or merge before full
exact current CI/independent integrated acceptance/publication checks.

### Chapter XIII integrated optional candidate

[#110](https://github.com/snowch/riscv-assembly-lab/issues/110) / existing
[#114](https://github.com/snowch/riscv-assembly-lab/pull/114) is integrated
on accepted XII main 739b67d866e2ab32ce0f36c3e4f51cb6276d0ec7. All nine
optional host-only activities use the approved complete current project
source/editor/archive profile, pinned host instructions, separate ordinary
13.2 decimal variants and CPU-only checker, not a browser firmware Run.
No physical board claim; historical artifacts and expected observations
remain distinct. Optional progress separate. Prior 131 routes preserved;
legacy trip material retained pending independent disposition. See
[final integration ledger](chapter13-final-integration.md). Exact full CI,
independent UX/workflow/technical review, guarded merge and published
smoke remain required; XIV and #129 separate.

The 7402690662 instructional correction makes unit-specific host tasks visible before the editor, distinguishes unmodified example serial from edited current files, and makes /pico2/ the canonical optional setup with the original trip material archived. Ordinary 13.5 positive scope accepted; equivalent return-address repair remains required in 14.3. No broader legacy retirement or new board claim.

### Chapter XIV integrated final candidate

[#109](https://github.com/snowch/riscv-assembly-lab/issues/109) /
[#115](https://github.com/snowch/riscv-assembly-lab/pull/115) now integrates
all six required canonical mastery assessments on accepted Chapter XIII
main 7e31b131. Existing 140 routes remain; candidate total is 146.
Use the one approved shared project shell, genuine blank/own/explicit
separate reference, current source/artifact/archive and actual ordinary
results. The independently approved bounded 14.3 repair and 14.6 exact
typed-port scope decisions and reduced hands-on limitations are explicit
in [the final integration ledger](chapter14-final-integration.md).
Current full exact-head CI and independent integrated review, protected
merge, publication identity and live smoke precede closure of the epic
and outstanding course-wide acceptance issues. No self-merge.
