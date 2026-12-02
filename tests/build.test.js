import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import { buildProgram } from '../site/build.js';
import { replaceGuestFile } from '../site/filesystem.js';
import init, { WasmRiscv } from '../site/vendor/runtime/riscv_emu_rust_wasm.js';
import { tool, assets } from '../tools/node-toolchain.js';
const factories = { as: await tool('as'), ld: await tool('ld') };
const inputs = await assets();
const source = await readFile(new URL('../site/hello.s', import.meta.url), 'utf8');
await init({module_or_path:await readFile(new URL('../site/vendor/runtime/riscv_emu_rust_wasm_bg.wasm', import.meta.url))});
function execute(elf) {
  const machine = WasmRiscv.new();
  machine.setup_program(new Uint8Array(kernel));
  const disposable = replaceGuestFile(disk, 'workbench', elf);
  machine.setup_filesystem(disposable);
  let output = '', sent = false;
  try {
    for (let i = 0; i < 3000; i++) {
      machine.run_cycles(100000); let c;
      while ((c = machine.get_output()) !== 0) output += String.fromCharCode(c);
      if (!sent && output.endsWith('$ ')) {
        for (const byte of new TextEncoder().encode('workbench; echo __DONE__\n')) machine.put_input(byte);
        sent = true;
      }
      if (output.includes('\n__DONE__')) return output;
    }
    throw new Error('Guest did not finish: ' + output);
  } finally { machine.free(); }
}
const kernel = await readFile(new URL('../site/images/kernel', import.meta.url));
const disk = await readFile(new URL('../site/images/fs.img', import.meta.url));
test('GNU as + ld produce real RISC-V ELF; fresh xv6 guests execute edited text', async () => {
  for (const message of ['Hello, RISC-V!', 'Hello, assembly!', 'Assembly works!', 'Hi!']) {
    const built = await buildProgram(source.replace('Hello, RISC-V!', message), inputs, factories);
    assert.equal(built.elf[0], 127);
    assert.equal(new DataView(built.elf.buffer).getUint16(18, true), 243);
    const serial = execute(built.elf).replaceAll('\r', '');
    const programOutput = serial.match(/\$ workbench; echo __DONE__\n([\s\S]*?)__DONE__/);
    assert.equal(programOutput?.[1], message + '\n');
  }
  assert.deepEqual(disk, await readFile(new URL('../site/images/fs.img', import.meta.url)), 'base disk must remain unchanged');
});
test('assembler errors preserve actual source lines', async () => {
  await assert.rejects(buildProgram('.text\n.global _start\n_start:\n  not_an_instruction a0,1', inputs, factories), /hello\.s:4: Error/);
});
test('missing entry and undefined symbols fail linking', async () => {
  await assert.rejects(buildProgram('.text\naddi a0,a0,1', inputs, factories), /_start/);
  await assert.rejects(buildProgram('.text\n.global _start\n_start: call missing', inputs, factories), /undefined reference/);
});
test('empty and excessive source fail before the assembler', async () => {
  await assert.rejects(buildProgram('', inputs, factories), /Enter an assembly/);
  await assert.rejects(buildProgram('#'.repeat(65537), inputs, factories), /64 KiB/);
});
test('opening lesson sources and generated pages have no Mermaid content', async () => {
  const lessonDirectories = (await readdir(new URL('../site/lessons/', import.meta.url), {withFileTypes:true})).filter(entry=>entry.isDirectory());
  for (const file of [
    ...lessonDirectories.map(entry=>'site/lessons/'+entry.name+'/index.html'),
    'tools/build-course.js',
    'tools/course-navigation.js',
    'content/opening/hello-world.html',
    'site/course/navigation.css',
    'site/course/navigation.js',
    'site/course/home.js',
    'site/course/catalog.json',
    'content/opening/meet-the-machine.json',
    'site/lessons/meet-the-machine/index.html',
    'site/course/lesson.js',
    'site/index.html',
    'site/lessons/hello-world/index.html',
    'site/lessons/hello-world/lesson.css',
    'content/opening/source-to-machine.json',
    'site/course/source-instructions.js',
    'site/course/source-instructions.css',
    'site/lessons/source-to-machine/index.html',
    'content/opening/focus-on-instructions.json',
    'site/course/source-folding.js',
    'site/course/source-folding.css',
    'site/lessons/focus-on-instructions/index.html',
    'content/opening/write-your-own-program.json',
    'content/opening/write-your-own-program-reference.s',
    'site/course/independent-program.css',
    'tools/independent-program-markup.js',
    'site/lessons/write-your-own-program/index.html',
    'content/opening/take-program-outside.json',
    'site/course/program-transfer.css',
    'tools/program-transfer-markup.js',
    'site/lessons/take-program-outside/index.html',
    'content/opening/program-structure.json',
    'site/course/program-structure.js',
    'site/course/program-structure.css',
    'site/lessons/program-structure/index.html',
    'content/opening/add-inside-processor.json',
    'site/course/add-reference.js',
    'site/course/add-reference.css',
    'tools/add-reference-markup.js',
    'site/lessons/add-inside-processor/index.html',
  ]) {
    const text = await readFile(new URL('../' + file, import.meta.url), 'utf8');
    assert.doesNotMatch(text, /(?:mermaid|\.mmd\b)/i, file);
  }
});

test('Hello uses only the current shared workbench in the generated site', async () => {
  const html = await readFile(new URL('../site/lessons/hello-world/index.html', import.meta.url), 'utf8');
  assert.match(html, /src="\.\.\/\.\.\/course\/lesson\.js"/);
  assert.doesNotMatch(html, /src="\.\.\/\.\.\/app\.js"/);
  assert.equal((html.match(/id="workbench"/g) || []).length, 1);
  for (const name of ['app.js','workbench.js','worker.js']) {
    await assert.rejects(readFile(new URL('../site/'+name, import.meta.url)), {code:'ENOENT'});
  }
});
