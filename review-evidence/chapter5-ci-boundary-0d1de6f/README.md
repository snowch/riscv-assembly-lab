# #89 exact-head aggregate CI sequencing correction

Hosted b5bca33 full run 46909386907: 667 passed, 114 skipped,
one boundary-history timeout. Architect finding 7352530098.
Temporary actual Worker and DOM capture on the original exact desktop
test succeeded locally (initial run and six repetitions); did not reproduce
the hosted timeout itself. Real first pause was record_score 0x10048;
actual tracked returns and pair_shift/memset through inspect_result 0x10038.

The old badge-only wait can see the previous real pause after Continue.
The corrected test observes actual fresh Worker generation/pause ID and
matching rendered PC/explicit linked entries and saved RA returns.
In corrected traces this old-state sequence occurred on 11/24 transitions
in three repetitions, including the final pair-return to inspect_result.
All eight exact ordered entries/returns remain asserted, with SP and all
12 saved registers, actual memset return, memory bytes and final values.
No product code, blanket timeout change, skipped or fabricated row.

Exact pushed **0d1de6fc403db4e936d8d1841684cf33e57e5b77** targets current
main 8e2877d. Targeted desktop 4/4, three exact-head repetitions 3/3 pass;
deterministic build 89 lessons/18 modules/376 files. Local independent
course suite not run successfully (qemu not installed in environment);
full exact hosted CI remains required. Logs preserve actual event records,
including the local reproduction limitation and stale state evidence.
