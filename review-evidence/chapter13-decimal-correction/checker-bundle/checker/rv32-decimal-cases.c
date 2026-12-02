/* Separate explicit independent RV32 CPU caller, not a board transport adapter.
 * The only linked algorithm file is the complete learner lab.S (or separate fault).
 */
#include <stdint.h>
#include <stddef.h>
typedef unsigned long word;
extern word checked_call(word,word,word);
extern uint32_t sum32(const int32_t*,uint32_t);
extern char *u32_decimal(uint32_t,char*);
#define CALL(f,x,y) checked_call((word)(f),(word)(x),(word)(y))
#define CHECK(x) do { if (!(x)) return 1; } while (0)
struct guarded_digits { uint8_t left[4]; char digits[11]; uint8_t right[4]; };
static int check_decimal(uint32_t value,const char* text,uint32_t length) {
    struct guarded_digits g;
    for (unsigned i=0;i<4;i++) { g.left[i]=(uint8_t)(0x71+i);g.right[i]=(uint8_t)(0x91+i); }
    for (unsigned i=0;i<11;i++) g.digits[i]=(char)0x5a;
    char *first=(char*)CALL(u32_decimal,value,g.digits);
#ifdef EXPECT_ZERO_FAULT
    if (value==0) {
        CHECK(first==g.digits+10);
        CHECK(*first==0); /* actual incorrect empty string */
        for (unsigned i=0;i<10;i++) CHECK(g.digits[i]==0x5a);
    } else
#endif
    {
        CHECK(first==g.digits+10-length);
        for (unsigned i=0;i<10-length;i++) CHECK(g.digits[i]==0x5a);
        for (unsigned i=0;i<length;i++) CHECK(first[i]==text[i]);
        CHECK(first[length]==0 && g.digits[10]==0);
    }
    for (unsigned i=0;i<4;i++) {CHECK(g.left[i]==0x71+i);CHECK(g.right[i]==0x91+i);}
    return 0;
}
int test_main(void) {
    const int32_t starter[]={-3,7,2},zero[]={0},nine[]={9},ten[]={10},hundred[]={100},high[]={INT32_MAX,1},max[]={-1};
    CHECK(CALL(sum32,starter,3)==6);
    CHECK(CALL(sum32,0,0)==0);
    CHECK(CALL(sum32,zero,1)==0);
    CHECK(CALL(sum32,nine,1)==9);
    CHECK(CALL(sum32,ten,1)==10);
    CHECK(CALL(sum32,hundred,1)==100);
    CHECK(CALL(sum32,high,2)==0x80000000u);
    CHECK(CALL(sum32,max,1)==0xffffffffu);
    CHECK(check_decimal((uint32_t)CALL(sum32,starter,3),"6",1)==0);
    CHECK(check_decimal((uint32_t)CALL(sum32,0,0),"0",1)==0);
    CHECK(check_decimal((uint32_t)CALL(sum32,zero,1),"0",1)==0);
    CHECK(check_decimal((uint32_t)CALL(sum32,nine,1),"9",1)==0);
    CHECK(check_decimal((uint32_t)CALL(sum32,ten,1),"10",2)==0);
    CHECK(check_decimal((uint32_t)CALL(sum32,hundred,1),"100",3)==0);
    CHECK(check_decimal((uint32_t)CALL(sum32,high,2),"2147483648",10)==0);
    CHECK(check_decimal((uint32_t)CALL(sum32,max,1),"4294967295",10)==0);
    return 0;
}
