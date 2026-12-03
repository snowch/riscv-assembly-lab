# Chapter X — separate 10.2 diagnostic (bounded local candidate)

Issue #103's separate authored one-attempt LR/SC case, on #106 retained local base
`7634e25671c5ddbfb6e3788da4d827f963446beb`. This is an ordinary shared
numerical-word observation, not the normal retry-loop source. No runtime asset,
toolchain, production catalogue, course route or existing approved activity is
replaced. No independent approval, deployment or final chapter readiness is claimed.

Local opt-in only:

```sh
node tools/build-course.js --review-hartpair --review-reservation --review-reservation-diagnostic
node tools/build-site.mjs
# Serve .build/site on 4676, then:
CHROMIUM_PATH=/usr/bin/chromium BASE_URL=http://127.0.0.1:4676 ARTIFACTS=/path/to/evidence node tools/check-hartpair-diagnostic-reference-browser.mjs
```

The complete authored `lesson-failure-diagnostic.s` and visible `lab.ld`
are selected as a separate current project, not a hidden wrapper or a change
to the normal MODE/COUNT loop. The shared controller switches the activity cue
and project; the learner can return to the normal retry loop. The same typed
project build, source ZIP, Run/Step/Continue/Stop and offline path is used.
The two linked 32-bit ready/done words are observed from their actual aligned
8-byte window; the renderer does not label them per-hart done words.
The peer's instructions, clock and register state remain held during a selected
ISA step; the actual reservation-active flag can change on the ordinary store
to the shared observed word, just as on a successful SC. The observer independently
checks all other peer state and the reservation address.

Actual Chromium evidence in [the evidence directory](../review-evidence/chapter10-reservation-diagnostic-local/):
- Starter: H0 LR returned 0; H1 store changed shared numeric RAM 0→42 and
  cleared the matching peer reservation; H0 SC candidate 1 returned actual
  nonzero status 1, RAM stayed 42→42; H0 read returned 42 and t5 contained
  0x2a. Ready/done each actually 1. The status code is this observation,
  not a promise about the specific nonzero code across implementations.
- Fresh ordinary edits: initial 7, H1 writes 99. Actual LR 7, candidate 8,
  SC nonzero, RAM 99→99, actual final read 99. Export/import of exact current
  edited source, linker and typed options replayed 99. Editing cleared stale
  observations; stop, restore (42), return to normal activity (2) passed.
- Packaged, downloaded offline 360×800 dark run reproduced actual starter
  observations. Viewport checks passed true 360×800 and 1440×1000, both themes.
  At 360 the explicit diagnostic selection scrolled 123 px; editor bottom
  560.33, adjacent Run top 569.33 and bottom 609.33. After Run the actual
  result rows and hart selector bottom 792.44 were within 800 px and no
  horizontal page overflow. No separate initial-page layout claim.
- Direct worker browser regression: five ordinary cases including this
  diagnostic, actual pair identity and selected-step/peer hold, shared RAM,
  event order, ready/done, nonzero status and unchanged word (1 test passed).
- Targeted Node tests: typed project, project builder and workspace (12 passed).
  Normal opt-in without the extra flag has no diagnostic activity; the default
  99-lesson catalogue has no Chapter X reservation route.

No eventual-success promise for the deliberately long one-attempt sequence.
Existing Chapter X scope and independently held gates remain separate. This is
local implementation evidence, not an exact-head hosted CI result; do not
push, restack, activate or merge before the coordinated #101 predecessor
acceptance and independent scoped review.
