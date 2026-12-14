# HAL49ESO analog-reading verification

## Console repair and automatic pairing: 2026-11-08

Repaired the malformed JavaScript left by prior replacements and restored the
telemetry-to-pairing-engine update path. The HTML now versions the repaired
scripts to avoid reusing cached broken files. The new ADC correlation path
creates inferred links directly from two sustained raw changes on distinct
modules, including when the firmware presence baseline is unset.

Browser checks passed for ADC auto pairing, saved topology, detach, clipped
readings, ambiguous changes, stale/disconnected data, mobile layout and zero
JavaScript exceptions. Existing analog-display, hardware-protocol,
digital-guided-pairing and hardware-identity-topology workflows also passed.
The layout/localization audit passed 24 responsive views, 12 role upgrades,
24 accessibility scans and 180 localization checks.

The node's MQTT sequence/expiry validation was also restored and tested with
malformed command fixtures: 417 native checks passed. No board was flashed.
All sensor packets used in browser checks are controlled test fixtures.

The original analog implementation checks and build measurements below are
retained from 2026-11-07.

Date: 2026-11-07. The implementation targets six HAL49ESO analog outputs on
XIAO ESP32-C3 D0–D5 at a confirmed 3.3 V supply. Only D0–D2 are sampled;
unsupported inputs remain explicitly unavailable. No board was flashed or
physical voltage measured during these checks.

## Native and browser checks

| Check | Result |
| --- | --- |
| Actual MQTT node with mocked ADC/GPIO/networking | 361 checks passed across six configurations |
| Actual UNO MQTT gateway with real ArduinoJson | 235 checks passed across eight configurations |
| Pairing engine, including unknown/partial Hall validity | 226 checks passed |
| Existing edge protocol and UART driver | 99 checks passed |
| Analog browser workflow | Passed, including 34 malformed-payload cases |
| Existing hardware-protocol, guided-pairing and automatic-topology browser workflows | Passed |
| Locale/layout audit | Passed: 24 responsive views, 12 role upgrades, 24 accessibility scans and 180 localization checks |
| JavaScript syntax and patch whitespace | Passed |

Node configurations cover digital switches, digital switches with edge
interfaces, conflicting pins, analog mode without baselines, analog mode with
baselines and edge interfaces, and invalid baseline settings. Tests exercise
the same raw sample's calibrated voltage, unsupported ADC channels, no analog
pull-ups or digital reads, initial/recovery debounce, hysteresis, both magnetic
polarities, conversion failures, saturation, calibration recovery, sampling
rollover and bounded periodic reporting.

Gateway tests preserve real zero/full-scale samples, enforce the four-field
schema and unknown-presence mask, reject malformed packets before updating live
node state, and verify that full analog plus neighbor data fits the existing
2048-byte transport bound. They also cover legacy digital packets.

Browser tests exercise actual console parsing/rendering with controlled packets:
raw counts, mV/volts, baselines, null/error states, saturation, live updates,
offline/stale/demo readings, reconnect freshness, missing data, pairing
invalidation, translated labels, firmware downloads and mobile layout. The
device dialog opens at the top so its analog table is immediately accessible.

The screenshot `.artifacts/hall-analog/live-analog-readings.png` is an
illustration generated from test packets, not readings from physical sensors.

## Firmware builds

All three builds passed with the installed Espressif ESP32 3.3.12 and Arduino
UNO R4 Boards 1.6.0. The XIAO target was
`esp32:esp32:XIAO_ESP32C3:CDCOnBoot=default`; the UNO target was
`arduino:renesas_uno:unor4wifi`.

| Build | Flash bytes | Global RAM bytes |
| --- | ---: | ---: |
| XIAO, default analog mode | 1,006,909 | 38,940 |
| XIAO, digital-switch compatibility mode | 999,137 | 38,772 |
| UNO R4 MQTT gateway | 90,488 | 9,392 |

Build copies under the ignored `.artifacts/analog-build` directory exclude both
private secret headers and select public example settings using
`SOLAR_USE_EXAMPLE_SETTINGS=1`. No upload command was used.

## Reproduce

```sh
python3 scripts/firmware-tests/run-mqtt-node-tests.py --arduinojson /path/to/ArduinoJson/src
python3 scripts/firmware-tests/run-mqtt-gateway-tests.py --arduinojson /path/to/ArduinoJson/src
node scripts/hall-neighbor-pairing-smoke.mjs
npm run test:analog
npm run test:hardware
npm run test:pairing
npm run test:neighbors
npm run test:locale
```

Use [HALL-ANALOG.md](HALL-ANALOG.md) to upload the sketches, check the live
values and measure each supported input's zero-field baseline. Actual ADC
accuracy, sensor offsets and magnet detection thresholds still require bench
validation on the modules.
