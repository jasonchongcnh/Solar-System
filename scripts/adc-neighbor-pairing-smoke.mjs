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
  const page = await browser.newPage({ viewport: { width: 1440, height: 1050 } });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.route('https://fonts.googleapis.com/**', route => route.abort());
  await page.route('https://fonts.gstatic.com/**', route => route.abort());
  await page.goto(`http://127.0.0.1:${server.address().port}/management-console.html?lang=en`);
  await page.waitForFunction(() => typeof completeUserSwitch === 'function' && typeof HallNeighborPairing === 'object');
  await page.evaluate(async () => {
    completeUserSwitch(getStoredUsers().admin); hideLoginOverlay(); consoleI18n.setLanguage('en');
    navigateTo('devices');
    window.adcPairTime = Date.now();
    Date.now = () => window.adcPairTime;
    class FixtureSocket {
      static OPEN = 1;
      constructor(url) { this.url = url; this.readyState = 0; }
      open() { this.readyState = 1; this.onopen?.(); }
      send() {}
      close() { this.readyState = 3; this.onclose?.(); }
    }
    window.WebSocket = FixtureSocket;
    const ids = [1, 4, 6], sequences = {}, readings = {};
    const base = () => [
      { raw: 2700, mv: 1650, status: 'ok' },
      { raw: 2750, mv: 1680, status: 'ok' },
      { raw: 2600, mv: 1590, status: 'ok' },
      { raw: null, mv: null, status: 'adc2_unsupported' },
      { raw: null, mv: null, status: 'no_adc' },
      { raw: null, mv: null, status: 'no_adc' }
    ];
    const packet = id => ({
      type: 'telemetry', id, seq: sequences[id] = (sequences[id] || 0) + 1,
      boot_id: 1000 + id, mac: `02:11:22:33:44:${String(id).padStart(2, '0')}`,
      hall_mask: 0, hall_mode: 'analog', hall_valid_mask: 0,
      hall_baseline_mv: Array(6).fill(null), hall_analog: readings[id],
      neighbor_detection: 'disabled', edge_neighbors: Array(6).fill(null),
      enabled: true, status: 'online', power_control_available: false,
      q: id === 1 ? 0 : id === 4 ? 1 : 2, r: 0
    });
    const sample = (elapsed = 0) => {
      window.adcPairTime += elapsed;
      for (const id of ids) wsClient.onmessage({ data: JSON.stringify(packet(id)) });
      refreshNeighborTopology();
    };
    const connect = async () => { await connectWebSocket('ws://adc-pairing.test/gateway'); wsClient.open(); };
    const reset = () => {
      for (const id of ids) readings[id] = base();
      localStorage.removeItem(GUIDED_PAIRING_STORAGE_KEY);
      guidedPairingEngine = HallNeighborPairing.create({ autoAnalog: true, freshMs: 10000, adcDelta: 120, adcReleaseDelta: 60, coincidenceMs: 1500 });
      sample(100); sample(100);
    };
    window.adcPairFixture = { readings, base, packet, sample, connect, reset };
    for (const id of ids) readings[id] = base();
    await connect(); sample(); sample(100);
    openNeighborPairingModal();
  });
  assert.equal(await page.locator('#page-devices').evaluate(element => element.classList.contains('active')), true, 'Navigation should work after loading');
  assert.equal(await page.evaluate(() => getGuidedPairingEngine().getLinks().length), 0, 'Unchanged analog readings cannot create a neighbor');
  await page.evaluate(() => {
    adcPairFixture.readings[1][0] = { raw: 2900, mv: 1770, status: 'ok' };
    adcPairFixture.sample(100);
  });
  assert.equal(await page.evaluate(() => getGuidedPairingEngine().getLinks().length), 0, 'One module changing is insufficient');
  await page.evaluate(() => {
    adcPairFixture.readings[4][1] = { raw: 2550, mv: 1560, status: 'ok' };
    adcPairFixture.sample(100); adcPairFixture.sample(1600);
  });
  assert.deepEqual(await page.evaluate(() => {
    const links = getGuidedPairingEngine().getLinks();
    return {
      links: links.length, active: links[0]?.active, method: links[0]?.method,
      endpoints: links[0] && [links[0].a.id, links[0].a.side, links[0].b.id, links[0].b.side],
      kind: getNeighborSideState(1, 0).kind, edges: edges.length,
      saved: JSON.parse(localStorage.getItem(GUIDED_PAIRING_STORAGE_KEY))?.links.length,
      unknownPresence: deviceTelemetry.get(1).hallValidMask === 0,
      uartDisabled: deviceTelemetry.get(1).neighborDetection === 'disabled'
    };
  }), { links: 1, active: true, method: 'adc', endpoints: [1, 0, 4, 1], kind: 'paired', edges: 1, saved: 1, unknownPresence: true, uartDisabled: true }, 'Correlated raw readings must pair and save without firmware presence or UART hardware');
  await page.evaluate(() => { adcPairFixture.sample(1000); adcPairFixture.sample(1000); });
  assert.equal(await page.evaluate(() => getGuidedPairingEngine().getLinks().length), 1, 'Unchanged attached readings cannot duplicate a saved link');
  await page.evaluate(() => { closeModal(); viewDevice(1); });
  assert.match(await page.locator('[data-neighbor-side="0"]').textContent(), /HEX-04 D1/, 'Device details should show the paired module and side');
  await page.waitForFunction(() => Number(getComputedStyle(document.getElementById('modalBox')).opacity) >= 0.99);
  const screenshotDir = path.join(root, '.artifacts/neighbors');
  await mkdir(screenshotDir, { recursive: true });
  await page.screenshot({ path: path.join(screenshotDir, 'adc-auto-paired.png'), fullPage: true, animations: 'disabled' });

  await page.evaluate(() => {
    adcPairFixture.readings[1][0] = adcPairFixture.base()[0]; adcPairFixture.sample(100);
  });
  assert.equal(await page.evaluate(() => getNeighborSideState(1, 0).kind), 'pairing_required', 'A return to the separated baseline must revoke the active link');
  await page.evaluate(() => {
    adcPairFixture.reset();
    adcPairFixture.readings[1][0] = { raw: 4095, mv: 2500, status: 'ok' };
    adcPairFixture.readings[4][1] = { raw: 2550, mv: 1560, status: 'ok' };
    adcPairFixture.sample(100); adcPairFixture.sample(1600);
  });
  assert.equal(await page.evaluate(() => getGuidedPairingEngine().getLinks().length), 0, 'Saturated readings cannot supply an ADC pairing endpoint');
  await page.evaluate(() => {
    adcPairFixture.reset();
    adcPairFixture.readings[1][0].raw += 200;
    adcPairFixture.readings[4][1].raw -= 200;
    adcPairFixture.readings[6][2].raw += 200;
    adcPairFixture.sample(100); adcPairFixture.sample(1600);
  });
  assert.equal(await page.evaluate(() => getGuidedPairingEngine().getLinks().length), 0, 'Three changed edges are ambiguous and must not pair');
  await page.evaluate(() => {
    adcPairFixture.reset();
    adcPairFixture.readings[1][0].raw += 200;
    adcPairFixture.readings[1][1].raw -= 200;
    adcPairFixture.sample(100); adcPairFixture.sample(1600);
  });
  assert.equal(await page.evaluate(() => getGuidedPairingEngine().getLinks().length), 0, 'Two changes on the same module cannot pair it with itself');
  await page.evaluate(() => {
    adcPairFixture.reset();
    adcPairFixture.readings[1][0].raw += 200;
    adcPairFixture.readings[4][1].raw -= 200;
    parseHardwarePacket(JSON.stringify(adcPairFixture.packet(1)), { demo: true });
    parseHardwarePacket(JSON.stringify(adcPairFixture.packet(4)), { demo: true });
    window.adcPairTime += 1600; refreshNeighborTopology();
  });
  assert.equal(await page.evaluate(() => getGuidedPairingEngine().getLinks().length), 0, 'Demo packets cannot supply automatic pairing evidence');
  await page.evaluate(() => {
    adcPairFixture.reset();
    adcPairFixture.readings[1][0].raw += 200;
    adcPairFixture.readings[4][1].raw -= 200;
    adcPairFixture.sample(100);
    window.adcPairTime += 10001; refreshNeighborTopology();
  });
  assert.equal(await page.evaluate(() => getGuidedPairingEngine().getLinks().length), 0, 'Expired reports cannot complete an automatic pair');
  await page.evaluate(async () => {
    adcPairFixture.reset();
    adcPairFixture.readings[1][0].raw += 200;
    adcPairFixture.readings[4][1].raw -= 200;
    adcPairFixture.sample(100); adcPairFixture.sample(1600);
    await adcPairFixture.connect(); adcPairFixture.sample(100);
  });
  assert.equal(await page.evaluate(() => getNeighborSideState(1, 0).kind), 'pairing_required', 'A reconnect must not reuse evidence from the previous transport session');
  await page.setViewportSize({ width: 390, height: 844 });
  await page.evaluate(() => openNeighborPairingModal());
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true, 'ADC pairing controls should fit mobile screens');
  assert.deepEqual(errors, [], 'The management console must run without JavaScript exceptions');
  console.log('ADC neighbor browser smoke passed: console load/navigation, raw-only automatic pairing, saved topology, no duplicate pairs, detach, clipping, ambiguity, demo exclusion, stale/reconnect handling and mobile layout.');
} finally {
  await browser?.close();
  await new Promise(resolve => server.close(resolve));
}
