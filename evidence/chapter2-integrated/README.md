# Chapter II integrated evidence index

Course head: e9ff66e7b290e475d425a59885419d62122c43ee
Main: 611448dfc68d740e924f370cbe8e200a67f76bd2
Release: d81ef44f1fa3079eb9af4e0d392b171e48191cd00607d613acdee4f886f72988

After the final unit implementation checkpoint, integrated accessibility
verification found inherited button background transitions could leave text
and background from different themes during the 150 ms transition. The
actual theme-change regression failed on both desktop and phone before the
fix (contrast ratio 1.17756 for a scratch bit). The scoped Chapter II
button CSS synchronizes the paired text and background tokens. Lesson
source, runtime assets and navigation are unchanged. The audit samples
all fourteen routes, four viewport widths, two themes, initial and actual
debugger pause states.

## Unit evidence

| Units | Latest implementer checkpoint | Evidence |
| --- | --- | --- |
| 2.1–2.2 | [f06504e](https://github.com/snowch/riscv-assembly-lab/pull/69#issuecomment-7269138289) | [15347523656](https://github.com/snowch/riscv-assembly-lab/actions/runs/46355729094/artifacts/15347523656) |
| 2.3–2.4 | [6194508](https://github.com/snowch/riscv-assembly-lab/pull/69#issuecomment-7270552097) | [15351668188](https://github.com/snowch/riscv-assembly-lab/actions/runs/46365461338/artifacts/15351668188) |
| 2.5–2.8 | [25b702e](https://github.com/snowch/riscv-assembly-lab/pull/69#issuecomment-7270986843), [b92619b refinements](https://github.com/snowch/riscv-assembly-lab/pull/69#issuecomment-7272009235) | [15353466835](https://github.com/snowch/riscv-assembly-lab/actions/runs/46368558164/artifacts/15353466835), [15355404894](https://github.com/snowch/riscv-assembly-lab/actions/runs/46375503757/artifacts/15355404894) |
| 2.9 | [b92619b](https://github.com/snowch/riscv-assembly-lab/pull/69#issuecomment-7272009235) | [15355404894](https://github.com/snowch/riscv-assembly-lab/actions/runs/46375503757/artifacts/15355404894) |
| 2.10 | [46ea8c1 runtime](https://github.com/snowch/riscv-assembly-lab/pull/69#issuecomment-7273016835), [8f6cdcb presentation](https://github.com/snowch/riscv-assembly-lab/pull/69#issuecomment-7274281946), [d2b7911 refinement](https://github.com/snowch/riscv-assembly-lab/pull/69#issuecomment-7275369600) | [15358704193](https://github.com/snowch/riscv-assembly-lab/actions/runs/46382290334/artifacts/15358704193), [15361844650](https://github.com/snowch/riscv-assembly-lab/actions/runs/46390899197/artifacts/15361844650), [15367982832](https://github.com/snowch/riscv-assembly-lab/actions/runs/46398354671/artifacts/15367982832) |
| 2.11 | [d39f757](https://github.com/snowch/riscv-assembly-lab/pull/69#issuecomment-7273519546) | [15361270249](https://github.com/snowch/riscv-assembly-lab/actions/runs/46385772259/artifacts/15361270249) |
| 2.12 | [a562f52](https://github.com/snowch/riscv-assembly-lab/pull/69#issuecomment-7274661422), [d2b7911 refinement](https://github.com/snowch/riscv-assembly-lab/pull/69#issuecomment-7275369600) | [15364672993](https://github.com/snowch/riscv-assembly-lab/actions/runs/46393487744/artifacts/15364672993), [15367982832](https://github.com/snowch/riscv-assembly-lab/actions/runs/46398354671/artifacts/15367982832) |
| 2.13 | [562a68a](https://github.com/snowch/riscv-assembly-lab/pull/69#issuecomment-7276041681) | [15370082256](https://github.com/snowch/riscv-assembly-lab/actions/runs/46402875990/artifacts/15370082256) |
| 2.14 and full journey | [f743a6d](https://github.com/snowch/riscv-assembly-lab/pull/69#issuecomment-7276636675) | [15372700903](https://github.com/snowch/riscv-assembly-lab/actions/runs/46406670380/artifacts/15372700903) |

All thirteen preceding unit artifacts were checked against GitHub metadata
and were available. Local checksums of durable ZIPs were verified. The
latest unit archive contains 72 screenshots, the exact previous release
manifest and local execution and regression logs. The current manifest
verifies the unchanged source and catalog plus the new CSS against 315
payload hashes.

## Independent gates

- [Chapter I published acceptance #55](https://github.com/snowch/riscv-assembly-lab/issues/55#issuecomment-7269982460) is closed.
- [2.9 branch checkpoint](https://github.com/snowch/riscv-assembly-lab/issues/42#issuecomment-7272201114) and [2.11 loop checkpoint](https://github.com/snowch/riscv-assembly-lab/issues/42#issuecomment-7274805291) have bounded independent UX acceptance.
- [2.10/2.12 review](https://github.com/snowch/riscv-assembly-lab/pull/69#issuecomment-7276005434) accepted both presentation corrections at their checkpoint.
- Full Chapter II independent acceptance and exact-head green CI remain the integrated gate. #44 and #45 remain binding for later chapters.

[Full current CI](https://github.com/snowch/riscv-assembly-lab/actions/runs/46408750750)

Verify archive with `sha256sum -c SHA256SUMS`.

## Exact-head local verification

- Full Node suite: 112 passed; native background protocol passed.
- Targeted packaged-release browser suite (navigation, chapter journey, digit counter): 33 passed, 1 skipped.
- Independent QEMU: 57 passed (17 digit counter, 11 JAL/JALR, 13 multiply, 16 division).
- Asset verification: 38 pinned assets and reproducible xv6 checkpoint.
- Release: 82 lessons, 315 verified files. Full CI remains separate from these local results.
