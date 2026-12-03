# IX two bounded teaching corrections

Product 58510a9725235bde010c323726f27edab9fc120a responds only to #101
CHANGES_REQUESTED 7382178307 on b5128469 and main 6d1d256. No runtime,
execution target, source fixture (except the new native case), navigation,
catalogue inventory, earlier chapter or archive changed. All earlier
actual native/UX/runtime evidence and 874 browser test identities retained.

9.3 practice visibly defines ta/ma, explains exactly which source immediate
and LMUL operand to edit, and compares actual external t1/t3/t4.
The expected fresh case table is nonempty, focusable, accessible and explicitly
separate from original recorded machine observations. Exact specification
math asserted for SEW32 profiles:

| VLEN | LMUL | AVL0 | AVL1 | AVL3 | AVL16 | vtype |
| --- | --- | --- | --- | --- | --- | --- |
| 128 | m1 | 0 | 1 | 3 | 4 | 0xd0 |
| 128 | m2 | 0 | 1 | 3 | 8 | 0xd1 |
| 256 | m1 | 0 | 1 | 3 | 8 | 0xd0 |
| 256 | m2 | 0 | 1 | 3 | 16 | 0xd1 |

9.6 tells learners to first observe the intentionally safe original n=11
subtraction mismatch externally, then repair vsub.vv to vadd.vv. The
predicted wrong and repaired values are labelled expected, not current
or previous live recordings; the existing original repaired native
recordings remain separate. Original n0/1/5/11, exact 17-word inputs
a[i]=i and b[i]=-2*i, allocation 68 bytes, both counts 17,
actual current bounded display of x/17dw commands, correct 0..-16
outputs, guard and modulo boundary procedure are explicit. Optional blank,
deliberate reference-after-attempt and current draft/export preserved.
Actual external execution still requires the user's locally installed tools;
no browser execution or automatic source validation is claimed.

Only the genuinely new n=2 positive, in-bounds case was requalified.
The [exact complete source](boundary-source.s), derived from the approved
reference with first two input pairs and both counts 2, has SHA256
9d10e31a24e9889e8685733fb506bed69e803194456225509c52dc8309480bdf.
GNU assembler/linker 2.44, QEMU Linux-user 10.0.13 and RV64-capable GDB
17.2, actual source/ELF/link listing and GDB named result logged.
Actual 2/2 VLEN128/256 ELEN64 results: both eleven-word buffers
[-2147483648,0,0,0,0,0,0,0,0,0,0], raw first word 0x80000000,
remaining a3=0, guard_scalar=0x13579bdf and guard_vector=0x2468ace0,
both normal process exit. The existing independent fixture now includes
the exact n=2 case without removing its n=3 or other cases.
No unqualified, invalid-access, fault or historical halfword-stride run.

Targeted Node 10/10 and existing browser matrix 9 passed/3 intentional
non-desktop skips. All four 9.3 sizes x both themes, visible exact
policy wording and every fresh table cell, actual keyboard model and
current download; in the preexisting coherent desktop external test,
visible 9.6 mismatch/fresh instructions and table values, actual edited
17-word command display and exact current downloaded bytes, reference
and blank draft and no Worker checked. Existing tests and old assertions
preserved. Current build has 110 lessons/20 modules, 874 cases/86 files.
Measured and exact committed immutable release
aafec7dd30506ac608f3a8392e858c285ab5f1ec3c2740ccc51c191c81618b4d
have identical all 441 payload paths/digests.

Raw browser SHA256 ef0f592872b8b6e42fb25aef551ff5fd66353514aaed2e1bf1299752b791ff5c; raw native SHA256 cbb538547da4ae5f5e49efe7c24dd77269b740d86205caaad72a8389a9f98173.
Logs normalize ANSI/trailing whitespace and browser request noise only.
Ready for the renewed exact hosted full CI, then formal implementation
handoff and independent acceptance. No self-merge or publication claim.
