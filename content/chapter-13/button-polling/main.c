#include <stdint.h>
#include "pico/stdlib.h"
extern uint32_t stable_press(uint32_t*);
uint32_t board_pressed(void) { return !gpio_get(15); }
void board_delay(uint32_t ms) { sleep_ms(ms); }
int main(void) {
    gpio_init(15); gpio_set_dir(15,GPIO_IN); gpio_pull_up(15);
    gpio_init(PICO_DEFAULT_LED_PIN);
    gpio_set_dir(PICO_DEFAULT_LED_PIN,GPIO_OUT);
    uint32_t prior=0,led=0;
    for (;;) {
        if (stable_press(&prior)) led^=1;
        gpio_put(PICO_DEFAULT_LED_PIN,led); sleep_ms(5);
    }
}
