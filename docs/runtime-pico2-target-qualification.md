# #110 — independent optional non-W Pico 2 target verification

Evidence-only on merged main 6524addde99b0098876df803287ec0cf4dd1af27. Exact B #114 authored source head 58e542c1536762b7364177d96db87b1e36853279 (green prior). Four complete timer/IRQ/multicore projects copied byte-for-byte into technical fixtures, not a new learner route. B's separately owned new decimal follow-up not touched.

## Actual pinned target and artifacts

Official [Raspberry Pi Pico 2 datasheet](https://datasheets.raspberrypi.com/pico2/pico2-datasheet.pdf), Fig.2 printed page4/PDF page5, independently visually inspected: GP15 is **physical header pin20**, nearby GND is **physical pin18**, onboard LED is internally connected to GPIO25 (not physical pin25; the datasheet warns TP5 LED test point not recommended). Non-W Pico 2 only; not Pico 2 W, RP2040 or RV64. Existing original #72 images can cite this official source; no proprietary diagram reproduction. If optional physical wiring is chosen, board disconnected while wiring GP15 switch to GND, internal pull-up in source, no separate power; physical hardware never a required core gate. No physical hardware, LED, switch, timing or USB observation performed.

Verified clean pinned SDK 2.3.1 commit 079c6f39023649b154152db30f1d781e884879bc and exact submodule revisions, native RISC-V GCC16.1.0 g40a0c160a, picotool v2.3.1, CMake3.31.10. Board header PICO_RP2350A=1 and PICO_DEFAULT_LED_PIN=25; SDK gpio_put_masked actually computes XOR/toggle masked bits, other bits unchanged. This supports already-approved bounded LED-only mask contract, not a direct MMIO observation.

Four independent fresh native clean SDK builds (exact separate main.c/lab.S/CMake/acquisition/build files) verified actual RISC-V ELF32 soft-float and actual UF2 every file-backed load byte, picotool family rp2350-riscv, target RP2350, board pico2, SDK2.3.1 and image type RISC-V; **all four pairs byte-identical to B exact evidence**:

| Project | ELF SHA256 | UF2 SHA256 |
|---|---|---|
| timer-blink | 87c0bbcbc6a73cc23f85f1a033089bdf3302baf2344b31050992795cdca4de8a | 77716aa70b5e9405b2854b158a63eb32af937170f0e92fa3de31dd18adb519ee |
| button-irq | 07755cb2ed2d731587d4c77acd79ccb5d0a75de505c4327a66c0a292d29d2d1f | afdcafd14d414713487352be5287170703fe9f51453a6606ab35e8cd64f5c17f |
| combined-events | 6e9ea090faa84a8c85551657b8fd05b8e42204f0595fe31b605dd69c237ab1b7 | 5888ceb850446dd1b94a3291bbb31fda66d8467570d8f668479e1f66f152cd8d |
| multicore-counter | 377d5eeecbff765042db03e3a20d41eab6a256aa76258a3c2e21ef3c9e8c0cf8 | 57c381a06d3fb57c28d85451c3cf879cebfd278bad33003ae62e8de434eaa097 |

All measured entry 0x10000034, RVC soft-float ABI, actual RV32 architecture attributes. Actual linked code and symbols in logs. Reproduce with `PICO_CMAKE=/path/to/cmake PICO_BUILD_JOBS=2 bash tools/check-pico2-target.sh SDK TOOLCHAIN PICOTOOL_DIR NEW_OUTPUT_DIR` using pinned toolchain/acquisition and exact clean SDK; test only, no flash.

## IRQ/multicore scoped source and linked evidence (not physical measurement)

SDK GPIO default handler gets calling core's interrupt controller, reads event bits, **acknowledges before calling** callback for non-raw entries; enabling clears stale events. Actual GP15 falling-edge mask SDK 0x4, input pull-up. Callback raw edges can bounce. Foreground actual linked code saves/disables and restores prior MIE around snapshot; printf outside ISR. Actual timer alarm handler calls repeating callback; positive period schedules next from current time, not a phase-locked physical period, and allocation may fail. Combined timer and GPIO remain same core, default SDK IRQ priority 0x80 (per-core init sets all); neither pinned GPIO/timer source nor these complete project sources change their IRQ priority. Actual RISC-V external IRQ trampoline saves state, samples highest pending priority, re-enables MIE **only for higher-priority preemption**, then restores state; do not claim no nesting at all. With pinned equal priority/source configuration same timer/GPIO callbacks do not preempt each other; tick explicitly saves/disables interrupts around enabled/led and write, foreground snapshots atomically on that core. This is implementation/source reasoning, not measured IRQ latency or universal race guarantee. Do not generalize if priority/core assignment changes.

Multicore project actual compiled mutex operations protect each update, core1 releases semaphore after final update, core0 waits before printing. Pinned SDK mutex/sem acquire/release use spin-lock protected ownership/permits; RP2350 default software spin locks for errata use actual RISC-V atomic acquire/release and memory fences; actual linked instructions shown in evidence, plus real linked multicore launch/FIFO and mutex/sem functions. This supports source-level ordering under the pinned SDK contract, not observed two-core RP2350 scheduling, counter or physical memory-order guarantee. No core1 physical execution claimed.

Independent CPU-only exact B #114 checker replay on actual QEMU-system-riscv32 virt: 10 positive actual caller tests and deliberate missing-return fault actual bounded timeout124; scoped assembly integer/ABI/adapter functions only. QEMU available machine targets do **not** include RP2350; do not execute firmware against virt or treat CPU-only fixtures as hardware IRQ/USB/multicore proof. No real board available/observed; physical verification remains optional and explicitly NOT PERFORMED. Product actual complete-current-source build/export host path, offline/UX and integrated exact CI/independent review remain mandatory; no fake browser firmware Run, no learner activation or broad target qualification.

Raw actual artifact/readelf, SDK source and linked disassembly, CPU-only logs: `docs/review-evidence/pico2-target-58e542c/`.
