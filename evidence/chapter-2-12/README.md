# Chapter II unit 2.12 verification

- Chapter PR #69, issue #66, epic #39
- Chapter head a562f5220ae23bc2bcf0b852c1626b29542b1f13
- Main baseline 611448dfc68d740e924f370cbe8e200a67f76bd2
- Exact-head CI https://github.com/snowch/riscv-assembly-lab/actions/runs/46392627982

The complete xv6 program assembles and links with the bundled GNU tools.
The actual xv6 debugger steps all five multiply instructions across seven
worked cases, four exercise repairs and two isolated failures. Independent
QEMU 10.0.13 executes the same instruction bodies and uses a Linux exit
epilogue to assert results, the two inputs and x0. BigInt computes expected
values in the regression harness. The lesson groups actual captured values.

The screenshots show five observation stages at 360, 768, 1024 and 1440
CSS pixels with light and dark themes. The exercise reads back the two
distinct incorrect results before repair. The screenshots and logs are
implementer evidence for intermediate independent review.

Verify the archive with `sha256sum -c SHA256SUMS`.
