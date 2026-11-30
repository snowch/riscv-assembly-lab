# Chapter II 2.10 exact-head evidence

Draft PR #69, head 46ea8c1efe27e740b8f08e301a29d3e71a75d95f; main 611448dfc68d740e924f370cbe8e200a67f76bd2. The only delta between b1cb82d and this head is a corrected browser test, not shipped code. Actual Node and native Rust checks, independent QEMU, generated assets and local built-release smoke are included. Final focused browser runs on exact-head test source. Evidence is not a merge candidate.

- Actual initial JALR defect: old runtime produced 0x10009 instead of 0x10008. Native failure confirmed, one-line ISA correction generated and independently rebuilt byte-for-byte.
- First broad browser run on the corrected runtime reached the correct odd case, but the new test subsequently tried to click Stop after a source edit had already automatically stopped execution. The test now explicitly asserts automatic stop, separately tests explicit Stop and directly stopping at inspect_result without invented jump rows. All four exact-head focused tests passed.
- Actual clean downloaded exact-head release tested offline on previously unvisited jump lesson; odd-observations.json shows odd source t0, actual next PC and actual three rows plus result. Actual screenshots 360/768/1024/1440 in both themes and 360/768/1440 exact offline odd case in both themes. No substitute execution.
- No physical hardware, timing, general alignment or entire ISA qualification claim.
