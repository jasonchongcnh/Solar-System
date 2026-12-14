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
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto(`http://127.0.0.1:${server.address().port}/management-console.html?lang=en`);
  await page.evaluate(() => {
    completeUserSwitch(getStoredUsers().admin); hideLoginOverlay();
    window.workspaceAuditTime = Date.now();
    Date.now = () => window.workspaceAuditTime;
    const sequences = {};
    window.workspaceAuditPacket = (id, power, enabled = true) => ({
      type: 'telemetry', id, seq: sequences[id] = (sequences[id] || 0) + 1, boot_id: id,
      mac: `02:11:22:33:44:${String(id).padStart(2, '0')}`, status: 'online', enabled,
      power_control_available: false, hall_mask: 0, q: id - 1, r: 0,
      power, voltage: 12, current: power / 12, temp: 25, rssi: -50
    });
    for (const [id, power] of [[1, 100], [2, 10], [3, 5]]) parseHardwarePacket(JSON.stringify(workspaceAuditPacket(id, power)));
  });
  assert.equal(await page.locator('[data-reading="1"] .reading-value').textContent(), '100.0');
  await page.evaluate(() => parseHardwarePacket(JSON.stringify({ type: 'node_status', id: 1, status: 'offline' })));
  assert.equal(await page.locator('[data-reading="1"] .reading-value').textContent(), '--', 'An offline node must not retain a current chart measurement');
  assert.equal(await page.locator('[data-reading="1"] .telemetry-chart-fill').evaluate(node => node.style.width), '0%');
  assert.equal(await page.locator('[data-reading="2"] .telemetry-chart-fill').evaluate(node => node.style.width), '100%', 'An offline maximum must not shrink bars for available modules');
  await page.evaluate(() => parseHardwarePacket(JSON.stringify(workspaceAuditPacket(2, 0, false))));
  assert.deepEqual(await page.evaluate(() => ({
    active: document.getElementById('workspaceActive').textContent,
    idle: document.getElementById('workspaceIdle').textContent,
    offline: document.getElementById('workspaceOffline').textContent,
    percent: document.getElementById('workspaceActivePercent').textContent
  })), { active: '1', idle: '1', offline: '1', percent: '33%' }, 'A reported OFF module must count as idle rather than active');
  await page.evaluate(() => {
    window.workspaceAuditTime += 31000;
    parseHardwarePacket(JSON.stringify(workspaceAuditPacket(3, 3)));
    refreshHardwareHealth();
  });
  assert.equal(await page.locator('[data-reading="2"] .reading-value').textContent(), '--', 'A stale node must not retain a current chart measurement');
  assert.equal(await page.locator('[data-reading="3"] .telemetry-chart-fill').evaluate(node => node.style.width), '100%', 'Stale maxima must not affect current bar normalization');
  assert.deepEqual(errors, []);
  console.log('Workspace audit passed: offline/stale measurements excluded from bars and scaling; OFF modules counted as idle.');
} finally {
  await browser?.close();
  await new Promise(resolve => server.close(resolve));
}
