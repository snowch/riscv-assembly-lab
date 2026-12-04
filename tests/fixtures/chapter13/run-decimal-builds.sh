#!/usr/bin/env bash
# Real pinned SDK firmware builds for the 13.2 optional decimal variants only.
set -euo pipefail
[[ $# == 5 ]] || { echo "Usage: $0 SDK TOOLCHAIN PICOTOOL_DIR CMAKE_EXECUTABLE NEW_OUTPUT_DIR" >&2; exit 2; }
fixture=$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)
root=$(cd "$fixture/../../.." && pwd)
sdk=$(realpath "$1"); toolchain=$(realpath "$2"); picotool=$(realpath "$3"); export PICO_CMAKE=$(realpath "$4")
mkdir -p "$5"; out=$(realpath "$5")
export PICO_BUILD_JOBS=2
for id in rv32-sum-decimal rv32-sum-decimal-zero rv32-sum-decimal-nine rv32-sum-decimal-ten rv32-sum-decimal-hundred rv32-sum-decimal-high-bit rv32-sum-decimal-max-u32; do
  source="$root/content/chapter-13/$id"
  build="$out/$id"
  "$source/build.sh" "$sdk" "$toolchain" "$picotool" "$build" >"$build.log" 2>&1
  elf="$build/lab.elf"; uf2="$build/lab.uf2"
  echo "$id"
  sha256sum "$source/main.c" "$source/lab.S"
  python3 "$fixture/verify-firmware.py" "$elf" "$uf2" "$toolchain" "$picotool/picotool"
  address=$("$toolchain/bin/riscv32-pico-elf-nm" "$elf" | awk '$NF=="u32_decimal" {print "0x"$1}')
  [[ -n "$address" ]]
  # The complete .option norvc routine is 12 32-bit instructions; include local decimal_loop label.
  stop=$(printf "0x%x" "$((address+48))")
  "$toolchain/bin/riscv32-pico-elf-objdump" -d --start-address="$address" --stop-address="$stop" "$elf" >"$build-decimal.log"
  grep -E 'remu' "$build-decimal.log"
  grep -E 'divu' "$build-decimal.log"
  "$toolchain/bin/riscv32-pico-elf-objdump" -d --disassemble=main "$elf" >"$build-main.log"
  grep -E '<sum32>' "$build-main.log"
  grep -E '<u32_decimal>' "$build-main.log"
  grep -E '<__wrap_printf>' "$build-main.log"
done
