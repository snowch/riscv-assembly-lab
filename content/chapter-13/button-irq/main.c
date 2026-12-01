#include <stdint.h>
#include <inttypes.h>
#include <stdio.h>
#include "pico/stdlib.h"
#include "hardware/sync.h"
extern uint32_t add_event(uint32_t);
static volatile uint32_t events=0;
static void on_button(uint gpio,uint32_t mask) {
    if (gpio==15 && (mask & GPIO_IRQ_EDGE_FALL))
        events=add_event(events);
}
int main(void) {
    stdio_init_all();
    gpio_init(15); gpio_set_dir(15,GPIO_IN); gpio_pull_up(15);
    gpio_set_irq_enabled_with_callback(15,GPIO_IRQ_EDGE_FALL,true,on_button);
    for (;;) {
        uint32_t irq=save_and_disable_interrupts();
        uint32_t n=events;
        restore_interrupts(irq);
        printf("edges=%" PRIu32 "\n",n); sleep_ms(250);
    }
}
