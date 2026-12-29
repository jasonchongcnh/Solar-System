#pragma once
#include <Arduino.h>

#ifndef SOLAR_EDGE_IDENTITY_ENABLED
#define SOLAR_EDGE_IDENTITY_ENABLED 0
#endif
#ifndef SOLAR_EDGE_SDA_PIN
#define SOLAR_EDGE_SDA_PIN D9
#endif
#ifndef SOLAR_EDGE_SCL_PIN
#define SOLAR_EDGE_SCL_PIN D10
#endif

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
// Automatic identity requires three SC16IS752 dual UARTs and separate 3.3 V
// TX/RX/GND contacts on EACH edge. Match chip A/B ports to IR Y0/Y1, Y2/Y3,
// Y4/Y5. Cross TX to the mating edge's RX. Keep disabled until hardware exists.
constexpr bool EDGE_IDENTITY_ENABLED = SOLAR_EDGE_IDENTITY_ENABLED != 0;
constexpr uint8_t EDGE_SDA_PIN = SOLAR_EDGE_SDA_PIN, EDGE_SCL_PIN = SOLAR_EDGE_SCL_PIN;
// A1/A0 straps: VDD/VDD, VDD/GND, GND/VDD (seven-bit addresses).
constexpr uint8_t EDGE_UART_ADDRESSES[3] = {0x48, 0x49, 0x4c};
constexpr uint32_t EDGE_UART_XTAL_HZ = 14745600; // MUST match the installed crystal.
constexpr uint32_t EDGE_UART_BAUD = 9600;
constexpr uint32_t EDGE_TX_PERIOD_MS = 750;
constexpr uint32_t EDGE_PEER_TIMEOUT_MS = 3000;
constexpr uint32_t EDGE_MAX_SERVICE_GAP_MS = 250;
constexpr uint32_t EDGE_RETRY_MS = 3000;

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

// MQTT topics and gateway identity are configured in MqttSettings.h.
constexpr uint32_t TELEMETRY_PERIOD_MS = 1000;
constexpr uint32_t CHANGE_MIN_INTERVAL_MS = 80;
}
