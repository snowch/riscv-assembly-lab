unsigned long weighted(
    const unsigned long *p
) {
    return p[0]
        + 2UL*p[1]
        + 3UL*p[1];
}
