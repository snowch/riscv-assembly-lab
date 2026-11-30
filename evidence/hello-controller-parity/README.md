# #75 Stage B technical preparation: legacy-state parity baseline

Product baseline: `c0d12db6cd4d50792afec82a07ee68488d0087e6` (Phase A merge); local built release `6985ae911e11613a361a04e8b75b790bb2cb7de731cb0ea03151e2dc8e8c9f1b`. This is a test-only evidence branch, not a product/controller migration. It is independent of the pending #76 visual-composition decision. No CSS, learner copy, code, canonical content, generated page, or shared runtime was changed.

Binding [Stage B specification](https://github.com/snowch/riscv-assembly-lab/issues/75#issuecomment-7286255345): keep existing Hello controller until parity is independently demonstrated; common full-program output-only controller, non-destructive legacy draft/undo/completion migration, fresh and upgraded profiles, actual current-revision stdout/termination, cancellation, no first-use modal, keyboard, export, persistence, offline. See the actual latest SPEC_READY in #75 if the linked comment is superseded.

## Existing data and behavioral contracts

| Contract | Legacy implementation | Common implementation at this main |
| --- | --- | --- |
| Current source | `site/workbench.js`, raw string at `riscv-assembly-lab:hello-source:v1` (missing key means starter; an empty string is a legitimate draft) | `site/course/workbench-controller.js`, raw string at `riscv-assembly-lab:<lesson>:<activity>:v2`; fallback currently recognizes only legacy addition. |
| Undo restore | `hello-source:v1:undo-restore`, raw source or absent; undo can restore empty source, persists across reload | Common draft undo uses `:previous`; different key and update sequence. A migration of source alone loses the recoverable previous draft. |
| Course progress | `riscv-assembly-lab:complete:v1` shared JSON array; `site/app.js` automatically marks Hello only on real exact stdout and source identity at done | `site/course/home.js` already owns this storage, but common controller has a manual completion checkbox. Do not replace automatic Hello progress with a manual gate, reset other progress, or fake a current successful output from historical completion. |
| Edit during preparation | Legacy submitted execution can finish and show earlier output labelled stale; cannot complete with newer source. | Common `onSourceChange()` stops an active session. #51 existing race regression explicitly expects the legacy behavior; candidate must preserve the specific approved Hello behavior (or request architect decision on any changed behavior), without changing other lessons' cancellation. |
| Output | Actual xv6 run, output accumulated verbatim, automatic completion permitted only for matching submitted source | Common `kind: "program"` uses actual output without injecting state reporter. Qualify the completion callback against the current build, activity and session identity; no source-text or predicted output check. |
| Export | Exact editable bytes as `hello.s` | Common export is context-named; preserve the existing source artifact contract. |
| First experience | Full starter asynchronously loaded; no automatic execution or runner introduction dialog; output-first presentation | Common controller can select Output but has other inspector/detail and control defaults; UI convergence remains the architect-approved coordinated task, not part of these tests. |

Implementation risks to address during Stage B: migrate both raw legacy draft and undo (including empty string) non-destructively; avoid re-importing older values over newer edits or restoring consumed undo after reload; do not delete learner state or overwrite unrelated lesson drafts; retain storage-denied tab-only fallback. If simultaneous legacy/new keys require a precedence decision not covered by the approved spec, confirm that decision with architect rather than discarding either copy. Preserve old controller until actual comparison at exact candidate SHA.

## Reproduce

From an exact product checkout containing this evidence directory, with Node dependencies installed:

```sh
npm run build
CHROMIUM_PATH=/usr/bin/chromium npx playwright test --config evidence/hello-controller-parity/playwright.config.mjs
```

`PARITY_SITE` may specify a separately built candidate's site directory. Keep the canonical Hello starter and original exact legacy fixtures from this branch when qualifying a candidate. Each test seeds a synthetic browser profile with the **actual legacy localStorage keys and raw formats** (not a mocked runtime), then opens the real route on a local static built release. It tests current production behavior before migration; it does not yet execute a legacy-to-new-controller software upgrade. A Stage B candidate must run these same profile contracts on the new controller and show actual before/after upgrade-state evidence. Each test runs real GNU assembly/link and xv6 through the production browser path where execution is asserted, never injects output. The offline case uses the real save UI and then disconnects the browser.

The suite checks a saved nonstarter with trailing newline and unrelated draft/progress, durable undo (including actual completion after restore), already-completed historical progress vs current output, empty draft distinct from missing, fresh Hello source-only false-completion rejection and actual completion, and saved-release offline undo/edited run/export/persistence. The original #51 `tests/browser/opening-lesson.spec.js` remains mandatory, including real error/repair, keyboard, stale preparation and cancellation. #76's independent visual checks remain mandatory in the coordinated product candidate.

These fixtures use the pre-existing stable visible labels and test hooks. A candidate with intentionally changed implementation internals may need a test-selector adapter, not a reduced acceptance assertion.

## Baseline results

30 November 2026: all six tests passed (37.5 s), with six actual stdout executions across online and offline cases, exact source downloads, and preserved unrelated data/progress. Build: 82 lessons, 18 modules, 331 verified payload files. Original main CI and deployment had already passed ([exact main workflow](https://github.com/snowch/riscv-assembly-lab/actions/runs/46499337728)); no candidate CI is claimed for this evidence-only branch. The earlier five-case preliminary run also passed, before the offline case was added. The final six-case log and exact manifest are retained.

## Real release-to-release upgrade baseline

A separate follow-up test creates the entire old learner profile via the actual old website UI, without seeding localStorage or injecting runtime output. The old release is main `27489088735ec828db4b186b80becb883bf86069`, release `698dd482f38b8dfd588457cac7ff2dcd1df798183ab5109be2ff8dd4a4eb5d78`; the current baseline is merged Phase A above. Both manifests are archived. The dynamic localhost server serves the exact built trees and switches the active release on the same origin; immutable older versioned assets remain accessible. Chromium uses real service workers, actual offline-download/update/restart controls and identical browser context/storage, with no mocked runtime or user storage values.

1. In the old release, start fresh, edit and actually run `Assembly works!`, enter a different saved source, restore starter and assert actual raw durable draft and undo bytes. In another real old lesson edit an independent draft, mark the lesson complete using its existing UI, and check both completion IDs.
2. Save the old release, switch server root, use the real update/restart controls, verify both tabs now have the new release ID. Check old Hello draft and Undo restore, unrelated lesson source and progress, and browser completion.
3. Disconnect, reload, undo restore, export exact original bytes as `hello.s`, actually execute the recovered source (`Recovered old draft\n` stdout), then reload offline and verify the consumed undo, retained draft, and historical progress.

Reproduce with two built release trees:

```sh
PARITY_LEGACY_SITE=/path/to/old/.build/site PARITY_SITE=/path/to/new/.build/site \
  CHROMIUM_PATH=/usr/bin/chromium npx playwright test \
  --config evidence/hello-controller-parity/release-upgrade.config.mjs
```

Final result: **1 passed (42.3s)**, two actual xv6 executions across the two releases, two tabs upgraded at the same origin, both course completion IDs and unrelated source preserved, legacy Undo restore and exact offline source download succeeded. [Immediately after upgrade](upgraded-undo.png) and [recovered real offline output](offline-recovered-output.png) are unscaled viewport evidence; full console log in [real-release-upgrade.log](real-release-upgrade.log).

This is a real browser-profile and software-release upgrade, but both baseline releases still use the legacy Hello output controller. It is a qualified baseline/portable test for the actual Stage B controller candidate, **not** evidence that controller migration has been implemented or accepted. Future candidate should run this exact old-to-new path and six seeded baseline tests against the migrated controller; keep exact #51 recovery/stop/stale regressions. No changes to product code, route, UI or scope.
