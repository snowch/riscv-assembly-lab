# Board events and harts — incremental Pico 2 coverage

Continues #144 and the twelve additions in #146. Eight further scoped activities bring candidate coverage to **87/118**, with four planned, eighteen target-limited, and nine existing host-only routes. This is build qualification, not physical board execution.

| Unit | Board activity and boundary |
|---|---|
| 10.1 | Actual SDK launch of core 1; RV32 shared word, bounded rendezvous, one final coordinator report. |
| 10.3 | Both cores execute actual AMOADD.W against the same word; report completion and counter. |
| 10.4 | Real LR.W/SC.W acquisition and release by two cores, bounded retries. |
| 10.5 | Optional ordered producer/consumer comparison: actual fences and payload read, fixed received-value/completion report. The conceptual model of allowed observations remains separate; the serialized browser run and finite physical runs cannot establish RVWMO. |
| 10.8 | Faulty and two reference drafts only; current own-repair remains out of scope. Report counter, lock and both completion words rather than claim a per-hart trace. |
| 11.4 | Ordinary write via board adapter plus one actual SDK hardware alarm callback; not an OS exception on Pico. |
| 12.6 | SDK interrupt entry/return, callback uses temporaries, foreground captures sentinel registers. Raw mtvec/mret and frame inspection stay on the browser virt target. |
| 12.7 | SDK callback increments memory counter; foreground prints and re-arms. Shared COUNT and DELTA, no raw UART/mtime addresses on Pico. |

All use the current editor, visible target-specific assembly, and fixed register/memory outputs. The SDK launch/reset handshakes themselves can block; software loops are bounded but no guarantee is made for arbitrary learner changes. Compare the counter only with both completion words equal to 1. Callback reports have explicit failure/early/timeout states. No physical timing, UART transport, concurrent execution or interrupt restoration has been measured on a board. Timer and multicore SDK functions are real, not simulated in the web UI.

## Build provenance

Use the pinned SDK/toolchain acquisition in `firmware/pico2-led/acquire.sh` (SDK 2.3.1 revision `079c6f39023649b154152db30f1d781e884879bc`; TinyUSB `86ad6e56c1700e85f1c5678607a762cfe3aa2f47`; Raspberry Pi GCC 16.1.0; picotool 2.3.1). Existing notices cover the SDK, TinyUSB and GNU libraries. The original single-core runtime and linker script are unchanged. The alternate runtime is linked only for the explicit multicore lesson manifest flag.

Reproduction with the Unix Makefiles generator and CMake 3.30.9 (Q is the acquired toolchain directory):

```sh
mkdir -p "$Q/multi-src"
cp site/pico2/{trip.S,CMakeLists.txt} "$Q/multi-src/"
B="$Q/multi-build"
flags="-ffile-prefix-map=$Q/multi-src=/source/riscv-lab-multicore -ffile-prefix-map=$Q/pico-sdk=/source/pico-sdk -ffile-prefix-map=$B=/build/pico2-multicore -ffile-prefix-map=$Q/toolchain=/toolchain/riscv32-pico-elf"
export SOURCE_DATE_EPOCH=1788561316 TZ=UTC LC_ALL=C
CFLAGS="$flags" CXXFLAGS="$flags" ASMFLAGS="$flags" cmake -S "$Q/multi-src" -B "$B" \
  -G 'Unix Makefiles' -DLAB_MULTICORE=ON -DPICO_BOARD=pico2 \
  -DPICO_PLATFORM=rp2350-riscv -DPICO_SDK_PATH="$Q/pico-sdk" \
  -DPICO_TOOLCHAIN_PATH="$Q/toolchain" -Dpicotool_DIR="$Q/picotool" \
  -DCMAKE_BUILD_TYPE=Release -DCMAKE_EXPORT_COMPILE_COMMANDS=ON
cmake --build "$B" -j 2
python3 tools/prepare-pico2-runtime.py "$B" --multicore
```

The independently rebuilt runtime was byte-identical (`sha256 6c4a1933344f8d86b4401d2780c41e372db4b295f1f5546e240c0edcbebee981`); all six multicore drafts linked actual SDK launch/reset and distinct core stacks. Independent native check of SDK alarm ABI confirmed the RV32 64-bit time return in a0/a1 and target argument in a1/a2 after alarm number in a0. Native RV64 linked instructions/data remain identical to the previous core drafts; typed browser exact-source scopes remain exact, not weakened. All candidate companions compile actual ELF32 and UF2 in the pinned browser build worker. Independent physical checks remain outstanding.

For 10.5 the independently reviewed three MESSAGE variants (42, -7, 99) each assembled and linked to a valid actual board UF2. Desktop and phone exercised the real two-hart browser result −7 and completion words 1/1, then built current edited source for Pico, and invalidated the old download on edit. The exact browser scope permits only the three ordinary ordered cases, with unchanged linker/options; the original weak-order model still supports all conceptual fence toggles. The browser reports received data only, not an actual trace of every flag and payload access.
