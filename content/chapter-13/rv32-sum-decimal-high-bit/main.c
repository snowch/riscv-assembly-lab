#include <stdint.h>
#include <inttypes.h>
#include <stdio.h>
#include "pico/stdlib.h"
extern uint32_t sum32(const int32_t*,uint32_t);
extern char *u32_decimal(uint32_t,char*);
static const int32_t values[]={INT32_MAX,1};
int main(void) {
    stdio_init_all();
    uint32_t r=sum32(values,sizeof(values)/sizeof(values[0]));
    char digits[11];
    char *first=u32_decimal(r,digits);
    for (;;) { printf("sum=%s\n",first); sleep_ms(1000); }
}
