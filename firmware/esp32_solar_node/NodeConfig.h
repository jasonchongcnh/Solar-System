#pragma once
#include <Arduino.h>

// XIAO ESP32-C3. See ../IR.md for wiring and calibration.
// ir_mask bits 0 through 5 correspond to receiver channels Y0 through Y5.
namespace NodeConfig {
constexpr uint8_t IR_INPUT = D1;
constexpr uint8_t IR_SELECT[3] = {D2, D3, D4}; // S0 (LSB), S1, S2
constexpr uint8_t IR_PINS[] = {IR_INPUT, IR_SELECT[0], IR_SELECT[1], IR_SELECT[2]};
constexpr unsigned IR_SETTLE_US = 100;
inline void beginIR() {
  pinMode(IR_INPUT, INPUT);
  for (auto pin : IR_SELECT) pinMode(pin, OUTPUT);
}
inline void selectIR(unsigned side) {
  for (unsigned bit = 0; bit < 3; ++bit)
    digitalWrite(IR_SELECT[bit], (side >> bit) & 1);
  delayMicroseconds(IR_SETTLE_US);
}
constexpr uint32_t IR_SAMPLE_MS = 50, IR_DEBOUNCE_MS = 25;
// Solar_V2 has external 10k pull-ups. A dark receiver can exceed ADC range.
inline bool readIR(unsigned side) {
  selectIR(side);
  return digitalRead(IR_INPUT) == LOW;
}
// Solar_V2 routes D6-D8 to power nets. Isolate before powering the board.
constexpr bool USE_HARDWARE_ID = false;
static_assert(!USE_HARDWARE_ID, "Solar_V2 has no ID straps");
constexpr uint8_t MANUAL_NODE_ID = 1;  // Assign a DIFFERENT ID (1-8) to every node.
constexpr uint8_t HARDWARE_ID_PINS[3] = {D6, D7, D8};
// Optional confirmed strap mode: D6=bit0, D7=bit1, D8=bit2; LOW=1.
// ID = 1 + bits. All open = ID1; all grounded = ID8. Read once at startup.
constexpr bool ID_USE_PULLUP = true;
constexpr uint32_t ID_STABLE_MS = 50;
constexpr uint32_t ID_TIMEOUT_MS = 1000;

// No relay has been confirmed. A real relay can use an otherwise unused GPIO.
// Reserve IR and ID pins. Power always starts OFF when a relay is configured.
constexpr int POWER_RELAY_PIN = -1;
constexpr bool RELAY_ACTIVE_HIGH = true;

constexpr bool USE_CUSTOM_COORDINATES = false;
constexpr int8_t COORD_Q = 0;
constexpr int8_t COORD_R = 0;

// Optional gateway STATION MAC restriction; all zero = learn a gateway.
// This is an unencrypted trusted-bench protocol. A MAC filter is not authentication.
constexpr uint8_t GATEWAY_MAC[6] = {0, 0, 0, 0, 0, 0};
constexpr uint32_t TELEMETRY_PERIOD_MS = 1000;
constexpr uint32_t TELEMETRY_JITTER_MS = 200;
constexpr uint32_t CHANGE_MIN_INTERVAL_MS = 80;
constexpr uint32_t RECEIPT_TIMEOUT_MS = 300;
constexpr uint8_t MAX_TELEMETRY_RETRIES = 3;
}
