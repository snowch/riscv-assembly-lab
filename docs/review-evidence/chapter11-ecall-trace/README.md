# Chapter XI 11.3 normal ECALL write/return — bounded technical proof

Explicit [#104 specification](https://github.com/snowch/riscv-assembly-lab/issues/104), B #107 exact `2ed79ced6e1d80fc06baade7237305bf01cd9b6f` `content/chapter-11/ecall-write.s` copied byte-for-byte into the isolated evidence folder. Source SHA256 `efde1bd011602a2a098518b1f26b6c3cac129ecd59ffafa4005dc1ff33c0ee93`; starter actual pinned linked ELF `6ae7a4d4c81cbb2c2f230cba0be27d900c6836ebdce0b273543f91c16bf5fb67`. Exactly the five approved ordinary write service inputs; no kernel/user program alterations, injected reporter, exploit or product work. The B user-only technical fixture is retained unmodified. Current accepted main `f58a0cec68e8a27573f7d2e60c82dd5a83f24602`, unchanged selected kernel SHA `4a0a1555faa8160bf5e445cbb95af73d6cff28f1a45257db98e30417dc4507af`, WASM `cd7b6dea1a60592e8d50905b72ec791f72730fd7d33de926b8be2981b1db3976`, checkpoint `c551d7b8c54691d16d095fb7029a1686e544e36016ba8e9458022043a0de9b86`.

## Actual execution and traces

The isolated checker actually assembles and links each visible complete source using the pinned GNU WASM tooling, runs the ELF in a copied xv6 disk from cold and restored boot, and pauses at actual linked user/kernel instruction boundaries. All inspected addresses are guarded by the exact kernel hash and verified actual linked symbols/disassembly (`kernel-anchors.log`). It performs read-only observations; no hidden guest code. Actual SPP=0 from the pinned kernel's `csrr sstatus` confirms previous User; actual linked trap-handler path and successful CSR instructions establish the Supervisor handling path, not a hypothetical full raw privilege API. This is a scoped trace, not a general privileged debugger. Actual `scause=8` read in the kernel, saved sepc and trap-frame arguments match user ecall PC and actual a0/a1/a2/a7; actual PID from `proc` and hart from kernel `tp`, not satp. Actual dispatch table loads the linked `sys_write` address, the handler entry and return address are observed. Valid fd enters `filewrite` with actual linked message address and supplied length; the invalid fd reaches handler but does not enter `filewrite`. Actual syscall return value saved to trapframe, actual `sepc` rewritten to `after_write`, actual `sret` instruction at mapped trampoline and actual user return PC/`a0`, and `s0` at named checkpoint; actual output bytes then real kernel exit and guest shell completion. No fixed raw sstatus or PID assumption. The public learner worker does not expose this trace today.

| Source variant | actual a0 and s0, WASM both modes / QEMU | actual stdout hex | actual filewrite |
|---|---:|---|---|
| Starter `Hi\\n`, len3 fd1 | 3 | `48690a` | yes |
| Fresh `A\\n`, len2 fd1 | 2 | `410a` | yes |
| len0 fd1 | 0 | empty | yes |
| fd−1 len3 | −1 | empty | no |
| len1 fd1 | 1 | `48` | yes |

All ten actual pinned WASM cold/restored executions, and all five independent native QEMU-system-riscv64 10.0.13 executions, passed. Actual QEMU uses the same complete source/ELF, unchanged pinned kernel, compatible explicit legacy `virt`, `rv64,pmp=false`, one hart, legacy virtio, `-icount shift=6,align=off` as previous accepted #123. Not hardware/PMP/timing qualification. Raw sstatus differs between WASM and QEMU; the actual SPP observation agrees. Actual linked stage PCs agree on all corresponding executions; no claim that an ordinary public Step exposes intermediate kernel instructions. Raw serial captures are from actual runtime, not expected value substitutions; QEMU captured from actual shell-delimited serial stream, WASM drained between actual user ecall and named result. Actual completion marker is checked independently of echoed shell command.

## Reproduce

```sh
node docs/review-evidence/chapter11-ecall-trace/check-ecall.mjs
D=$(mktemp -d)
for label in starter fresh-text zero-length invalid-fd short-length; do
  node docs/review-evidence/chapter11-ecall-trace/prepare.mjs "$D" "$label"
  RISCV_QEMU_SYSTEM=/path/to/qemu-system-riscv64 python docs/review-evidence/chapter11-ecall-trace/check-qemu.py "$D"
done
python docs/review-evidence/chapter11-ecall-trace/verify-recorded.py
```

The QEMU checker reuses the previously independently accepted #120 exact debugger helper (`687791528266daa285a0a18647cfffa8bc526594`) and same unmodified compatible kernel; required native library path may need configuration. The independent recorded verifier recomputes exact actual stage PC, arguments, cause/return, raw bytes/exit and source/ELF matches, not a new execution claim. Remaining gates: repeat on eventual chosen cumulative runtime; actual production browser worker trace identity, bounded cancellation/reset/stale/source export and real offline replay; independent local 11.3 reference, viewport and integrated exact-head CI/review. No learner activation, merge or runtime choice based on this bounded technical evidence.
