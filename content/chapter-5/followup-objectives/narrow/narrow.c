unsigned long narrow(
    unsigned long x
) {
    unsigned char low =
        (unsigned char)x;
    return (unsigned long)low;
}
