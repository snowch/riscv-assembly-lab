/* calculate.c */
extern long asm_add(long a, long b);
long c_calculate(long a, long b) {
    return asm_add(a, b) * 2;
}
