#!/usr/bin/env bash
# Actual independent RV32 CPU-only fixture: do not flash its binaries.
set -euo pipefail
[[ $# == 3 ]] || { echo "Usage: $0 TOOLCHAIN QEMU_SYSTEM_RISCV32 NEW_OUTPUT_DIRECTORY" >&2; exit 2; }
fixture=$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)
root=$(cd "$fixture/../../.." && pwd)
gcc="$1/bin/riscv32-pico-elf-gcc"
qemu="$2"
mkdir -p "$3"; out=$(realpath "$3")
"$gcc" --version|head -1; "$qemu" --version|head -1
build() {
    local label=$1 asm=$2; shift 2
    "$gcc" -march=rv32im_zicsr -mabi=ilp32 -mno-relax -msmall-data-limit=0 -ffreestanding -fno-pic -nostdlib -O2 \
     -Wl,--no-relax -T "$fixture/rv32-test.ld" "$@" "$fixture/rv32-test.S" "$fixture/rv32-decimal-cases.c" "$asm" -o "$out/$label.elf"
    sha256sum "$out/$label.elf"
}
run() {
    timeout 4 "$qemu" -machine virt -m 32M -smp 1 -bios none -kernel "$out/$1.elf" -nographic -monitor none -serial none
}
correct="$root/content/chapter-13/rv32-sum-decimal/lab.S"
fault="$fixture/rv32-decimal-zero-fault.S"
build reference "$correct"; run reference; echo "Actual reference: all seven values plus independent null,count0 / explicit zero variants: pointer/byte/NUL/guard/ABI checks PASS"
build wrong "$fault"
if run wrong; then echo "Wrong omitted-zero-loop unexpectedly passed" >&2; exit 1; else
    rc=$?; [[ $rc == 1 ]] || { echo "Unexpected infrastructure status $rc" >&2; exit 1; }
    echo "Actual wrong zero-loop correctly fails positive checks (status $rc)"
fi
build fault-observation "$fault" -DEXPECT_ZERO_FAULT
run fault-observation; echo "Actual fault observation: zero returns out+10 pointing to empty string; six other values and both zero entry paths checked, guards/ABI preserved"
# Use the original corrected source again; no hidden injected correction.
build repair "$correct"; run repair; echo "Actual complete repair: all seven positive values plus both zero entry paths PASS"
