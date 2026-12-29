import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import http from 'node:http';
import path from 'node:path';

let playwright;
try {
  playwright = await import('playwright');
} catch (error) {
  if (process.platform !== 'win32') throw error;
  playwright = await import('file:///C:/Users/Jason/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright/index.mjs');
}

const root = process.cwd();
const server = http.createServer(async (request, response) => {
  const relative = decodeURIComponent(new URL(request.url, 'http://localhost').pathname).replace(/^\/+/, '');
  const file = path.resolve(root, relative || 'management-console.html');
  if (!file.startsWith(root + path.sep)) { response.writeHead(403).end(); return; }
  try {
    const body = await readFile(file);
    response.setHeader('Content-Type', file.endsWith('.js') ? 'text/javascript' : file.endsWith('.html') ? 'text/html' : file.endsWith('.css') ? 'text/css' : 'text/plain');
    response.end(body);
  } catch { response.writeHead(404).end(); }
});
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
let browser;
try {
  try { browser = await playwright.chromium.launch({ headless: true }); }
  catch (error) {
    browser = await playwright.chromium.launch({ channel: 'chrome', headless: true });
  }
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.route('https://fonts.googleapis.com/**', route => route.abort());
  await page.route('https://fonts.gstatic.com/**', route => route.abort());
  await page.goto(`http://127.0.0.1:${server.address().port}/management-console.html`);
  await page.waitForTimeout(250);
  await page.evaluate(() => {
    let seq = 0;
    const publish = (ir_mask, ir_channels) => parseHardwarePacket(JSON.stringify({
      type: 'telemetry', id: 1, boot_id: 5, mac: '02:00:00:00:00:01', seq: ++seq, ir_mask, ir_channels
    }));
    const read = () => [...document.querySelectorAll('#irReadings [data-ir-value]')].map(el => el.dataset.irValue).join('');
    parseHardwarePacket(JSON.stringify({type:'telemetry', id:1, transport:'node_usb', ir_mask:63}));
    if (read() !== '') throw Error('Old USB test frame accepted');
    const report = status => parseHardwarePacket(JSON.stringify({
      type:'heartbeat', protocol:'HexagonSolar/MQTT/1', ap_active:true, uptime:10, status
    }));
    report('listening');
    for (let mask = 0; mask < 64; ++mask) {
      publish(mask);
      if (read() !== mask.toString(2).padStart(6, '0').split('').reverse().join('')) throw Error('IR mapping ' + mask);
    }
    for (const bad of [-1, 64, null, '5', 1.1, undefined]) {
      publish(63);
      publish(bad);
      if (read() !== '—'.repeat(6)) throw Error('Invalid mask retained');
    }
    publish(undefined, [true,false,true,false,false,false]);
    if (read() !== '101000') throw Error('Gateway channel array');
    const link = document.querySelector('#mqttLinkState');
    if (link.hidden || !link.textContent.includes('AP ✓') || !link.textContent.includes('MQTT ✓')) throw Error('Gateway MQTT status');
    report('mqtt_offline');
    if (!link.textContent.includes('MQTT ✕')) throw Error('Missing broker failure');
    report('listening');
    publish(undefined, [true, false]);
    if (read() !== '—'.repeat(6)) throw Error('Short channel array');
    publish(5);
    parseHardwarePacket(JSON.stringify({ type: 'node_status', id: 1, status: 'offline' }));
    if (read() !== '—'.repeat(6)) throw Error('Offline mask retained');
  });
  assert.deepEqual(errors, []);
  console.log('IR monitor passed all 64 masks, malformed and offline reports.');
} finally {
  await browser?.close();
  await new Promise(resolve => server.close(resolve));
}
