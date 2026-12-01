#!/usr/bin/env bash
# Copyright © 2026 Christopher Snow
# Four exact B project builds only; no physical flashing or target execution.
set -euo pipefail
[[ $# == 4 ]] || { echo "Usage: $0 SDK TOOLCHAIN PICOTOOL_DIR NEW_OUTPUT_DIR" >&2; exit 2; }
root=$(cd "$(dirname "$0")/.." && pwd)
sdk=$(realpath "$1");tool=$(realpath "$2");picotool=$(realpath "$3");out=$(realpath -m "$4")
mkdir -p "$out"
export PATH="$tool/bin:$picotool:$PATH"
fixture="$root/tests/fixtures/pico2-target-qualification"
declare -A elf=( [timer-blink]=87c0bbcbc6a73cc23f85f1a033089bdf3302baf2344b31050992795cdca4de8a [button-irq]=07755cb2ed2d731587d4c77acd79ccb5d0a75de505c4327a66c0a292d29d2d1f [combined-events]=6e9ea090faa84a8c85551657b8fd05b8e42204f0595fe31b605dd69c237ab1b7 [multicore-counter]=377d5eeecbff765042db03e3a20d41eab6a256aa76258a3c2e21ef3c9e8c0cf8 )
declare -A uf2=( [timer-blink]=77716aa70b5e9405b2854b158a63eb32af937170f0e92fa3de31dd18adb519ee [button-irq]=afdcafd14d414713487352be5287170703fe9f51453a6606ab35e8cd64f5c17f [combined-events]=5888ceb850446dd1b94a3291bbb31fda66d8467570d8f668479e1f66f152cd8d [multicore-counter]=57c381a06d3fb57c28d85451c3cf879cebfd278bad33003ae62e8de434eaa097 )
for id in timer-blink button-irq combined-events multicore-counter; do
 echo "=== BUILD $id ==="
 bash "$fixture/$id/build.sh" "$sdk" "$tool" "$picotool" "$out/$id" > "$out/$id-build.log" 2>&1
 python3 "$fixture/verify-firmware.py" "$out/$id/lab.elf" "$out/$id/lab.uf2" "$tool" "$picotool/picotool"
 echo "${elf[$id]}  $out/$id/lab.elf" | sha256sum -c -
 echo "${uf2[$id]}  $out/$id/lab.uf2" | sha256sum -c -
 "$tool/bin/riscv32-pico-elf-readelf" -h -A "$out/$id/lab.elf"
 echo "PASS $id"
done
echo "Four independently rebuilt ELF/UF2 pairs match exact B 58e542c hashes."
