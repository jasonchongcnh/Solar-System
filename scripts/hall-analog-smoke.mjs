import assert from 'node:assert/strict';
import { mkdir, readFile } from 'node:fs/promises';
import http from 'node:http';
import path from 'node:path';
import { chromium } from 'playwright';

const root = process.cwd();
const server = http.createServer(async (request, response) => {
  const relative = decodeURIComponent(new URL(request.url, 'http://localhost').pathname).replace(/^\/+/, '');
  const file = path.resolve(root, relative || 'management-console.html');
  if (!file.startsWith(root + path.sep)) { response.writeHead(403).end(); return; }
  try {
    const body = await readFile(file);
    response.setHeader('Content-Type', ({ '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' })[path.extname(file)] || 'text/plain');
    response.end(body);
  } catch { response.writeHead(404).end(); }
});
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
let browser;
try {
  try { browser = await chromium.launch({ headless: true }); }
  catch { browser = await chromium.launch({ channel: 'chrome', headless: true }); }
  const page = await browser.newPage({ viewport: { width: 1440, height: 1100 } });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.route('https://fonts.googleapis.com/**', route => route.abort());
  await page.route('https://fonts.gstatic.com/**', route => route.abort());
  await page.goto(`http://127.0.0.1:${server.address().port}/management-console.html?lang=en`);
  const checks = await page.evaluate(async () => {
    completeUserSwitch(getStoredUsers().admin); hideLoginOverlay(); consoleI18n.setLanguage('en');
    window.analogSmokeTime = Date.now();
    Date.now = () => window.analogSmokeTime;
    class FixtureSocket {
      static OPEN = 1;
      constructor(url) { this.url = url; this.readyState = 0; }
      open() { this.readyState = 1; this.onopen?.(); }
      send() {}
      close() { this.readyState = 3; this.onclose?.(); }
    }
    window.WebSocket = FixtureSocket;
    await connectWebSocket('ws://analog.test/gateway'); wsClient.open();
    let seq = 0;
    const address = id => `02:11:22:33:44:${String(id).padStart(2, '0')}`;
    const packet = (id = 1) => ({
      type: 'telemetry', id, boot_id: id * 101, seq: ++seq, mac: address(id),
      status: 'online', enabled: true, power_control_available: false,
      q: id === 1 ? 0 : 1, r: 0, hall_mask: 0, hall_mode: 'analog', hall_valid_mask: 0,
      hall_analog: [
        { raw: 2700, mv: 1650, status: 'ok' },
        { raw: 2799, mv: 1710, status: 'ok' },
        { raw: 2640, mv: 1610, status: 'ok' },
        { raw: null, mv: null, status: 'adc2_unsupported' },
        { raw: null, mv: null, status: 'no_adc' },
        { raw: null, mv: null, status: 'no_adc' }
      ],
      hall_baseline_mv: Array(6).fill(null), neighbor_detection: 'disabled', edge_neighbors: Array(6).fill(null)
    });
    const send = value => wsClient.onmessage({ data: JSON.stringify(value) });
    const row = side => document.querySelector(`[data-hall-analog-side="${side}"]`);
    send(packet()); send(packet(4)); viewDevice(1);
    const checks = {};
    checks.initialValues = row(0).querySelector('[data-hall-raw]').textContent === '2700'
      && row(0).querySelector('[data-hall-voltage]').textContent === '1650 mV (1.650 V)';
    checks.unsupported = row(3).querySelector('[data-hall-raw]').textContent === '--'
      && row(3).textContent.includes('ADC2 unsupported')
      && row(4).textContent.includes('No ADC on this pin') && row(5).textContent.includes('No ADC on this pin');
    checks.presenceUnknown = deviceTelemetry.get(1).halls.every(value => value === null)
      && getAutomaticNeighborSideState(1, 0).kind === 'unavailable';
    checks.live = document.querySelector('[data-hall-sample-state]').textContent === 'Live ADC samples';
    const footer = document.getElementById('modalFooter'), footerButton = footer.querySelector('button');
    footerButton.focus();
    const changed = packet(); changed.hall_analog[0] = { raw: 2880, mv: 1750, status: 'ok' }; send(changed);
    checks.liveRefresh = row(0).querySelector('[data-hall-raw]').textContent === '2880'
      && row(0).querySelector('[data-hall-voltage]').textContent.includes('1750 mV')
      && document.getElementById('modalFooter') === footer && document.activeElement === footerButton;
    const rails = packet();
    rails.hall_analog[0] = { raw: 0, mv: 0, status: 'ok' };
    rails.hall_analog[1] = { raw: 4095, mv: 2500, status: 'ok' };
    rails.hall_analog[2] = { raw: 2222, mv: null, status: 'voltage_unavailable' }; send(rails);
    checks.zeroAndSaturation = row(0).querySelector('[data-hall-raw]').textContent === '0'
      && row(0).querySelector('[data-hall-voltage]').textContent === '0 mV (0.000 V)'
      && row(0).textContent.includes('ADC saturated') && row(1).textContent.includes('ADC saturated')
      && row(1).querySelector('[data-hall-raw]').textContent === '4095';
    checks.rawWithoutVoltage = row(2).querySelector('[data-hall-raw]').textContent === '2222'
      && row(2).querySelector('[data-hall-voltage]').textContent === '--'
      && row(2).textContent.includes('Voltage calibration unavailable');
    const failed = packet(); failed.hall_analog[0] = { raw: null, mv: null, status: 'read_error' }; send(failed);
    checks.readError = row(0).querySelector('[data-hall-raw]').textContent === '--' && row(0).textContent.includes('ADC read error');

    const malformed = [
      value => { delete value.hall_mode; },
      value => { delete value.hall_valid_mask; },
      value => { delete value.hall_analog; },
      value => { delete value.hall_baseline_mv; },
      value => { value.hall_mode = 'guessed'; },
      value => { value.hall_valid_mask = 64; },
      value => { value.hall_valid_mask = true; },
      value => { value.hall_valid_mask = '0'; },
      value => { value.hall_mask = 1; },
      value => { value.hall_analog.pop(); },
      value => { value.hall_analog.push(null); },
      value => { value.hall_analog = null; },
      value => { value.hall_analog[0] = []; },
      value => { value.hall_analog[0].raw = 4096; },
      value => { value.hall_analog[0].raw = -1; },
      value => { value.hall_analog[0].raw = true; },
      value => { value.hall_analog[0].raw = '2700'; },
      value => { value.hall_analog[0].raw = null; },
      value => { value.hall_analog[0].mv = 3301; },
      value => { value.hall_analog[0].mv = -1; },
      value => { value.hall_analog[0].mv = true; },
      value => { value.hall_analog[0].mv = '1650'; },
      value => { value.hall_analog[0].status = '<img src=x onerror=alert(1)>'; },
      value => { value.hall_analog[0].status = 'voltage_unavailable'; },
      value => { value.hall_analog[3].raw = 0; },
      value => { value.hall_analog[3].mv = 0; },
      value => { value.hall_baseline_mv.pop(); },
      value => { value.hall_baseline_mv = null; },
      value => { value.hall_baseline_mv[0] = true; },
      value => { value.hall_baseline_mv[0] = 3301; },
      value => { value.hall_valid_mask = 1; },
      value => { value.hall_valid_mask = 8; value.hall_baseline_mv[3] = 1600; },
      value => { value.hall_valid_mask = 1; value.hall_baseline_mv[0] = 1600; value.hall_analog[0].raw = 4095; },
      value => { value.hall_mode = 'digital'; value.hall_valid_mask = 63; }
    ];
    checks.malformed = malformed.map(mutate => {
      send(packet());
      const value = packet(); mutate(value); send(value);
      const record = deviceTelemetry.get(1);
      return record.hallMode === 'invalid' && record.hallValidMask === 0 && record.hallAnalog === null
        && record.halls.every(value => value === null) && !!document.querySelector('[data-hall-analog-error]')
        && !document.querySelector('[data-hall-analog-side]') && !document.querySelector('#deviceNeighborDetails img');
    });
    const legacy = packet();
    for (const field of ['hall_mode', 'hall_valid_mask', 'hall_analog', 'hall_baseline_mv']) delete legacy[field];
    legacy.hall_mask = 5; send(legacy);
    checks.legacyClearsAnalog = deviceTelemetry.get(1).hallMode === 'digital' && deviceTelemetry.get(1).hallAnalog === null
      && deviceTelemetry.get(1).hallValidMask === 63 && !document.querySelector('[data-hall-analog]')
      && deviceTelemetry.get(1).halls[0] === true;
    const missing = packet(); delete missing.hall_mask; send(missing);
    checks.missingMaskUnknown = deviceTelemetry.get(1).halls.every(value => value === null);

    send(packet()); window.analogSmokeTime += 3001; refreshNeighborTopology();
    checks.staleLabel = document.querySelector('[data-hall-sample-state]').textContent === 'Last ADC readings; not current';
    send(packet());
    send({ type: 'node_status', id: 1, status: 'offline' });
    checks.offlineLabel = document.querySelector('[data-hall-sample-state]').textContent === 'Last ADC readings; not current';
    send(packet()); setHardwareConnected(false); setHardwareConnected(true, 'Analog fixture reconnect');
    checks.reconnectNeedsFreshSample = document.querySelector('[data-hall-sample-state]').textContent === 'Last ADC readings; not current';
    send(packet());
    checks.freshLabel = document.querySelector('[data-hall-sample-state]').textContent === 'Live ADC samples';
    const priorLive = deviceTelemetry.get(1);
    parseHardwarePacket(JSON.stringify(packet()), { demo: true });
    checks.demoCannotOverwriteLive = deviceTelemetry.get(1) === priorLive
      && document.querySelector('[data-hall-sample-state]').textContent === 'Live ADC samples';

    const saved = [{ a: { id: 1, side: 0, mac: address(1) }, b: { id: 4, side: 1, mac: address(4) } }];
    guidedPairingEngine = HallNeighborPairing.create({ savedLinks: saved });
    const first = packet(); first.hall_mask = first.hall_valid_mask = 1; first.hall_baseline_mv[0] = 1500;
    const second = packet(4); second.hall_mask = second.hall_valid_mask = 2; second.hall_baseline_mv[1] = 1500;
    send(first); send(second);
    const link = guidedPairingEngine.getLinks()[0];
    checks.knownSidesCanReconfirm = guidedPairingEngine.reconfirm(link.id).ok;
    refreshNeighborTopology();
    checks.knownPairVisible = getNeighborSideState(1, 0).kind === 'paired' && edges.length === 1;
    send(packet());
    checks.unknownRevokesPair = getNeighborSideState(1, 0).kind === 'pairing_required' && edges.length === 0;
    send({ ...first, seq: ++seq });
    checks.knownReturnNeedsOperator = getNeighborSideState(1, 0).kind === 'pairing_required';
    guidedPairingEngine = HallNeighborPairing.create();
    send(packet()); send(packet(4));
    const start = guidedPairingEngine.start(guidedPairingRecords(), guidedPairingConnected(), Date.now());
    checks.unknownCannotStartPairing = !start.ok && start.reason === 'hall_unavailable';
    window.analogSmoke = { packet, send };
    return checks;
  });
  for (const [name, value] of Object.entries(checks)) {
    if (name === 'malformed') value.forEach((passed, index) => assert.equal(passed, true, `Malformed analog case ${index} was accepted or retained old values`));
    else assert.equal(value, true, `Analog Hall check failed: ${name}`);
  }
  await page.evaluate(() => consoleI18n.setLanguage('zh-TW'));
  await page.waitForFunction(() => document.querySelector('[data-hall-analog]').textContent.includes('類比霍爾讀數')
    && document.querySelector('[data-hall-analog-side="3"]').textContent.includes('不支援可靠的 ADC2'));
  await page.evaluate(() => consoleI18n.setLanguage('en'));
  await page.waitForFunction(() => Number(getComputedStyle(document.getElementById('modalBox')).opacity) >= 0.99);
  assert.equal(await page.evaluate(() => document.getElementById('modalBox').scrollTop), 0, 'Read-only analog details should open at their heading rather than scrolling to the pairing action');
  await page.waitForFunction(() => getComputedStyle(document.getElementById('loginOverlay')).visibility === 'hidden');
  const screenshotDir = path.join(root, '.artifacts/hall-analog');
  await mkdir(screenshotDir, { recursive: true });
  await page.screenshot({ path: path.join(screenshotDir, 'live-analog-readings.png'), fullPage: true, animations: 'disabled' });
  await page.setViewportSize({ width: 390, height: 844 });
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true, 'Analog details must not overflow the mobile viewport');
  const source = await page.evaluate(async () => ({ sampler: await loadFirmwareSource('mqttHallAnalog'), guide: await loadFirmwareSource('analogHallGuide') }));
  assert.match(source.sampler, /adc_oneshot_read/);
  assert.match(source.guide, /HAL49ESO/);
  assert.deepEqual(errors, []);
  console.log(`Analog Hall browser smoke passed: measured counts/mV, unsupported pins, saturation, raw-only/error states, ${checks.malformed.length} invalid payload cases, freshness, unknown pairing, translations and mobile layout.`);
} finally {
  await browser?.close();
  await new Promise(resolve => server.close(resolve));
}
