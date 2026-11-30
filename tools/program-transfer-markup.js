// Copyright © 2026 Christopher Snow
import { escape } from "../site/course/html.js";

export function programTransferMarkup(lesson, previous, next) {
  const [download, importSource, observe, edit, reflection] = lesson.steps.map(escape);
  return `<div class="course-layout"><main id="main" class="program-transfer">
    <div class="intro"><h1>${escape(lesson.title)}</h1><p>${escape(lesson.summary)}</p></div>
    <section aria-labelledby="transfer-heading">
      <h2 id="transfer-heading">Run your program in Playground</h2>
      <ol class="transfer-steps">
        <li><p>${download}</p>
          <p><a class="transfer-action" href="../${previous.id}/">Return to your program and Download source</a></p>
          <p>File missing? <a href="./sum.s" download>Download the reference source</a> (7, 5 and 9 give t2=21 at inspect_result).</p></li>
        <li><p>${importSource}</p><p><a class="primary transfer-action" href="../../playground/" target="_blank" rel="noopener">Open Playground (new tab)</a></p>
          <p>Keep this lesson available in the first tab while you work. A project with an existing name gets a numbered name, and the previous project is preserved. Source from this lesson uses UTF-8 with LF line endings. Importing other text files can normalize line endings in the editor.</p></li>
        <li><p>${observe}</p><p>In Registers, choose Pin t3 to keep it beside the other results. Editing source clears its breakpoints. Select the line again before the next build. Use the current build’s disassembly in Tools → Program → Machine instructions to see the linked instructions and addresses.</p></li>
        <li><p>${edit}</p><p>For extra checks, try (0, 4, 8) and (13, 9, 0). Expect 12 and 22 at the result breakpoint. If storage is unavailable, use Project actions → Export project before leaving. The JSON file keeps source and setup, without a saved CPU state.</p></li>
      </ol>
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
      <div id="transfer-targets" class="transfer-targets">
        <section><h3>Browser</h3><dl><dt>Instructions (ISA)</dt><dd>RV64GC</dd><dt>Program interface (ABI)</dt><dd>LP64D, xv6 system calls</dd><dt>Executable</dt><dd>64-bit RISC-V ELF</dd><dt>Loader and machine</dt><dd>xv6 inside the browser’s functional emulator</dd></dl></section>
        <section><h3>Compatible host emulator</h3><dl><dt>Instructions (ISA)</dt><dd>RV64GC</dd><dt>Program interface (ABI)</dt><dd>LP64D, xv6 system calls</dd><dt>Executable</dt><dd>64-bit RISC-V ELF</dd><dt>Loader and machine</dt><dd>Matching xv6 guest on a compatible emulated machine</dd></dl></section>
        <section><h3>Physical Pico 2</h3><dl><dt>Instructions (ISA)</dt><dd>RV32 RISC-V mode</dd><dt>Program interface (ABI)</dt><dd>Board firmware and peripherals</dd><dt>Executable</dt><dd>Board-specific firmware, packaged as UF2 for loading</dd><dt>Loader and machine</dt><dd>RP2350 boot ROM and physical microcontroller</dd></dl></section>
      </div>
      <p>An application binary interface (ABI) specifies conventions such as register use and the program’s operating-system interface. The same instruction set can support different ABIs, executable formats, and loaders.</p>
    </section>
    <details class="transfer-optional"><summary>Optional — build and inspect the xv6 executable outside the browser</summary>
      <p>The reference bundle contains the same complete source, the lab linker script, and toolchain provenance. It uses xv6’s system calls (exit=2), so a Linux user-mode emulator cannot execute this ELF with the correct ABI.</p>
      <p><a href="./xv6-reference.zip" download>Download the reference source bundle (.zip)</a></p>
      <p>These native commands assemble and link the source, then display the generated machine instructions and ELF headers.</p>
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
      <p>Pico 2 is a physical microcontroller with RV32 RISC-V cores when booted in RISC-V mode. Your current program targets 64-bit RISC-V and xv6. A Pico 2 needs a board-specific firmware image, startup and peripheral code. In the optional hardware track you will build one.</p>
      <p>The original Pico (RP2040) is Arm-only. The standard Pico 2 LED preview requires a separate firmware build and board verification. No board is needed for this chapter.</p>
    </details>
    <nav class="lesson-navigation" aria-label="Lesson navigation"><a href="../${previous.id}/"><span>← Previous lesson</span>${escape(previous.title)}</a><a href="../${next.id}/"><span>Next lesson →</span>${escape(next.title)}</a></nav>
  </main></div>`;
}
