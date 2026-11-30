// Copyright © 2026 Christopher Snow

// The original Hello World controller stores raw source and undo as separate
// strings. Reuse those same keys when the common controller opens that lesson,
// rather than copying a draft on startup or creating a competing copy that
// would diverge when an older saved release is reopened.
export const helloDraftKey = "riscv-assembly-lab:hello-source:v1";

export function lessonDraftKeys(id, activity) {
  if (id === "hello-world" && activity === "explore") {
    return { source: helloDraftKey, undo: `${helloDraftKey}:undo-restore` };
  }
  const source = `riscv-assembly-lab:${id}:${activity}:v2`;
  return { source, undo: `${source}:previous` };
}
