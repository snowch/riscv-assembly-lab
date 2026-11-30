# Stage B technical output-only controller prerequisite — candidate 417c2e1

Product [draft PR #78](https://github.com/snowch/riscv-assembly-lab/pull/78), exact head `417c2e1d988443eaa0736b624c75593697efd9b5`, previous composition checkpoint `06c8ba4caa89fd89dc5018f350584e46a204a57c`, main `c0d12db6cd4d50792afec82a07ee68488d0087e6`. No generated lesson page, starter, layout, or actual Hello learner route changed. Stage B specific policy is opt-in for the common curriculum Hello complete program with referenceShell "output"; actual Hello still uses legacy controller. The common Session and worker execute genuine source; no hidden capture or substituted result.

## Actual technical behavior

- No first-use runner introduction for this exact Hello output configuration, one real full-program run, no debug/step activation in this configuration.
- Completion only on actual Session done, current submitted source fingerprint and stdout exactly `Assembly works!\n`; no completion on source-only text, earlier output restoration, stale edit, compile error, cancelled preparation, running/printed-but-not-exited program. Prior recorded completion remains historical browser progress.
- A newer source edited during preparation remains intact while the submitted earlier run finishes; actual older output is explicitly stale. Stop retires the canceled session and allows a fresh run. On real acquisition failure newer source and undo remain intact while recovery UI is offered.
- Common and legacy output-only app reading-record shapes interoperable. Actual old controller snapshot restored into common, actual common snapshot restored into old, undo/source preserved without new completion. Durable source keys already shared. No copy, no new storage key.
- Other generated lessons and independent projects retain original default Session behavior.

## Tests

Final targeted Playwright command (source tree, existing desktop and phone projects):

```sh
CHROMIUM_PATH=/usr/bin/chromium npx playwright test \
  tests/browser/hello-output-controller.spec.js \
  tests/browser/hello-draft-compatibility.spec.js \
  tests/browser/opening-lesson.spec.js \
  tests/browser/independent-program.spec.js \
  --grep 'common output|legacy and common|intentionally empty|old real Hello|printing target|course starts|edits during preparation|stopping while|blank independent draft'
```

**24 passed (3.4m)**: 12 actual common output technical cases, 4 storage compatibility and 8 existing opening/independent-draft regressions. Test-only common fixture configures the actual complete Hello program on existing common controller DOM. Network race/recovery routes hold or fail only the real assembler WASM request; no fake execution. Actual old and common snapshots come from their actual API after real edited runs, not seeded outcomes. Preliminary ten-case run also passed before the bidirectional and nontermination checks were extended.

Exact built release `000e2f29d4168571ea5f2be33917790af93edf448b11c3941934e2ab29b303fe`, 333 payloads, 82 lessons, 38 pinned assets/reproducible xv6 checkpoint passed. Nine exact built-release composition smoke cases passed (50.3s): all 32 initial measurements **byte-equivalent** to previous composition evidence (see unchanged-composition.json), and actual direct edited phone action/result on all four references. Dedicated exact-release real saved/offline four-route case passed (33.4s). This exercises the actual existing routes; the common-output fixture is not a production route and its offline/migrated-route UI qualification remains pending. Node regression 116/116 and native background protocol passed, npm test exited zero; Node run began before final snapshot compatibility refinement (browser code only), final browser and built release use exact head.

Remaining: architect composition approval and actual Hello route migration to common output-only shell, full fresh/migrated old-to-new browser-profile and offline release upgrade (use previously qualified runner), exact real route #51 and UX acceptance, integrated Chapter I. No Stage B acceptance, broad rollout, deployment or merge claim.
