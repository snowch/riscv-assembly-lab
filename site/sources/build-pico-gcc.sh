#!/usr/bin/env bash
# Copyright © 2026 Christopher Snow; MIT. Recreate the RV32-only C frontend.
# Requires Linux x86_64, g++/make/git/python3/curl, and the five corresponding
# source archives beside this script. Build in a new directory without spaces.
set -euo pipefail
A=$(cd "$(dirname "$0")" && pwd)
mkdir -p "${1:?Usage: build-pico-gcc.sh NEW_BUILD_DIRECTORY}"
Q=$(cd "$1" && pwd)
(cd "$A"; sha256sum -c <<'HASHES'
438fd996826b0c82485a29da03a72d71d6e3541a83ec702df4271f6fe025d24e  gcc-15.2.0.tar.xz
a3c2b80201b89e68616f4ad30bc66aee4927c3ce50e33929ca819d5c43538898  gmp-6.3.0.tar.xz
277807353a6726978996945af13e52829e3abd7a9a5b7fb2793894e18f1fcbb2  mpfr-4.2.1.tar.xz
ab642492f5cf882b74aa0cb730cd410a81edcdbec895183ce930e706c1c759b8  mpc-1.3.1.tar.gz
17e88863f3600672ab49182f217281b6fc4d3c762bde361935e436a95214d05c  zlib-1.3.1.tar.gz
HASHES
)
git clone --depth 1 --branch 4.0.21 https://github.com/emscripten-core/emsdk.git "$Q/emsdk"
(cd "$Q/emsdk"; test "$(git rev-parse HEAD)" = b2436aafa7351ee1b581f15841f1b45ed716a279; ./emsdk install 4.0.21; ./emsdk activate 4.0.21)
source "$Q/emsdk/emsdk_env.sh"
emcc -v 2>&1 | grep -F '4.0.21 (d6f42310010ddec0753a69bab01a4b33aae255b7)'
mkdir -p "$Q/emsdk/upstream/emscripten/cache/ports"
cp "$A/zlib-1.3.1.tar.gz" "$Q/emsdk/upstream/emscripten/cache/ports/zlib.3.1.tar.gz"
export LC_ALL=C TZ=UTC SOURCE_DATE_EPOCH=1754006400
S="$Q/sources"; P="$Q/math"; B="$Q/build"
mkdir -p "$S" "$B" "$P"
for f in gcc-15.2.0.tar.xz gmp-6.3.0.tar.xz mpfr-4.2.1.tar.xz mpc-1.3.1.tar.gz; do tar xf "$A/$f" -C "$S"; done
triplet=$("$S/gcc-15.2.0/config.guess")
printf '%s\n' 'am_cv_ar_has_plugin=no' 'am_cv_ranlib_has_plugin=no' > "$Q/config.site"
export CONFIG_SITE="$Q/config.site" CC_FOR_BUILD=gcc CXX_FOR_BUILD=g++
for dep in gmp-6.3.0 mpfr-4.2.1 mpc-1.3.1; do
  mkdir -p "$B/$dep"; cd "$B/$dep"
  if [[ "$dep" = gmp-* ]]; then extra=(--disable-assembly); elif [[ "$dep" = mpfr-* ]]; then extra=(--with-gmp="$P"); else extra=(--with-gmp="$P" --with-mpfr="$P"); fi
  emconfigure "$S/$dep/configure" --build="$triplet" --host=wasm32 --prefix="$P" --disable-shared --enable-static "${extra[@]}"
  emmake make -j5
  emmake make install
done
mkdir -p "$B/gcc"; cd "$B/gcc"
emconfigure "$S/gcc-15.2.0/configure" --build="$triplet" --host=wasm32 --target=riscv32-unknown-elf --enable-languages=c --with-gmp="$P" --with-mpfr="$P" --with-mpc="$P" --disable-bootstrap --disable-shared --disable-threads --disable-nls --disable-libssp --disable-libada --disable-libquadmath --disable-libgomp --disable-libvtv --disable-libstdcxx --disable-lto --with-arch=rv32imac --with-abi=ilp32 --without-headers --disable-werror MAKEINFO=missing
flags='-DHAVE_PSIGNAL=1 -DCODY_NETWORKING=0 -DELIDE_CODE -Os'
# The generic driver/plugins are not distributed and their native-style link
# can fail on WASM. Only the explicitly relinked cc1 below is required.
emmake make -j5 all-gcc "CFLAGS=$flags" "CXXFLAGS=$flags" || true
rm -f gcc/cc1
emmake make -j5 -C gcc cc1 "CFLAGS=$flags" "CXXFLAGS=$flags" 'LDFLAGS=-sMODULARIZE=1 -sEXPORT_NAME=createModule -sFORCE_FILESYSTEM=1 -sEXPORTED_RUNTIME_METHODS=FS,callMain -sALLOW_MEMORY_GROWTH=1 -sUSE_ZLIB=1 -sINITIAL_MEMORY=64MB -sMAXIMUM_MEMORY=2GB -sSTACK_SIZE=8MB'
mkdir -p "$Q/dist"
install -m 644 gcc/cc1 "$Q/dist/cc1.js"
install -m 644 gcc/cc1.wasm "$Q/dist/cc1.wasm"
sha256sum "$Q/dist/cc1.js" "$Q/dist/cc1.wasm"
