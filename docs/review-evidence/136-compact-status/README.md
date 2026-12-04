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
Both status-bearing tools retain their single-line name. The 360px header
wraps one extra tool onto its own row to preserve name and hit areas.
Desktop height changes from 68.375 to 65 CSS px; status transitions do not
add/remove text rows. At 768×1024 height changes from 120.375 to 117.
See also the automated shared-course geometry assertions (including 720px
as the effective viewport of a 1440px screen at 200% zoom; not a claim
of browser UI zoom testing).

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
