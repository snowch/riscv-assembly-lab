// Copyright © 2026 Christopher Snow
import { registerReading } from "./number-readings.js";

const destinations = {mul: "t2", mulh: "t3", mulhu: "t4", mulhsu: "t5", mulw: "t6"};

export function productSlot(step) {
  if (!step || step.inputs[0]?.name !== "t0" || step.inputs[1]?.name !== "t1") return null;
  return destinations[step.operation] === step.destination ? step.operation : null;
}

// Read each half from the captured destination of its own single step.
// Keep values from one build and one observed pair of input bit patterns.
export function createProductTracker() {
  let build = null;
  let left = null;
  let right = null;
  let values = {};

  return (currentBuild, registers, step) => {
    if (currentBuild !== build) {
      build = currentBuild;
      left = right = null;
      values = {};
    }
    if (!build || !registers) return {};
    const currentLeft = registerReading(registers.t0).hex;
    const currentRight = registerReading(registers.t1).hex;
    if (left !== currentLeft || right !== currentRight) {
      left = currentLeft;
      right = currentRight;
      values = {};
    }
    const slot = productSlot(step);
    if (slot && step.after != null && step.inputs[0].value === left && step.inputs[1].value === right) {
      values[slot] = step.after;
    }
    return {...values};
  };
}
