# 3.6 additional actual-runtime proof

Candidate source head: `972e830047dff1a9a4b5f61fa8cd97b52aba73f4` (draft PR #71).
The app and complete source are byte-identical to `32b649567e0585d3697a8c814c43334486cb830b`; only tests/browser/fetch-reference.spec.js changed. Prior 40 screenshots/8 viewport matrix are at [ca5e331](https://github.com/snowch/riscv-assembly-lab/tree/ca5e331812d2abe207c8ee0492a46038ef4007dd).

The new read-only Playwright Worker check reads the actual ELF SHA-256, full built program, paused PC, all 32 actual integer registers, breakpoint selection, execution token, pause identity and step count. Model navigation (Next/Previous/Reset) must leave them unchanged along with the UI reading snapshot; real Step advances the pause/PC and t2. Neither source nor Worker state is injected/replaced. The 13 fresh source variants cover seven BNE and six unchanged BEQ cases, real linked branches, wraparound, no integer register mutation by branch, fresh real final t4 and finish. The prior desktop run preceded the added complete-source equality assertion/capture-only additions; exact candidate test output is separate.

Four additional screenshots capture the actual fall-through and independent BNE repair at 1440×1000 and 390×844. These are action screenshots, not conceptual mockups. Exact packaged release build: 358 files.

Exact test candidate: desktop 4/4 (including packaged offline, actual worker invariance, edited/independent paths and cancellation); phone 5/5 (including all 13 fresh real CPU paths, invariant worker, folding/error recovery, edited/independent paths and cancellation). Desktop prior 13/13 fresh actual paths passed before added source equality assertion. Cancellation holds the actual assembler asset during preparation, stops first, edits newest full source, releases asset, asserts no retired execution worker was created, and restarts a genuine fresh run yielding t2=11.
