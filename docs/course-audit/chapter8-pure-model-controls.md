# Chapter VIII 8.1/8.2 conceptual controls (#97 / #100)

The independent content worktree contains chapter-specific production components, not an activated route. They do not create or communicate with a CPU, toolchain or worker; prediction and observation in these two units are explicitly **model** outputs. They leave the execution chapter reference and shared controller untouched.

## Integration boundary

- `site/course/floating-model.js`: exact integer/dyadic field decoding and signed rounding neighbor selection; no conversion of the IEEE value to a host floating-point number.
- `site/course/floating-reference.js`: render the approved 8.1 or 8.2 authored lesson with `floatingReferenceMarkup(lesson)` within a containing element, and then call `mountFloatingReference(container)`. Include `site/course/floating-reference.css` alongside the existing common course styling. The component reads the authored worked/fresh configurations. All 8.1/8.2 activity, prediction, reveal and invalid-input status remain within that component.
- `tests/chapter8-production-model.test.js`: production calculations compared to independent authored fixtures and fresh cases.
- `tests/browser/chapter8-pure-components.spec.js`: production components mounted in a test harness with existing course styles. This is intentionally not proof of a published or generated Chapter VIII route.

## Focused checks in the isolated content worktree

`node --test tests/chapter8-model.test.js tests/chapter8-production-model.test.js`: 5/5 passed, including all seven rounding cases × all five modes.

Chromium component test: 4/4 cases passed across desktop (1440×1000) and true phone (360×800), each in light and dark (8 profile/scenarios), 10.3 seconds. Action and result visible, no horizontal overflow, no hidden CPU execution. Measured phone bottom coordinates in CSS pixels (action / result): 8.1 raw pattern 342.28 / 575.34; 8.1 fresh reveal 660.83 / 718.41; 8.2 midpoint 658.28 / 701.36; 8.2 binary64 integer midpoint 676.63 / 719.70; binary64 raw field decoder 476.28 / 729.34 after scrolling to that distinct panel. Both themes gave the same coordinates.

## Remaining gates

Integrate on the coordinated current base through the existing chapter PR, with the shared generator/catalogue/styles owner and no duplicate editor/controller. Retest actual generated routes and obtain independent reference UX acceptance, not only these focused component checks. Actual 8.3/8.4 FPR/bytes/flag observation requires the separately accepted executable reference with the scoped runtime; 8.5/context and wider capabilities remain distinct gates. No chapter activation, release, or full exact-head CI is claimed here.

## Hosted narrow-viewport correction (#100)

Hosted run [47046505691, shard 3](https://github.com/snowch/riscv-assembly-lab/actions/runs/47046505691/job/144047697884)
on `b6581473a0b0868a51305dfaabcf0bda81af9140` failed the existing true-360×800
8.2 integer-midpoint result visibility assertion: result bottom 833.46875 px.
A local retry using only ordinary DejaVu and Liberation fonts in an isolated
Fontconfig configuration reproduced the overflow (825.296875 px). This is a
font-metric stress reproduction, not an assertion that the hosted font stack
was identical.

At widths ≤480 px, the rounding panel now uses a stable two-column layout
for case/mode and prediction/Compare, with compact paragraph margins and
line-height. The 44 px minimum control height, visible labels, focus and
all exact model content, handling, and assertions are unchanged. Desktop
styles are unchanged. No default route was activated.

The existing component suite passed 4/4 under each of the normal and
alternate font stacks (desktop 1440×1000; phone 360×800; both themes). All
seven exact midpoints × five modes were checked each time. The measured
phone action/result bottoms (CSS px, both themes identical) were:

| Scenario | Normal font | Alternate font |
| --- | ---: | ---: |
| 8.2 s-one | 655.09 / 696.83 | 691.95 / 733.69 |
| 8.2 d-integer | 673.44 / 715.17 | 710.30 / 769.70 |
| Binary64 decoder | 476.09 / 729.16 | 460.95 / 729.61 |

No horizontal overflow. The alternate-font d-integer
[light](../review-evidence/chapter8-rounding-mobile-correction/8-2-d-integer-light-360.png)
and [dark](../review-evidence/chapter8-rounding-mobile-correction/8-2-d-integer-dark-360.png)
screenshots show the actual prediction and result in the viewport.
All 11 targeted authored/model/production Node tests passed. Ordinary
default generation still produces 99 lessons, with no tracked generated
changes. A disposable copy of the prior local opt-in 8.4 package with
only this corrected stylesheet also passed the independent conceptual
prediction/no-machine-result checks at both viewports and themes.
The 8.3/8.4 machine workbench selectors and behavior are unchanged;
no new executable-runtime qualification is claimed. Full exact-head
hosted CI and independent approval remain required.
