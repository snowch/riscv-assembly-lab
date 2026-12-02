#!/usr/bin/env bash
# Actual independent RV32 CPU-only fixture: do not flash its binaries.
set -euo pipefail
[[ $# == 3 || $# == 4 ]] || { echo "Usage: $0 TOOLCHAIN QEMU_SYSTEM_RISCV32 NEW_OUTPUT_DIRECTORY [CURRENT_LAB_ASSEMBLY]" >&2; exit 2; }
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
correct=${4:-"$root/content/chapter-13/rv32-sum-decimal/lab.S"}
[[ -f "$correct" ]] || { echo "Current assembly not found: $correct" >&2; exit 2; }
correct=$(realpath "$correct")
echo "Current assembly SHA256:"; sha256sum "$correct"
fault="$fixture/rv32-decimal-zero-fault.S"
positive() {
    if run "$1"; then echo "$2"; else
        rc=$?; echo "Actual $1 FAILED (status $rc); no successful current check" >&2; exit "$rc"
    fi
}
build reference "$correct"
positive reference "Actual current assembly: all seven values plus independent null,count0 / explicit zero variants: pointer/byte/NUL/guard/ABI checks PASS"
build wrong "$fault"
if run wrong; then echo "Wrong omitted-zero-loop unexpectedly passed" >&2; exit 1; else
    rc=$?; [[ $rc == 1 ]] || { echo "Unexpected infrastructure status $rc" >&2; exit 1; }
    echo "Actual wrong zero-loop correctly fails positive checks (status $rc)"
fi
build fault-observation "$fault" -DEXPECT_ZERO_FAULT
positive fault-observation "Actual fault observation: zero returns out+10 pointing to empty string; six other values and both zero entry paths checked, guards/ABI preserved"
# Use the original corrected source again; no hidden injected correction.
build repair "$correct"
positive repair "Actual complete repair: all seven positive values plus both zero entry paths PASS"
