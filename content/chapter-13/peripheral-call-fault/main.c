#include <stdint.h>
#include "pico/stdlib.h"
extern void pulse(uint32_t);
void board_write_mask(uint32_t mask,uint32_t value) { gpio_put_masked(mask,value); }
void board_delay(uint32_t ms) { sleep_ms(ms); }
int main(void) {
    gpio_init(PICO_DEFAULT_LED_PIN);
    gpio_set_dir(PICO_DEFAULT_LED_PIN,GPIO_OUT);
    for (;;) { pulse(100); board_delay(900); }
}
