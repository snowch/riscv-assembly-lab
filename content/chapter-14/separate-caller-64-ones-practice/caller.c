typedef long i64;
typedef char require_lp64[sizeof(long)==8?1:-1];
extern void stats(const i64*, unsigned long, i64*);
struct guarded_output { unsigned long left; i64 result[3]; unsigned long right; };
struct guarded_input { unsigned long left; i64 values[64]; unsigned long right; };
static const struct guarded_input input = {0x1122334455667788UL,{1L,1L,1L,1L,1L,1L,1L,1L,1L,1L,1L,1L,1L,1L,1L,1L,1L,1L,1L,1L,1L,1L,1L,1L,1L,1L,1L,1L,1L,1L,1L,1L,1L,1L,1L,1L,1L,1L,1L,1L,1L,1L,1L,1L,1L,1L,1L,1L,1L,1L,1L,1L,1L,1L,1L,1L,1L,1L,1L,1L,1L,1L,1L,1L},0x7766554433221100UL};
struct guarded_output observed = {0x1122334455667788UL,{0,0,0},0x7766554433221100UL};
long run_case(void) {
    stats(input.values, sizeof(input.values)/sizeof(input.values[0]), observed.result);
    return !(observed.result[0]==1L &&
             observed.result[1]==1L &&
             observed.result[2]==64L &&
             observed.left==0x1122334455667788UL &&
             observed.right==0x7766554433221100UL &&
             input.left==0x1122334455667788UL &&
             input.right==0x7766554433221100UL);
}
