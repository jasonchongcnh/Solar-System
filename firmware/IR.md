# Solar V2 infrared neighbor detection

**Do not power the board as drawn.** D7 appears tied to the 9 V rail, and D6 and D8 to the inputs before the diodes. Verify the actual nets and isolate or properly level-shift them before connecting power, including USB. Disabling hardware ID reads cannot protect a GPIO from excessive voltage. See the [ESP32-C3 datasheet](https://documentation.espressif.com/esp32-c3_datasheet_en.pdf).

Both XIAO ESP32-C3 sketches use USB CDC On Boot and a unique MANUAL_NODE_ID per node. Leave hardware ID straps disabled.

| 74HC4051D | Solar V2 |
|---|---|
| Z | D1 / GPIO3, digital input |
| S0, S1, S2 | D2, D3, D4 / GPIO4, GPIO5, GPIO6 |
| Y0–Y5 | Q1–Q6 TEFT4300 collectors, bits 0–5 |
| VCC | 3.3 V |
| E, VEE, GND | Ground |
| Y6, Y7 | Unused |

Each TSAL4400 is continuously powered through 220 Ω. Each TEFT4300 has a 10 kΩ pull-up to 3.3 V. Darkness can saturate the [C3 ADC](https://docs.espressif.com/projects/esp-idf/en/v4.4.7/esp32c3/api-reference/peripherals/adc.html), so both sketches use active-low digital input on D1. Scans wait 100 µs per channel and run every 50 ms. A change must persist across scans. The node transmits `ir_mask` with Y0 in bit 0 through Y5 in bit 5. The gateway also emits `ir_channels` in Y0–Y5 order. For example, mask 5 indicates Y0 and Y2.

## Web console

Use the ESP32-C3 MQTT sketch and UNO R4 MQTT gateway. The ESP32-C3 publishes IR readings over Wi-Fi to the broker. The UNO subscribes to the node telemetry and forwards it to the console through its USB port or the MQTT-to-WebSocket bridge. The node USB port is for programming and diagnostic messages only.

Update both ends of your radio link together. Reload the web console and connect the gateway via USB or WebSocket. MQTT requires a running broker even with a USB gateway. Find **IR monitor** under **Base Station**. A green 1 means a receiver detects light. Zero means clear. Missing, malformed, disconnected or expired readings show a dash. The display expires after three seconds without a fresh node report. See [guided pairing](GUIDED-NEIGHBORS.md) for identifying neighbors.

After electrical review, check each edge with and without a facing emitter. Confirm reliable logic levels, bit order and adjacent-channel isolation under sun, shade and reflections. Intermediate voltages can give ambiguous digital readings. Continuous IR cannot identify the transmitting node or confirm attachment. Use guided pairing for identity. The optional UART identity hardware is absent from this drawing.

### Checking the remote MQTT server

The base station reports AP and MQTT status. A check mark means connected, a cross means disconnected and a question mark means unknown or stale. Verify both indicators and a fresh node report.

Check the address of the adapter connected to HexagonSolar-UNO-R4 on the broker computer. Both the UNO and XIAO expect 192.168.4.250 on port 1883 by default. Use ipconfig on Windows or ifconfig on macOS. If this address differs, verify the network settings before changing either sketch. The console connects to the WebSocket bridge on port 8081. The default bridge accepts connections only from its own computer. Run the console and bridge there, or run the bridge on a second computer with MQTT_URL set to the remote broker URL on the same network.
