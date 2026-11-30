// Copyright © 2026 Christopher Snow
export const focusLessonId = "focus-on-instructions";

export function focusRegions(source, checkpointLabel = "inspect_result") {
  const lines = source.split("\n");
  const entry = lines.findIndex(line => /^\s*_start:\s*(?:#.*)?$/.test(line));
  const checkpoint = lines.findIndex(line => line.split("#")[0].trim() === checkpointLabel+":");
  const end = lines.findLastIndex(line => line.trim());
  if (entry < 0 || checkpoint <= entry || checkpoint >= end) return [];
  return [
    { id: "entry", label: "Entry and setup", first: 1, last: entry + 1 },
    { id: "exit", label: "Exit", first: checkpoint + 2, last: end + 1 },
  ];
}

export function containsLine(region, line) {
  return line >= region.first && line <= region.last;
}

export function regionLabel(region) {
  const count = region.last - region.first + 1;
  return `${region.label} · ${count} ${count === 1 ? "line" : "lines"}`;
}
