#!/usr/bin/env bash
# Copyright (c) 2026 Christopher Snow
set -euo pipefail
if [[ $# != 1 ]]; then
    echo "Usage: $0 EMPTY_TOOL_DIRECTORY (Linux x86_64)" >&2
    exit 2
fi
[[ $(uname -s) == Linux && $(uname -m) == x86_64 ]]
mkdir -p -- "$1"
cd -- "$1"
if [[ -n $(ls -A) ]]; then
    echo "Use an empty tools directory; existing files will not be replaced." >&2
    exit 2
fi
release=https://github.com/raspberrypi/pico-sdk-tools/releases/download/v2.3.1-0
curl -fL --retry 2 -o riscv-toolchain-16-x86_64-lin.tar.gz "$release/riscv-toolchain-16-x86_64-lin.tar.gz"
curl -fL --retry 2 -o picotool-2.3.1-x86_64-lin.tar.gz "$release/picotool-2.3.1-x86_64-lin.tar.gz"
sha256sum -c <<'CHECKSUMS'
fc36f1b37f99de54a358115443638023de34e15fe199e718e50cca4d212e7e9f  riscv-toolchain-16-x86_64-lin.tar.gz
878a1a1e7d8336b8be60300c7218f366d9790c0d3a211b181d6d172e80b1248e  picotool-2.3.1-x86_64-lin.tar.gz
CHECKSUMS
mkdir toolchain
tar -xzf riscv-toolchain-16-x86_64-lin.tar.gz -C toolchain
tar -xzf picotool-2.3.1-x86_64-lin.tar.gz
git clone --branch 2.3.1 --depth 1 https://github.com/raspberrypi/pico-sdk.git pico-sdk
[[ $(git -C pico-sdk rev-parse HEAD) == 079c6f39023649b154152db30f1d781e884879bc ]]
git -C pico-sdk submodule update --init --depth 1
git -C pico-sdk submodule status
