#include "pico/stdlib.h"
#include <stdint.h>
extern uint32_t next_led(uint32_t);
static uint32_t led=0;
static bool tick(struct repeating_timer *timer) {
    (void)timer;
    led=next_led(led);
    gpio_put(PICO_DEFAULT_LED_PIN,led);
    return true;
}
int main(void) {
    gpio_init(PICO_DEFAULT_LED_PIN);
    gpio_set_dir(PICO_DEFAULT_LED_PIN,GPIO_OUT);
    struct repeating_timer timer;
    if (!add_repeating_timer_ms(250,tick,0,&timer))
        for (;;) tight_loop_contents();
    for (;;) tight_loop_contents();
}
