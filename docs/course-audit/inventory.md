# Canonical lesson inventory

Baseline main commit `4babf918345b53b868f7be7e392bf739ecd5d4de`. The generator orders 60 lessons across 16 modules. The previous lesson in table order is the navigation predecessor. The prerequisite graph in [the roadmap](roadmap.md#prerequisites) describes conceptual dependencies. Unit IDs refer to the binding plan in #39. Dispositions are proposals for architect review. Removal here refers to required progression. Preserve stable routes where feasible. Case counts come from each canonical lesson’s challenge fixtures.

## First instructions

| Current lesson | Cases | Proposed disposition | Epic units | Reason |
| --- | ---: | --- | --- | --- |
| Add two register values (original technical fixture) | 3 | rewrite | 1.5; 2.3 | Use exact full-source reference first; retain fresh fixture concepts. |
| Add a constant (original technical fixture) | 3 | merge | 2.3 | ADDI and input setup overlap with base arithmetic. |
| Read and replace a register (retirement candidate; technical fixture retained) | 3 | merge | 2.3 | Read-before-write belongs with operand order. |
| Follow instructions in order (retirement candidate; technical fixture retained) | 3 | merge | 1.2; 3.6 | Reuse state progression after full source is introduced. |
| Use the zero register (retirement candidate; technical fixture retained) | 3 | move | 1.2; 2.3 | Introduce x0 before relying on it in operands. |

## Registers and readings

| Current lesson | Cases | Proposed disposition | Epic units | Reason |
| --- | ---: | --- | --- | --- |
| Read hexadecimal (retirement candidate; technical fixture retained) | 3 | rewrite | 2.1 | Use specified scratch width and explain XLEN separately. |
| Read one pattern two ways (retirement candidate; technical fixture retained) | 3 | merge | 2.2; 2.8 | Separate interpretation from comparison. |
| Build a larger constant (retirement candidate; technical fixture retained) | 3 | move | 3.4–3.5 | Retain constant construction for U format and pseudo-expansion. |
| Calculate with the low 32 bits (retirement candidate; technical fixture retained) | 3 | rewrite | 2.5 | Check all required W operations and sign extension. |

## Arithmetic and range

| Current lesson | Cases | Proposed disposition | Epic units | Reason |
| --- | ---: | --- | --- | --- |
| [Keep the bits that fit](https://github.com/snowch/riscv-assembly-lab/blob/4babf918345b53b868f7be7e392bf739ecd5d4de/site/lessons/addition-wraps/index.html) | 3 | move | 2.3 | Reuse modular arithmetic and boundary evidence. |
| [Check unsigned carry explicitly](https://github.com/snowch/riscv-assembly-lab/blob/4babf918345b53b868f7be7e392bf739ecd5d4de/site/lessons/carry-without-flags/index.html) | 4 | merge | 2.4 | Pair carry with signed-overflow contrast on shared boundaries. |
| [Check the signed range](https://github.com/snowch/riscv-assembly-lab/blob/4babf918345b53b868f7be7e392bf739ecd5d4de/site/lessons/signed-overflow/index.html) | 4 | merge | 2.4 | Retain explicit sign checks. |
| [Measure ticks across a wrap](https://github.com/snowch/riscv-assembly-lab/blob/4babf918345b53b868f7be7e392bf739ecd5d4de/site/lessons/elapsed-time/index.html) | 3 | rewrite | 2.4 | Reuse modulo cases as standalone practice after removing trip framing. |

## Bits, shifts and masks

| Current lesson | Cases | Proposed disposition | Epic units | Reason |
| --- | ---: | --- | --- | --- |
| [Keep selected warning bits](https://github.com/snowch/riscv-assembly-lab/blob/4babf918345b53b868f7be7e392bf739ecd5d4de/site/lessons/bit-masks/index.html) | 3 | rewrite | 2.6 | Use specified status byte. |
| [Set, clear and toggle warnings](https://github.com/snowch/riscv-assembly-lab/blob/4babf918345b53b868f7be7e392bf739ecd5d4de/site/lessons/set-clear-toggle/index.html) | 3 | merge | 2.6 | Combine mask actions on specified status byte. |
| [Move and replace a field](https://github.com/snowch/riscv-assembly-lab/blob/4babf918345b53b868f7be7e392bf739ecd5d4de/site/lessons/logical-shifts/index.html) | 3 | merge | 2.7 | Compare with sign-filling shift on approved inputs. |
| [Shift a signed reading right](https://github.com/snowch/riscv-assembly-lab/blob/4babf918345b53b868f7be7e392bf739ecd5d4de/site/lessons/arithmetic-shifts/index.html) | 4 | merge | 2.7 | Keep signed reading and rounding edge. |

## Comparisons and branches

| Current lesson | Cases | Proposed disposition | Epic units | Reason |
| --- | ---: | --- | --- | --- |
| [Turn a comparison into a value](https://github.com/snowch/riscv-assembly-lab/blob/4babf918345b53b868f7be7e392bf739ecd5d4de/site/lessons/compare-values/index.html) | 3 | merge | 2.8 | Retain SLT fixture mechanics. |
| [Compare the same bits two ways](https://github.com/snowch/riscv-assembly-lab/blob/4babf918345b53b868f7be7e392bf739ecd5d4de/site/lessons/signed-unsigned-comparison/index.html) | 3 | rewrite | 2.8 | Use paired SLT/SLTU evidence. |
| [Choose which instructions run](https://github.com/snowch/riscv-assembly-lab/blob/4babf918345b53b868f7be7e392bf739ecd5d4de/site/lessons/branch-paths/index.html) | 4 | rewrite | 2.9 | Use actual PC and both paths. |
| [Keep the larger input](https://github.com/snowch/riscv-assembly-lab/blob/4babf918345b53b868f7be7e392bf739ecd5d4de/site/lessons/choosing-maximum/index.html) | 3 | rewrite | 2.9 | Binding unit chooses minimum; retain comparison testing approach. |

## Loops

| Current lesson | Cases | Proposed disposition | Epic units | Reason |
| --- | ---: | --- | --- | --- |
| [Count upwards through repeated work](https://github.com/snowch/riscv-assembly-lab/blob/4babf918345b53b868f7be7e392bf739ecd5d4de/site/lessons/counting-up/index.html) | 4 | rewrite | 2.11 | Use specified sum 1..N. |
| [Count down to zero](https://github.com/snowch/riscv-assembly-lab/blob/4babf918345b53b868f7be7e392bf739ecd5d4de/site/lessons/counting-down/index.html) | 4 | merge | 2.11 | Offer bounded loop reasoning if approved. |
| [Choose when the first test happens](https://github.com/snowch/riscv-assembly-lab/blob/4babf918345b53b868f7be7e392bf739ecd5d4de/site/lessons/test-before-body/index.html) | 3 | merge | 2.11; 14.3 | Retain zero-length and loop-bound cases for approved examples. |
| [Stop when further work cannot help](https://github.com/snowch/riscv-assembly-lab/blob/4babf918345b53b868f7be7e392bf739ecd5d4de/site/lessons/stopping-sentinel/index.html) | 4 | rewrite | 4.7 | Reuse bounded scanning after removing trip-specific context. |

## Memory and transfer widths

| Current lesson | Cases | Proposed disposition | Epic units | Reason |
| --- | ---: | --- | --- | --- |
| [Read bytes by address](https://github.com/snowch/riscv-assembly-lab/blob/4babf918345b53b868f7be7e392bf739ecd5d4de/site/lessons/memory-bytes/index.html) | 3 | move | 4.1; 4.3 | Introduce addresses before memory width. |
| [Move a complete value through memory](https://github.com/snowch/riscv-assembly-lab/blob/4babf918345b53b868f7be7e392bf739ecd5d4de/site/lessons/loads-and-stores/index.html) | 3 | rewrite | 4.2 | Bind effective address and bytes to paused machine. |
| [Choose how a narrow load fills a register](https://github.com/snowch/riscv-assembly-lab/blob/4babf918345b53b868f7be7e392bf739ecd5d4de/site/lessons/load-widths/index.html) | 3 | rewrite | 4.3 | Check all required loads and signed versus unsigned result. |
| [Store only the low bits](https://github.com/snowch/riscv-assembly-lab/blob/4babf918345b53b868f7be7e392bf739ecd5d4de/site/lessons/narrowing-stores/index.html) | 3 | merge | 4.3 | Include adjacent-byte preservation. |

## Arrays, strings and pointers

| Current lesson | Cases | Proposed disposition | Epic units | Reason |
| --- | ---: | --- | --- | --- |
| [Scale an array index](https://github.com/snowch/riscv-assembly-lab/blob/4babf918345b53b868f7be7e392bf739ecd5d4de/site/lessons/array-addresses/index.html) | 3 | move | 4.5 | Reapply scaled index in sum and min/max. |
| [Walk an array without crossing its end](https://github.com/snowch/riscv-assembly-lab/blob/4babf918345b53b868f7be7e392bf739ecd5d4de/site/lessons/sum-array/index.html) | 4 | rewrite | 4.5; 7.11 | Reuse bounds checks and collect an actual trace for model input. |
| [Count bytes up to a terminator](https://github.com/snowch/riscv-assembly-lab/blob/4babf918345b53b868f7be7e392bf739ecd5d4de/site/lessons/zero-terminated-strings/index.html) | 5 | rewrite | 4.7; 4.9 | Retain bounded length and add copy. |

## Products and division

| Current lesson | Cases | Proposed disposition | Epic units | Reason |
| --- | ---: | --- | --- | --- |
| [Keep the product bits you need](https://github.com/snowch/riscv-assembly-lab/blob/4babf918345b53b868f7be7e392bf739ecd5d4de/site/lessons/products/index.html) | 3 | merge | 2.12 | Pair low and high products. |
| [Read both halves of a product](https://github.com/snowch/riscv-assembly-lab/blob/4babf918345b53b868f7be7e392bf739ecd5d4de/site/lessons/high-products/index.html) | 3 | rewrite | 2.12 | Confirm signed, unsigned and mixed high halves. |
| [Keep the quotient and the remainder](https://github.com/snowch/riscv-assembly-lab/blob/4babf918345b53b868f7be7e392bf739ecd5d4de/site/lessons/division-remainders/index.html) | 4 | rewrite | 2.13 | Preserve zero and signed minimum cases; add missing variants. |
| [Scale before dividing](https://github.com/snowch/riscv-assembly-lab/blob/4babf918345b53b868f7be7e392bf739ecd5d4de/site/lessons/safe-scaling/index.html) | 4 | rewrite | 2.13 | Reuse exact-arithmetic boundary cases after removing trip framing. |

## Functions and the stack

| Current lesson | Cases | Proposed disposition | Epic units | Reason |
| --- | ---: | --- | --- | --- |
| [Call a helper and come back](https://github.com/snowch/riscv-assembly-lab/blob/4babf918345b53b868f7be7e392bf739ecd5d4de/site/lessons/calls-and-returns/index.html) | 3 | rewrite | 5.1–5.2 | Use specified leaf add and actual ra evidence. |
| [Keep the return address across a call](https://github.com/snowch/riscv-assembly-lab/blob/4babf918345b53b868f7be7e392bf739ecd5d4de/site/lessons/preserving-return-address/index.html) | 3 | rewrite | 5.4 | Use independent caller fixtures and observed stack state. |
| [Keep values in a stack frame](https://github.com/snowch/riscv-assembly-lab/blob/4babf918345b53b868f7be7e392bf739ecd5d4de/site/lessons/stack-frames/index.html) | 3 | rewrite | 5.3 | Show 16-byte alignment and exact stack bytes. |
| [Make progress towards the base case](https://github.com/snowch/riscv-assembly-lab/blob/4babf918345b53b868f7be7e392bf739ecd5d4de/site/lessons/recursive-progress/index.html) | 4 | rewrite | 5.5 | Use bounded factorial; add stack arguments. |

## Debugging working code

| Current lesson | Cases | Proposed disposition | Epic units | Reason |
| --- | ---: | --- | --- | --- |
| [Stop before the extra iteration](https://github.com/snowch/riscv-assembly-lab/blob/4babf918345b53b868f7be7e392bf739ecd5d4de/site/lessons/debug-loop-boundary/index.html) | 3 | move | 14.3 | Reuse breakpoint and bad-boundary investigation. |
| [Find the wrong byte reading](https://github.com/snowch/riscv-assembly-lab/blob/4babf918345b53b868f7be7e392bf739ecd5d4de/site/lessons/debug-load-width/index.html) | 4 | merge | 4.3 | Reuse incorrect signedness investigation. |
| [Follow the saved return address](https://github.com/snowch/riscv-assembly-lab/blob/4babf918345b53b868f7be7e392bf739ecd5d4de/site/lessons/debug-return-address/index.html) | 3 | move | 14.3 | Reuse actual saved-return investigation. |
| [Stop an access before it leaves the range](https://github.com/snowch/riscv-assembly-lab/blob/4babf918345b53b868f7be7e392bf739ecd5d4de/site/lessons/debug-memory-boundary/index.html) | 4 | move | 4.4; 11.7 | Keep observed guest fault and safe boundary as distinct evidence. |

## C and real instructions

| Current lesson | Cases | Proposed disposition | Epic units | Reason |
| --- | ---: | --- | --- | --- |
| [Follow a C return value](https://github.com/snowch/riscv-assembly-lab/blob/4babf918345b53b868f7be7e392bf739ecd5d4de/site/lessons/c-return-values/index.html) | 3 | rewrite | 5.6 | Add both assembly/C calling directions. |
| [Choose a result in C](https://github.com/snowch/riscv-assembly-lab/blob/4babf918345b53b868f7be7e392bf739ecd5d4de/site/lessons/c-decisions/index.html) | 4 | merge | 5.6 | Potential supplemental compiler observation. |
| [Compile a counted loop](https://github.com/snowch/riscv-assembly-lab/blob/4babf918345b53b868f7be7e392bf739ecd5d4de/site/lessons/c-loops/index.html) | 4 | merge | 6.7 | Potential reuse in mixed-language program after approved mapping. |
| [Use a local array in C](https://github.com/snowch/riscv-assembly-lab/blob/4babf918345b53b868f7be7e392bf739ecd5d4de/site/lessons/c-memory/index.html) | 4 | merge | 5.7 | Reuse actual compiler disassembly; add aggregate ABI. |

## C at the boundaries

| Current lesson | Cases | Proposed disposition | Epic units | Reason |
| --- | ---: | --- | --- | --- |
| [Keep a type’s width separate from a register’s width](https://github.com/snowch/riscv-assembly-lab/blob/4babf918345b53b868f7be7e392bf739ecd5d4de/site/lessons/c-integer-widths/index.html) | 4 | merge | 5.7 | Retain boundary type rules beside ABI. |
| [Separate C overflow from machine wrapping](https://github.com/snowch/riscv-assembly-lab/blob/4babf918345b53b868f7be7e392bf739ecd5d4de/site/lessons/c-overflow-contracts/index.html) | 3 | move | 5.6 | Keep C semantics and machine arithmetic distinct. |
| [Check a sum before using it](https://github.com/snowch/riscv-assembly-lab/blob/4babf918345b53b868f7be7e392bf739ecd5d4de/site/lessons/checked-addition/index.html) | 4 | merge | 2.4; 5.6 | Reuse range tests where approved. |

## Working programs in xv6

| Current lesson | Cases | Proposed disposition | Epic units | Reason |
| --- | ---: | --- | --- | --- |
| [Ask xv6 to write bytes](https://github.com/snowch/riscv-assembly-lab/blob/4babf918345b53b868f7be7e392bf739ecd5d4de/site/lessons/system-calls/index.html) | 3 | rewrite | 1.4; 11.3 | Split reading the complete source from tracing the guest boundary. |
| [Follow the executable’s entry contract](https://github.com/snowch/riscv-assembly-lab/blob/4babf918345b53b868f7be7e392bf739ecd5d4de/site/lessons/elf-entry/index.html) | 3 | rewrite | 1.3; 6.5; 11.2 | Progress from first executable to sections/segments and actual load. |
| [Keep an access inside its permitted range](https://github.com/snowch/riscv-assembly-lab/blob/4babf918345b53b868f7be7e392bf739ecd5d4de/site/lessons/memory-protection/index.html) | 5 | rewrite | 11.7 | Preserve real read/write guard fault tests. |
| [Write and run a complete assembly program](https://github.com/snowch/riscv-assembly-lab/blob/4babf918345b53b868f7be7e392bf739ecd5d4de/site/lessons/complete-assembly-program/index.html) | — | rewrite | 1.1; 1.4; 1.7; 5.1 | Replace late full-source introduction with the binding opening sequence. Required local helper stdout/return objective supplied by #119 secondary 5.1 candidate; retain this legacy route until independent integrated acceptance. |
| [Build a checked trip calculation](https://github.com/snowch/riscv-assembly-lab/blob/4babf918345b53b868f7be7e392bf739ecd5d4de/site/lessons/trip-computer/index.html) | 4 | remove | — | Retire required trip project; retain legitimate infrastructure and stable route. |

## Bare-metal boot

| Current lesson | Cases | Proposed disposition | Epic units | Reason |
| --- | ---: | --- | --- | --- |
| [Boot a bare-metal trip computer](https://github.com/snowch/riscv-assembly-lab/blob/4babf918345b53b868f7be7e392bf739ecd5d4de/site/lessons/boot-trip-computer/index.html) | — | remove | 12.1; 12.7 | Retire required trip project; reuse boot/UART infrastructure and preserve route. |

## Further readings

| Current lesson | Cases | Proposed disposition | Epic units | Reason |
| --- | ---: | --- | --- | --- |
| [Derive fixed-width negation](https://github.com/snowch/riscv-assembly-lab/blob/4babf918345b53b868f7be7e392bf739ecd5d4de/site/lessons/twos-complement/index.html) | 4 | move | 2.2 | Promote prerequisite to required integer representation with approved -5. |
| [Moving from RISC-V to Arm](https://github.com/snowch/riscv-assembly-lab/blob/4babf918345b53b868f7be7e392bf739ecd5d4de/site/lessons/riscv-and-arm/index.html) | 3 | keep | — | Retain optional comparison resource outside required progression. |
| Inspect a floating-point encoding as bits (superseded route) | 4 | retire in #100 canonical candidate | 8.1 / 8.3 / 2.7 / 4.3 | Representation and field extraction via 8.1; actual bit-preserving FP storage via 8.3; integer shifts/masks and width via 2.7 and 4.3. Original source/cases retained in technical corpus; publication acceptance pending. |

Optional or supporting surfaces outside the count include Hello World, the workbench and Pico 2 guides, the independent Playground, the instruction reference and calculator. The home page and guide sources are also generated. Each legacy lesson’s original code, objectives, provenance, and fixtures are in [the canonical content](../../content/).


## Early legacy retirement batch after accepted Chapter V (#76)

Owner navigation feedback [7354415948](https://github.com/snowch/riscv-assembly-lab/issues/76#issuecomment-7354415948) and [Chapter V merge](https://github.com/snowch/riscv-assembly-lab/pull/89#issuecomment-7357435275) authorize removing covered duplicates, not missing objectives. On accepted main 77915ffc there were 48 canonical and 41 earlier routes. This candidate retains all 48 canonical units and removes seven redundant earlier routes (34 earlier, 82 total); no route alias. The entire independent 60-lesson technical corpus remains, including all 21 original exercise cases in the seven removed records in [state-arithmetic.json](../../content/state-arithmetic.json).

| Removed early route | Accepted reference / retained objective |
| --- | --- |
| `register-reuse` | 2.3 SUB operand order and same-destination ADDI read-before-write |
| `instruction-order` | 1.2 genuine initial/step state; 2.3 two-instruction result; 3.6 actual PC/register transitions |
| `zero-register` | 1.2 discarded x0 write; 2.3 explicit direct-negation follow-up (#118) |
| `hexadecimal` | 2.1 compact nibble notation and actual 0x10 addition with all three old exercise cases |
| `signed-readings` | 2.2 actual unchanged-pattern comparison plus 2.8 SLT/SLTU outcomes |
| `building-constants` | 3.4 U immediate/linked target and 3.5 actual LI expansion and signed low adjustment |
| `word-arithmetic` | 2.5 actual ADDW/SUBW/ADDIW sign extension, low wrap and high-input bits |

The next coordinated candidate removes the remaining two early duplicate routes, addition and constants-and-inputs together, after migrating actual shared-workbench regression assertions to accepted complete-source activities or still-current workbenches. Their canonical replacements are 1.5 actual ADD operand/read/write observation and 2.3 actual arithmetic and immediate input/range/fresh cases. Original six technical challenge cases and source remain in state-arithmetic.json; no aliases. Optional guide, Playground source/example and reference scope now point to actual canonical add/subtract. All 48 I–V canonical routes preserved, 34→32 earlier (82→80 total), fundamentals module removed (17→16 modules). Current exact integrated CI and independent acceptance/publication remain mandatory; no claim of #76 closure. Other legacy objective retirements must follow their own accepted replacements.


## Final clean-break disposition

This is the **historical** source/objective inventory, not active learner navigation. See [final objective and route ledger](final-clean-break-disposition.md), [route ledger CSV](ux-route-ledger.csv), and [shared workbench reuse](shared-workbench-reuse.md). The 60 original records stay in the technical corpus. The final candidate targets 118 canonical numbered lessons and zero old fragment routes; verify exact generated catalogue and actual independent review/publication before treating removal as accepted. Historical links above resolve the immutable original baseline, not compatibility aliases.
