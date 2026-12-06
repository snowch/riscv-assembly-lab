// Copyright © 2026 Christopher Snow
import { picoTargetSupport, sharedPicoSource } from "./shared-source.js";

// Build the actual current assembly objects independently. The browser's
// xv6 linker script is a different target; only the pinned board script is
// used, and an edited browser script is rejected by the lesson controller.
export function picoProjectSource(project, outputs, memory = [], allowC = false) {
  if (!project || !Array.isArray(project.files) || project.files.length < 1)
    throw new Error("Select a current assembly project.");
  const files = project.files.filter(f => !f.name.endsWith(".ld"));
  if (files.some(f => !/^[A-Za-z0-9_-]+\.s$/.test(f.name) && !(allowC && /^[A-Za-z0-9_-]+\.c$/.test(f.name))))
    throw new Error(allowC?"Pico builds require named .s or .c files.":"Pico 2 browser builds currently support assembly files only.");
  const entry=files.find(f=>f.name===project.entry);
  if (!entry || !entry.name.endsWith(".s")) throw new Error("Missing assembly entry file: " + project.entry);
  const {prefix}=picoTargetSupport(outputs,memory);
  return {
    filename:entry.name,
    source:sharedPicoSource(entry.source,outputs,memory),
    asmSources:files.filter(f=>f!==entry&&f.name.endsWith(".s")).map(f=>({name:f.name,source:prefix+f.source+"\n"})),
    ...(allowC?{cSources:files.filter(f=>f.name.endsWith(".c")).map(f=>({name:f.name,source:f.source}))}:{}),
    assemblerRelax:project.buildOptions?.assemblerRelax===true,
    linkerRelax:project.buildOptions?.linkerRelax===true,
  };
}
