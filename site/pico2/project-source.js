// Copyright © 2026 Christopher Snow
import { picoTargetSupport, sharedPicoSource } from "./shared-source.js";

// Build the actual current assembly objects independently. The browser's
// xv6 linker script is a different target; only the pinned board script is
// used, and an edited browser script is rejected by the lesson controller.
export function picoProjectSource(project, outputs, memory = []) {
  if (!project || !Array.isArray(project.files) || project.files.length < 1)
    throw new Error("Select a current assembly project.");
  const files = project.files.filter(f => !f.name.endsWith(".ld"));
  if (files.some(f => !/^[A-Za-z0-9_-]+\.s$/.test(f.name)))
    throw new Error("Pico 2 browser builds currently support assembly files only.");
  const entry=files.find(f=>f.name===project.entry);
  if (!entry) throw new Error("Missing assembly entry file: " + project.entry);
  const {prefix}=picoTargetSupport(outputs,memory);
  return {
    filename:entry.name,
    source:sharedPicoSource(entry.source,outputs,memory),
    asmSources:files.filter(f=>f!==entry).map(f=>({name:f.name,source:prefix+f.source+"\n"})),
    assemblerRelax:project.buildOptions?.assemblerRelax===true,
    linkerRelax:project.buildOptions?.linkerRelax===true,
  };
}
