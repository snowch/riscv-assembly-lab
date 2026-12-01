typedef long i64;
typedef char require_lp64[sizeof(long)==8?1:-1];
extern void stats(const i64*, unsigned long, i64*);
struct guarded_output { unsigned long left; i64 result[3]; unsigned long right; };
struct guarded_output observed = {0x1122334455667788UL,{0,0,0},0x7766554433221100UL};
long run_case(void) {
    stats((const i64*)0, 0, observed.result);
    return !(observed.result[0]==0L &&
             observed.result[1]==0L &&
             observed.result[2]==0L &&
             observed.left==0x1122334455667788UL &&
             observed.right==0x7766554433221100UL);
}
