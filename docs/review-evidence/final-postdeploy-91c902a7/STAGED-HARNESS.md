# Final release publication harness — staged ONLY (no actual public evidence yet)

Parent exact independently approved/merged #134:
5274f105380a669065defb6d247c562933f823db, tree
d65e835ef998d35613588dd0293c999f34d90b09 equals approved
5719a82eea7b240e6e8ee73b4a36d1acd5e2aa48.
Coordinator #76 comment 7414560678 / delegated staging claim 7414571862.

Main workflow 47354493611 deterministic job already reports 502 files
and release 1516dafee14dc78123e767a025ede1cd9a4bf77c033f2befe758cbd003c6ba66
(1007 packaged files), but NOT yet deployed or accepted. No live site
request, browser execution, product edits, or public smoke result occurred
during staging. Check current exact successful package and deploy jobs
before executing live scripts. Never run against older/mismatched live release.

Staged inventory and syntax-only:
- exact local Git tree, 502 site paths and 123 generated HTML pages;
  18471 local references parser check, zero missing targets (including
  HTML fragments).
- 118 exact unchanged canonical catalogue rows /14 chapters /109 required
  +9 optional; exact 28 removed IDs from previous catalogue; local inventory
  from two exact Git trees.
- exact approved copied source and archive parser bytes.
- Node/Python syntax checked, no browser or public calls.

After all 11 exact main jobs SUCCESS (including stable check, package,
deploy) and verified same release ID, run from this directory:

    export EXPECTED_RELEASE=1516dafee14dc78123e767a025ede1cd9a4bf77c033f2befe758cbd003c6ba66
    python verify-final-publication.py > integrity-summary.log 2> integrity.stderr
    TMPDIR=/dev/shm node browser-smoke.mjs > browser.log 2> browser.stderr
    TMPDIR=/dev/shm OFFLINE=1 node browser-smoke.mjs > offline.log 2> offline.stderr

Integrity: exact root+immutable manifest identity, 1004 declared file
length/SHA checks, exact public catalogue/118 canonical routes, 28 retired
route directory and explicit index HTTP404 each, all verified root HTML
local link/asset targets and fragments. No external sites traversed.
Streaming hashing saves disk; retry only failed payload requests.

Browser: ordinary bounded positive Hello starter/edit actual output,
current source export, completion and reload/Next/Previous; real typed
boot-print edited UART, current actual linked ELF and source/linker ZIP,
bounded normal park; ordinary independent optional record baseline a0=320
and offline fresh scale a0=352 with actual named breakpoint/Continue/export;
host-only optional board guide and separate optional progress; explicit
external archive assembly/linker download, conceptual Arm and external own
port guide, no scripts, host/board or arbitrary execution. Actual offline
saved release, current edited learner work/reload, current record and
external assets. No historical fault or unsupported diagnostic execution.

If all live checks pass and exact main remains current, retain raw
checksummed evidence in separate evidence-only branch
review/final-postdeploy-5274f105 parent exact main, no new PR/merge.
Use existing isolated sparse repo /dev/shm/ix-integration. Independent
architect owns PUBLISHED_ACCEPTED and closure. Any harness finding should
be labelled and corrected on actual evidence only, preserving raw failure
and no product edits.
