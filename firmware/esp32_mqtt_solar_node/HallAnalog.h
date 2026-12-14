#pragma once
#include <Arduino.h>
#include <esp_adc/adc_oneshot.h>
#include <esp_adc/adc_cali.h>
#include <esp_adc/adc_cali_scheme.h>

// Reads the reliable ADC1 pins exposed by the XIAO ESP32-C3. No conversion is
// attempted on ADC2/GPIO5 or on digital-only GPIOs. Calibrated millivolts come
// from the SAME raw sample, rather than multiplying by an assumed 3.3 V range.
namespace HallAnalog {
enum Status : uint8_t { Ok, VoltageUnavailable, NoAdc, Adc2Unsupported, ReadError };
inline const char *statusName(Status status) {
  switch (status) {
    case Ok: return "ok";
    case VoltageUnavailable: return "voltage_unavailable";
    case NoAdc: return "no_adc";
    case Adc2Unsupported: return "adc2_unsupported";
    default: return "read_error";
  }
}
struct Reading {
  int raw = -1, mv = -1;
  Status status = ReadError;
};
class Reader {
 public:
  void reset() {
    for (unsigned i = 0; i < 3; ++i) {
#if ADC_CALI_SCHEME_CURVE_FITTING_SUPPORTED
      if (calibrations[i]) adc_cali_delete_scheme_curve_fitting(calibrations[i]);
#endif
      calibrations[i] = nullptr; configured[i] = calibrationAttempted[i] = false;
    }
    if (unit) adc_oneshot_del_unit(unit);
    unit = nullptr;
  }
  Reading read(uint8_t gpio) {
    Reading result;
#if defined(CONFIG_IDF_TARGET_ESP32C3)
    if (gpio == 5) { result.status = Adc2Unsupported; return result; }
    if (gpio < 2 || gpio > 4) { result.status = NoAdc; return result; }
    const unsigned index = gpio - 2;
    const adc_channel_t channel = static_cast<adc_channel_t>(gpio);
    if (!unit) {
      adc_oneshot_unit_init_cfg_t config = {};
      config.unit_id = ADC_UNIT_1;
      if (adc_oneshot_new_unit(&config, &unit) != ESP_OK) { unit = nullptr; return result; }
    }
    if (!configured[index]) {
      adc_oneshot_chan_cfg_t config = {};
      config.atten = ADC_ATTEN_DB_12; config.bitwidth = ADC_BITWIDTH_12;
      if (adc_oneshot_config_channel(unit, channel, &config) != ESP_OK) return result;
      configured[index] = true;
    }
    int raw = -1;
    if (adc_oneshot_read(unit, channel, &raw) != ESP_OK || raw < 0 || raw > 4095) return result;
    result.raw = raw; result.status = VoltageUnavailable;
#if ADC_CALI_SCHEME_CURVE_FITTING_SUPPORTED
    if (!calibrationAttempted[index]) {
      adc_cali_curve_fitting_config_t config = {};
      config.unit_id = ADC_UNIT_1; config.chan = channel;
      config.atten = ADC_ATTEN_DB_12; config.bitwidth = ADC_BITWIDTH_12;
      const esp_err_t error = adc_cali_create_scheme_curve_fitting(&config, &calibrations[index]);
      calibrationAttempted[index] = error == ESP_OK || error == ESP_ERR_NOT_SUPPORTED;
      if (error != ESP_OK) calibrations[index] = nullptr;
    }
    int mv = -1;
    if (calibrations[index] && adc_cali_raw_to_voltage(calibrations[index], raw, &mv) == ESP_OK && mv >= 0 && mv <= 3300) {
      result.mv = mv; result.status = Ok;
    }
#endif
#else
    (void)gpio;
    result.status = NoAdc; // Never apply the C3 pin map to a different target.
#endif
    return result;
  }
 private:
  adc_oneshot_unit_handle_t unit = nullptr;
  adc_cali_handle_t calibrations[3] = {};
  bool configured[3] = {}, calibrationAttempted[3] = {};
};
}
