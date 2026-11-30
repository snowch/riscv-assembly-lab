# Optional Pico 2 RISC-V LED firmware

This short C board adapter is an optional physical-hardware preview for [issue #64](https://github.com/snowch/riscv-assembly-lab/issues/64). It is **build-qualified, not physically verified**. No board is required for Chapter I. It is not an assembly exercise. Hardware programming in assembly is separate later course work.

The exact [C source](main.c) uses the pinned Pico SDK to initialise the standard non-W Raspberry Pi **Pico 2** onboard LED, set the GPIO direction to output, turn it on, and idle. The SDK provides startup and board-specific peripheral access. The browser program targets RV64 and xv6. This firmware targets RV32 bare metal: the integer register width (XLEN), executable/ABI, startup, loader and peripheral access differ. RV32 and RV64 do not mean 32-bit and 64-bit instruction encodings.

## Candidate files

These artifacts are isolated from the course site; publish or link them in learner material only after independent review.

- [Pico 2 LED UF2](artifacts/pico2_led.uf2) — **non-W Pico 2, RP2350 RISC-V mode only**.
- [Linked ELF](artifacts/pico2_led.elf) — actual unmodified ELF emitted by the SDK; for inspection and compatible debugging, not the drag-and-drop file.
- [SHA256 sums](artifacts/SHA256SUMS), [complete build configuration](CMakeLists.txt), [tool acquisition](acquire.sh), [build](build.sh), [verification](verify.py), [license notices](licenses/).

The original RP2040 Pico is Arm-only, and this image is not qualified for Pico 2 W (its LED requires different board support). Do not use the file on either board.

### Optional physical check (not performed)

These original simplified connection drawings are shared with the [Pico 2 USB guide](https://snowch.github.io/riscv-assembly-lab/pico2/). The board outline and component positions follow the [official non-wireless Pico 2 board layout](https://www.raspberrypi.com/documentation/microcontrollers/pico-series.html#layout_non-wireless); drawings are instructional, not hardware test photographs.

![Non-wireless Pico 2: Micro-USB B, BOOTSEL, GP25 LED, RP2350](../../site/pico2/diagrams/board.svg)

Use one USB data cable: a computer USB-A or USB-C port, or a supported mobile USB host via a direct USB-C-to-Micro-B cable or an OTG adapter. Mobile mass-storage support is conditional; if it is unavailable, use a computer.

![Computer USB-A to Micro-B data cable](../../site/pico2/diagrams/computer-a.svg)
![Computer USB-C to Micro-B data cable](../../site/pico2/diagrams/computer-c.svg)
![Android USB-C direct data cable](../../site/pico2/diagrams/android-direct.svg)
![Android USB-C OTG adapter with USB-A female socket and USB-A-to-Micro-B data cable](../../site/pico2/diagrams/android-otg.svg)
![Conditional USB-C iPhone or iPad connection](../../site/pico2/diagrams/ios-direct.svg)


Use a USB **data** cable. With the non-W Pico 2 disconnected, hold its BOOTSEL button while connecting it to your computer. Release the button when the RP2350 drive appears. Copying the UF2 **overwrites the previous firmware**. Copy `pico2_led.uf2` to that drive; the drive normally disappears while the board reboots. The intended observation is a steadily illuminated onboard LED. Observe and record the actual result; the build checks below do not prove it occurred. No connected physical board was available during qualification.

![Hold BOOTSEL while connecting USB](../../site/pico2/diagrams/flash-connect.svg)
![Copy pico2_led.uf2 to RP2350, replacing the existing firmware](../../site/pico2/diagrams/flash-copy-led.svg)
![The RP2350 volume disappears; same cable remains connected](../../site/pico2/diagrams/flash-reboot.svg)
![Expected steady onboard LED lit; no USB serial output](../../site/pico2/diagrams/led-result.svg)

For this LED adapter, no USB serial output is expected. The LED illustration shows the intended result, not a recorded physical test.


## Reproducible build and inspection

Verified on Linux x86_64 with CMake 3.31.10, GNU Make, Git, curl, Python 3.12 and the upstream Raspberry Pi distribution below. No pre-existing SDK build, assembly UF2 or browser runtime object is used. The scripts acquire the exact release archives, validate SHA256 before extraction, check the SDK commit and submodules, use a fresh build directory and preserve SDK-selected RISC-V compiler flags. CMake and SDK paths should be on a filesystem without spaces for the compiler prefix mapping.

Run from the repository root:

```sh
# With CMake 3.31.10 on PATH (e.g. a dedicated Python environment
# with python -m pip install cmake==3.31.10), GNU Make and Git:
firmware/pico2-led/acquire.sh /tmp/pico64-tools
firmware/pico2-led/build.sh /tmp/pico64-tools/pico-sdk /tmp/pico64-tools/toolchain \
  /tmp/pico64-tools/picotool /tmp/pico64-build
python3 firmware/pico2-led/verify.py /tmp/pico64-build \
  --toolchain /tmp/pico64-tools/toolchain \
  --picotool /tmp/pico64-tools/picotool/picotool
python3 -m unittest discover -s firmware/pico2-led -p 'test_*.py' -v
cmp firmware/pico2-led/artifacts/pico2_led.elf /tmp/pico64-build/pico2_led.elf
cmp firmware/pico2-led/artifacts/pico2_led.uf2 /tmp/pico64-build/pico2_led.uf2
(cd firmware/pico2-led/artifacts && sha256sum -c SHA256SUMS)
```

Use new directories for additional builds. The embedded build date derives from SOURCE_DATE_EPOCH (the pinned SDK commit timestamp), not physical test date. Prefix maps make debug paths stable. The generated ELF retains debug information and is not stripped or re-linked.

### Actual qualification result

- SDK configured for `PICO_BOARD=pico2`, `PICO_PLATFORM=rp2350-riscv`, Release, `-mcpu=hazard3-rp2350 -mstrict-align`. The SDK's pinned toolchain selection succeeded.
- GNU readelf reports ELF32, little-endian RISC-V EXEC, RVC soft-float ABI, RV32 architecture attributes, linked entry `0x10000034`, executable flash segment and separate initialised RAM data. Picotool reports RP2350, RISC-V image, family `rp2350-riscv`, SDK 2.3.1, board pico2, image-definition entry `0x10000036` and stack pointer `0x20082000`. The ELF entry and ROM image-entry metadata are intentionally distinct: the linked ELF entry is a jump to re-enter boot ROM; the image definition points at the SDK reset handler.
- SDK board header sets `PICO_DEFAULT_LED_PIN=25`; actual GNU objdump reports `li a0,25`, call to `gpio_init`, SIO base `0xd0000000` and mask `0x02000000` (bit 25). The two actual stores target SIO offsets `0x38` (GPIO_OE_SET) and `0x18` (GPIO_OUT_SET). The final jump is an idle loop. These offsets come from the pinned SDK RP2350 SIO register definitions.
- Actual file inspection verifies 26 RISC-V flash pages (family ID `0xe48bff5a`) plus the SDK's separate absolute-family metadata block. All 6,584 file-backed ELF load bytes match UF2 payload at their physical flash addresses. Negative tests reject wrong ELF width, wrong UF2 family, truncation and altered bytes.
- The ELF SHA256 is `f3c9328aec0820bc8e8643454b8c97ec7d724422b92fc03c262f03eacb4c1eab`; UF2 SHA256 is `dea02de3dd6c57d5b050aae4c104131240017db0e35a434205618c6f98bbe564`. Two clean builds under distinct source, SDK, toolchain and build directories matched byte-for-byte. [Actual tool inspection transcript](qualification.txt) records the file evidence. Physical observation remains pending.

## Pinned toolchain and source provenance

The [SDK 2.3.1 README, RISC-V quick start](https://github.com/raspberrypi/pico-sdk/blob/079c6f39023649b154152db30f1d781e884879bc/README.md#risc-v-quick-start) points to Raspberry Pi's prebuilt compiler distributions. We selected the [official matching SDK 2.3.1 tools release v2.3.1-0](https://github.com/raspberrypi/pico-sdk-tools/releases/tag/v2.3.1-0), whose pinned [repository configuration](https://github.com/raspberrypi/pico-sdk-tools/blob/2b60dc3b1d315325ad5620776f89d0982bfc82eb/config/repositories.json) specifies SDK and picotool 2.3.1. This is not a guessed compiler version. Both downloads matched the published asset SHA256.

| Component | Exact verified identity |
| --- | --- |
| Pico SDK | 2.3.1, commit `079c6f39023649b154152db30f1d781e884879bc` |
| Tool distribution | Raspberry Pi pico-sdk-tools v2.3.1-0, release source commit `2b60dc3b1d315325ad5620776f89d0982bfc82eb` |
| Compiler archive | `riscv-toolchain-16-x86_64-lin.tar.gz`, SHA256 `fc36f1b37f99de54a358115443638023de34e15fe199e718e50cca4d212e7e9f` |
| Actual compiler | `riscv32-pico-elf-gcc (g40a0c160a) 16.1.0`; GNU Binutils 2.46 |
| Picotool archive | `picotool-2.3.1-x86_64-lin.tar.gz`, SHA256 `878a1a1e7d8336b8be60300c7218f366d9790c0d3a211b181d6d172e80b1248e` |
| Actual picotool | v2.3.1 (Linux, GNU-11.4.0, Release), source tag 2.3.1 commit `2041936441b48a3cc53ae3da9e805229fe8f4e18` |
| Underlying toolchain config | riscv-gnu-toolchain tag 2026.08.27, `d118e5335a33d4dc77fdc64e5a5223931ab422a0`; Newlib gitlink `8ba4275b83ec27529f67e0d477611fa6d8d6e6bd` |

The distribution build config references Wren6991 GCC `load-packh` and binutils-gdb `hazard3` forks, with the release's [patches and build configuration](https://github.com/raspberrypi/pico-sdk-tools/tree/2b60dc3b1d315325ad5620776f89d0982bfc82eb/packages). Exact binary distribution is identified by published hash and embedded compiler version. The historical upstream build logs are expired (HTTP 410); do not substitute today's mutable fork SHAs for the exact compiler-source checkout.

Verified SDK submodules (all exact gitlinks, not branch tips):

| Submodule | Commit |
| --- | --- |
| lib/btstack | `eb0bb8b5ea6d234ccb940313b47f7a5c3b4e20ec` |
| lib/cyw43-driver | `055d64274b014dd7b1c2fc94d26e8a18face7124` |
| lib/lwip | `77dcd25a72509eb83f72b033d219b1d40cd8eb95` |
| lib/mbedtls | `0bebf8b8c7f07abe3571ded48a11aa907a1ffb20` |
| lib/tinyusb | `86ad6e56c1700e85f1c5678607a762cfe3aa2f47` |

These are SDK dependencies, not claims that every library is linked into the LED program. The firmware links SDK code and GCC/libgcc/Newlib runtime code. The adapter and build files use the repository MIT license; SDK BSD-3-Clause and third-party printf MIT notices, GCC GPL-3 plus runtime exception, Newlib notices, and picotool BSD-3-Clause are included in `licenses/`. GCC license texts were compared with official GCC 16.1.0 release license files; only whitespace was normalised in stored license text. No compiler, SDK source tree, or picotool executable is redistributed in this repository; acquisition points to upstream sources and release archives.

Qualification is build/disassembly/file-format evidence only. It is not proof of physical LED operation, cycle-level behaviour, or general RV32/RV64 extension coverage.
