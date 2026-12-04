# Final clean-break publication smoke — implementation evidence, independent acceptance pending

Exact corrected deployed main `91c902a779f1a684f94f8b1e29a2bddf5f76b51b`,
tree `db1181a65e6a2606ced2d5acd27f0ea0aac93696`, identical to
independently approved #135 `9d39041ace176badf969a6725def98e3c347fdf5`.
#135 test-only breakpoint correction follows independently approved #134
clean-break `5719a82eea7b240e6e8ee73b4a36d1acd5e2aa48` and prior merged
main `5274f105380a669065defb6d247c562933f823db`; site/content/tools
unchanged in #135. [Exact main workflow 47371226039](https://github.com/snowch/riscv-assembly-lab/actions/runs/47371226039)
all 11 jobs successful including stable check/package/deploy. Exact hosted
deterministic and packaging logs both report release
`1516dafee14dc78123e767a025ede1cd9a4bf77c033f2befe758cbd003c6ba66`,
502 payload rows / 63,775,404 bytes / 1007 package files.

## Exact actual publication integrity

Public root and immutable manifest byte-identical, exact deployed SHA/release
matches hosted jobs. All 1004 declared root+immutable payload lengths and
SHA-256 hashes passed on first attempt. Actual canonical catalogue matches
exact merged main: 118 unique routes, 14 chapters, 109 required + 9 optional,
zero legacy. All 118 canonical lesson HTML paths verified; all 28 retired
directory AND explicit index URL forms return HTTP404 (56 requests), none
listed in manifest. Retained versus previous parsed catalogue entries unchanged.

Actual 123 root HTML pages parsed during verified streaming payload reads.
18,594 repo-local href/src/poster/action references checked, including HTML
fragments; zero unresolved targets. 854 external/non-repo references not
traversed. Initial parser assumed tracked root path names (staging local
parser had 18,471 references), and reported 3,139 false dangling references
to the build-rewritten immutable release asset prefix. Initial raw audit
and stderr retained. All 3,139 had exact current immutable prefix, no
fragment, and corresponding root and immutable payload paths already
verified with identical matching SHA; correction script reconciles only
those recorded rows and preserves all prior actual evidence. No duplicated
network checks.

## Actual ordinary online and offline learner smoke (360×800)

- Home canonical Start interaction; actual Hello starter output, actual
  ordinary edited output, and approved practical `Assembly works!` output
  and matching current source download. Actual completion marker persists
  through reload, canonical Next/Previous and source draft persists. Menu
  shows 118 completion entries and zero legacy. Initial harness tried
  manual checkbox absent on Hello; then an arbitrary edited output did
  not satisfy exact practical. Raw first and second attempt logs retained.
  Corrected harness used the actual designated exercise, verified completion
  and current export. No product changes; starter not repeated.
- Typed bare-metal multi-file boot-print: actual edited UART, current direct
  entry and aligned stack/pointers, actual object source/linker hashes and
  current linked ELF identity, exact two-file source/options ZIP and
  downloaded ELF matches actual hash. Continue: actual Edited UART plus
  newline, bounded park without physical timing or OS exit claim.
- Independent optional record-transfer: actual starter a0=320,
  supported visible Debugger line-number form and selected linked address
  equals actual paused PC 0x10058 at line 34, Continue/Finished and exact
  current source export. The harness incorporates independently approved
  #135 breakpoint form correction rather than virtualized gutter assumptions.
- Optional host-only board-led: no browser execution controls, actual
  historical/physical scope and canonical optional Pico guide link; distinct
  progress 109 required /1 complete, 9 optional /1 complete. No board or
  host execution. Actual external guide reads expected versus recorded
  distinction and downloads exact archived assembly/linker files; conceptual
  Arm and own-port debugger sections distinct, no scripts/actions executed.
- Actual saved release installed and disconnected, current practical edited
  source/output/export, completion, canonical navigation and reload retained
  learner draft; fresh optional record scale 11 actual a0=352, actual
  selected linked breakpoint/PC and Continue/export, current external guide
  exact assembly/linker download under service-worker control.

No fault reproduction, unrestricted execution, physical hardware, new
qualifications or independent review claim. All prior qualified scoped
evidence remains in existing final disposition/reuse ledgers and accepted
chapter evidence. Implementation requests independent PUBLISHED_ACCEPTED
for #76/#129/#79/#39.

The original predeployment harness/checksums and validation log are retained
as historical staging provenance (prior 5274f105 before test-only fix).
Live harness is guarded by exact corrected commit and release; current
SHA256SUMS covers final raw files and logs. Reproduce only against this
exact release with installed Playwright/Chromium and
EXPECTED_RELEASE=1516dafee14dc78123e767a025ede1cd9a4bf77c033f2befe758cbd003c6ba66:
`python verify-final-publication.py`, then `node browser-smoke.mjs`
and separately `OFFLINE=1 node browser-smoke.mjs`.

The intentionally interrupted second attempt log had one extra blank line at
EOF; normalized text for Git whitespace checks, exact original retained as
browser-practical-initial.log.gz with raw original SHA recorded separately.
