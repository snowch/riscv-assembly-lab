// GNU as and ld run unchanged inside WebAssembly. Each build gets fresh instances.
export const MAX_SOURCE_BYTES = 65536;
export async function buildProgram(
  source,
  assets,
  factories,
  filename = "hello.s",
) {
  if (!/^[a-zA-Z0-9_-]+\.s$/.test(filename))
    throw new Error("Invalid assembly filename.");
  if (!source.trim())
    throw new Error(`${filename}:1: Error: Enter an assembly program first.`);
  if (new TextEncoder().encode(source).length > MAX_SOURCE_BYTES)
    throw new Error("This prototype accepts at most 64 KiB of source.");
  const pico2 = assets.target === "pico2";
  // Explicit Chapter XII lab project only. Legacy bare-metal, xv6 and Pico
  // callers retain their established flags until their own integration gate.
  const explicitBareMetal = assets.target === "bare-metal";
  if (explicitBareMetal && (typeof assets.script !== "string" || !assets.script.trim() ||
      new TextEncoder().encode(assets.script).length > MAX_SOURCE_BYTES))
    throw new Error("Supply a complete lab.ld of at most 64 KiB.");
  const assemblerArgs = [
    pico2 ? (assets.hostProfile?"-march=rv32imac_zicsr_zifencei":"-march=rv32imac") : explicitBareMetal ? "-march=rv64ima_zicsr_zifencei" : "-march=rv64gc",
    pico2 ? "-mabi=ilp32" : explicitBareMetal ? "-mabi=lp64" : "-mabi=lp64d",
    pico2 && assets.assemblerRelax ? "-mrelax" : "-mno-relax", ...(assets.debug ? ["-g"] : []), filename, "-o", "hello.o",
  ];
  const linkerFilename = explicitBareMetal ? "lab.ld" : "user.ld";
  let diagnostics = "";
  const report = (line) => {
    if (diagnostics.length < 32000) diagnostics += line + "\n";
  };
  const options = { noInitialRun: true, print: report, printErr: report };
  const assembler = await factories.as({ ...options, wasmBinary: assets.as });
  assembler.FS.writeFile(filename, source);
  let status;
  try {
    status = assembler.callMain([...assemblerArgs]);
  } catch (error) {
    throw new Error(diagnostics.trim() || String(error));
  }
  if (status) throw new Error(diagnostics.trim() || "Assembly failed.");
  const linker = await factories.ld({ ...options, wasmBinary: assets.ld });
  const object = assembler.FS.readFile("hello.o");
  // Optional evidence captures the very bytes supplied to the linker. Other
  // callers keep the existing size-only result and do not retain an object.
  const retainedObject = assets.retainObject === true ? Uint8Array.from(object) : undefined;
  linker.FS.writeFile("hello.o", object);
  linker.FS.writeFile(linkerFilename, assets.script);
  const objects = Object.entries(assets.objects ?? {});
  // Pico assembly projects are real, independently assembled input objects.
  // No files are concatenated, and a failed input never yields a UF2.
  if (pico2 && assets.asmSources !== undefined) {
    if (!Array.isArray(assets.asmSources) || assets.asmSources.length > 8)
      throw new Error("At most eight additional Pico 2 assembly files are supported.");
    const names = new Set([filename]);
    for (const [i, file] of assets.asmSources.entries()) {
      if (!/^[a-zA-Z0-9_-]+\.s$/.test(file.name) || names.has(file.name) ||
          typeof file.source !== "string" || !file.source.trim() ||
          new TextEncoder().encode(file.source).length > MAX_SOURCE_BYTES)
        throw new Error("Invalid Pico 2 assembly input: " + file.name);
      names.add(file.name);
      const output = "pico-input-" + i + ".o";
      const instance = await factories.as({ ...options, wasmBinary: assets.as });
      instance.FS.writeFile(file.name, file.source);
      try {
        if (instance.callMain([...assemblerArgs.slice(0, -3), file.name, "-o", output]))
          throw new Error("Assembly failed.");
      } catch (error) {
        throw new Error(file.name + ": " + (diagnostics.trim() || String(error)));
      }
      objects.push([output, instance.FS.readFile(output).slice()]);
    }
  }
  for (const [name, bytes] of objects) linker.FS.writeFile(name, bytes);
  const linkerArgs = [
    ...(pico2
      ? ["-melf32lriscv", "--gc-sections", "-z", "max-page-size=4096", "--no-warn-rwx-segments", "--require-defined=main", ...(assets.wrapSymbols??[]).map(s=>{if(!/^[A-Za-z_][A-Za-z0-9_]*$/.test(s))throw new Error("Invalid pinned SDK wrapper symbol");return "--wrap="+s;}), ...(assets.linkerRelax === false ? ["--no-relax"] : [])]
      : ["--no-relax", "--require-defined=_start"]),
    "-T", linkerFilename, "hello.o", ...objects.map(([name]) => name), "-o", "hello.elf",
  ];
  try {
    status = linker.callMain([...linkerArgs]);
  } catch (error) {
    throw new Error(diagnostics.trim() || String(error));
  }
  if (status) throw new Error(diagnostics.trim() || "Linking failed.");
  const elf = linker.FS.readFile("hello.elf").slice();
  if (elf.length > 256 * 1024)
    throw new Error("The executable exceeds this prototype’s 256 KiB limit.");
  return { elf, objectBytes: object.length, diagnostics: diagnostics.trim(),
    ...(retainedObject ? { object: retainedObject } : {}),
    ...(explicitBareMetal ? { buildOptions: { assemblerArgs, linkerArgs } } : {}) };
}
