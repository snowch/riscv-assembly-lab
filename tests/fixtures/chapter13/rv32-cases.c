/* Independent CPU execution tests with explicit adapters; not device observations. */
#include <stdint.h>
#include <stddef.h>
typedef unsigned long word;
extern word checked_call(word,word,word);
#define CALL(f,x,y) checked_call((word)(f),(word)(x),(word)(y))
#define CHECK(x) do { if (!(x)) return 1; } while (0)

#if defined(TEST_SUM)
extern uint32_t sum32(const int32_t*,uint32_t);
int test_main(void) {
    const int32_t a[]={-3,7,2},b[]={-1},c[]={INT32_MAX,1},d[]={INT32_MIN,-1},e[]={5,-2,9};
    CHECK(CALL(sum32,a,3)==6); CHECK(CALL(sum32,0,0)==0);
    CHECK(CALL(sum32,b,1)==UINT32_MAX); CHECK(CALL(sum32,c,2)==0x80000000u);
    CHECK(CALL(sum32,d,2)==0x7fffffffu); CHECK(CALL(sum32,e,3)==12);
    return 0;
}
#elif defined(TEST_PULSE)
extern void pulse(uint32_t);
static volatile uint32_t count, log_mask[3], log_value[3];
void board_write_mask(uint32_t mask,uint32_t value) { if(count<3){log_mask[count]=mask;log_value[count]=value;} count++; }
void board_delay(uint32_t ms) { if(count<3){log_mask[count]=0;log_value[count]=ms;} count++; }
int test_main(void) {
    const uint32_t widths[]={20,100,250,300,500,1000};
    for(unsigned i=0;i<sizeof(widths)/sizeof(widths[0]);i++){
        count=0; CALL(pulse,widths[i],0);
        CHECK(count==3); CHECK(log_mask[0]==0x02000000u&&log_value[0]==0x02000000u);
        CHECK(log_mask[1]==0&&log_value[1]==widths[i]);
        CHECK(log_mask[2]==0x02000000u&&log_value[2]==0);
    }
    return 0;
}
#elif defined(TEST_POLL)
extern uint32_t stable_press(uint32_t*);
static volatile uint32_t index,delay,samples[2];
uint32_t board_pressed(void) { uint32_t n=index++; return n<2?samples[n]:99; }
void board_delay(uint32_t ms) { delay=ms; }
#ifndef DELAY_EXPECTED
#define DELAY_EXPECTED 20
#endif
int test_main(void) {
    uint32_t words[]={0x01234567,0,0x76543210};
    const uint32_t cases[][4]={{1,0,0,0},{1,1,1,1},{1,1,0,1},{0,1,0,1},{0,0,0,0},{1,1,1,1}};
    for(unsigned i=0;i<6;i++){
        samples[0]=cases[i][0];samples[1]=cases[i][1];index=0;delay=0;
        CHECK(CALL(stable_press,&words[1],0)==cases[i][2]);
        CHECK(words[1]==cases[i][3]&&words[0]==0x01234567&&words[2]==0x76543210);
        CHECK(index==2&&delay==DELAY_EXPECTED);
    }
    return 0;
}
#else
#if defined(TEST_NEXT) || defined(TEST_COMBINED)
extern uint32_t next_led(uint32_t);
#endif
#if defined(TEST_EVENT) || defined(TEST_COMBINED)
extern uint32_t add_event(uint32_t);
#endif
int test_main(void) {
#if defined(TEST_NEXT) || defined(TEST_COMBINED)
    for(uint32_t i=0;i<4;i++) CHECK(CALL(next_led,i,0)==(1u^(i&1u)));
#endif
#if defined(TEST_EVENT) || defined(TEST_COMBINED)
    CHECK(CALL(add_event,0,0)==1);CHECK(CALL(add_event,1,0)==2);CHECK(CALL(add_event,UINT32_MAX,0)==0);
#endif
    return 0;
}
#endif
