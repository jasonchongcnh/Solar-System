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
  const page = await browser.newPage({ viewport: { width: 1440, height: 1050 } });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.route('https://fonts.googleapis.com/**', route => route.abort());
  await page.route('https://fonts.gstatic.com/**', route => route.abort());
  await page.goto(`http://127.0.0.1:${server.address().port}/management-console.html?lang=en`);
  await page.evaluate(() => {
    completeUserSwitch(getStoredUsers().admin); hideLoginOverlay(); consoleI18n.setLanguage('en');
  });

  const dialogChecks = await page.evaluate(() => {
    const ws = 'ws://test.example/\"><span data-audit-injection>value</span>';
    document.getElementById('cfgWsUrl').value = ws;
    openWsConnectModal();
    const websocket = !document.querySelector('[data-audit-injection]') && document.getElementById('modalWsUrlInput').value === ws;
    closeModal();
    const email = 'quoted\"><span data-audit-injection>value</span>@example.com';
    document.getElementById('cfgAdminEmail').value = email;
    openEmailNotificationModal();
    const emailPreview = !document.querySelector('[data-audit-injection]') && document.getElementById('emailPreviewTo').value === email;
    closeModal();
    const beforeSettings = localStorage.getItem(SETTINGS_STORAGE_KEY);
    completeUserSwitch(getStoredUsers().operator); addDevice();
    const toggle = document.getElementById('newDevToggle');
    const initial = toggle.classList.contains('active'); toggle.click();
    const operatorToggle = toggle.classList.contains('active') !== initial;
    const unrelatedSettings = localStorage.getItem(SETTINGS_STORAGE_KEY) === beforeSettings;
    closeModal();
    localStorage.setItem('hex_solar_users_custom', JSON.stringify({ admin: null, operator: { username: 123 }, guest: { passwordHash: 'invalid' }, extra: null }));
    const users = getStoredUsers();
    const malformedUsers = Object.keys(users).sort().join(',') === 'admin,guest,operator'
      && users.admin.username === 'admin' && users.operator.permissions.includes('control') && typeof users.guest.passwordHash === 'string';
    localStorage.removeItem('hex_solar_users_custom');
    completeUserSwitch(getStoredUsers().admin);
    return { websocket, emailPreview, operatorToggle, unrelatedSettings, malformedUsers };
  });
  for (const [name, value] of Object.entries(dialogChecks)) assert.equal(value, true, `State audit failed: ${name}`);

  const downloadPromise = page.waitForEvent('download');
  await page.evaluate(() => downloadHtmlWithPassword('admin', '1'.repeat(64)));
  const download = await downloadPromise;
  assert.equal(download.suggestedFilename(), 'management-console.js', 'Password export must update the real external source file');
  const stream = await download.createReadStream();
  const chunks = [];
  for await (const chunk of stream) chunks.push(chunk);
  const exported = Buffer.concat(chunks).toString();
  assert.match(exported, /username: 'admin',\s*passwordHash: '1{64}'/);
  assert.match(exported, /username: 'operator',\s*passwordHash: '6610daefa18e9d1e3b9d58a7d2f29d933d026b07349f08140d7efb447592b0a5'/, 'Export cannot alter other accounts');
  assert.doesNotMatch(exported, /^\s*<!doctype/i);

  await page.evaluate(() => {
    window.auditStorageMethods = Object.fromEntries(['getItem', 'setItem', 'removeItem'].map(method => [method, Storage.prototype[method]]));
    for (const method of Object.keys(window.auditStorageMethods)) Storage.prototype[method] = function () { throw new DOMException('Audit storage unavailable', 'SecurityError'); };
    completeUserSwitch(getStoredUsers().operator);
  });
  assert.equal(await page.locator('#topUserName').textContent(), 'Field Engineer', 'Blocked storage cannot interrupt a role switch');
  await page.evaluate(() => { runDailySummaryNotification(true); performLogout(); });
  assert.equal(await page.evaluate(() => currentSession), null, 'Blocked storage cannot prevent logout');
  await page.evaluate(() => {
    window.auditOriginalHash = hashPassword;
    hashPassword = async () => AUTH_USERS.admin.passwordHash;
    document.getElementById('loginUsername').value = 'admin';
    document.getElementById('loginPassword').value = 'audit-fixture';
    document.getElementById('rememberLogin').checked = true;
    handleLoginSubmit();
  });
  await page.waitForFunction(() => !document.getElementById('loginSubmitBtn').disabled
    && document.getElementById('loginOverlay').classList.contains('hidden'));
  assert.equal(await page.evaluate(() => currentSession.user.username), 'admin', 'Blocked storage cannot leave a successful login disabled');
  await page.evaluate(async () => {
    hashPassword = window.auditOriginalHash;
    handleSaveSettings();
  });
  assert.match(await page.locator('#toast').textContent(), /storage.*unavailable/i, 'Saving unavailable storage must not claim success');
  const passwordFailure = await page.evaluate(async () => {
    const before = AUTH_USERS.admin.passwordHash;
    const oldHash = await hashPassword('audit-old-password');
    completeUserSwitch({ ...getStoredUsers().admin, passwordHash: oldHash });
    openChangePasswordModal();
    document.getElementById('modalOldPwd').value = 'audit-old-password';
    document.getElementById('modalNewPwd').value = 'audit-new-password';
    document.getElementById('modalConfirmPwd').value = 'audit-new-password';
    await submitChangePassword();
    return { unchanged: currentSession.user.passwordHash === oldHash && AUTH_USERS.admin.passwordHash === before,
      failure: document.getElementById('toast').textContent };
  });
  assert.equal(passwordFailure.unchanged, true, 'Failed password persistence must not mutate the active or default password');
  assert.match(passwordFailure.failure, /password was not changed/i);
  await page.evaluate(() => {
    for (const [method, original] of Object.entries(window.auditStorageMethods)) Storage.prototype[method] = original;
    closeModal(); performLogout();
  });
  assert.deepEqual(errors, []);
  console.log('Console state audit passed: escaped dialog values, operator creation toggle, malformed stored accounts, password source export, blocked storage login/logout/settings and password failure.');
} finally {
  await browser?.close();
  await new Promise(resolve => server.close(resolve));
}
