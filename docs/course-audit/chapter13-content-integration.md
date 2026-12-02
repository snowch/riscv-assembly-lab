# Chapter XIII optional Pico 2 authored checkpoint

#110 / #79 B content batch, **physical test NOT PERFORMED**. Non-W Pico 2 (RP2350 RISC-V) only, optional track, never a core dependency. No browser RP2350 execution claim. Nine complete editable projects plus one deliberately faulty complete diagnostic; main.c, lab.S where used, CMakeLists.txt, pinned acquisition script and build script all in each explicit project/export manifest. Existing firmware and original MIT diagrams/licences remain untouched. C independently reviews actual SDK configuration, IRQ/timer/multicore/target qualification; A owns canonical optional catalogue, project builder/export/UX. No learner route activation yet.

## Actual verification performed

- `node --test tests/chapter13-authored.test.js`: 12/12 passed (manifest, exact existing #64 source/artifacts, source relationship and separately labelled conceptual policy).
- Actual native clean SDK builds for all 9 complete starters and 1 complete faulty draft, then 20 fresh complete edited projects in isolated source/build paths. Every produced ELF32 RISC-V soft-float and RP2350 RISC-V UF2 checked against each actual file-backed ELF load byte using existing verifier; actual picotool confirmed board, image type, SDK and family. **30/30 artifact pairs verified**. The faulty firmware is diagnostic only, never flash it; building does not prove correct execution.
- 13.1 exact LED source, build config and binary hashes match merged #64 firmware; build both on and off. It preserves #64's no-stdio configuration; other projects specify USB stdio and disable UART, and serial activities call stdio_init_all.
- Real independent CPU-only tests on QEMU virt RV32 (QEMU Debian 10.0.13, not RP2350) with the visible separate test-side caller, linker and adapters; no SDK startup or hardware observations inferred. 10 positive test executables pass (sum and null/wrap, both pulse routines exact GPIO mask/value/delay, debounce sample pairs/prior/guards and delays 10/50, timer next_led, event increments/wrap, combined and multicore scalar operations). Actual s0/s1/sp, return, and adapter logs are checked. Faulty pulse missing ra restore timed out at bounded 4 seconds (status124), not a flashable exercise. Rebuild with restored source and actual positive checks recovers. No test entry is linked into learner firmware.

Toolchain from #64 accepted source: SDK 2.3.1 commit 079c6f39023649b154152db30f1d781e884879bc, GCC riscv32-pico-elf-gcc g40a0c160a 16.1.0, picotool v2.3.1; CMake 3.31.10. Exact pinned archive checksums and distribution in acquire.sh, source date/prefix remaps in build.sh, licence provenance in firmware/pico2-led/README.md/licenses. SDK checked clean and submodules initialized: btstack eb0bb8b5ea6d234ccb940313b47f7a5c3b4e20ec, cyw43-driver 055d64274b014dd7b1c2fc94d26e8a18face7124, lwip 77dcd25a72509eb83f72b033d219b1d40cd8eb95, mbedtls 0bebf8b8c7f07abe3571ded48a11aa907a1ffb20, tinyusb 86ad6e56c1700e85f1c5678607a762cfe3aa2f47. No new binary downloads shipped.

Reproduce: from any complete source directory run `./acquire.sh EMPTY_TOOLS_DIRECTORY` (Linux x86_64; requires CMake, make, curl/git, existing tool prerequisites); `./build.sh SDK TOOLCHAIN PICOTOOL_DIR NEW_BUILD_DIR`; verify with `python3 tests/fixtures/chapter13/verify-firmware.py ELF UF2 TOOLCHAIN PICOTOOL_EXECUTABLE`. Fresh edits verified with `python3 tests/fixtures/chapter13/run-firmware-variants.py SDK TOOLCHAIN PICOTOOL_DIR CMAKE_EXECUTABLE NEW_OUTPUT_DIR`. CPU-only test caller `bash tests/fixtures/chapter13/run-rv32-cases.sh TOOLCHAIN QEMU_SYSTEM_RISCV32 NEW_OUTPUT_DIR`. Tests do not use or infer physical board. All builds done independently of shared generator/runtime.

## Scoped pinned source reading

- SDK `src/boards/include/boards/pico2.h:37–38` defines PICO_DEFAULT_LED_PIN 25; `src/rp2_common/hardware_gpio/include/hardware/gpio.h:1081–1097` documents/implements gpio_put_masked(mask,value) leaving other bits unaffected via XOR/toggle. The actual assembly computes 0x02000000 and caller tests exact mask and value; constrain learner mask to that bit, no other GPIO; no direct MMIO trace claimed.
- SDK `src/common/pico_time/include/pico/time.h:826–842` documents default alarm-pool IRQ callback normally on core0, positive delays from previous end to next start, possible immediate callback if expired before setup, false if allocation fails. Source retains timer on main stack while main never returns. No guarantee of exact period or physical result.
- SDK `src/rp2_common/hardware_gpio/gpio.c:151–169` acknowledges GPIO events before calling callback. `hardware_irq/include/hardware/irq.h:172–174` default priority 0x80; `hardware_irq/irq.c:705–716` starts with default, no priority setter in the examined GPIO/time/hardware_timer code or authored application. `pico_crt0/crt0_riscv.S:105–145` explicitly restores preemption and allows **higher** priorities during dispatch; source-level basis for same-priority GPIO/timer serialization, not measured IRQ priority/nesting. C must confirm effective runtime priority, safety and board behavior before activation; do not generalize volatile into synchronization or assert hardware timing.
- SDK `pico_multicore/multicore.c:153–182` RISC-V launch uses mtvec and initializes gp; `src/common/pico_sync/mutex.c:62–81,209–220` lock enter/exit and notification; sem.c uses spinlock under permit update. `hardware_sync_spin_lock/include/hardware/sync/spin_lock.h` acquire/release memory fences or software spinlock path. B source reading and actual linked firmware only, C independent ordering review and physical two-core evidence needed to claim a measured sum.

## Legacy board objective mapping recommendation (not retirement approval)

- #72 existing connection/BOOTSEL/data-cable/mobile host illustrations and official documentation remain; 13.1 retains exact validated LED project, target difference, no physical claim. A reuse labelled diagrams; the current simplified board diagram is not a pinout. Button projects need labelled GP15 versus physical pin verified from official non-W pinout and GP15-to-GND with internal pull-up; disconnect USB to wire, no separate power. UF2 overwrite warning; USB CDC enumeration/terminal opening caveats.
- Old trip's editable distance array and behavior changes map to RV32 sum including four-byte words, empty and wraps in 13.2. Old all-assembly caller and saved ra / 32-bit stack map to 13.3–13.5. Repeated USB report and actual SDK calls map to 13.2/13.7/13.8/13.9. SDK setup, firmware build, ELF/UF2 and host/board distinction map to all chapters. Old browser assembly UF2 builder is not qualified for the complete new C/SDK projects; host build path is allowed, never simulate Run.
- Old assembly-only decimal digit conversion uses divu/remu and stack buffer; the original 13.2 **C printf** hex starter is intentionally preserved, not equivalent by itself. Architect now specified the complete optional decimal follow-up within 13.2 (see 7301126990), staged below. Preserve old fixture until independent equivalent evidence accepted. No legacy route deletion or old-user migration claim here. Trip narrative can retire after all objective dispositions and equivalent coverage accepted. Use old official-source links and connection diagrams while updating trip-specific copy/filename only in A's canonical integration.

No activation before independent integration/gates. Actual board status per unit remains NOT TESTED. No real GPIO, serial, timer/interrupt, multi-core behavior from compiler or CPU-only QEMU. Full CI and independent integrated UX (incl real current-source build/download/host path, source export/import, offline and error recovery), exact review/guarded merge/published smoke remain.

## Actual starter and diagnostic artifact hashes

```text
board-led entry=0x10000034 pages=26 bytes=6584 ELF=f3c9328aec0820bc8e8643454b8c97ec7d724422b92fc03c262f03eacb4c1eab UF2=dea02de3dd6c57d5b050aae4c104131240017db0e35a434205618c6f98bbe564
button-irq entry=0x10000034 pages=157 bytes=40056 ELF=07755cb2ed2d731587d4c77acd79ccb5d0a75de505c4327a66c0a292d29d2d1f UF2=afdcafd14d414713487352be5287170703fe9f51453a6606ab35e8cd64f5c17f
button-polling entry=0x10000034 pages=28 bytes=7076 ELF=a2bad50047d9b6f1e82484318d253c9dab2745c30920efc6fdc57fe4b8daf857 UF2=275b780bec9930cde7816d3c43f694e87817699bedee9f83fb83dc3eec0f6a7e
combined-events entry=0x10000034 pages=159 bytes=40648 ELF=6e9ea090faa84a8c85551657b8fd05b8e42204f0595fe31b605dd69c237ab1b7 UF2=5888ceb850446dd1b94a3291bbb31fda66d8467570d8f668479e1f66f152cd8d
gpio-blink entry=0x10000034 pages=28 bytes=6980 ELF=9d8c27baa6415e87514c52421ec3933a39f065f5bbb787ef76fa8ab577c00f91 UF2=aafc8b23d19dd7e99756858baa15427eb9d5e9c93ea2f00e2d88355b33a193c5
multicore-counter entry=0x10000034 pages=153 bytes=38920 ELF=377d5eeecbff765042db03e3a20d41eab6a256aa76258a3c2e21ef3c9e8c0cf8 UF2=57c381a06d3fb57c28d85451c3cf879cebfd278bad33003ae62e8de434eaa097
peripheral-call-fault entry=0x10000034 pages=28 bytes=6976 ELF=3022398ce17ca198e513176204ceb894f90703edd51511f9c9d32657faf2d147 UF2=c38e1d93f287cac44d09d592d169670b64087b4fba5d8f102e978286a737a818
peripheral-call entry=0x10000034 pages=28 bytes=6980 ELF=4e82d9ff6b905bd7866856fc8ce3d5f1ef441dc79314a3550f22b9bb1e5b8a91 UF2=a86f5527f18163bfe616bb26b01b8b6ba8fab1e34dcda2619a6af71ccff64345
rv32-sum entry=0x10000034 pages=149 bytes=38096 ELF=b62370a6660ca1be5ea58ac5827a49aab443948e99300cd3fed733eb5cb1cec6 UF2=ad853a722c5ec653fcab182492a9c16087a8d4cc59229250def3157763f9399e
timer-blink entry=0x10000034 pages=28 bytes=7060 ELF=87c0bbcbc6a73cc23f85f1a033089bdf3302baf2344b31050992795cdca4de8a UF2=77716aa70b5e9405b2854b158a63eb32af937170f0e92fa3de31dd18adb519ee
```

## Actual complete fresh variant artifact hashes

```text
board-led-off editSHA=acd320b550d30cda5af33ab9b668b19b7d940ab92e4ca48e8dfac68b06096106 entry=0x10000034 pages=26 bytes=6584 ELF=1841283bda86110359019fcaa863ce28d91a45af4e99e46b1ba0ff6f6ee1f1c2 UF2=e533388d680e1796d8edfaeea6caefbffb56eecfc5c921e49d28945173db95f7
rv32-sum-neg editSHA=c4d04e26b5fd14c9592862d366b88e547eb9108f361b88e6364de050a6aa818c entry=0x10000034 pages=149 bytes=38088 ELF=5e60f097f23456f7ed27e98e392bd93392e10192252b1c4123014af440c3dd82 UF2=d50dda3d6e44996eb8b61d47a3eb68d2023686bf1a0615471a3eec181badb3b2
rv32-sum-max editSHA=ca984b1f472ef4b101cac64238fc40c7b3bfa62ed7e9bcfdd62c85fb5da71448 entry=0x10000034 pages=149 bytes=38088 ELF=6707bb8ae99103cf897737579438bd43d4d6ad94d8b4c84d2b31112868667281 UF2=3537c9a0e18c3c566867ca380cfd82fdf1574d7e1e903f09ff9075ea31e6f426
rv32-sum-min editSHA=14185e1fd1c657d50ae07efadac4442855f9f5038a89a39b2fd42570f8e2b968 entry=0x10000034 pages=149 bytes=38088 ELF=0f1fff5f1bd25aecf6dea1c18efe28948c7f6c7b2bfafa5053e23b14d029f9b9 UF2=65f088fa27f0c32dfa6fc502fb343386b344211789be1100a26f2b1110f9abbd
rv32-sum-fresh editSHA=6f70a04d98a7b07c40b8c7e994e17bf964bb6941ef2e63b4db94fb2b4aea7086 entry=0x10000034 pages=149 bytes=38096 ELF=6dd23a84bdbd470c3f9382ba9fb5924721d5c9ab132d342c8946fcdf6d9db9fd UF2=e98bd1cb5edbab862707c604b48a20d360f10f55a880898594e1b23cf2ad0040
rv32-sum-empty editSHA=fc5a32905a8acb9e1b3cb9b3be79e80b658259635e53480584268984e809184a entry=0x10000034 pages=149 bytes=38072 ELF=d41adf71b3b70387bac77af22094d822f3a03c421237416fd5ebfd1641bd0bc9 UF2=c1750426499c5b1af4cd8d97caaa33138af44697aa252cb2cd0f8783b685233c
gpio-blink-100 editSHA=0633f5346ee6a14073de22cde86c4c41b87d314413300f6fb3c193cd9e66f237 entry=0x10000034 pages=28 bytes=6980 ELF=34616df9a46ac67afb06970aee714d22d06ffe5e8bc2ef6e6961e6a68066d38a UF2=8881b67a42e26c015f87f1c984c40720227c222c8a959595198708e8368b87bb
gpio-blink-500 editSHA=a89b2e07750b497ba79e14ee9c4286634aa789b0c50db5dec614aca300c50b11 entry=0x10000034 pages=28 bytes=6980 ELF=18b47adec3d0eb26f41934cd733a89e864a6973431e687ae07a595cf0b8e9377 UF2=9c7738d8f9bd9cd26a7835ec2b93e733db90ca98417a4d25825d150e981160c0
gpio-blink-1000 editSHA=ff5380b9ea8b8459f8bb538a169fb685325ed9d36dd5ac95649649b83bec573a entry=0x10000034 pages=28 bytes=6980 ELF=5d11770795972901a74d0a3130a2299a0d95ee2ffdcd1377539efc51583d2b6a UF2=857ce828e8d747cd83287fee9ca20d4a003de4c3899297bae7ee1c91bf48eb46
button-polling-10 editSHA=7c7e560147908ab3b6ca507b204e4d577d6f6826d9cc6e4593c6c6794ca04cfe entry=0x10000034 pages=28 bytes=7076 ELF=0af262fbb4caf207368455c6b4911485d52e0d5dbc1650126f1e0fa3b286bfed UF2=51762e73be4efe934522d2ef0a5ab4f0a9d9038ff570192f8b63ca962dbc6a3e
button-polling-50 editSHA=40ce981ca4ca9210c274dcc2dc05870a5d8bcdb1d8cea3186800032161f0a66a entry=0x10000034 pages=28 bytes=7076 ELF=58f222a389e1f7a813b5c5e92f8b5e974af4122bf7b7f85c9227248d4a13ca48 UF2=30753b976915a3bda3670c597ec1875aff74d7ebfc09bd476d1fab4aa138ab50
peripheral-call-20 editSHA=e49816834c606a7e5b61cbfc0e69af54f97f95a92bcd3f6764589a4f6a83ae25 entry=0x10000034 pages=28 bytes=6980 ELF=8ab0ce5d048d5377689b0e9bc6129b9f24586ba855647bfb1837a605e8fe82ef UF2=4172f1305d71015173528464b7b08562a784fa6af2e2beeb1dfe0a06a90482b2
peripheral-call-300 editSHA=f625287e87146d75866ee53f100843947b7254eef18960f1b8b2efc653aadb15 entry=0x10000034 pages=28 bytes=6980 ELF=4c8786a3da7d7cac1c0301c3bc49c313bdfdd3cc620d4f653cad756679849e2f UF2=506186e82f6785b44ad9fe4429f441a2247885b7525a736dcbc6cab6d1fe465b
timer-blink-100 editSHA=bfa08e8f2ed2f3b47f638035a774ca68517be6e50159d37925189792dd2051ad entry=0x10000034 pages=28 bytes=7056 ELF=2e6898c3d3d02146e6dcd8f79fd808eb54988e056af49057b06e9ece18f2dfcb UF2=08fa5b799b66277ce08b5035393650b088582ed10c1106cb2f6d761c030074b8
timer-blink-500 editSHA=7e768a3b8eb07674aa6e7c4ed2e8964491a33a54dd573a50213bc9b20cf8e121 entry=0x10000034 pages=28 bytes=7060 ELF=3deb0a7eb07469ce910ffb38bc5ecea598c9354ee379dbdb6931aac5f56fa4f8 UF2=fc3a1dbe061ec73324b31e7f68dbcd37a7e2dca0eeb485ddd596d972c24c0b82
timer-blink-1000 editSHA=1ba2b3cf79862831646a9c8b486a898bfa7cb872042f32ad3e791937d02177ae entry=0x10000034 pages=28 bytes=7060 ELF=d220eeebace4de61d429898b614748b5ebc17fc5fe12a1082d278035a513e38a UF2=daea5f38d670373a29a7f5dc97228fe7e14cbc6e57c462dbe5e4546be4e079f6
combined-events-gate100000 editSHA=2e0559a4930fe48e724d9cb6250494afbed9ae7cf3698840cf581e3d68bb388a entry=0x10000034 pages=159 bytes=40648 ELF=b37da17bfc15802b9be290071aaa6b08c84894f01d1eafa86311099e38310639 UF2=724e60e5641b02dd24dda893b495ed6daa7a8e19a28f2d37ca67ff4914c6501e
multicore-counter-0 editSHA=4c29f887ba772a387c11cd6f0573f7e5abb8ffda303d563a47f9b6b196764601 entry=0x10000034 pages=152 bytes=38704 ELF=93c963b4b7b40720d53a50365270160645a9322bf71b75d03ee41b1c40768ec2 UF2=06a699af240b8dd40d3c072f622ace5e322497a8f6958f4d3bc7742135420529
multicore-counter-1 editSHA=d0c1c269a62ed2daf6808c36edb5a5f8c01a68034c793b7f0c7cf48f1b1ec80a entry=0x10000034 pages=152 bytes=38904 ELF=c6c285eafc596ef89c874cead95d19864c1af934b88d840f352a520a2d12c74f UF2=1fcc6c52bdd6efe5beff954e3f5e8dfd7d62bd15d0f9ae9be0f15bc4d10207f6
multicore-counter-5 editSHA=ac5a235369ec54d42c04b582e879ef7208a47677a29950b526c29a7e3f7cb930 entry=0x10000034 pages=153 bytes=38920 ELF=9091036750d92383ccce2b15fa6894f760a8b45ad427d1f4f092275d936fb4ea UF2=e002b005ad9d531c32b69f42ba2cac110076ffc261c66d1d54478fdb33e1ca7c
```

## Independent actual RV32 CPU-only results

```text
958ebf0d7c0495b97212455f9e864e1fa7cbeec0ea72f6048eff749ec99dba6a  rv32-sum.elf
rv32-sum: actual QEMU RV32 caller PASS
95197e384d3a33c5d68be5063df70bcf5e2262f21856395efd2959abb82d5a52  gpio-blink.elf
gpio-blink: actual QEMU RV32 caller PASS
64dc5ad1200b782b38826605c744a3f6772761d3b59ebf47e5ee8cf99180c471  peripheral-call.elf
peripheral-call: actual QEMU RV32 caller PASS
4d8bd2ec8cf466083d27161a767b9684f2a424c010887675371feb2b1515cac9  button-polling.elf
button-polling: actual QEMU RV32 caller PASS
caf8b7bc839e00405d1426c51f465120a84187d93f2e6c60c708619f1eee7159  timer-blink.elf
timer-blink: actual QEMU RV32 caller PASS
c450d0f86ac3c40179c455f0fb1f489c4c2630c880d689e2a2d66e1170d0ac8c  button-irq.elf
button-irq: actual QEMU RV32 caller PASS
04cbb6ce639c88a4cd701a0d12e90d30c53cdfa24a0e1b69d79c200194df1cb9  combined-events.elf
combined-events: actual QEMU RV32 caller PASS
a130904c158d639c73a25f48f666a60154b212f80e8e83d5f03dc05c08c5c2d3  multicore-counter.elf
multicore-counter: actual QEMU RV32 caller PASS
4bfe146052c2706f035aae35994f5aa8b96b2f6e15c7c014b381f1d565cd1e9c  poll-10.elf
poll-10: actual QEMU RV32 caller PASS
eeccce195429d126fb1e5efc5247fcf633574ffd2d4bc5c691d9935244870679  poll-50.elf
poll-50: actual QEMU RV32 caller PASS
fault: non-success as expected (status 124)
```

## Optional 13.2 unsigned decimal follow-up (architect #110 comment 7301126990)

One optional follow-up within the existing 13.2 unit, **not a new route/controller**. The complete original hex starter, sum32 assembly, CMake, and build/acquisition path are unchanged. Seven complete visible/exportable decimal projects: starter sum6, zero, 9,10,100,2147483648,4294967295. Main's local caller-owned `char digits[11]` lives through its reporting loop. Assembly u32_decimal fills backward using real REMU/DIVU, writes the terminator, executes at least one loop for zero, returns pointer at buffer offset 10−decimal length. Unsigned RV32 only; no sign or leading zeros. C SDK transport uses `printf("sum=%s\\n",first)` not numeric conversion. Actual board serial is **expected, physical NOT TESTED**; USB CDC enumeration and terminal caveat retained. All seven complete explicit file/export manifests reuse the accepted #64 SDK acquisition and bounded build configuration.

Actual independent CPU-only QEMU virt RV32 with same GCC 16.1.0 as above, QEMU 10.0.13 and explicit separate caller/ABI wrapper, **not hardware**: all 7 distinct values (both null/count0 and nonempty zero sum paths) actual sum and conversion; returned pointer offsets 9,9,9,8,7,0,0 respectively; actual bytes, NUL, untouched prefix and four guards on each side, actual s0/s1/SP preserved and actual return. CPU-only fault (skips loop for zero; never built/flashed as board project) genuine positive-check failure status1. Separate actual diagnostic shows returned pointer at offset10 and zero terminator only (incorrect empty string), guard/prefix unchanged, six nonzero cases still pass; restore exact complete assembly and actual positives pass again. Test sources are explicit in tests/fixtures/chapter13; no test code linked into firmware.

Commands:
- `node --test tests/chapter13-authored.test.js` — 13/13 portable checks.
- `bash tests/fixtures/chapter13/run-rv32-decimal.sh TOOLCHAIN QEMU_SYSTEM_RISCV32 NEW_OUTPUT_DIR`.
- `bash tests/fixtures/chapter13/run-decimal-builds.sh SDK TOOLCHAIN PICOTOOL_DIR CMAKE_EXECUTABLE NEW_OUTPUT_DIR` — fresh complete SDK projects, actual ELF32/UF2 byte identity/picotool metadata and actual linked REMU/DIVU, sum32/u32_decimal/printf call disassembly; see raw evidence. Long picotool file path wraps the family-ID value on a new line; the verifier accepts whitespace between family ID and its exact value, not a different family. Checked high-bit artifact with wrapped metadata before the complete clean rerun.

The independent exercise preserves the distinct prior legacy assembly decimal conversion objective without trip narrative. Do not retire original fixture until independent architect acceptance of equivalent integrated evidence. C independently reviews actual board target/IRQ/pinout/build qualifications (no C edits here); A retains optional catalogue/UI, current-source project build/action/exports, physical caveats, integrated preview/review, no activation or merge.

Actual clean final result: all **7/7 ELF/UF2 pairs** verified, all actual linked unsigned division/remainder and C transport calls observed. Exact [build/source/ELF hashes and disassembly](../review-evidence/chapter13-decimal/firmware-builds.log), [RV32 CPU-only reference/fault/repair](../review-evidence/chapter13-decimal/qemu.log) and [portable check](../review-evidence/chapter13-decimal/portable.log). Previous 30 build pairs and accepted LED artifact remain unchanged. No serial/hardware claim.

## Scoped requested 13.2 integration refinements

[Architect 7323530560](https://github.com/snowch/riscv-assembly-lab/pull/114#issuecomment-7323530560) accepted the bounded prior algorithm/build/CPU record and required current approved shared main integration, precise editable input instructions, a truthful conceptual decimal-buffer example and an exposed actual host checker. The independently accepted main 607573215f69269adaf38b9ed37ee0d4fe2a34f2 is integrated in this draft; the previous phone focus CI failure was shared baseline, not a reason to omit the current exact regression.

The authored 13.2 follow-up now gives the exact main.c values edit {100}, the high-bit {INT32_MAX,1} and max unsigned {-1}, seven exact input arrays, decimal string, returned offset and expected-not-observed USB serial. The compact conceptual buffer for 100 labels indices 0–6 not part of returned string, writes byte 0x30 at 9 and 8, 0x31 at 7 and NUL at 10, returns index7. Zero writes ASCII 0x30 at9; the CPU-only faulty zero case incorrectly returns index10 empty string. Conceptual quotient/remainder/index/byte steps are not measured device or emulator time. No hidden initialization or board/transport observation.

The explicit learner-host workflow is authored in [rv32-decimal-cpu-checker.md](../../content/chapter-13/rv32-decimal-cpu-checker.md) with exactly five separate actual checker source files, Linux/Bash/coreutils/pinned Pico GCC/QEMU RV32 prerequisites and current assembly command. The checker runner accepts an explicit current lab.S path, publishes its SHA-256, builds that actual source for positive and repair checks, reports unexpected nonzero failure, and runs the separate test-only fault independently. No board test action or firmware CMake inclusion; all seven board projects retain their five exact visible/export files. The intended actual learner-facing checker/source distribution and optional catalogue/build/export UX remain with A integration and independent review; this authored scope does not activate a route or imply actual board/USB observation.

The repeat SDK evidence exposed a second actual Picotool line-wrap boundary (family on one line and ID on the next). The test-only verifier accepts whitespace between label words and before the value, while requiring the exact rp2350-riscv family and all original ELF/UF2/target/SDK/board checks. The same actual long-path artifact was independently reverified; no metadata condition weakened.
