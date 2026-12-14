import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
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
  const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.route('https://fonts.googleapis.com/**', route => route.abort());
  await page.route('https://fonts.gstatic.com/**', route => route.abort());
  await page.goto(`http://127.0.0.1:${server.address().port}/management-console.html?lang=en`);
  await page.waitForFunction(() => typeof completeUserSwitch === 'function');
  const checks = await page.evaluate(async () => {
    completeUserSwitch(getStoredUsers().admin); hideLoginOverlay(); consoleI18n.setLanguage('en');
    window.hardwareAuditTime = Date.now();
    Date.now = () => window.hardwareAuditTime;
    const checks = {};
    const beforeUnknown = { hardwareSessionStarted, isHardwareConnected, rx: hardwareRxCount, ids: [...deviceIds] };
    parseHardwarePacket(JSON.stringify({ type: 'unexpected_gateway_message' }));
    checks.unknownDoesNotStartHardware = hardwareSessionStarted === beforeUnknown.hardwareSessionStarted
      && isHardwareConnected === beforeUnknown.isHardwareConnected && hardwareRxCount === beforeUnknown.rx
      && JSON.stringify(deviceIds) === JSON.stringify(beforeUnknown.ids);
    class FixtureSocket {
      static OPEN = 1;
      constructor() { this.readyState = 0; this.sent = []; }
      open() { this.readyState = 1; this.onopen?.(); }
      send(value) { this.sent.push(value); }
      close() { this.readyState = 3; this.onclose?.(); }
    }
    window.WebSocket = FixtureSocket;
    await connectWebSocket('ws://hardware-audit.test/gateway'); wsClient.open();
    const packet = (seq, changes = {}) => ({
      type: 'telemetry', id: 1, q: 0, r: 0, hall_mask: 1, boot_id: 100, seq,
      mac: '02:11:22:33:44:01', enabled: true, status: 'online',
      power_control_available: true, voltage: 12.2, current: 0.5, power: 6.1,
      temp: 29, rssi: -54, neighbor_detection: 'disabled', edge_neighbors: Array(6).fill(null),
      ...changes
    });
    const send = value => wsClient.onmessage({ data: JSON.stringify(value) });
    send(packet(10));
    const acceptedAt = deviceTelemetry.get(1).lastReport;
    window.hardwareAuditTime += 1000;
    send(packet(10, { voltage: 99, hall_mask: 0 }));
    checks.duplicateDoesNotRefreshNode = deviceTelemetry.get(1).lastReport === acceptedAt
      && deviceTelemetry.get(1).voltage === 12.2 && deviceTelemetry.get(1).hallMask === 1;
    window.hardwareAuditTime += 1000;
    send(packet(9, { voltage: 88, hall_mask: 0 }));
    checks.olderDoesNotOverwriteNode = deviceTelemetry.get(1).sequence === 10
      && deviceTelemetry.get(1).voltage === 12.2 && deviceTelemetry.get(1).lastReport === acceptedAt;
    send(packet(11, { voltage: 12.3 }));
    checks.newerAccepted = deviceTelemetry.get(1).sequence === 11 && deviceTelemetry.get(1).voltage === 12.3;
    send(packet(1, { boot_id: 200, voltage: 12.4 }));
    checks.rebootAccepted = deviceTelemetry.get(1).bootId === 200 && deviceTelemetry.get(1).sequence === 1;
    send(packet(12, { voltage: 77 }));
    checks.retiredBootIgnored = deviceTelemetry.get(1).bootId === 200 && deviceTelemetry.get(1).voltage === 12.4;

    // A read-only user may inspect the terminal but cannot turn it into a
    // write path around the role checks on the dashboard power buttons.
    const beforeGuest = wsClient.sent.length;
    completeUserSwitch(getStoredUsers().guest);
    openSerialTerminalModal();
    document.getElementById('terminalCmdInput').value = JSON.stringify({ cmd: 'set_power', id: 1, enabled: false });
    await sendTerminalInput();
    checks.guestCannotSendPowerViaTerminal = wsClient.sent.length === beforeGuest;
    completeUserSwitch(getStoredUsers().admin);
    send(packet(2, { boot_id: 200, voltage: 12.4 }));
    const beforeAdmin = wsClient.sent.length;
    const sent = await sendHardwareCommand({ cmd: 'set_power', id: 1, enabled: false });
    checks.adminCanSendPower = sent === true && wsClient.sent.length === beforeAdmin + 1;
    disconnectWebSocket();
    const txBeforeDisconnected = hardwareTxCount;
    const absent = await sendHardwareCommand({ cmd: 'ping' });
    checks.unsentDoesNotCountAsTransmitted = absent === false && hardwareTxCount === txBeforeDisconnected;

    // Dismissing a view must cancel only a manual wizard, preserving the raw
    // references and first observed edge of an independent ADC correlation.
    const pairing = HallNeighborPairing.create({ autoAnalog: true, freshMs: 10000 });
    const analog = (id, seq, raw) => ({
      id, sequence: seq, bootId: 100 + id, mac: `02:11:22:33:44:0${id}`,
      source: 'live', status: 'online', lastReport: window.hardwareAuditTime,
      hallMask: 0, hallValidMask: 0, hallMode: 'analog', hallSampleCurrent: true,
      hallAnalog: [{ raw, mv: 1000, status: 'ok' }, ...Array.from({ length: 5 }, () => ({ raw: null, mv: null, status: 'no_adc' }))]
    });
    pairing.update([analog(1, 1, 1000), analog(2, 1, 1000)], true, window.hardwareAuditTime);
    window.hardwareAuditTime += 100;
    pairing.update([analog(1, 2, 1200), analog(2, 2, 1000)], true, window.hardwareAuditTime);
    pairing.cancelGuided();
    window.hardwareAuditTime += 100;
    pairing.update([analog(1, 3, 1200), analog(2, 3, 800)], true, window.hardwareAuditTime);
    window.hardwareAuditTime += 1600;
    pairing.update([analog(1, 4, 1200), analog(2, 4, 800)], true, window.hardwareAuditTime);
    checks.dismissingGuidedSessionPreservesAdcCorrelation = pairing.getLinks(window.hardwareAuditTime)[0]?.active === true;
    return checks;
  });
  for (const [name, passed] of Object.entries(checks)) assert.equal(passed, true, `Hardware audit regression: ${name}`);
  assert.deepEqual(errors, []);
  console.log(`Console hardware audit passed: ${Object.keys(checks).length} checks for message validation, sequence/boot replay, terminal permissions and transmitted-command counts.`);
} finally {
  await browser?.close();
  await new Promise(resolve => server.close(resolve));
}
