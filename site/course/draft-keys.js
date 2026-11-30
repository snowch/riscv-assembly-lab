// Copyright © 2026 Christopher Snow

export function lessonDraftKeys(id, activity) {
  const source = `riscv-assembly-lab:${id}:${activity}:v2`;
  return { source, undo: `${source}:previous` };
}
