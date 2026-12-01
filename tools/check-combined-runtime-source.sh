#!/bin/sh
# Copyright © 2026 Christopher Snow
# Prove #96 incorporates exact #85 + #88 source, not competing artifacts.
set -eu
root=$(CDPATH= cd -- "$(dirname -- "$0")/.." && pwd)
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT HUP INT TERM
mkdir "$tmp/fp" "$tmp/ld" "$tmp/combined"
tar -xzf "$root/site/sources/riscv-rust-fp-stage2-division-source.tar.gz" -C "$tmp/fp"
tar -xzf "$root/site/sources/riscv-rust-misaligned-ld-source.tar.gz" -C "$tmp/ld"
tar -xzf "$root/site/sources/riscv-rust-combined-runtime-source.tar.gz" -C "$tmp/combined"
cmp "$tmp/fp/src/cpu.rs" "$tmp/combined/src/cpu.rs"
cmp "$tmp/ld/src/memory.rs" "$tmp/combined/src/memory.rs"
cmp "$tmp/fp/Cargo.lock" "$tmp/combined/Cargo.lock"
cmp "$tmp/fp/THIRD_PARTY_NOTICES.txt" "$tmp/combined/THIRD_PARTY_NOTICES.txt"
cmp "$root/site/vendor/runtime/THIRD_PARTY_NOTICES.txt" "$tmp/combined/THIRD_PARTY_NOTICES.txt"
# Extract the exact reviewed memory-only hunk; REBUILD docs are independently
# combined, not blindly applied over the FP historical notes.
awk '/^--- a\/REBUILD.md/{exit} {print}' "$root/site/sources/riscv-rust-misaligned-ld.patch" > "$tmp/memory.patch"
(cd "$tmp/fp"; patch -p1 < "$tmp/memory.patch")
diff -r --exclude=REBUILD.md "$tmp/fp" "$tmp/combined"
echo "All combined source files except REBUILD provenance are exactly FP stage 2 plus reviewed LD memory patch."
