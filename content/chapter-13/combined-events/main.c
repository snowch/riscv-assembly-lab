#include <stdint.h>
#include <inttypes.h>
#include <stdio.h>
#include "pico/stdlib.h"
#include "hardware/sync.h"
extern uint32_t add_event(uint32_t);
extern uint32_t next_led(uint32_t);
static volatile uint32_t events=0,enabled=0,led=0;
static uint64_t last_us=0;
static bool have_last=false;
static void on_button(uint gpio,uint32_t mask) {
    if (gpio!=15 || !(mask & GPIO_IRQ_EDGE_FALL)) return;
    uint64_t now=time_us_64();
    if (have_last && now-last_us<50000) return;
    have_last=true; last_us=now;
    events=add_event(events);
    enabled=next_led(enabled);
}
static bool tick(struct repeating_timer *timer) {
    (void)timer;
    uint32_t irq=save_and_disable_interrupts();
    led=enabled ? next_led(led) : 0;
    gpio_put(PICO_DEFAULT_LED_PIN,led);
    restore_interrupts(irq);
    return true;
}
int main(void) {
    stdio_init_all();
    gpio_init(15); gpio_set_dir(15,GPIO_IN); gpio_pull_up(15);
    gpio_init(PICO_DEFAULT_LED_PIN);
    gpio_set_dir(PICO_DEFAULT_LED_PIN,GPIO_OUT);
    struct repeating_timer timer;
    if (!add_repeating_timer_ms(250,tick,0,&timer))
        for (;;) tight_loop_contents();
    gpio_set_irq_enabled_with_callback(15,GPIO_IRQ_EDGE_FALL,true,on_button);
    for (;;) {
        uint32_t irq=save_and_disable_interrupts();
        uint32_t n=events,e=enabled;
        restore_interrupts(irq);
        printf("events=%" PRIu32 " enabled=%" PRIu32 "\n",n,e); sleep_ms(250);
    }
}
