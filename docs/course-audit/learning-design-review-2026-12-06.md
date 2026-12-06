# First-use teaching and prerequisite review (118 lessons)

Baseline: #152, commit 9d0c8a577ff7fcd6abdf3c1aa6eab8c57bde5821.
Standard: [shared course-design guide at dd3506b](https://github.com/snowch/course-and-lab-shared/blob/dd3506b00ca7b35a768be7600df4a9b6b730795c/docs/course-design-guide.md), including the first-use rule from shared #7.
Prior evidence: [4 December independent course review](learning-design-review-2026-12-04.md),
[5 December target review](two-target-learning-design-review-2026-12-05.md), and
[opening-three review](opening-three-shared-review-2026-12-06.md).

## Lesson-by-lesson decisions

The [canonical review entries](../../content/learning-design.json) cover every
numbered lesson in catalogue order, including the nine optional hardware projects.
Each entry records earlier prerequisite lesson IDs, a concise first-use bridge
where necessary, and an independent application or explanation prompt. The
existing catalogue summary and supported first action give the lesson's purpose
and worked observation. Empty preparation entries preserve the already compact
opening explanations; the 1.1 check is rendered in its authored takeaway.
The optional refresher links use those actual earlier lesson IDs. The check
is a self-check, not a new automatic assessment or a requirement to buy hardware.

Independent chapter review passes read the current generated pages, canonical
source and earlier audit. A separate sceptic reviewed the new data and sampled
rendered pages; accepted findings include first-action placement, a single source
for the 1.1 takeaway, refinement of fresh examples, and explicit external/model
scope. The following table summarises the learning sequence and changes; the
per-page entries are the detailed review record.

| Chapter | Preparation and evidence |
| --- | --- |
| 1 (8) | Start without assembly knowledge; the message edit, register trace, machine-row count and write/exit registers are taught separately. Show the complete-program scaffold before the blank exercise. Distinguish source/executable and use a fresh own-program edit to check independent transfer. |
| 2 (14) | Explain hexadecimal notation, arithmetic and comparison mnemonics, destination/source order, immediate, width and mask semantics. Check signed/unsigned interpretation, carry, branch path, loop and boundary reasoning independently. |
| 3 (9) | Define linked instruction fields, byte offsets, upper immediate, relocation, PC and datapath stages before selection/step. Keep conceptual clock periods distinct from a real instruction step. |
| 4 (9) | Link address and data concepts to loads, stores, widths, alignment, pointers, bounded strings and record layout; compare selected bytes and untouched guards. |
| 5 (8) | Explain link/return address, saved-register convention, stack frame and caller arguments before use. The ninth-argument breakpoint is at the call, after reservation; fix the misleading label and directions. Distinguish C function return from final caller result. |
| 6 (8) | Explain directives and symbols, relocatable objects, link-time address changes, ELF segments and export identities before assembling/linking. Check a new diagnostic or artifact distinction. |
| 7 (11) | Explain cycle assumptions, forwarding, branch prediction, line residency, sets and scheduling before interpreting models. Check independent predictions using actual functional results and separate model assumptions. |
| 8 (6) | Explain floating fields, precision, rounding, floating-point register moves and ABI before the current experiment; use raw readings and a fresh representation or arithmetic comparison. |
| 9 (6) | Describe compressed and vector operands and width/active-element conventions. External vector checks need a qualified target; Pico scalar alternatives and recorded observations retain their scope. Contain wide tables in their existing horizontal-scroll regions. |
| 10 (8) | Distinguish harts, reservation, atomic operations, locks and ordered memory events; reason separately about final values and actual event evidence. |
| 11 (9) | Define privilege, CSR, ELF entry, system-call roles and conceptual page/translation terms. Distinguish current ordinary observations from models and recorded OS events. |
| 12 (7) | Define UART/MMIO, placement, timer/deadline and saved trap state before edits; compare named actual observations at the appropriate target. |
| 13 (9 optional) | Name the SDK pin, timer, interrupt, lock and semaphore APIs and argument roles. Distinguish a successful build, arithmetic checker and optional physical observation. |
| 14 (6) | Retrieve earlier contracts without supplying the assessment solution. Compare observable result, ABI, guard and actual trace with the stipulated model or qualified port. |

## Pico activities

Reviewed the existing [companion contracts](../../content/pico2/companions.json)
and generated [coverage](../../site/pico2/lesson-coverage.json) for every lesson.
Retain #152's 23 separate Playground exports for trace-dependent steppers and
the on-page activities with a meaningful output. Every canonical lesson still
has a browser firmware path; unsupported drafts retain their distinct browser
or external activity. In 2.6 and 2.7 restrict the fixed-register Pico reports
to the main example: extra browser drafts do not assign all the registers in
those reports. In 5.4 keep the bounded broken-return warning without exposing
the exact repair in the optional hardware caption. 1.6's visible trace copy
no longer implies an inline hardware report. The Pico support and advanced
target explanations remain inspectable. Run lessons place Compile for Pico 2 alongside the run action. Step lessons with an explicit board activity offer it after the browser exercise. Trace-only step lessons offer one optional Playground copy link; installation help follows the actual firmware build controls. Chapter 7 timing, Chapter 8 native F/D, Chapter 9
external RVV, Chapter 11 translation and OS, and Chapter 14 own-port assessments
retain their disclosed limits and scoped comparisons.

## Verification and limits

- Catalogue test verifies each lesson's prerequisite order, authored check,
  generated first-use placement and declared board observation. The linked
  main task, editor and board build implementations remain unchanged.
- Browser initial-state inspection loaded all 118 routes at 390 px, detected
  the pre-existing external ISA overflow and fixed it. Final checks loaded
  all 118 routes at 390 px/dark preference and 1440 px/light preference
  (236 route/viewport pairs), with no document overflow, JavaScript page
  errors or missing reasoning checks. Fourteen targeted browser cases passed
  for initial composition, actual opening stepping and navigation. Two
  manual browser interactions verified the Pico offer disappears for the
  mismatched 2.6 and 2.7 exercise drafts and returns in the worked example.
- The real Pico firmware tests compile all enabled lesson targets and verify
  UF2 packaging. They are build tests and do not demonstrate physical board operation.
- This is an expert review with independently checked examples and existing
  test evidence, not a longitudinal novice study or an exhaustive replay of
  every new reasoning prompt.
