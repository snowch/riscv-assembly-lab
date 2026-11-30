Three-number sum — source and linker script for compatible RV64 xv6

The source is the identical reference program from unit 1.7, with no
wrapper or reporter. It uses the xv6 ABI and is not a Linux program.
The lab uses GNU binutils 2.46.0.20260210 targeting riscv64-linux-gnu,
from racerxdl/riscv-online-asm, commit
0bc309eb8da8c2573e8f122067c52b815f13090c.

The matching lab guest comes from snowch/xv6-lab commit
021d59ebe9112af3ebd1fd7823c3d70e94b85895 (upstream MIT xv6-riscv
d7c0a1b7a703f7366942092f9cf421b6cd111a36).
The guest has 16 MiB of managed RAM.
See https://snowch.github.io/riscv-assembly-lab/NOTICE.md for sources,
licences and full runtime provenance.

Host GNU binutils commands:
riscv64-linux-gnu-as -march=rv64gc -mabi=lp64d -mno-relax sum.s -o sum.o
riscv64-linux-gnu-ld --no-relax --require-defined=_start -T user.ld sum.o -o sum.elf
riscv64-linux-gnu-objdump -d sum.elf
riscv64-linux-gnu-readelf -h -l sum.elf

The browser builds and executes this program in xv6 and verifies t2 at
the linked inspect_result breakpoint. Linux user-mode qemu-riscv64 is unsuitable for this ELF.
The following host build and shell-return check used Debian GNU Binutils
2.44 and QEMU 10.0.13. Install GNU RISC-V cross binutils, Node.js 24
and a RISC-V system QEMU of a compatible version.

Download the matching kernel and fs.img from:
https://snowch.github.io/riscv-assembly-lab/images/kernel
https://snowch.github.io/riscv-assembly-lab/images/fs.img

Place both in the unpacked bundle directory. The helper requires a fresh
output path and preserves the original image.
node prepare-xv6-image.mjs fs.img sum.elf sum-fs.img
qemu-system-riscv64 -machine virt -cpu rv64,pmp=false -bios none -kernel kernel \
  -m 16M -smp 1 -nographic -net none \
  -global virtio-mmio.force-legacy=true \
  -drive file=sum-fs.img,if=none,format=raw,id=x0 \
  -device virtio-blk-device,drive=x0,bus=virtio-mmio-bus.0

This old guest does not initialize PMP during boot; QEMU needs pmp=false.
Its virtio disk expects the legacy interface. At the xv6 shell enter
workbench, then expect the shell prompt to reappear without console output.
Use Ctrl+A, X to quit the QEMU terminal. This verifies build and termination,
not t2 on the external machine; t2 is observed in the browser.
The required activity runs entirely in the browser.
