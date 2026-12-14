import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import http from 'node:http';
import path from 'node:path';
import { chromium } from 'playwright';

const root = process.cwd();
const server = http.createServer(async (request, response) => {
  const file = path.resolve(root, decodeURIComponent(new URL(request.url, 'http://localhost').pathname).replace(/^\/+/, '') || 'management-console.html');
  if (!file.startsWith(root + path.sep)) { response.writeHead(403).end(); return; }
  try {
    response.setHeader('Content-Type', ({ '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' })[path.extname(file)] || 'text/plain');
    response.end(await readFile(file));
  } catch { response.writeHead(404).end(); }
});
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
let browser;
try {
  try { browser = await chromium.launch({ headless: true }); }
  catch { browser = await chromium.launch({ channel: 'chrome', headless: true }); }
  const page = await browser.newPage({ timezoneId: 'Asia/Macau' });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto(`http://127.0.0.1:${server.address().port}/management-console.html?lang=en`);
  await page.waitForFunction(() => hexagons.length === 8);
  const checks = await page.evaluate(() => {
    completeUserSwitch(getStoredUsers().admin); hideLoginOverlay(); consoleI18n.setLanguage('en');
    clearInterval(simulationInterval);
    const checks = {};
    injectTestHardwarePacket();
    checks.demoPreservesSimulation = !hardwareSessionStarted && !isHardwareConnected && deviceIds.length === 8
      && getDeviceRecords().every(record => record.source === 'simulation') && hardwareRxCount === 0;
    addDevice();
    document.getElementById('newDevPos').value = 'garbage';
    confirmAddDevice();
    checks.invalidCoordinatesRejected = deviceIds.length === 8;
    document.getElementById('newDevPos').value = '3, -1';
    document.getElementById('newDevMac').value = 'A9';
    document.getElementById('newDevToggle').classList.remove('active');
    confirmAddDevice();
    checks.creationHonorsValues = deviceIds.length === 9 && deviceTelemetry.get(9).mac === '24:6F:28:AA:BB:A9'
      && deviceTelemetry.get(9).enabled === false && deviceTelemetry.get(9).q === 3;
    window.confirm = () => true;
    removeDevice(9, document.querySelector('tr[data-device-id="9"] .danger'));
    checks.removalConsistent = !deviceIds.includes(9) && !deviceTelemetry.has(9) && !hexagons.some(hex => hex.id === 9)
      && document.getElementById('statTotal').textContent === '8' && !document.querySelector('tr[data-device-id="9"]');
    removeDevice(1, document.querySelector('tr[data-device-id="1"] .danger'));
    generateDefault(); buildDeviceTable();
    checks.regenerateRestoresIds = deviceIds.length === 8 && deviceIds.includes(1) && hexagons.length === 8;
    checks.localDate = localDateKey(new Date('2026-11-12T17:00:00Z')) === '2026-11-13';
    document.getElementById('baseEndpointLabel').textContent = '<img data-report-injection src=x>';
    openDailySummaryReport();
    checks.reportEscapesValues = !document.querySelector('[data-report-injection]')
      && document.getElementById('dailySummaryReportText').textContent.includes('<img data-report-injection');
    closeModal(); ackAllAlerts();
    checks.reportUsesActualAlerts = /0.*0.*0/.test(buildDailySummaryReportData('en').alerts);
    let sequence = 0;
    const packet = updates => JSON.stringify({ type: 'telemetry', id: 1, mac: '02:11:22:33:44:01',
      boot_id: 9, seq: ++sequence, status: 'online', enabled: true, hall_mask: 0,
      power: 5, voltage: 12, temp: 70, ...updates });
    const before = 0; // Connecting clears the five seeded demonstration notices.
    parseHardwarePacket(packet({ q: '<img data-coordinate-injection src=x>', r: 0 }));
    parseHardwarePacket(packet({})); parseHardwarePacket(packet({}));
    checks.coordinatesAreNumeric = typeof deviceTelemetry.get(1).q === 'number' && !document.querySelector('[data-coordinate-injection]');
    checks.alertEpisodeDeduplicated = document.querySelectorAll('.alert-item.danger').length === before + 1;
    parseHardwarePacket(packet({ temp: 30 })); parseHardwarePacket(packet({ temp: 70 }));
    checks.recurrentAlarmReported = document.querySelectorAll('.alert-item.danger').length === before + 2;
    const latestAlert = document.querySelector('.alert-item.danger');
    latestAlert.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    checks.keyboardAlarmAcknowledgement = latestAlert.classList.contains('acked')
      && document.querySelector('[data-alert-count="danger"]').textContent === '1';
    parseHardwarePacket(packet({ enabled: false, temp: 30 }));
    checks.offCountsIdle = document.getElementById('statActive').textContent === '0'
      && document.getElementById('statIdle').textContent === '1' && buildDailySummaryReportData('en').active === 0;
    parseHardwarePacket(JSON.stringify({ type: 'node_status', id: 1, status: 'offline' }));
    checks.offlinePowerExcluded = document.getElementById('metricCurrentOutput').textContent === '--';
    const oldIds = [...deviceIds]; addDevice();
    checks.liveDiscoveryOnly = JSON.stringify(deviceIds) === JSON.stringify(oldIds) && !document.getElementById('modalRoot').classList.contains('active');
    return checks;
  });
  for (const [name, passed] of Object.entries(checks)) assert.equal(passed, true, `Device audit: ${name}`);
  assert.deepEqual(errors, []);
  console.log(`Console device audit passed: ${Object.keys(checks).length} checks for demo isolation, device creation/removal, reports, local dates, alarms and offline state.`);
} finally {
  await browser?.close();
  await new Promise(resolve => server.close(resolve));
}
