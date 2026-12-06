// Copyright © 2026 Christopher Snow
import { escape } from "../site/course/html.js";

export function programTransferMarkup(lesson, previous, navigation, adjacent) {
  const [download, importSource, observe, edit, reflection] = lesson.steps.map(escape);
  return `<div class="course-layout"><main id="main" class="program-transfer">${navigation}
    <div class="intro"><h1>${escape(lesson.title)}</h1><p>${escape(lesson.summary)}</p></div>
    <section aria-labelledby="transfer-heading">
      <h2 id="transfer-heading">Run your program in Playground</h2>
      <ol class="transfer-steps">
        <li><p>${download}</p>
          <p><a class="transfer-action" href="../${previous.id}/">Return to your program and Download source</a></p>
          <p>File missing? <a href="./sum.s" download>Download the reference source</a> (7, 5 and 9 give t2=21 at inspect_result).</p></li>
        <li><p>${importSource}</p><p><a class="primary transfer-action" href="../../playground/" target="_blank" rel="noopener">Open Playground (new tab)</a></p>
          <p>Keep this lesson available in the first tab while you work. A project with an existing name gets a numbered name, and the previous project is preserved. Source from this lesson uses UTF-8 with LF line endings. Importing other text files can normalize line endings in the editor.</p></li>
        <li><p>${observe}</p><p>Editing source clears its breakpoints. Select the line again before the next build. Use the current build’s disassembly in Tools → Program → Machine instructions to see the linked instructions and addresses.</p></li>
        <li><p>${edit}</p><p>For extra checks, try (0, 4, 8) and (13, 9, 0). Expect 12 and 22 at the result breakpoint. If storage is unavailable, use Project actions → Export project before leaving. The JSON file keeps source and setup, without a saved CPU state.</p></li>
      </ol>
      <p>Optional: from the imported assembly project, choose Compile for Pico 2 and Download UF2. The board report shows t2; compare with your browser result after loading the firmware. No board is required to complete this lesson.</p>
      <p>${reflection}</p>
      <fieldset class="transfer-checks"><legend>Confirm your own observations</legend>
        <p>Use this checklist yourself after running the program. It is a record of your work, without automatic grading.</p>
        <ul>${lesson.checks.map(check => `<li>${escape(check)}</li>`).join("")}</ul>
        <label><input type="checkbox" id="lesson-complete"> Mark lesson complete</label>
        <p id="transfer-completion-status" role="status">Saved in this browser when storage is available.</p>
      </fieldset>
    </section>
    <section aria-labelledby="targets-heading">
      <h2 id="targets-heading">What changes between targets?</h2>
      <p>An instruction set architecture (ISA) defines the machine instructions available to software. An assembler target selects which instruction families the assembler accepts. This browser build and xv6-compatible host build target RV64GC; this exercise uses base integer instructions, so it does not establish execution support for every extension.</p>
      <p>An application binary interface (ABI) specifies conventions such as register use. Executable and Linkable Format (ELF) is a file format for compiled or assembled programs. UF2 is a file format for transferring firmware to a board. A Pico 2 cannot load the 64-bit xv6 ELF as firmware.</p>
      <div id="transfer-targets" class="transfer-targets">
        <section><h3>Browser</h3><dl><dt>Assembler target</dt><dd>RV64GC</dd><dt>Toolchain ABI</dt><dd>LP64D</dd><dt>Guest interface</dt><dd>xv6 system calls</dd><dt>Executable</dt><dd>64-bit RISC-V ELF</dd><dt>Loader and machine</dt><dd>xv6 inside the browser’s functional emulator</dd></dl></section>
        <section><h3>Compatible host emulator</h3><dl><dt>Assembler target</dt><dd>RV64GC</dd><dt>Toolchain ABI</dt><dd>LP64D</dd><dt>Guest interface</dt><dd>xv6 system calls</dd><dt>Executable</dt><dd>64-bit RISC-V ELF</dd><dt>Loader and machine</dt><dd>Matching xv6 guest on a compatible emulated machine</dd></dl></section>
        <section><h3>Physical Pico 2</h3><dl><dt>Processor ISA</dt><dd>RV32 RISC-V mode</dd><dt>Program interface</dt><dd>Board firmware and peripherals</dd><dt>Executable</dt><dd>Board-specific firmware, packaged as UF2 for loading</dd><dt>Loader and machine</dt><dd>RP2350 boot ROM and physical microcontroller</dd></dl></section>
      </div>
      <p>The same instruction set can support different ABIs, executable formats, and loaders. The guest interface here is specific to xv6.</p>
    </section>
    <details class="transfer-optional"><summary>Optional — build and inspect the xv6 executable outside the browser</summary>
      <p>The reference bundle contains the same complete source, the lab linker script, and toolchain provenance. It uses xv6’s system calls (exit=2), so a Linux user-mode emulator cannot execute this ELF with the correct ABI.</p>
      <p><a href="./xv6-reference.zip" download>Download the reference source bundle (.zip)</a></p>
      <p>These optional host commands use the GNU RISC-V tools. as (assembler) translates sum.s into sum.o; ld (linker) uses user.ld (-T) to create sum.elf. -march selects the instruction set, -mabi the register conventions, and -o names the output file. objdump -d disassembles the executable; readelf -h -l shows its header and load segments.</p>
      <pre><code>riscv64-linux-gnu-as -march=rv64gc -mabi=lp64d -mno-relax sum.s -o sum.o
riscv64-linux-gnu-ld --no-relax --require-defined=_start -T user.ld sum.o -o sum.elf
riscv64-linux-gnu-objdump -d sum.elf
riscv64-linux-gnu-readelf -h -l sum.elf</code></pre>
      <p>The host build and shell-return check were verified with GNU Binutils 2.44, Node.js 24 and QEMU 10.0.13. Download the matching <a href="../../images/kernel" download>kernel</a> and <a href="../../images/fs.img" download>filesystem image (fs.img)</a>. Unpack the bundle, put both guest files beside it, and run:</p>
      <pre><code>node prepare-xv6-image.mjs fs.img sum.elf sum-fs.img
qemu-system-riscv64 -machine virt -cpu rv64,pmp=false -bios none -kernel kernel \\
  -m 16M -smp 1 -nographic -net none \\
  -global virtio-mmio.force-legacy=true \\
  -drive file=sum-fs.img,if=none,format=raw,id=x0 \\
  -device virtio-blk-device,drive=x0,bus=virtio-mmio-bus.0</code></pre>
      <p>The preparation script writes a new filesystem copy. This older pinned guest does not initialise physical memory protection (PMP) during boot, so the verified emulator configuration disables PMP. It also uses the legacy virtio disk interface. These settings qualify this specific educational guest, whose kernel manages 16 MiB of RAM.</p>
      <p>At the xv6 shell prompt enter <code>workbench</code>. The shell returns to <code>$</code> without program output. Use Ctrl+A then X in QEMU's terminal to stop the emulator. This verifies external build, disassembly and termination. The numerical register result was verified at the actual breakpoint in the browser; external debugger verification is not part of this optional check.</p>
    </details>
    <details class="transfer-optional"><summary>Optional — meet the physical hardware</summary>
      <p>Pico 2 is a physical microcontroller with RV32 RISC-V cores when booted in RISC-V mode. The browser executable targets 64-bit RISC-V and xv6; a Pico 2 needs different firmware. In Playground, open your imported complete assembly program and choose Compile for Pico 2, then Download UF2. The supplied support reports t2 over USB serial. Use signed 32-bit inputs and result for this exercise.</p>
      <p>The original Pico (RP2040) is Arm-only. The separate <a href="../../pico2/">optional Pico 2 projects in Chapter 13</a> use pinned host builds to produce UF2 firmware. The course does not claim physical board testing. You do not need a board for this chapter.</p>
    </details>
    ${adjacent}
  </main></div>`;
}
