unsigned long sat_add(unsigned long a, unsigned long b) {
    unsigned long max = ~0UL;
    if (b > max - a) return max;
    return a + b;
}
unsigned long sat_inc(unsigned long a) {
    return sat_add(a, 1UL);
}
