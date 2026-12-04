#!/usr/bin/env bash
# Copyright (c) 2026 Christopher Snow
set -euo pipefail
if [[ $# != 4 ]]; then
    echo "Usage: $0 SDK_DIRECTORY TOOLCHAIN_DIRECTORY PICOTOOL_DIRECTORY NEW_BUILD_DIRECTORY" >&2
    exit 2
fi
source_dir=$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)
sdk=$(realpath -- "$1")
toolchain=$(realpath -- "$2")
picotool_dir=$(realpath -- "$3")
build_dir=$(realpath -m -- "$4")
cmake_bin=${PICO_CMAKE:-cmake}
if [[ -e "$build_dir/CMakeCache.txt" ]]; then
    echo "Use a fresh build directory for qualification." >&2
    exit 2
fi
[[ $(git -C "$sdk" rev-parse HEAD) == 079c6f39023649b154152db30f1d781e884879bc ]]
# Uninitialised, mismatched or conflicted submodules are not the pinned SDK.
if git -C "$sdk" submodule status | grep -q '^[+-U]'; then
    echo "Initialise the exact SDK submodules first." >&2
    exit 2
fi
[[ -z $(git -C "$sdk" status --porcelain --untracked-files=no) ]]
"$toolchain/bin/riscv32-pico-elf-gcc" --version | grep -F '16.1.0'
"$picotool_dir/picotool" version | grep -F 'v2.3.1'
# Pin the embedded build date and normalise debug paths. It is the SDK commit
# timestamp, not a claimed date of physical testing.
export SOURCE_DATE_EPOCH=1788561316 TZ=UTC LC_ALL=C
flags="-ffile-prefix-map=$source_dir=/source/pico2-led -ffile-prefix-map=$sdk=/source/pico-sdk -ffile-prefix-map=$build_dir=/build/pico2-led -ffile-prefix-map=$toolchain=/toolchain/riscv32-pico-elf"
# Environment flags augment the SDK-selected target flags, rather than overriding them.
export CFLAGS="$flags" CXXFLAGS="$flags" ASMFLAGS="$flags"
"$cmake_bin" -S "$source_dir" -B "$build_dir" -G "Unix Makefiles" \
    -DPICO_BOARD=pico2 -DPICO_PLATFORM=rp2350-riscv \
    -DPICO_SDK_PATH="$sdk" -DPICO_TOOLCHAIN_PATH="$toolchain" \
    -Dpicotool_DIR="$picotool_dir" -DCMAKE_BUILD_TYPE=Release \
    -DCMAKE_EXPORT_COMPILE_COMMANDS=ON
"$cmake_bin" --build "$build_dir" --parallel "${PICO_BUILD_JOBS:-4}"
# Deliver the exact ELF and UF2 emitted by the pinned SDK.
