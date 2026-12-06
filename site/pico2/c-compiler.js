// Copyright © 2026 Christopher Snow
// A new GCC frontend instance compiles each exact submitted C translation unit.
// The generated assembler is subsequently assembled and linked, not interpreted.
import {MAX_SOURCE_BYTES} from "../build.js";
export const picoCFlags = Object.freeze(["-quiet","-march=rv32imac_zicsr","-mabi=ilp32","-mno-relax","-msmall-data-limit=0","-ffreestanding","-fno-common","-fno-pic","-fno-stack-protector","-O1","-nostdinc","-DLAB_PICO2=1"]);
async function compileUnit(file,wasmBinary,factory,sdk,asm=false){
  const namePattern=asm?/^[A-Za-z0-9_-]+\.S$/:/^[A-Za-z0-9_-]+\.c$/;
  if(!namePattern.test(file?.name)||typeof file.source!=="string"||!file.source.trim()||new TextEncoder().encode(file.source).length>MAX_SOURCE_BYTES)throw new Error("Invalid Pico C input: "+file?.name);
  const log=[]; const report=line=>{if(log.join("\n").length<32000)log.push(line);};
  const module=wasmBinary instanceof WebAssembly.Module?wasmBinary:await WebAssembly.compile(new Uint8Array(wasmBinary));
  const compiler=await factory({noInitialRun:true,print:report,printErr:report,instantiateWasm(imports,receiveInstance){
    const instance=new WebAssembly.Instance(module,imports);
    receiveInstance(instance,module);
    return instance.exports;
  }});
  if(sdk){for(const [name,content] of sdk.files){compiler.FS.mkdirTree(name.slice(0,name.lastIndexOf("/")));compiler.FS.writeFile(name,content);}}
  const input="/"+file.name, output="/"+file.name.replace(/\.(c|S)$/,asm?".s":"-compiled.s");
  compiler.FS.writeFile(input,file.source+"\n");
  try {
    if(compiler.callMain([...picoCFlags,...(sdk?sdk.flags:[]),...(asm?["-E","-lang-asm","-P"]:[]),"-o",output,input]))throw new Error("Compilation failed.");
    const source=compiler.FS.readFile(output,{encoding:"utf8"});
    return {name:output.slice(1),source,diagnostics:log.join("\n")};
  } catch (error) {throw new Error(file.name+": "+(log.join("\n").trim()||String(error)));}
}

export const compilePicoC=(file,wasmBinary,factory,sdk=null)=>compileUnit(file,wasmBinary,factory,sdk);
export const preprocessPicoAssembly=(file,wasmBinary,factory,sdk)=>compileUnit(file,wasmBinary,factory,sdk,true);
