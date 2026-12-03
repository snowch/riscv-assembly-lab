/* calculate.c */
extern long add_missing(long x,long y);
long calculate(long x,long y) {
    return add_missing(x,y)+3;
}
