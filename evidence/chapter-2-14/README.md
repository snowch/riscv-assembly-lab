# Chapter II unit 2.14 and integrated journey

Chapter head f743a6dcfba844d06a176784e7e26bd79130cb1a on main
611448dfc68d740e924f370cbe8e200a67f76bd2. Chapter PR #69, issue #66.

The unit begins with the complete editable entry/input/exit scaffold.
Reference, faulty and blank practice occupy separate drafts. The checks
compare actual t0 and t2 at linked breakpoints. The 100 reference
visits show actual (t1,t2) = (10,1), (1,2), (0,3).
All twelve specified inputs, an alternative using an inline result label,
the repaired boundary and the two planted faults execute in xv6.
Independent QEMU verifies the same complete instruction bodies using
an explicit Linux assertion epilogue.

The screenshot set covers the unopened scaffold, alternative result,
reference branch, incorrect zero result and repaired UINT64_MAX result
at four widths and in both themes. An additional 32 exact-head captures
cover the earlier JAL, loop, product and division presentation states.
The browser regression covers the
complete saved-release navigation journey, manual repair, source export,
Playground re-import, Stop and source-edit clearing, and legacy next route.
This is intermediate unit verification. Full integrated CI and independent
chapter acceptance remain separate gates.

[Exact-head CI](https://github.com/snowch/riscv-assembly-lab/actions/runs/46405239000)

Verify with `sha256sum -c SHA256SUMS`.
