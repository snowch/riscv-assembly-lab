#!/usr/bin/env bash
# Explicit independent CPU-only QEMU virt tests, not physical RP2350 tests.
set -euo pipefail
[[ $# == 3 ]] || { echo "Usage: $0 TOOLCHAIN_DIRECTORY QEMU_SYSTEM_RISCV32 NEW_OUTPUT_DIRECTORY" >&2; exit 2; }
fixture=$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)
root=$(cd "$fixture/../../.." && pwd)
gcc="$1/bin/riscv32-pico-elf-gcc"
qemu="$2"
mkdir -p "$3"
out=$(realpath "$3")
"$gcc" --version | head -1
"$qemu" --version | head -1
run() {
    local name=$1 macro=$2 assembly=$3 delay=${4:-20}
    "$gcc" -march=rv32im_zicsr -mabi=ilp32 -mno-relax -msmall-data-limit=0 -ffreestanding -fno-pic -nostdlib -O2 \
      -Wl,--no-relax -T "$fixture/rv32-test.ld" -D"$macro" -DDELAY_EXPECTED="$delay" \
      "$fixture/rv32-test.S" "$fixture/rv32-cases.c" "$assembly" -o "$out/$name.elf" || return 99
    timeout 4 "$qemu" -machine virt -m 32M -smp 1 -bios none -kernel "$out/$name.elf" -nographic -monitor none -serial none || return $?
    sha256sum "$out/$name.elf"
    echo "$name: actual QEMU RV32 caller PASS"
}
for pair in 'rv32-sum TEST_SUM' 'gpio-blink TEST_PULSE' 'peripheral-call TEST_PULSE' 'button-polling TEST_POLL' 'timer-blink TEST_NEXT' 'button-irq TEST_EVENT' 'combined-events TEST_COMBINED' 'multicore-counter TEST_EVENT'; do
  read -r id macro <<<"$pair"
  run "$id" "$macro" "$root/content/chapter-13/$id/lab.S"
done
# Fresh visible edits to complete source; generated test-side files are not learner wrappers.
for delay in 10 50; do
    sed "s/li a0,20/li a0,$delay/" "$root/content/chapter-13/button-polling/lab.S" >"$out/poll-$delay.S"
    run "poll-$delay" TEST_POLL "$out/poll-$delay.S" "$delay"
done
# Deliberate missing ra restore must not report success.
if run "fault" TEST_PULSE "$root/content/chapter-13/peripheral-call-fault/lab.S"; then
    echo "Fault unexpectedly passed" >&2; exit 1
else
    rc=$?; [[ $rc == 124 || $rc == 1 ]] || { echo "Unexpected fault test infrastructure status: $rc" >&2; exit 1; }; echo "fault: non-success as expected (status $rc)"
fi
