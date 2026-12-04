# #136 — compact global tool status evidence

Baseline: main `91c902a779f1a684f94f8b1e29a2bddf5f76b51b`.
Candidate: this commit's source and reproducible `npm run build` output.
Captured from the built site served locally over HTTP, with actual Chromium
(Playwright), not mock HTML. The source and screenshots are committed together
so the PR's precise head identifies them. No claim of publication.

## Responsive before/after

`before-{width}-{theme}.png` and `after-{width}-{theme}.png` are
uncropped-width header screenshots on `/lessons/program-structure/` in a
fresh browser context at 320, 360, 390, 768, 1440 CSS pixels, in both light
and dark mode. Header naturally wraps at narrow widths; the existing
icon-only Calculator/Reference/Theme design below 520px is unchanged.
Both status-bearing tools retain their single-line name. Narrow media rules
remove unused horizontal padding, preserving 48px height and the existing
initial-editor visibility at 360px; tools wrap naturally when narrower.
Desktop height changes from 68.375 to 65 CSS px; status transitions do not
add/remove text rows. At 768×1024 height changes from 120.375 to 117.
See also the automated shared-course geometry assertions (including 720px
as the effective viewport of a 1440px screen at 200% zoom), plus separate actual browser zoom evidence below. No claim
of unsupported device coverage.

## Actual lifecycle

`transition-01` through `transition-08` show the real Hello World
workbench after fetching actual runtime files, using its real Run/Stop and
editable source. A held then aborted assembler WASM fetch produces an
actual runner load failure; removing the interception and retrying runs real
xv6 Hello output. Inserting a nonterminating loop after its actual write
permits capture of running state and Stop; ordinary invalid assembly
produces a local diagnostic, never a global red runner failure. Free memory
is distinct from Stop. The dedicated-worker failure harness blocks service
workers, so the red Offline badge in those captures means genuinely
unavailable offline downloads in that test context, not network loss.

`transitions.log` contains observed accessible runner name, badge,
native lifecycle phase, local workbench state and actual console output
for each capture. Regression assertions on the published-shape built header
and source fixtures accompany these screenshots in the shared-course and
Hello output controller browser suites.

## Supplemental exact-layout checks

The 360×800 initial reference composition was checked on the actual built
site for read-bits, one-pattern-two-readings, hello-world and
add-inside-processor in both themes: each has at least one initial visible
nonblank source line and no horizontal overflow. The common header remains
113px high there. Both desktop and touch-phone responsive regression
projects pass.

The additional actual browser zoom screenshots (both themes) were captured
through Chromium Settings → Appearance → Page zoom → 200% in a separate
temporary browser profile, rather than setting an artificial CSS transform.
The recorded viewport changed from 1440 CSS px width / DPR 1 to 720 CSS px
width / DPR 2 with zero horizontal overflow and all five existing tool
targets remaining at least 44×44 CSS px; see `zoom-geometry.log`.

`transition-09-offline-saved.png` captures a real saved, verified offline
release with normal service workers enabled, independently of the
dedicated-worker failure harness above.

## Hosted mobile regression correction

Hosted run 47390796991 on candidate 66703cf exposed ten initial-viewport
geometry regressions across Chapter VI/VII and mixed-width IX in browser
shards 3/4 and 4/4. The canonical unversioned source fixture retains the
native Theme label/select, unlike the packaged site (which has the existing
Theme icon). Adding the runner icon could push that narrow row over its
wrap threshold. We reclaimed unused gap and horizontal select padding,
preserving the original control, native options, legible fonts, at least
44px hit dimensions and original lesson actions. No workbench/test
acceptance assertions were relaxed.

The original exact failing phone cases now pass 10/10 locally; the new
native 360px header regression also passes in both browser projects.
`native-before-*` and `native-after-*` show the actual source fixture,
both themes, on the same 360×800 viewport. Baseline source header
115.984px to corrected 113px, the mixed-width action bottom 750.359px to
747.375px, pipeline action bottom 795.438px to 792.453px, with zero
overflow (see `native-header-geometry.log`). Separate from deployed-shape
header screenshots above, these show the native CI fixture and its real
local primary action remaining within the initial viewport.

A route-by-route source fixture geometry comparison against exact baseline
main covered all 118 lesson routes at 360×800, touch-emulated, light mode:
zero increased headers and zero previously in-viewport primary actions
displaced beyond the viewport. See `native-route-audit.jsonl` and summary.
This geometry audit is not a substitute for the protected full hosted
browser/runtime gate or independent review.

Shard 2 later reported the same underlying 360px issue on the two
initial-reference-composition theme tests. The corrected native fixture
passes both with project-pinned Playwright Chromium 141.0.7390.37,
including all four routes in each theme. The ten earlier failures plus
new native header test also passed with this exact browser (11/11).

Shard 1 finally reported the same cause for arithmetic 2.3/2.4's 360px
toolbar position (869.5px instead of <850px). All four old hosted browser
shards failed only these narrow layout checks (14 cases in total); all
four non-browser components passed. A fresh full hosted run is mandatory
for this corrected candidate; the failed predecessor is not approval.
