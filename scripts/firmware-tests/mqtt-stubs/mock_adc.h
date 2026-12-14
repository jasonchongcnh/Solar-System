#pragma once
#include "Arduino.h"
using esp_err_t = int;
constexpr esp_err_t ESP_OK = 0, ESP_FAIL = -1, ESP_ERR_NOT_SUPPORTED = 0x106;
enum adc_unit_t { ADC_UNIT_1 = 0, ADC_UNIT_2 = 1 };
using adc_channel_t = int;
enum adc_atten_t { ADC_ATTEN_DB_12 = 3 };
enum adc_bitwidth_t { ADC_BITWIDTH_12 = 12 };
struct adc_oneshot_unit_init_cfg_t { adc_unit_t unit_id; int clk_src = 0, ulp_mode = 0; };
struct adc_oneshot_chan_cfg_t { adc_atten_t atten; adc_bitwidth_t bitwidth; };
struct adc_cali_curve_fitting_config_t { adc_unit_t unit_id; adc_channel_t chan; adc_atten_t atten; adc_bitwidth_t bitwidth; };
struct MockAdcUnit {};
struct MockAdcCalibration { int channel = 0; };
using adc_oneshot_unit_handle_t = MockAdcUnit *;
using adc_cali_handle_t = MockAdcCalibration *;
#define ADC_CALI_SCHEME_CURVE_FITTING_SUPPORTED 1
namespace MockADC {
static MockAdcUnit unit;
static MockAdcCalibration calibrations[8];
static unsigned unitStarts = 0, unitDeletes = 0, channelConfigs[8] = {}, readCalls[8] = {}, caliCalls[8] = {}, conversions[8] = {};
static int raw[8] = {}, mv[8] = {}, convertedRaw[8] = {}, atten[8] = {}, bitwidth[8] = {};
static esp_err_t unitResult = ESP_OK, configResult[8] = {}, readResult[8] = {}, caliResult[8] = {}, conversionResult[8] = {};
inline void reset() {
  unitStarts = unitDeletes = 0; unitResult = ESP_OK;
  for (unsigned i = 0; i < 8; ++i) {
    calibrations[i].channel = int(i);
    channelConfigs[i] = readCalls[i] = caliCalls[i] = conversions[i] = 0;
    raw[i] = 2000; mv[i] = 1500; convertedRaw[i] = -1; atten[i] = bitwidth[i] = 0;
    configResult[i] = readResult[i] = caliResult[i] = conversionResult[i] = ESP_OK;
  }
}
}
inline esp_err_t adc_oneshot_new_unit(const adc_oneshot_unit_init_cfg_t *config, adc_oneshot_unit_handle_t *out) {
  ++MockADC::unitStarts;
  if (config->unit_id != ADC_UNIT_1 || MockADC::unitResult != ESP_OK) return ESP_FAIL;
  *out = &MockADC::unit; return ESP_OK;
}
inline esp_err_t adc_oneshot_del_unit(adc_oneshot_unit_handle_t) { ++MockADC::unitDeletes; return ESP_OK; }
inline esp_err_t adc_oneshot_config_channel(adc_oneshot_unit_handle_t, adc_channel_t channel, const adc_oneshot_chan_cfg_t *config) {
  if (channel < 0 || channel >= 8) return ESP_FAIL;
  ++MockADC::channelConfigs[channel]; MockADC::atten[channel] = config->atten; MockADC::bitwidth[channel] = config->bitwidth;
  return MockADC::configResult[channel];
}
inline esp_err_t adc_oneshot_read(adc_oneshot_unit_handle_t, adc_channel_t channel, int *out) {
  if (channel < 0 || channel >= 8) return ESP_FAIL;
  ++MockADC::readCalls[channel]; *out = MockADC::raw[channel]; return MockADC::readResult[channel];
}
inline esp_err_t adc_cali_create_scheme_curve_fitting(const adc_cali_curve_fitting_config_t *config, adc_cali_handle_t *out) {
  const int channel = config->chan;
  if (config->unit_id != ADC_UNIT_1 || channel < 0 || channel >= 8) return ESP_FAIL;
  ++MockADC::caliCalls[channel];
  if (MockADC::caliResult[channel] != ESP_OK) return MockADC::caliResult[channel];
  *out = &MockADC::calibrations[channel]; return ESP_OK;
}
inline esp_err_t adc_cali_delete_scheme_curve_fitting(adc_cali_handle_t) { return ESP_OK; }
inline esp_err_t adc_cali_raw_to_voltage(adc_cali_handle_t handle, int raw, int *out) {
  const int channel = handle->channel;
  ++MockADC::conversions[channel]; MockADC::convertedRaw[channel] = raw; *out = MockADC::mv[channel];
  return MockADC::conversionResult[channel];
}
