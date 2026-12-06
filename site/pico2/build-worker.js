// Copyright © 2026 Christopher Snow
importScripts("../vendor/binutils/riscv64-linux-gnu-as.js");
const as = Module;
importScripts("../vendor/binutils/riscv64-linux-gnu-ld.js");
const ld = Module;

async function load(path, format) {
  const response = await fetch(path);
  if (!response.ok) throw new Error(`Could not load ${path} (HTTP ${response.status}).`);
  return response[format]();
}

self.onmessage = async ({ data }) => {
  let source = typeof data === "string" ? data : data.source;
  const filename = typeof data === "string" ? "trip.s" : data.filename;
  try {
    const [{ buildProgram }, { pico2Uf2 }, assembler, linker, script, runtime] = await Promise.all([
      import("../build.js"), import("./uf2.js"),
      load("../vendor/binutils/as-new.wasm", "arrayBuffer"),
      load("../vendor/binutils/ld-new.wasm", "arrayBuffer"),
      load("./runtime.ld", "text"),
      load(data.hostProfile==="led"?"./runtime-no-usb.o":data.multicore===true||data.hostProfile==="multicore"?"./runtime-multicore.o":"./runtime.o", "arrayBuffer"),
    ]);
    const cDiagnostics=[];
    let asmSources=data.asmSources,wrapSymbols;
    if(data.cSources?.length){
      importScripts("../vendor/pico-gcc/cc1.js");
      const [{compilePicoC,preprocessPicoAssembly},compiler]=await Promise.all([import("./c-compiler.js"),load("../vendor/pico-gcc/cc1.wasm","arrayBuffer")]);
      asmSources=[...(asmSources??[])];
      const module=await WebAssembly.compile(compiler);
      let sdk=null;
      if(data.hostProfile){
        const packed=await load("./sdk-headers.json.gz","arrayBuffer");
        const bundle=await new Response(new Blob([packed]).stream().pipeThrough(new DecompressionStream("gzip"))).json();
        const {picoSdkConfig}=await import("./host-project-source.js");
        sdk=picoSdkConfig(bundle,data.hostProfile);
        wrapSymbols=sdk.wrap;
      }
      for(const file of data.cSources){
        const compiled=await compilePicoC(file,module,createModule,sdk);
        if(sdk&&file.name==="main.c")source=compiled.source;
        else asmSources.push({name:compiled.name,source:compiled.source});
        if(compiled.diagnostics)cDiagnostics.push(compiled.diagnostics);
      }
      if(sdk)for(const file of data.assemblySources??[]){
        const assembled=await preprocessPicoAssembly(file,module,createModule,sdk);
        asmSources.push({name:assembled.name,source:assembled.source});
        if(assembled.diagnostics)cDiagnostics.push(assembled.diagnostics);
      }
    }
    const { elf, diagnostics } = await buildProgram(
      source,
      { as: assembler, ld: linker, script, target: "pico2", objects: { "runtime.o": new Uint8Array(runtime) }, asmSources, wrapSymbols, hostProfile:data.hostProfile, assemblerRelax: data.assemblerRelax, linkerRelax: data.linkerRelax },
      { as, ld },
      filename,
    );
    const firmware = pico2Uf2(elf);
    postMessage({ firmware, diagnostics:[...cDiagnostics,diagnostics].filter(Boolean).join("\n"), ...(data.asmSources ? {elf} : {}) }, [firmware.buffer, ...(data.asmSources ? [elf.buffer] : [])]);
  } catch (error) {
    postMessage({ error: error.message || String(error) });
  }
};
