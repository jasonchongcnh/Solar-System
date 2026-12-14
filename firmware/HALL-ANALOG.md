# HAL49ESO analog Hall readings

> **ESP32-C3 update** — Follow [IR wiring and calibration](IR.md) for both node sketches. Direct Hall pin assignments and Hall calibration instructions below apply only to older firmware.

The current sensors are **Hallwee HAL49ESO linear analog sensors**, supplied at
3.3 V and connected to XIAO ESP32-C3 pins D0–D5. The MQTT firmware now measures
raw ADC counts and calibrated millivolts on the supported inputs. It does not
interpret the analog outputs as digital switches.

## What the current board can measure

| Sensor pin | XIAO GPIO | Reading support |
| --- | --- | --- |
| D0 / A0 | GPIO2 | ADC1: raw count and millivolts |
| D1 / A1 | GPIO3 | ADC1: raw count and millivolts |
| D2 / A2 | GPIO4 | ADC1: raw count and millivolts |
| D3 / A3 | GPIO5 | ADC2 unsupported; no invented reading |
| D4 | GPIO6 | No ADC on this pin |
| D5 | GPIO7 | No ADC on this pin |

Only three of the existing six sensor connections can provide reliable analog
measurements on this XIAO. Firmware cannot turn D4/D5 into ADC inputs or fix the
C3's ADC2 hardware limitation. Reading all six simultaneously would require a
different input arrangement or additional ADC hardware. The implementation
does not require or assume that upgrade.

See the [Seeed XIAO ESP32-C3 pin guide](https://wiki.seeedstudio.com/XIAO_ESP32C3_Getting_Started/)
and [Espressif ADC limitations](https://docs.espressif.com/projects/esp-idf/en/release-v4.4/esp32c3/api-reference/peripherals/adc.html).

## Check the actual numbers

1. Upload the updated `esp32_mqtt_solar_node` sketch, including `HallAnalog.h`,
   to the XIAO. Select **XIAO ESP32C3** and enable **USB CDC On Boot**. Leave
   `SOLAR_HALL_ANALOG_MODE` at its default `1` for these sensors.
2. Upload the updated `uno_r4_mqtt_gateway` sketch to the UNO R4 WiFi. The gateway
   validates and forwards both analog values and unknown presence states.
3. Start the usual broker and connect the console through UNO USB or the
   MQTT-to-WebSocket bridge, as described in [MQTT.md](MQTT.md).
4. Open **Device Management → HEX-xx**. In the live Hall section, inspect each
   pin's **raw ADC count**, **millivolts/voltage** and reading status. Move a
   magnet near D0, D1 or D2 and watch the numbers change.

Samples are acquired every 50 ms; the existing periodic MQTT report updates the
console approximately once per second. Values are measured at the ESP32 input.
Unsupported pins, failed reads and missing data are shown explicitly instead of
being replaced by zero. Disconnected or stale samples are identified as old
readings rather than new measurements.

The node uses a 12-bit ADC: raw counts range from **0 through 4095**. It converts
the same raw sample to millivolts using the ESP32 factory calibration. If voltage
calibration is unavailable, the raw count remains available and the voltage is
unknown. No magnetic-field value in gauss is calculated from an assumed sensor
sensitivity.

The C3's configured high attenuation has an approximately **0–2500 mV**
measurement range. A 3.3 V-compatible GPIO is not a 0–3.3 V precision voltmeter.
At an ADC rail (raw 0 or 4095), the console warns about saturation and the
firmware does not use that sample to assert magnetic presence. Do not convert
counts using `raw / 4095 * 3.3`; the ADC range and calibration do not justify that
formula. See [Espressif's ADC documentation](https://docs.espressif.com/projects/arduino-esp32/en/latest/api/adc.html).

## Voltage and magnet detection are separate

The HAL49E manufacturer describes an output near half the supply voltage at
zero field. At a 3.3 V supply, that suggests roughly **1.65 V**, with the actual
offset varying by device and conditions. A magnet's polarity changes the output
in opposite directions. The previous HIGH/LOW interpretation cannot reliably
classify this analog output. [Manufacturer datasheet](https://www.unikeyic.com/media/datasheet/0f/c0/faf7/0fc0faf729c6ccb353180e462a1a1cd2.pdf)

Raw readings are available immediately on supported pins. Magnet presence starts
as **unknown**, because the firmware does not guess the zero-field offset or
capture a baseline while a magnet may already be attached.

To enable presence detection on a supported side:

1. Remove nearby magnets and read that sensor's stable millivolt value.
2. Enter the measured value for that side in
   `NodeConfig::HALL_ANALOG_BASELINE_MV`. Keep `-1` on unconfigured or unsupported
   sides. For example, a baseline belongs to D0 only if it was measured at D0.
3. Adjust the detection/release deltas for the observed magnetic signal and
   noise, then rebuild and upload. The defaults are 150 mV for detection and
   100 mV for release, with the existing 25 ms debounce.

Both magnetic polarities are considered through the absolute difference from
the baseline. These thresholds are configuration choices, not a calibrated
magnetic field or a guaranteed mechanical attachment distance.

The management console also supports **automatic raw ADC neighbor pairing**.
Keep the target edges separated while the first live readings arrive, then
attach one pair. Exactly two edges on distinct modules must change by at least
120 ADC counts within a 1.5-second receipt window and remain changed in a second
telemetry report. The console saves and displays the inferred neighbor link
automatically, even when firmware presence is UNKNOWN and its millivolt baseline
is unset. No edge UART hardware is needed. See [GUIDED-NEIGHBORS.md](GUIDED-NEIGHBORS.md).

Failed, unsupported and saturated ADC readings cannot create a link. The
firmware's baseline-based presence detection and the digital-switch guided
pairing workflow still require known presence readings.

## Telemetry fields

The four additional fields are `hall_mode`, `hall_valid_mask`, `hall_analog` and
`hall_baseline_mv`. Analog readings have six entries in D0–D5 order. Each entry
contains `raw`, `mv` and `status`:

| Status | Raw ADC | Millivolts |
| --- | --- | --- |
| `ok` | Measured count | Calibrated reading |
| `voltage_unavailable` | Measured count | `null` |
| `adc2_unsupported` | `null` | `null` |
| `no_adc` | `null` | `null` |
| `read_error` | `null` | `null` |

`hall_valid_mask` identifies which sides have a usable **presence** result; it
does not indicate whether a raw voltage can be displayed. The `halls` array from
the gateway contains `null` for unknown sides. Digital-mode packets retain six
valid binary readings and no analog values; legacy packets remain compatible.

This update changes software only. No board was flashed or physical reading
verified during implementation. Actual sensor offsets, magnet thresholds and
ADC accuracy must be checked on the connected modules.

Completed builds and software checks are recorded in
[HALL-ANALOG-VALIDATION.md](HALL-ANALOG-VALIDATION.md).
