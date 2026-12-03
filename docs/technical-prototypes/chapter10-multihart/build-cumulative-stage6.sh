#!/bin/sh
# Isolated technical candidate only. No changes to selected learner assets.
set -eu
prototype=$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)
candidate="$prototype/cumulative-stage6-candidate"
if [ "$#" -ne 2 ]; then
    echo 'Usage: build-cumulative-stage6.sh exact-selected-stage6-source.tar.gz NEW_DIRECTORY' >&2
    exit 2
fi
archive=$(CDPATH= cd -- "$(dirname -- "$1")" && pwd)/$(basename -- "$1")
expected=2b94116b7654d189f18a00fd0067f73691cb5a3929a05607220a039a67724572
printf '%s  %s\n' "$expected" "$archive" | sha256sum -c -
CARGO=${CARGO:-cargo}
WASM_BINDGEN=${WASM_BINDGEN:-wasm-bindgen}
"$CARGO" --version | grep -F 'cargo 1.85.1'
"${RUSTC:-rustc}" --version | grep -F 'rustc 1.85.1'
"$WASM_BINDGEN" --version | grep -F 'wasm-bindgen 0.2.100'
mkdir "$2"
root=$(CDPATH= cd -- "$2" && pwd)
mkdir "$root/source"
tar -xf "$archive" -C "$root/source"
cd "$root/source"
git apply --check "$candidate/stage6-hartpair.patch"
git apply "$candidate/stage6-hartpair.patch"
CARGO_TARGET_DIR="$root/target" "$CARGO" build --locked --offline --release \
    --target wasm32-unknown-unknown -p riscv_emu_rust_wasm
"$WASM_BINDGEN" --target web --no-typescript --out-dir "$root/web" \
    "$root/target/wasm32-unknown-unknown/release/riscv_emu_rust_wasm.wasm"
cmp "$candidate/riscv_emu_rust_wasm.js" "$root/web/riscv_emu_rust_wasm.js"
cmp "$candidate/riscv_emu_rust_wasm_bg.wasm" "$root/web/riscv_emu_rust_wasm_bg.wasm"
sha256sum "$root/web/riscv_emu_rust_wasm.js" "$root/web/riscv_emu_rust_wasm_bg.wasm"
