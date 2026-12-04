#include <stdint.h>
#include <inttypes.h>
#include <stdio.h>
#include "pico/stdlib.h"
extern uint32_t sum32(const int32_t*,uint32_t);
static const int32_t values[]={-3,7,2};
int main(void) {
    stdio_init_all();
    uint32_t r=sum32(values,sizeof(values)/sizeof(values[0]));
    for (;;) { printf("sum=0x%08" PRIx32 "\n",r); sleep_ms(1000); }
}
