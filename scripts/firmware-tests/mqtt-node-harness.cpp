#include <iostream>
#include <stdexcept>
#include SOLAR_NODE_SKETCH

static unsigned checks = 0;
void check(bool passed, const char *description) {
  ++checks;
  if (!passed) throw std::runtime_error(description);
}
void reset() {
  hallAnalogReader.reset(); MockADC::reset();
  Mock::now = 100; Mock::wifiStatus = WL_DISCONNECTED;
  Mock::stationStarts = Mock::apStarts = Mock::mqttAttempts = Mock::mqttStops = 0;
  Mock::mqttConnectResult = true; Mock::disconnects = 0;
  Mock::persistent = Mock::autoReconnect = true; Mock::stationMode = 0;
  Mock::beginAPCalls = Mock::modemBegins = Mock::modeWrites = 0;
  Mock::apStations = Mock::apHidden = Mock::apChannel = 0;
  Mock::modemDebugDisabled = false;
  Mock::modeWriteResult = Mock::softApWriteResult = true;
  Mock::softApResponse = "1"; Mock::modemCommands.clear();
  Mock::lastStationSsid.clear(); Mock::lastStationPassword.clear(); Mock::lastBroker.clear();
  Mock::published.clear();
  for (unsigned i = 0; i < 40; ++i) {
    Mock::gpioLevels[i] = HIGH;
    Mock::gpioModes[i] = Mock::gpioReads[i] = Mock::gpioWrites[i] = 0;
    Mock::gpioLastMode[i] = INPUT;
  }
  mqtt = MqttClient(network); WiFi = MockWiFi{};
  Serial.output.clear(); Serial.input.clear();
  nodeId = NodeConfig::MANUAL_NODE_ID; configBits = 255; hallMask = 0;
  hallValidMask = NodeConfig::HALL_ANALOG_MODE ? 0 : 63;
  hallAnalogSampled = false; lastHallAnalogSample = 0;
  for (unsigned side = 0; side < 6; ++side) {
    hallRawActive[side] = hallPresenceReady[side] = false;
    hallAnalog[side] = HallAnalog::Reading{};
  }
  bootId = sequence = lastPublish = lastRetry = lastGateway = lastCommand = 0;
  enabled = NodeConfig::POWER_RELAY_PIN < 0;
  ready = attempted = lastResult = lastEnabled = false; dirty = true;
  memset(lastCommandName, 0, sizeof(lastCommandName));
  for (HallInput &input : halls) input = HallInput{false, false, 0};
  MockWire::reset();
  for (EdgeIdentity::Port &port : edgePorts) port = EdgeIdentity::Port{};
  memset(edgeLocalMac, 0, sizeof(edgeLocalMac)); edgeContactMask = 0;
  edgeHardwareReady = edgeWireReady = edgeAttempted = edgeServiced = false;
  lastEdgeService = lastEdgeRetry = 0;
  if (NodeConfig::EDGE_IDENTITY_ENABLED)
    for (uint8_t address : NodeConfig::EDGE_UART_ADDRESSES) MockWire::chips[address].present = true;
}
JsonDocument lastTelemetry() {
  for (auto it = Mock::published.rbegin(); it != Mock::published.rend(); ++it) {
    if (it->topic == telemetryTopic) {
      JsonDocument doc;
      check(!deserializeJson(doc, it->payload), "node emits valid telemetry JSON");
      return doc;
    }
  }
  throw std::runtime_error("node did not publish telemetry");
}
size_t telemetryCount() {
  size_t count = 0;
  for (const auto &publication : Mock::published) if (publication.topic == telemetryTopic) ++count;
  return count;
}
void startupTests() {
  reset(); setup();
  check(ready && Mock::disconnects == 1, "node clears any old station association before joining AP");
  check(!Mock::persistent && !Mock::autoReconnect && Mock::stationMode == WIFI_STA,
        "node disables stored-network reconnect and explicitly uses station mode");
  loop();
  check(Mock::stationStarts == 1 && Mock::lastStationSsid == APConfig::SSID && Mock::lastStationPassword == APConfig::PASSWORD,
        "XIAO joins configured UNO AP with its password");
  check(Mock::lastStationSsid != SOLAR_WIFI_SSID && Mock::lastStationPassword != SOLAR_WIFI_PASSWORD,
        "legacy router credentials are ignored");
  check(mqtt.connected() && Mock::lastBroker == "192.168.4.250" && Mock::lastBroker != SOLAR_MQTT_HOST,
        "node uses broker on UNO AP subnet instead of legacy MQTT host");
  check(Mock::apStarts == 0, "XIAO does not create a second AP");
  for (uint8_t pin : NodeConfig::HARDWARE_ID_PINS)
    check(Mock::gpioModes[pin] == 0 && Mock::gpioReads[pin] == 0 && Mock::gpioWrites[pin] == 0,
          "manual node ID mode leaves D6-D8 untouched");
  for (uint8_t pin : NodeConfig::HALL_PINS) check(Mock::gpioModes[pin] == 1, "each of six Hall inputs is configured");
  for (uint8_t pin : NodeConfig::HALL_PINS)
    check(Mock::gpioLastMode[pin] == (NodeConfig::HALL_ANALOG_MODE ? INPUT : INPUT_PULLUP),
          "analog outputs use plain INPUT; only digital switches use pull-ups");
  check(MockADC::unitStarts == (NodeConfig::HALL_ANALOG_MODE ? 1U : 0U), "ADC starts only in analog mode");
  check(MockWire::beginCalls == (NodeConfig::EDGE_IDENTITY_ENABLED ? 1U : 0U), "edge I2C starts only when explicitly enabled");
}
void retryTests() {
  reset(); Mock::mqttConnectResult = false; setup(); loop();
  check(Mock::stationStarts == 1 && Mock::mqttAttempts == 1 && !mqtt.connected(), "node joins AP even if broker is unavailable");
  Mock::now += MC::RETRY_MS - 1; loop();
  check(Mock::mqttAttempts == 1, "node MQTT reconnect obeys backoff");
  Mock::now += 1; loop();
  check(Mock::mqttAttempts == 2 && Mock::stationStarts == 1, "broker retries do not rejoin healthy AP");
  Mock::mqttConnectResult = true; Mock::now += MC::RETRY_MS; loop();
  check(mqtt.connected() && Mock::stationStarts == 1, "node recovers when AP-local broker starts");
  mqtt.live = false; Mock::wifiStatus = WL_DISCONNECTED; Mock::now += MC::RETRY_MS; loop();
  check(Mock::stationStarts == 2 && Mock::lastStationSsid == APConfig::SSID, "lost AP connection rejoins the UNO AP");
}
void hallTelemetryTests() {
  reset(); setup(); loop();
  JsonDocument first = lastTelemetry();
  check(first["neighbor_detection"] == (NodeConfig::EDGE_IDENTITY_ENABLED ? "ready" : "disabled") &&
        first["edge_neighbors"].size() == 6 && first["edge_neighbors"][0].isNull(), "unpaired edges never invent module IDs");
  check(first["hall_mask"] == 0 && first["config_bits"].isNull(), "initial six inputs are clear and ID source is manual");
  check(first["power_control_available"] == false && first["enabled"] == true, "Hall-only node does not claim relay control");
  check(first["voltage"].isUnbound() && first["current"].isUnbound() && first["power"].isUnbound() && first["temp"].isUnbound(),
        "node does not invent unavailable electrical or temperature measurements");
  if (NodeConfig::HALL_ANALOG_MODE) return;
  check(first["hall_mode"] == "digital" && first["hall_valid_mask"] == 63 &&
        first["hall_analog"].isNull() && first["hall_baseline_mv"].isNull(), "digital firmware preserves all six binary readings");
  const size_t initialCount = telemetryCount();
  const uint32_t firstSeq = first["seq"];
  for (unsigned i = 0; i < 6; ++i) {
    Mock::gpioLevels[NodeConfig::HALL_PINS[i]] = LOW;
    readHalls();
    check((hallMask & (1U << i)) == 0, "Hall change must survive debounce");
    Mock::now += NodeConfig::HALL_DEBOUNCE_MS; readHalls();
    check((hallMask & (1U << i)) != 0, "each Hall direction maps to the corresponding mask bit");
  }
  Mock::now += NodeConfig::CHANGE_MIN_INTERVAL_MS; loop();
  JsonDocument active = lastTelemetry();
  check(active["hall_mask"] == 63 && active["seq"].as<uint32_t>() > firstSeq, "changed six-Hall state publishes a newer sequence");
  check(active["mac"] == "02:00:00:00:00:01" && active["rssi"] == -61, "telemetry includes actual mocked AP link metadata");
  check(telemetryCount() == initialCount + 1, "debounced changes are coalesced into one publication");
  const size_t afterChange = telemetryCount();
  Mock::now += NodeConfig::TELEMETRY_PERIOD_MS; loop();
  check(telemetryCount() == afterChange + 1, "periodic telemetry continues without Hall changes");
}
std::string makeCommand(uint32_t seq, uint32_t expiry, uint32_t boot = 99) {
  JsonDocument doc;
  doc["id"] = nodeId; doc["node_boot_id"] = boot; doc["gateway_boot_id"] = 17;
  doc["sequence"] = seq; doc["expires_uptime_ms"] = expiry; doc["cmd"] = "request_telemetry";
  std::string json; serializeJson(doc, json); return json;
}
void incoming(const std::string &json, bool retained = false) {
  mqtt.topic = commandTopic; mqtt.incoming = json; mqtt.position = 0; mqtt.retained = retained;
  onMqtt(int(json.size()));
}
void commandTests() {
  reset(); setup(); loop(); dirty = false;
  const size_t count = Mock::published.size();
  incoming(makeCommand(1, Mock::now + 5000), true);
  check(Mock::published.size() == count && !dirty, "retained commands cannot execute on AP node");
  incoming(makeCommand(1, Mock::now - 1));
  check(Mock::published.size() == count && !dirty, "expired commands cannot execute");
  incoming(makeCommand(1, Mock::now + 5000, bootId + 1));
  check(Mock::published.size() == count && !dirty, "commands for an older node boot are ignored");
  for (const char *field : {"sequence", "expires_uptime_ms"}) {
    for (const char *invalid : {"null", "true", "-1", "1.5", "4294967296", "\"2000\""}) {
      JsonDocument command, value;
      deserializeJson(command, makeCommand(1, Mock::now + 5000));
      deserializeJson(value, invalid);
      command[field].set(value.as<JsonVariantConst>());
      std::string json; serializeJson(command, json); incoming(json);
      check(Mock::published.size() == count && !dirty, "malformed command sequence/expiry cannot execute or ACK");
    }
    JsonDocument command; deserializeJson(command, makeCommand(1, Mock::now + 5000));
    command.remove(field);
    std::string json; serializeJson(command, json); incoming(json);
    check(Mock::published.size() == count && !dirty, "missing command sequence/expiry cannot execute or ACK");
  }
  incoming(makeCommand(2, Mock::now + 5000));
  check(dirty && Mock::published.back().topic == ackTopic, "valid live command requests telemetry and sends application ACK");
  dirty = false; const size_t applied = Mock::published.size();
  incoming(makeCommand(1, Mock::now + 5000));
  check(!dirty && Mock::published.size() == applied, "stale command sequence cannot execute");
  incoming(makeCommand(2, Mock::now + 5000));
  check(!dirty && Mock::published.size() == applied + 1, "duplicate command resends ACK without reapplying request");
}
EdgeIdentity::Frame edgeFrame(unsigned id = 2, unsigned side = 3, uint32_t seq = 1) {
  EdgeIdentity::Frame frame; frame.id = uint8_t(id); frame.side = uint8_t(side);
  frame.boot = 700 + id; frame.challenge = 900 + id; frame.sequence = seq;
  const uint8_t mac[6] = {2, 0, 0, 0, 0, uint8_t(id)}; memcpy(frame.mac, mac, 6);
  return frame;
}
void injectEdge(unsigned side, const EdgeIdentity::Frame &frame, bool corrupt = false) {
  uint8_t bytes[EdgeIdentity::FRAME_SIZE]; EdgeIdentity::encode(frame, bytes);
  if (corrupt) bytes[20] ^= 1;
  auto &rx = MockWire::chips[NodeConfig::EDGE_UART_ADDRESSES[side / 2]].rx[side % 2];
  rx.insert(rx.end(), bytes, bytes + sizeof(bytes));
}
void attachAllEdges() {
  for (uint8_t pin : NodeConfig::HALL_PINS) Mock::gpioLevels[pin] = LOW;
  readHalls(); Mock::now += NodeConfig::HALL_DEBOUNCE_MS; readHalls(); serviceEdgeIdentities();
}
void handshake(unsigned side, unsigned id) {
  EdgeIdentity::Frame frame = edgeFrame(id, (side + 3) % 6);
  injectEdge(side, frame); ++Mock::now; serviceEdgeIdentities();
  check(edgePorts[side].candidate && !edgePorts[side].confirmed, "a one-way hello is not a neighbor claim");
  frame.sequence = 2; frame.echo = edgePorts[side].challenge;
  injectEdge(side, frame); ++Mock::now; serviceEdgeIdentities();
  check(edgePorts[side].confirmed, "fresh echoed edge challenge confirms the attached peer");
}
void edgeTests() {
  if (!NodeConfig::EDGE_IDENTITY_ENABLED || NodeConfig::HALL_ANALOG_MODE) return;
  reset(); setup(); loop(); attachAllEdges(); handshake(0, 2);
  check(MockWire::sda == D9 && MockWire::scl == D10 && MockWire::clock == 400000 && MockWire::timeout == 10,
        "edge UARTs use explicit free pins and bounded I2C timeout");
  check(telemetry(), "confirmed neighbor telemetry publishes");
  JsonDocument report = lastTelemetry();
  check(report["edge_neighbors"][0]["id"] == 2 && report["edge_neighbors"][0]["side"] == 3 &&
        report["edge_neighbors"][0]["mac"] == "02:00:00:00:00:02", "telemetry preserves edge-local neighbor identity");
  const uint32_t seen = edgePorts[0].lastSeen;
  auto replay = edgeFrame(2, 3, 2); replay.echo = edgePorts[0].challenge;
  injectEdge(0, replay); ++Mock::now; serviceEdgeIdentities();
  check(edgePorts[0].lastSeen == seen, "duplicate frame does not extend a claim");
  replay.sequence = 3; injectEdge(0, replay, true); ++Mock::now; serviceEdgeIdentities();
  check(edgePorts[0].lastSeen == seen, "corrupt UART data does not refresh a claim");
  Mock::gpioLevels[NodeConfig::HALL_PINS[0]] = HIGH; ++Mock::now; serviceEdgeIdentities();
  check(!edgePorts[0].confirmed && (hallMask & 1), "raw Hall detach revokes identity before debounce finishes");
  attachAllEdges(); handshake(0, 2);
  replay.echo = edgePorts[0].challenge; injectEdge(0, replay);
  Mock::now += NodeConfig::EDGE_MAX_SERVICE_GAP_MS; serviceEdgeIdentities();
  check(!edgePorts[0].confirmed && MockWire::chips[0x48].rx[0].empty(), "service stall rotates challenge and flushes queued UART data");
  handshake(0, 2);
  for (unsigned i = 0; i < 31; ++i) { Mock::now += 100; serviceEdgeIdentities(); }
  check(!edgePorts[0].confirmed, "silent peer expires even while service remains healthy");
  handshake(0, 2); MockWire::chips[0x48].present = false; ++Mock::now; serviceEdgeIdentities();
  check(!edgeHardwareReady && !edgePorts[0].confirmed, "chip failure immediately revokes all claims");
  MockWire::chips[0x48].present = true; Mock::now += NodeConfig::EDGE_RETRY_MS; serviceEdgeIdentities();
  check(edgeHardwareReady && !edgePorts[0].confirmed, "recovered UART hardware requires a new handshake");
  for (unsigned side = 0; side < 6; ++side) handshake(side, side + 2);
  check(telemetry(), "all six populated neighbor identities fit the MQTT frame");
  report = lastTelemetry();
  check(measureJson(report) <= MC::MAX_FRAME && report["edge_neighbors"][5]["id"] == 7, "six-edge JSON is complete and bounded");
  // A duplicate configured node ID on a different edge must not appear valid.
  edgePorts[1].peer.id = edgePorts[2].peer.id = edgePorts[0].peer.id; ++Mock::now; serviceEdgeIdentities();
  check(!edgePorts[0].confirmed && !edgePorts[1].confirmed && !edgePorts[2].confirmed,
        "all three duplicate IDs are revoked before any conflict endpoint is cleared");
  reset(); setup(); loop(); attachAllEdges();
  for (unsigned side = 0; side < 3; ++side) handshake(side, side + 2);
  edgePorts[1].peer.id = edgePorts[0].peer.id;
  memcpy(edgePorts[1].peer.mac, edgePorts[2].peer.mac, 6); ++Mock::now; serviceEdgeIdentities();
  check(!edgePorts[0].confirmed && !edgePorts[1].confirmed && !edgePorts[2].confirmed,
        "ID and MAC collision chains revoke every involved edge");
}
void sampleAnalog(unsigned elapsed = NodeConfig::HALL_ANALOG_SAMPLE_MS) {
  Mock::now += elapsed; readHalls();
}
void analogDriverTests() {
  if (!NodeConfig::HALL_ANALOG_MODE) return;
  reset();
  HallAnalog::Reader reader;
  auto reading = reader.read(5);
  check(reading.status == HallAnalog::Adc2Unsupported && reading.raw == -1 && reading.mv == -1,
        "GPIO5 ADC2 is explicitly unsupported");
  reading = reader.read(6);
  check(reading.status == HallAnalog::NoAdc && MockADC::unitStarts == 0, "non-ADC pins never start an ADC conversion");
  MockADC::raw[2] = 1234; MockADC::mv[2] = 1670;
  reading = reader.read(2);
  check(reading.status == HallAnalog::Ok && reading.raw == 1234 && reading.mv == 1670 &&
        MockADC::readCalls[2] == 1 && MockADC::convertedRaw[2] == 1234,
        "millivolts convert the same raw conversion rather than an assumed scale or second sample");
  check(MockADC::atten[2] == ADC_ATTEN_DB_12 && MockADC::bitwidth[2] == ADC_BITWIDTH_12,
        "ADC1 uses explicit twelve-bit high-attenuation configuration");
  reader.read(3);
  check(MockADC::channelConfigs[3] == 1 && MockADC::caliCalls[3] == 1, "each ADC1 channel has its own calibration");
  MockADC::readResult[2] = ESP_FAIL; reading = reader.read(2);
  check(reading.status == HallAnalog::ReadError && reading.raw == -1 && reading.mv == -1,
        "read failure cannot retain an earlier sample");
  MockADC::readResult[2] = ESP_OK; MockADC::conversionResult[2] = ESP_FAIL;
  reading = reader.read(2);
  check(reading.status == HallAnalog::VoltageUnavailable && reading.raw == 1234 && reading.mv == -1,
        "voltage failure retains only the current raw count");
  MockADC::conversionResult[2] = ESP_OK;
  check(reader.read(2).status == HallAnalog::Ok, "voltage conversion can recover without stale values");
  MockADC::raw[2] = 4096; reading = reader.read(2);
  check(reading.status == HallAnalog::ReadError && reading.raw == -1, "out-of-range ADC return is rejected");
  reader.reset(); MockADC::reset(); MockADC::unitResult = ESP_FAIL;
  check(reader.read(2).status == HallAnalog::ReadError, "failed ADC unit allocation is reported");
  MockADC::unitResult = ESP_OK; MockADC::configResult[2] = ESP_FAIL;
  check(reader.read(2).status == HallAnalog::ReadError && MockADC::readCalls[2] == 0,
        "failed ADC channel setup does not create a sample");
  MockADC::configResult[2] = ESP_OK; MockADC::caliResult[2] = ESP_ERR_NOT_SUPPORTED;
  reading = reader.read(2);
  check(reading.status == HallAnalog::VoltageUnavailable && reading.raw == 2000 && reading.mv == -1,
        "missing factory calibration still permits raw counts");
  reader.read(2);
  check(MockADC::caliCalls[2] == 1, "permanently unsupported calibration does not repeatedly allocate");
  reader.reset(); MockADC::reset(); MockADC::caliResult[2] = ESP_FAIL;
  check(reader.read(2).status == HallAnalog::VoltageUnavailable, "transient calibration failure is explicit");
  MockADC::caliResult[2] = ESP_OK;
  check(reader.read(2).status == HallAnalog::Ok && MockADC::caliCalls[2] == 2,
        "transient calibration failure is retried and can recover");
  reader.reset();
}
void analogTests() {
  if (!NodeConfig::HALL_ANALOG_MODE) return;
  reset(); setup(); loop();
  JsonDocument report = lastTelemetry();
  check(report["hall_mode"] == "analog" && report["hall_analog"].size() == 6 && report["hall_baseline_mv"].size() == 6,
        "analog telemetry provides an explicit six-side schema");
  for (unsigned side = 0; side < 3; ++side) {
    check(report["hall_analog"][side]["raw"] == 2000 && report["hall_analog"][side]["mv"] == 1500 &&
          report["hall_analog"][side]["status"] == "ok", "each supported ADC1 pin reports its actual sample");
    check(MockADC::convertedRaw[side + 2] == 2000 && Mock::gpioReads[NodeConfig::HALL_PINS[side]] == 0,
          "analog sensing uses one calibrated ADC sample without digitalRead");
  }
  check(report["hall_analog"][3]["status"] == "adc2_unsupported" &&
        report["hall_analog"][4]["status"] == "no_adc" && report["hall_analog"][5]["status"] == "no_adc" &&
        report["hall_analog"][3]["raw"].isNull() && report["hall_analog"][4]["mv"].isNull(),
        "unsupported channels remain null with the correct reason");
  check(hallValidMask == 0 && hallMask == 0, "startup presence remains unknown until calibration and debounce are established");
  const unsigned before = MockADC::readCalls[2];
  sampleAnalog(NodeConfig::HALL_ANALOG_SAMPLE_MS - 1);
  check(MockADC::readCalls[2] == before, "ADC sampling is rate limited");
  sampleAnalog(1);
  check(MockADC::readCalls[2] == before + 1, "ADC sampling resumes exactly at the configured interval");
  const bool configured = NodeConfig::HALL_ANALOG_BASELINE_MV[0] >= 0;
  check(hallValidMask == (configured ? 7 : 0), "only configured supported inputs acquire presence validity");
  dirty = false; MockADC::raw[2] = 2001; MockADC::mv[2] = 1501; sampleAnalog();
  check(!dirty, "small analog noise does not flood MQTT change publications");
  check(telemetry(), "analog telemetry publishes within its frame limit");
  report = lastTelemetry();
  check(report["hall_analog"][0]["raw"] == 2001 && measureJson(report) <= MC::MAX_FRAME,
        "periodic telemetry carries the latest count and stays bounded");
  if (!configured) {
    MockADC::mv[2] = 1900; sampleAnalog(); sampleAnalog();
    check(hallValidMask == 0 && hallMask == 0 && !hallRawActive[0], "no baseline is inferred from an attached magnet or assumed mid-supply voltage");
    report = lastTelemetry();
    check(report["hall_baseline_mv"][0].isNull(), "unset baseline is explicit null");
  } else {
    const int baseline = NodeConfig::HALL_ANALOG_BASELINE_MV[0];
    MockADC::mv[2] = baseline + int(NodeConfig::HALL_ANALOG_DETECT_DELTA_MV); sampleAnalog();
    check(!(hallMask & 1) && hallRawActive[0], "analog threshold transition must survive debounce");
    sampleAnalog();
    check((hallMask & 1) && (hallValidMask & 1), "stable positive deviation detects a magnet");
    MockADC::mv[2] = baseline + 125; sampleAnalog();
    check(hallMask & 1, "hysteresis band preserves an active detection");
    MockADC::mv[3] = NodeConfig::HALL_ANALOG_BASELINE_MV[1] - int(NodeConfig::HALL_ANALOG_DETECT_DELTA_MV);
    sampleAnalog(); sampleAnalog();
    check(hallMask & 2, "negative deviation detects the opposite magnetic polarity");
    MockADC::mv[2] = baseline + int(NodeConfig::HALL_ANALOG_RELEASE_DELTA_MV); sampleAnalog();
    check((hallMask & 1) && !hallRawActive[0], "raw clear revokes edge identity before debounced clear");
    sampleAnalog(); check(!(hallMask & 1), "release threshold clears the stable detection");
    MockADC::mv[2] = baseline + 200; sampleAnalog(); sampleAnalog(); serviceEdgeIdentities();
    if (NodeConfig::EDGE_IDENTITY_ENABLED) handshake(0, 2);
    MockADC::readResult[2] = ESP_FAIL; sampleAnalog(); serviceEdgeIdentities();
    check(!(hallValidMask & 1) && !(hallMask & 1) && !hallRawActive[0] && !edgePorts[0].confirmed,
          "read errors revoke presence and any neighbor identity immediately");
    check(telemetry(), "failed ADC reading still reports node telemetry");
    report = lastTelemetry();
    check(report["hall_analog"][0]["raw"].isNull() && report["hall_analog"][0]["mv"].isNull() &&
          report["hall_analog"][0]["status"] == "read_error", "failed sample never reuses cached numbers");
    MockADC::readResult[2] = ESP_OK; sampleAnalog();
    check(!(hallValidMask & 1), "recovering sensor requires a new stable interval");
    sampleAnalog(); check((hallValidMask & 1) && (hallMask & 1) && !edgePorts[0].confirmed,
                          "sensor recovery restores presence but not an old neighbor handshake");
  }
  for (int rail : {0, 4095}) {
    MockADC::raw[2] = rail; MockADC::mv[2] = rail ? 2500 : 0; sampleAnalog();
    check(!(hallValidMask & 1) && !(hallMask & 1), "saturated ADC cannot establish presence");
    check(telemetry(), "saturated raw count remains available for diagnostics"); report = lastTelemetry();
    check(report["hall_analog"][0]["raw"] == rail && report["hall_analog"][0]["status"] == "ok",
          "real ADC rails are retained as numbers rather than replaced by missing data");
  }
  reset(); MockADC::caliResult[2] = ESP_ERR_NOT_SUPPORTED; setup(); loop();
  report = lastTelemetry();
  check(report["hall_analog"][0]["raw"] == 2000 && report["hall_analog"][0]["mv"].isNull() &&
        report["hall_analog"][0]["status"] == "voltage_unavailable" && !(hallValidMask & 1),
        "unavailable calibration keeps only raw counts and cannot produce presence");
  // Telemetry refreshes samples after potentially blocking network work.
  MockADC::raw[3] = 2345; MockADC::mv[3] = 1700; Mock::now += 500;
  check(telemetry(), "telemetry refreshes ADC measurements after an elapsed sample period");
  report = lastTelemetry();
  check(report["hall_analog"][1]["raw"] == 2345 && report["hall_analog"][1]["mv"] == 1700,
        "serialization cannot present an overdue cached ADC sample as a new one");
  for (uint8_t pin : NodeConfig::HALL_PINS)
    check(Mock::gpioReads[pin] == 0 && Mock::gpioLastMode[pin] == INPUT, "analog mode never uses digital sampling or pull-ups on any Hall pin");
  reset(); Mock::now = 0xfffffff0U; setup(); const unsigned reads = MockADC::readCalls[2];
  sampleAnalog(49); check(MockADC::readCalls[2] == reads, "ADC sample timing remains bounded across millis rollover");
  sampleAnalog(1); check(MockADC::readCalls[2] == reads + 1, "ADC sampling resumes after timer rollover");
}
int main() {
  try {
#if SOLAR_TEST_EDGE_PIN_CONFLICT
    reset(); check(!validPins(), "I2C pin overlapping a Hall input is rejected"); setup();
    check(!ready && MockWire::beginCalls == 0, "invalid edge pins do not start I2C or MQTT");
#elif SOLAR_TEST_HALL_CONFIG_INVALID
    reset(); check(!validPins(), "invalid analog baseline is rejected"); setup();
    check(!ready && MockADC::unitStarts == 0, "invalid analog settings do not touch ADC or MQTT");
#else
    startupTests(); retryTests(); hallTelemetryTests(); commandTests(); edgeTests();
    analogDriverTests(); analogTests();
#endif
    std::cout << "MQTT AP node behavior passed: " << checks << " checks\n";
  } catch (const std::exception &error) {
    std::cerr << "MQTT AP node behavior failed: " << error.what() << "\n";
    return 1;
  }
}
