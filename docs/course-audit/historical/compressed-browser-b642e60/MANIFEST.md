# #105 original evidence and source provenance

Historical exact head `b642e604461758cd22806a26b9cf1f7ea4ea17be`; underlying #98 base `6a553c4737fba116327b57aeb4b21b1fdb35ce56`. The original seven changed paths are listed below. Exactly retained metadata, verbatim selected ordinary records, same-blob active source reuse and link-only provenance are distinct statuses.

| Original path (exact historical link) | Git blob | SHA-256 | Retention |
| --- | --- | --- | --- |
| [docs/review-evidence/compressed-browser-6a553c4/linked-elf-metadata.log](https://github.com/snowch/riscv-assembly-lab/blob/b642e604461758cd22806a26b9cf1f7ea4ea17be/docs/review-evidence/compressed-browser-6a553c4/linked-elf-metadata.log) | `bf44a0ee664a353a1eeca728aacd6bba762f2aa3` | `78ba3aaeff6549d7bca88eff54bdc744a498b02558f3d54f6ed92e31fa3c9ec2` | [Exact bytes](linked-elf-metadata.log) |
| [docs/review-evidence/compressed-browser-6a553c4/production-worker.log](https://github.com/snowch/riscv-assembly-lab/blob/b642e604461758cd22806a26b9cf1f7ea4ea17be/docs/review-evidence/compressed-browser-6a553c4/production-worker.log) | `8c0f3bc9ef119ce7e01165fae3b4fa15b69d6d44` | `3e74ce3e5a44c91c740775d487ee2bcc1bc936a1ace9c18d0ac131c200a5538a` | [Verbatim ordinary-positive subset](production-worker-positive.log); original full log linked, not copied in full |
| [docs/runtime-compressed-browser-qualification.md](https://github.com/snowch/riscv-assembly-lab/blob/b642e604461758cd22806a26b9cf1f7ea4ea17be/docs/runtime-compressed-browser-qualification.md) | `236fb4beeafcfc8299dcdf2b239f84453dbe30f2` | `ca6fcf4e1a418a64eb94ae8efd878ef60d1147e85fd7980b1a8aab2e8c322f66` | Link-only exact historical provenance; not copied or run |
| [tests/fixtures/runtime-compressed-browser/compressed-mixed-width-exercise.s](https://github.com/snowch/riscv-assembly-lab/blob/b642e604461758cd22806a26b9cf1f7ea4ea17be/tests/fixtures/runtime-compressed-browser/compressed-mixed-width-exercise.s) | `21c8160b4afea323b71e86d6c5d337c9402258aa` | `1f44d5c2f2c0d842fbbbd8e17d20ad457482d0b9158c5a1bedd641bf74295ef7` | Exact blob reused at `content/chapter-9/compressed-mixed-width-exercise.s` (local successor 7f4428b5) |
| [tests/fixtures/runtime-compressed-browser/compressed-mixed-width-repair.s](https://github.com/snowch/riscv-assembly-lab/blob/b642e604461758cd22806a26b9cf1f7ea4ea17be/tests/fixtures/runtime-compressed-browser/compressed-mixed-width-repair.s) | `d8bd53f9c580f5103732b51ee273940d94a79c49` | `94a8a1cf028070b87be2d6c870c7db47c8a6aa8a121dabc38e320a44b3920302` | Exact blob reused at `content/chapter-9/compressed-mixed-width-repair.s` (local successor 7f4428b5) |
| [tests/fixtures/runtime-compressed-browser/compressed-mixed-width.s](https://github.com/snowch/riscv-assembly-lab/blob/b642e604461758cd22806a26b9cf1f7ea4ea17be/tests/fixtures/runtime-compressed-browser/compressed-mixed-width.s) | `43e847ceb25f3a80b9726d03323727388f5bd6dc` | `55bf0e7d1c7c77c37ee71d385e4db9e1d85ca3f5f9b47a359f321aaa14996e18` | Exact blob reused at `content/chapter-9/compressed-mixed-width.s` (local successor 7f4428b5) |
| [tools/check-compressed-production-browser.js](https://github.com/snowch/riscv-assembly-lab/blob/b642e604461758cd22806a26b9cf1f7ea4ea17be/tools/check-compressed-production-browser.js) | `96fe1864fa1ba908e59fadd47048851ac41810d1` | `5b22de1857a6141928d1ae80b9f4ee59ff21fe8c4c901d24e3aea965f123a1b3` | Link-only exact historical provenance; not copied or run |

## Verbatim subset line provenance

The selected ordinary evidence text contains exact original line bytes without editing or reordering. The source ordinary records are retained below; nonselected diagnostic/boundary material remains available only via the original provenance link. The following numbers are 1-based physical lines in the original raw log.

| Original line | SHA-256 of exact line bytes (including newline) |
| --- | --- |
| 1 | `940afce54ac4d949c466805fd07786579d5d7d939f690bff206e7f1a36f7f6bc` |
| 2 | `98907d491baf37806b9831f8e78e363fa4f33ac787bb679fe6c9ff3efcacf91c` |
| 3 | `4924add156ce420648ad05befd73204068dddeb322c4bab9c289ba835cb2d2e0` |
| 4 | `30a18689bdc61078bec6125825d98fcc5adcf19abf425dffc31cb36004296db1` |
| 5 | `c52e800110567443e1fb74944fdfc436347b99e11714e6889de7c5b7b2bf4cd0` |
| 7 | `afc54f6d192f2ec1b5dbd370ea72b5ab64fa5c28aa42dcd1c6d114d4d3a51fb0` |
| 10 | `c62930d3916a05af81572cdb23ea34119bb52f6558866cf0f5b4e7444e26f87b` |
| 11 | `05b0dc03e868cbf00863c177bf2ff4afd6b3db836c91ecc344d76630efc763cd` |
| 12 | `ebbbdc5e0cc139a7f53fe6d25fb4fd32d41002c6dfd5bcaeb269a2bd5f185b10` |
| 13 | `78d98e5975b518c56025190caae7d127937a1f3ffc4101caf8805255dbb9b8b5` |
| 14 | `851842da5b64bedb1a9b0625a2a081e6b6bf5567d03b63b8b3366db116a3d3d9` |
| 15 | `16147aafc072241a543900e372b5596205427c9f6b52e5cd2756cb38afb97afc` |
| 16 | `0fc85367ff22a669662f3264afa8b6b4712c923eacbda1173dd41a5dd2d68096` |
| 17 | `39703a6512117e5a276afdd77d518634e93ec7cfe3107513f668f36239addff7` |

Whole retained positive log SHA-256: `a7170641400af674fee63aac368f42c39ff8712824e59569829726bb22917e34`.
Whole exact retained metadata SHA-256: `78ba3aaeff6549d7bca88eff54bdc744a498b02558f3d54f6ed92e31fa3c9ec2`.
