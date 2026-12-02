# Chapter XI 11.2 normal ELF load and initial stack — bounded positive evidence

Explicit [#104 11.2 specification](https://github.com/snowch/riscv-assembly-lab/issues/104), exact content B #107 `2ed79ced6e1d80fc06baade7237305bf01cd9b6f` `content/chapter-11/elf-load-stack.s` copied byte-for-byte to isolated evidence path. Source SHA256 `82e79291667bc37ccec9fa522060c47385f1686024b1add12e6bf7fdbac93391`, starter actual pinned ELF `81979390ad4430f390b67058e5670958521010e200d6b7fa78261abaa9db245b`. Five positive inputs use only the specified marker edits and paired visible SP subtraction/restoration. No hidden guest code, runtime changes, product edits, fault/guard testing, arbitrary memory or security research. Current accepted main `f1d2b62a6711dadc10dbded32c6c0250d7c1ef71`, unchanged selected kernel `4a0a1555faa8160bf5e445cbb95af73d6cff28f1a45257db98e30417dc4507af`, runtime `cd7b6dea1a60592e8d50905b72ec791f72730fd7d33de926b8be2981b1db3976`, checkpoint `c551d7b8c54691d16d095fb7029a1686e544e36016ba8e9458022043a0de9b86`.

The technical checker assembles and links the exact complete visible source using pinned GNU WASM, creates an isolated copied disk and loads the lab image into the actual xv6 guest from cold or restored boot. It observes the actual linked `exec` commit after assigning the new process image/initial PC/SP, before returning argc by the normal syscall path, with the exact pinned kernel hash, symbol and disassembly anchors. It reads only the actual ordinary lab's declared positive load pages and known user stack page, retains their actual leaf permission bits separately from actual ELF `p_flags`, and does not record physical page pointers, guard/unrelated mappings or perform an access/fault experiment. The pinned loader source is `guest/kernel/exec.c` and `guest/kernel/vm.c` in checked-in `site/sources/xv6-lab-guest.tar.gz`. Use the actual recorded mapping policy, not a modern OS's presumed per-segment permissions. Actual mapped flags below are scoped observations of this historical educational kernel, not a security assessment or recommendation.

Starter actual ELF `e_entry=0x10000`, text PT_LOAD starts `0x10000`, 40 bytes, ELF flags 5; data starts `0x11000`, 8 bytes, ELF flags 6. The mapped pages' actual recorded positive-user permission bits are in the raw log; ELF header flags and runtime mapping flags are distinct. The actual state at normal `exec` commit gives the real stack base/top, actual saved SP and entry PC. At actual first `_start` instruction, `sp=0x13fe0`, `a0=1`/`a1=0x13fe0` match pinned kernel's argc/argv ABI. Read actual in-stack `argv[0]` pointer and `argv[1]=NULL`, actual string bytes `776f726b62656e636800` (`workbench` terminated by NUL); no custom argument-input UI or Linux stack-layout assumption. Actual stack base and top `0x13000` and `0x14000` delimit only the positive user stack page, not a full process map. Every actual observation is linked to the exact build and current run; no arbitrary memory access control or unsupported privilege/debugger claim.

| Positive case | Actual marker bytes and register t2 | Actual SP at result |
|---|---|---|
| Starter | `8877665544332211` / `0x1122334455667788` | initial SP |
| Marker 0 | `0000000000000000` / zero | initial SP |
| Marker −1 | `ffffffffffffffff` / all ones | initial SP |
| Fresh marker | `0807060504030201` / `0x0102030405060708` | initial SP |
| Explicit paired SP edit | starter bytes/value | initial SP−16, restored to initial SP by actual next instruction before exit |

All ten actual pinned WASM cold/restored positive executions and five independent system QEMU executions passed. Each reaches actual named result `s0=initial SP`, `s1=actual argc`, `s2=actual argv`, `s3=0`, marker actual bytes and register value; paired SP edit observed restored before the actual zero kernel exit and real shell completion. Independent native QEMU-system-riscv64 10.0.13 loads the exact same pinned source/ELF/kernel, compatible legacy `virt` single-hart `rv64,pmp=false`/legacy virtio, `-icount shift=6,align=off` as previous accepted #123; same final positive observations, not hardware/PMP/performance claim.

## Reproduce

```sh
node docs/review-evidence/chapter11-elf-stack/check-elf-stack.mjs
D=$(mktemp -d)
for label in starter marker-zero marker-minus-one marker-fresh stack-edit; do
  node docs/review-evidence/chapter11-elf-stack/prepare.mjs "$D" "$label"
  RISCV_QEMU_SYSTEM=/path/to/qemu-system-riscv64 python docs/review-evidence/chapter11-elf-stack/check-qemu.py "$D"
done
python docs/review-evidence/chapter11-elf-stack/verify-recorded.py
```

QEMU checker reuses previous independently accepted #120 debugger helper (`687791528266daa285a0a18647cfffa8bc526594`); configure native libraries if necessary. Independent recorded verifier checks all 15 actual observations and source/ELF identities, not a fresh execution. Remaining: eventual cumulative runtime replay, actual production browser positive observation/export and lifecycle/offline, local UX and integrated exact-head CI/independent review. This positive evidence intentionally does not qualify any guard or fault behavior, arbitrary memory explorer, broad privilege/security or physical timing. No learner activation or merge.
