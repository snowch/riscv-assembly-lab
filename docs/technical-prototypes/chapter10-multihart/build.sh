#!/bin/sh
# Build the isolated patched runtime into a new directory outside the checkout.
set -eu

prototype=$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)
repo=$(git -C "$prototype" rev-parse --show-toplevel)
archive="$repo/site/sources/riscv-rust-combined-runtime-source.tar.gz"
expected=cb14d54173e32f4c5e7f485bda3efc096e3c3e64122b594a23c3c93d0fd0448a

if [ "$#" -ne 1 ]; then
    echo "Usage: $0 new-build-directory" >&2
    exit 2
fi
printf '%s  %s\n' "$expected" "$archive" | sha256sum -c -
mkdir "$1"
build=$(CDPATH= cd -- "$1" && pwd)
tar -xf "$archive" -C "$build"
cd "$build"
git apply --unidiff-zero --check "$prototype/pinned-runtime.patch"
git apply --unidiff-zero "$prototype/pinned-runtime.patch"
"${CARGO:-cargo}" +1.85.1 build --locked --offline --release \
    --target wasm32-unknown-unknown -p riscv_emu_rust_wasm
"${WASM_BINDGEN:-wasm-bindgen}" --target web --no-typescript --out-dir web \
    target/wasm32-unknown-unknown/release/riscv_emu_rust_wasm.wasm
sha256sum web/riscv_emu_rust_wasm.js web/riscv_emu_rust_wasm_bg.wasm
