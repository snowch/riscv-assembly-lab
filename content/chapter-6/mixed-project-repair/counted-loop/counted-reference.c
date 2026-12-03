unsigned long counted_total(unsigned long a, unsigned long b) {
    unsigned long total = 0;
    for (unsigned long i = 1; i <= a; i++) total += i;
    return total;
}
