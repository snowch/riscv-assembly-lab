// Copyright © 2026 Christopher Snow
// Pure IEEE 754 binary representations. No CPU or host floating-point input.
export function floatFormat(bits) {
  if (bits === 32) return { bits, digits: 8, exponentBits: 8, fractionBits: 23, bias: 127 };
  if (bits === 64) return { bits, digits: 16, exponentBits: 11, fractionBits: 52, bias: 1023 };
  throw new RangeError("Expected binary32 or binary64");
}
const mask = width => (1n << BigInt(width)) - 1n;
const hex = (raw, digits) => raw.toString(16).padStart(digits, "0");

export function decodeFloat(pattern, bits) {
  const format = floatFormat(bits);
  if (typeof pattern !== "string" || !new RegExp(`^[0-9a-fA-F]{${format.digits}}$`).test(pattern))
    throw new RangeError(`Enter exactly ${format.digits} hexadecimal digits`);
  const raw = BigInt("0x" + pattern);
  const sign = Number(raw >> BigInt(bits - 1));
  const exponent = Number((raw >> BigInt(format.fractionBits)) & mask(format.exponentBits));
  const fraction = raw & mask(format.fractionBits);
  const special = exponent === Number(mask(format.exponentBits));
  const kind = special ? (fraction === 0n ? "infinity" :
    fraction & (1n << BigInt(format.fractionBits - 1)) ? "quiet NaN" : "signaling NaN") :
    exponent === 0 ? (fraction === 0n ? "zero" : "subnormal") : "normal";
  const coefficient = special ? null : (sign ? -1n : 1n) *
    (fraction + (exponent === 0 ? 0n : 1n << BigInt(format.fractionBits)));
  const power = special ? null : (exponent === 0 ? 1 : exponent) - format.bias - format.fractionBits;
  return { ...format, pattern: hex(raw, format.digits), sign, exponent, fraction, kind, coefficient, power };
}

export function setFloatField(pattern, bits, field, value) {
  const decoded = decodeFloat(pattern, bits);
  const limits = { sign: 1n, exponent: mask(decoded.exponentBits), fraction: mask(decoded.fractionBits) };
  if (!Object.hasOwn(limits, field) || typeof value !== "bigint" || value < 0n || value > limits[field])
    throw new RangeError("Field outside its bit width");
  const fields = { sign: BigInt(decoded.sign), exponent: BigInt(decoded.exponent), fraction: decoded.fraction, [field]: value };
  return hex((fields.sign << BigInt(bits - 1)) | (fields.exponent << BigInt(decoded.fractionBits)) | fields.fraction, decoded.digits);
}

// Canonical signed integer × power of two, simplifying powers of two exactly.
export function simplifyDyadic(coefficient, power) {
  if (coefficient === 0n) return { coefficient, power: 0 };
  while (coefficient % 2n === 0n) { coefficient /= 2n; power++; }
  return { coefficient, power };
}
export function dyadicText(coefficient, power) {
  ({ coefficient, power } = simplifyDyadic(coefficient, power));
  return power === 0 ? String(coefficient) : coefficient === 1n ? `2^${power}` :
    coefficient === -1n ? `−2^${power}` : `${coefficient} × 2^${power}`;
}

// Decimal approximation rounded from an exact integer/decimal scale, never
// interpreting an entered pattern or exact rational through JavaScript Number.
export function decimalApproximation(coefficient, power, significant = 10) {
  if (coefficient === 0n) return "0";
  const negative = coefficient < 0n;
  coefficient = negative ? -coefficient : coefficient;
  const scale = Math.max(0, -power);
  let digits = (power >= 0 ? coefficient << BigInt(power) : coefficient * 5n ** BigInt(scale)).toString();
  let exponent = digits.length - scale - 1;
  if (digits.length > significant) {
    const rounded = BigInt(digits.slice(0, significant)) + (digits[significant] >= "5" ? 1n : 0n);
    digits = rounded.toString();
    if (digits.length > significant) exponent++;
  }
  digits = digits.replace(/0+$/, "");
  // Ordinary-size numbers read naturally; tiny/huge values remain explicit.
  let value;
  if (exponent >= -4 && exponent < significant) {
    const point = exponent + 1;
    value = point <= 0 ? "0." + "0".repeat(-point) + digits :
      point >= digits.length ? digits + "0".repeat(point - digits.length) :
      digits.slice(0, point) + "." + digits.slice(point);
  } else {
    value = digits[0] + (digits.length > 1 ? "." + digits.slice(1) : "") + "e" + exponent;
  }
  return (negative ? "−" : "") + value;
}

export function decodedReading(decoded) {
  if (decoded.kind === "zero") {
    const zero = decoded.sign ? "−0" : "+0";
    return { exact: zero, decimal: zero };
  }
  if (decoded.kind === "infinity") {
    const value = decoded.sign ? "−infinity" : "+infinity";
    return { exact: value, decimal: value };
  }
  if (decoded.coefficient === null) return { exact: decoded.kind, decimal: "Not a number" };
  return { exact: dyadicText(decoded.coefficient, decoded.power), decimal: decimalApproximation(decoded.coefficient, decoded.power) };
}

const addDyadic = (a, b) => {
  const power = Math.min(a.power, b.power);
  return { coefficient: (a.coefficient << BigInt(a.power - power)) + (b.coefficient << BigInt(b.power - power)), power };
};
export const roundingModes = Object.freeze(["RNE", "RTZ", "RDN", "RUP", "RMM"]);
// Explicit approved midpoint pairs, not a host floating-point computation.
// Pair members are adjacent nonnegative magnitudes; negative ordering swaps.
export const roundingCases = Object.freeze([
  { id: "s-one", label: "S: +1+2^-24", bits: 32, a: "3f800000", b: "3f800001", sign: 0 },
  { id: "d-one", label: "D: +1+2^-53", bits: 64, a: "3ff0000000000000", b: "3ff0000000000001", sign: 0 },
  { id: "s-negative", label: "S: −1−2^-24", bits: 32, a: "3f800000", b: "3f800001", sign: 1 },
  { id: "s-odd", label: "S fresh: …1/…2", bits: 32, a: "3f800001", b: "3f800002", sign: 0 },
  { id: "d-odd", label: "D fresh: …1/…2", bits: 64, a: "3ff0000000000001", b: "3ff0000000000002", sign: 0 },
  { id: "s-integer", label: "S fresh: 2^24+1", bits: 32, a: "4b800000", b: "4b800001", sign: 0 },
  { id: "d-integer", label: "D fresh: 2^53+1", bits: 64, a: "4340000000000000", b: "4340000000000001", sign: 0 },
].map(Object.freeze));

export function roundMidpoint({ a, b, bits, sign }, mode) {
  const first = decodeFloat(a, bits), second = decodeFloat(b, bits);
  if (first.sign || second.sign || first.coefficient === null || second.coefficient === null ||
      BigInt("0x" + b) - BigInt("0x" + a) !== 1n || ![0, 1].includes(sign) || !roundingModes.includes(mode))
    throw new RangeError("Expected adjacent finite positive magnitudes and a supported rounding mode");
  const s = BigInt(sign);
  const signedA = decodeFloat(setFloatField(a, bits, "sign", s), bits);
  const signedB = decodeFloat(setFloatField(b, bits, "sign", s), bits);
  const lower = sign ? signedB : signedA, upper = sign ? signedA : signedB;
  const sum = addDyadic(lower, upper);
  const midpoint = simplifyDyadic(sum.coefficient, sum.power - 1);
  const diff = addDyadic(upper, { ...lower, coefficient: -lower.coefficient });
  const spacing = simplifyDyadic(diff.coefficient, diff.power);
  const chooseB = mode === "RNE" ? Boolean(BigInt("0x" + a) & 1n) : mode === "RTZ" ? false :
    mode === "RMM" ? true : mode === "RDN" ? Boolean(sign) : !sign;
  const chosen = chooseB ? signedB : signedA;
  return { lower, upper, midpoint, spacing, chosen, side: chosen.pattern === lower.pattern ? "lower" : "upper" };
}
