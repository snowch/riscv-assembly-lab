#include <stdint.h>
#include <inttypes.h>
#include <stdio.h>
#include "pico/stdlib.h"
#include "pico/multicore.h"
#include "pico/mutex.h"
#include "pico/sem.h"
extern uint32_t add_event(uint32_t);
#define COUNT 1000u
static uint32_t counter=0;
static mutex_t lock;
static semaphore_t done;
static void increment(void) {
    for (uint32_t i=0;i<COUNT;i++) {
        mutex_enter_blocking(&lock);
        counter=add_event(counter);
        mutex_exit(&lock);
    }
}
static void core1(void) {
    increment(); sem_release(&done);
    for (;;) tight_loop_contents();
}
int main(void) {
    stdio_init_all();
    mutex_init(&lock); sem_init(&done,0,1);
    multicore_launch_core1(core1);
    increment(); sem_acquire_blocking(&done);
    for (;;) {
        printf("counter=%" PRIu32 "\n",counter); sleep_ms(1000);
    }
}
