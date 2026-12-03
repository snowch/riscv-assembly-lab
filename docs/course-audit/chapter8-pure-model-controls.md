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
