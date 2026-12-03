# Independent system-QEMU guest FP lifecycle

Technical evidence for the outstanding independent system-QEMU guest
lifecycle gate in #84 and #97. This branch uses the exact accepted #102
candidate `921336f0f48f7e5256a64a2df81e6a41e6dfe120`. It contains
only new checks and observations; the staged kernel, source archive,
WASM, checkpoint and filesystem assets remain byte-identical.

## Actual compatibility and system

The former QEMU-system 10.0.13 attempt with the default virt CPU
profile timed out before serial. The historical xv6 boot source in the
pinned source archive uses the legacy virt/CLINT/virtio system and does
not initialize a PMP configuration in its startup. We used an explicit
local legacy-machine CPU profile with the optional PMP extension
absent (`rv64,pmp=false`), RV64 virt, 128 MiB RAM, one hart,
TCG single thread, no BIOS, and legacy virtio MMIO. On this profile the
historical main kernel `6524addde99b0098876df803287ec0cf4dd1af27`
(SHA-256 `4a0a1555faa8160bf5e445cbb95af73d6cff28f1a45257db98e30417dc4507af`)
and original disk boot to actual xv6 shell, as does the candidate.
The baseline control qualifies boot only. This comparison does not
infer a privilege-isolation property or modern-platform compatibility.

QEMU system RISC-V 10.0.13 (Debian 1:10.0.13+ds-0+deb13u1), exact
`-icount shift=6,align=off` with QEMU's default sleep behavior was used
for the successful lifecycle tests. The instruction-count virtual
clock is important because the unchanged 1.5M-iteration child compute
loop completed too quickly for a real timer yield with host wall
clock. That initial wall-clock attempt reached six sample checkpoints
with expected FP values but failed the timer-yield assertion. An
explicit sleep-off virtual-clock trial repeatedly observed kernel
yield/switch events and failed its bounded first-checkpoint progress;
the exact reason for that non-progress was not further qualified. The
selected virtual-clock configuration gives the real expected guest
timer interrupts and scheduler transitions. It is a technical
functional configuration, not evidence of hardware scheduling timing.

## Exact source and executable

The complete, existing disclosed technical source
`tests/fixtures/runtime-fp-context/lifecycle.s` was assembled and
linked through the existing pinned GNU WASM course builder. The
existing filesystem function inserts only that exact complete user
ELF in a temporary run-disk copy. The two independent replay invocations
make separate copies; the shipped disk and candidate kernel remain
unchanged. Artifact identifiers are in each raw run header.

| Artifact | SHA-256 |
| --- | --- |
| Authored full lifecycle source | `ab5aa837debf146e4f8c248c094092f619812c3f0b4582044a874a247f93e218` |
| Actual linked user ELF | `fa3e5707cb14d7fc3d9b783d2880c44c083c3afb345f259678551312e8845b1f` |
| Unchanged staged kernel | `9b9e5becd8bb83a2a0946fb1596cbe6b13183c227e3a54c04f52f80900de05e4` |
| Original filesystem | `90397a946f1a5d458361df39e54056512f083b2a3fb3ecf750889a4eed6d0d4b` |
| Exact prepared temporary run disk | `baebb58d4e213a879a2aec52f97f718f9d80631ae6072f32d1785c7487404c4c` |

The original linked kernel entry is `0x80000000` and user entry is
`0x10000`. The exact pinned assembler, linker, objdump WASM and user
linker script digests are in each run header.

## Actual observations

Both cold independent QEMU executions booted, entered the real linked
user ELF, and stopped at all 18 actual linked sample addresses. The
visible fixture explicitly stores all 32 FPR bit patterns and fcsr,
which are read back from its actual virtual memory at each user pause.
The existing QEMU local-only debugger helper supplies real PC/architectural
integer register and memory observations. No new guest code was added.

Each run passed 594 raw FPR/fcsr assertions, including actual parent
and child inheritance, distinct child states through actual syscall,
sleep, timer preemption and exit, parent preservation across both
waits, and both successful execs with zero FPR/fcsr. Each run observed
kernel `swtch` and `yield` hits, including one real yield in
each child's compute interval. The two recorded independent runs
observed 26/24 switches and 3/2 yields respectively; an additional
yield occurred during the second child's later sleep interval in the
first run. Actual kernel scheduling counts can vary. The actual allocation-return PC,
pinned to the exact kernel's disassembled allocproc success return,
observed the same proc slot `0x80029078` for PIDs 5 and 6. The two
actual wait statuses and the final exit status at linked kernel
`exit` entry were all zero. The real shell returned and emitted
`__COURSE_DONE__`, with no usertrap marker. There are 36 matching raw
QEMU sample rows across two independent runs and 1,188 assertions.
All linked PCs and raw values match the earlier cold/restored WASM
sample evidence at #102.

This qualification covers the exact normal user process FP lifecycle
on the explicitly configured independent QEMU system. It does not
extend to general F/D, unrelated context behavior, SMP, platform
privilege, or final learner UI/offline acceptance.

## Reproduce

Have the exact #102 checkout, the existing pinned GNU WASM assets,
native QEMU system 10.0.13, and Python. The local debug helper is
read from the exact QEMU evidence commit
`687791528266daa285a0a18647cfffa8bc526594`.

```sh
git fetch origin feat/103-qemu-atomics-evidence
mkdir -p /tmp/fp-system-qemu
node docs/review-evidence/fp-system-qemu-lifecycle/prepare.mjs /tmp/fp-system-qemu
python3 docs/review-evidence/fp-system-qemu-lifecycle/check-baseline-boot.py
python3 docs/review-evidence/fp-system-qemu-lifecycle/check-system-qemu.py /tmp/fp-system-qemu
python3 docs/review-evidence/fp-system-qemu-lifecycle/verify-recorded.py
```

Set `RISCV_QEMU_SYSTEM` to the native QEMU executable if necessary.
The run uses local loopback debugger and temporary copied disk only.
