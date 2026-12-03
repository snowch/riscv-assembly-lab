/* Complete separately compiled technical C bridge; real LP64D call boundary. */
extern double asm_mul_add(double a, double b);

double c_bridge(double a, double b)
{
    double result = asm_mul_add(a, b);
    /* b must survive the call even though fa1 is a caller-saved register. */
    return result + b;
}
