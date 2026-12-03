/* record.c */
struct Record {
    unsigned char tag;
    int reading;
    long total;
};
struct Pair {
    long x;
    long y;
};
long record_score(
    const struct Record *r
) {
    return (long)r->tag
        + r->reading
        + r->total;
}
long record_layout(void) {
    struct Record r;
    char *p=(char*)&r;
    return sizeof(r)*10000L
       + ((char*)&r.reading
          - p)*100L
       + ((char*)&r.total
          - p);
}
struct Pair pair_shift(
    struct Pair p
) {
    struct Pair q={
        p.x+1,
        p.y-1
    };
    return q;
}
