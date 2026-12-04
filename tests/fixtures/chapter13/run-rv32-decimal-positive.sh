#!/usr/bin/env bash
# Ordinary CPU-only numerical checker. Never link into or flash board firmware.
set -euo pipefail
[[ $# == 4 ]] || { echo "Usage: $0 TOOLCHAIN_DIRECTORY QEMU_SYSTEM_RISCV32 NEW_OUTPUT_DIRECTORY CURRENT_LAB_S" >&2; exit 2; }
fixture=$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)
gcc="$(realpath -- "$1")/bin/riscv32-pico-elf-gcc"
qemu=$(realpath -- "$2")
lab=$(realpath -- "$4")
out=$(realpath -m -- "$3")
[[ -f "$lab" && ! -e "$out" ]] || { echo "Use an existing current lab.S and a new output directory." >&2; exit 2; }
"$gcc" --version | grep -F '16.1.0'
"$qemu" --version | grep -F '10.0.13'
mkdir -- "$out"
sha256sum -- "$lab"
"$gcc" -march=rv32im_zicsr -mabi=ilp32 -mno-relax -msmall-data-limit=0 -ffreestanding -fno-pic -nostdlib -O2 \
  -Wl,--no-relax -T "$fixture/rv32-test.ld" \
  "$fixture/rv32-test.S" "$fixture/rv32-decimal-positive-cases.c" "$lab" -o "$out/decimal-check.elf"
if timeout 4 "$qemu" -machine virt -m 32M -smp 1 -bios none -kernel "$out/decimal-check.elf" -nographic -monitor none -serial none; then
  sha256sum -- "$out/decimal-check.elf"
  echo "Actual current lab.S: RV32 CPU-only seven decimal values plus both zero paths, pointer/byte/NUL/guard/ABI checks PASS"
else
  status=$?
  echo "Actual current lab.S: CPU-only check not passed (status $status)" >&2
  exit "$status"
fi
