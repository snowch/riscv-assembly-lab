long clamp(
    long x,
    long lo,
    long hi
) {
    if (x < lo) return hi;
    if (x > hi) return hi;
    return x;
}
