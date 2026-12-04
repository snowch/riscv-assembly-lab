/* Ordinary fixed CPU-only sum cases, extracted from TEST_SUM of rv32-cases.c. */
#include <stdint.h>
#include <stddef.h>
typedef unsigned long word;
extern word checked_call(word,word,word);
#define CALL(f,x,y) checked_call((word)(f),(word)(x),(word)(y))
#define CHECK(x) do { if (!(x)) return 1; } while (0)

extern uint32_t sum32(const int32_t*,uint32_t);
int test_main(void) {
    const int32_t a[]={-3,7,2},b[]={-1},c[]={INT32_MAX,1},d[]={INT32_MIN,-1},e[]={5,-2,9};
    CHECK(CALL(sum32,a,3)==6); CHECK(CALL(sum32,0,0)==0);
    CHECK(CALL(sum32,b,1)==UINT32_MAX); CHECK(CALL(sum32,c,2)==0x80000000u);
    CHECK(CALL(sum32,d,2)==0x7fffffffu); CHECK(CALL(sum32,e,3)==12);
    return 0;
}
