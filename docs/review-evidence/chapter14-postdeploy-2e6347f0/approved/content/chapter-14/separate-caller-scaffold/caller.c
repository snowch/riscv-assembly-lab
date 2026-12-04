typedef long i64;
typedef char require_lp64[sizeof(long)==8?1:-1];
extern void stats(const i64*, unsigned long, i64*);
struct guarded_output { unsigned long left; i64 result[3]; unsigned long right; };
static const i64 input[] = {-3,7,2,-5,4};
struct guarded_output observed = {0x1122334455667788UL,{0,0,0},0x7766554433221100UL};
long run_case(void) {
    stats(input, sizeof(input)/sizeof(input[0]), observed.result);
    return !(observed.result[0]==-5 && observed.result[1]==7 &&
             observed.result[2]==5 && observed.left==0x1122334455667788UL &&
             observed.right==0x7766554433221100UL);
}
