# Opening lessons 1.1–1.3: shared quality-guide review

Scope: preview candidate based on `c5810312459ab4ae3328661f33d0a9eae98db731`.
Standard: [shared course and lab quality guide](https://github.com/snowch/course-and-lab-shared/blob/b2fc71ecf83a745704d5f5e511b8ea5a06ff9c4b/docs/course-design-guide.md).
Earlier [opening audit](learning-design-review-2026-12-04.md) and
[two-target review](two-target-learning-design-review-2026-12-05.md) remain historical evidence.
Prerequisites: basic C, arithmetic and small binary values, not prior assembly,
hexadecimal, register conventions, program linking or xv6. No board is required.

## Findings and preservation map

| Scope and outcome | Original finding / consequence | Disposition and retained capability |
| --- | --- | --- |
| 1.1: edit a message, predict, run, explain the changed output | `Focus on .ascii` assumed the learner knew which part to edit and what the escape meant. The later three-part reading, six-item glossary, five-stage diagram and checklist re-explained the same path. | **Simplify/combine.** Define assembly, the quoted editable part and newline before Run. Keep the complete program, two guided messages, real output, current completion milestone and edit/re-run cue. The takeaway explains the causal relationship rather than requiring another repeat. |
| 1.1: same source, different executable targets | The diagram interleaved browser and Pico paths in each sequential box, requiring matching corresponding labels. On a 390 px viewport it occupied substantial vertical space. | **Combine.** Two-row, labelled comparison table of build file and destination, with actual target distinction and board support explanation. Preserve actual output and UF2 actions, optional hardware guide and inspectable adapter. No invented board observation. |
| 1.1: compiler/runner details | ELF, object/linker, GNU tools and loader came before the compilation learning objective. | **Relocate.** 1.3 introduces translation and retains actual object size, executable and entry evidence in its browser build disclosure. Existing optional browser limits/debug/export guidance remains accessible in 1.1. |
| 1.2: trace register reads/writes and next instruction | First action requested three steps before explaining destination-first operand order, the meaning of ADDI or x0. The same first-run directions repeated below the editor. | **Simplify/reorder.** Decode the two actual source forms before stepping: zero + 3 and t0 + t1, destination first, old destination not an input. Define PC and source highlight. Keep before/after real observed values, the worked 3+4 case and the changed 3+9 and fresh 6+2 tasks. The latter is prediction-first, without a supplied answer. |
| 1.2: register width, alias numbers, ALU | Not needed to predict the first register change. An isolated ALU label in the result panel implied an unsupported live component reading. | **Make optional.** Register names/widths and machine parts detail retains x0–x31, alias mapping, RV32/RV64 distinction, ALU and memory definitions. The actual processor/memory panel still reports real pause values and addresses. The exit structure is taught in 1.4. |
| 1.3: one source line may produce multiple real instructions | “Compare the linked bytes” assumed learners could decode hexadecimal; instructions did not name which rows/count mattered. Full build artifact diagram and repeated first-run text interrupted the experiment. | **Simplify/reorder.** Define assembler and li, count actual instruction rows, predict whether next step changes the source highlight; observe t0, copy/add and t2. Keep 4097 → 31 → 2048 cases, full linked instruction bytes, actual object/ELF/entry and downloads. The detailed build diagram is available in an explicitly named disclosure after the exercise, not required to count rows. |
| 1.3: live result and readable instruction rows | Summary repeated raw linked bytes already present in the detailed instruction list; at 390 px a long address wrapped its last digit to the next line. | **Simplify.** The live summary names the source line and actual step result; bytes remain in the actual listing. Narrow layout shows the mnemonic first with an unbroken address and separately readable bytes. |
| All three: attention, recovery and board actions | Pico actions appeared between the browser result and next required learning task. Draft/restore commentary duplicated the editor's recovery mechanism. | **Relocate/keep.** The single existing board build/download and its precise result contract now follow practical work, before resources and lesson navigation. Keep one current editor, real browser execution, real firmware build, stale invalidation, diagnostics, download, restore and undo/redo. No second editor or hidden substitution. Quiet existing recovery controls are retained, not duplicated. |

The complete authored assembly sources are unchanged. Lesson 1.3's optional
diagram uses real build artifact values as before. None of the optional
details are required to complete browser practice. The output-only Hello
guided next-edit prompt is shown for the starter output, not for arbitrary
successful custom messages. The final takeaway follows the practical check
in 1.2 and 1.3.

## Verification

- Generated course remains deterministic; only first-three lesson route markup
  changes. Navigation and real all-route RV32/UF2 build tests pass.
- Desktop and phone opening regression suite: 13 passed, one deliberate
  desktop-only comparison check skipped on the phone project. Tests cover
  starter and edits, actual instruction PC/register observations, export,
  stale results, error and recovery, completion, and browser/board build.
  After the final cue/summary refinements, eight focused desktop/phone tests
  (first-use stepping and Hello feedback in light/dark themes) also passed.
- Additional direct preview checks exercised fresh initial state at
  320, 390, 820 and 1440 CSS pixels with light/dark representative themes.
  Real edited browser execution produced `My longer message!\n`,
  `t2=12` (3+9), and `t2=32` (31+1). Actual UF2 downloads on all three
  routes had valid UF2 magic and were invalidated immediately after an edit.
  No page errors were observed. Captured initial, current, stale and opened
  board support/build details. Reviewed screenshots of the mobile reading
  path and output/observations, including the narrow instruction rows.
- The candidate is a preview, not merged or published. No physical Pico 2,
  real-device touch, assistive technology or independent novice-learning test
  is claimed. Full-course release CI is not run for this preview.

### Follow-up: early Pico disclosure (learner feedback)

The generic target-details paragraph introduced conditional assembler directives,
RV32/RV64 startup, system calls and report mechanics before any of the three
opening tasks required them. Replace it on 1.1–1.3 with the concrete expected
output of each activity, clearly separate build from running on the board, and
keep a single direct optional disclosure showing the actual supplied code.
The original detailed contract remains in later lessons (including 2.5, which
actually uses LAB_PICO2); the board guide retains setup, serial and licence links.
No reporting, runtime, build or source semantics changed. Verified at 390 px:
all three short board sections render without the generic paragraph, the
support code can be opened, and actual UF2 builds succeed with no page errors.

### Follow-up: inspectable support moved to an appendix

The raw, read-only assembler adapter is valuable technical reference material
but not meaningful to a learner at this stage. The three opening lessons now
link directly to the corresponding section of the optional "How code runs on
Pico 2" appendix. The explanation of build, board startup, conditional
assembly, supported services and report mechanics is consolidated there.
Each lesson-specific listing is generated from the same support function as
the real firmware builder; the insertion point is marked and editor source
is not copied or replaced. The actual runtime linker script and licences are
linked. Verified on a 390 px viewport that each link opens the right section,
the complete displayed adapter matches the actual generated prefix and suffix,
the return link restores the exact edited draft, and current firmware builds
still succeed. The opening lessons contain no raw adapter disclosure.

### Follow-up: resource rows and purpose of hardware activities

The opening pages had diverged from the shared bottom-of-lesson layout:
1.1 placed plain help and references after navigation, while 1.2 and 1.3
placed a plain disclosure outside the resource-row group. Restore shared
icons, labels, chevrons and spacing, with resources before lesson
navigation.

In 1.1 the secondary Compile for Pico 2 action compiles the current edit
and makes its UF2 available through the Download UF2 link. The Run action still displays the browser output.
In 1.2 and 1.3 the learner needs the intermediate register or instruction
observations. The resource row opens a copy of the current edit in
Playground for independent work, including firmware builds.

Across 37 primary stepping activities, 23 use that Playground path.
The 14 with a separate observable board task retain their on-page build:
1.4, 2.2–2.8, 2.12–2.13, 4.1–4.3 and 5.4. Each task and each
Playground placement is recorded with the lesson's Pico companion.
Playground uses the source lesson's register and memory reporting and
supported drafts for transferred programs.

Every lesson has one collapsed Build and install on Pico 2 resource row.
It describes the action on that page, how to copy the UF2 to the RP2350
volume, and where to find the illustrated setup and USB serial guidance.

Verification: course generation and navigation/firmware Node tests pass
(including compilation of every enabled Pico target). The targeted browser
suite passes on desktop and phone, including the resource-row regression
at 390, 820 and 1440 px in both themes, real instruction stepping,
and the appendix and guide paths. First-use stepping also passes at
360 and 768 px in both themes. The full native course check requires
qemu-riscv64, which is not installed in this environment.
