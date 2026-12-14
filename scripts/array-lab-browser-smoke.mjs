import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import path from 'node:path';
import { chromium } from 'playwright';

const root = process.cwd();
const mime = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript' };
const server = createServer(async (request, response) => {
  try {
    const pathname = decodeURIComponent(new URL(request.url, 'http://localhost').pathname);
    const file = path.resolve(root, `.${pathname}`);
    if (!file.startsWith(root + path.sep)) { response.writeHead(403).end(); return; }
    const content = await readFile(file);
    response.writeHead(200, { 'Content-Type': `${mime[path.extname(file)] || 'text/plain'}; charset=utf-8` });
    response.end(content);
  } catch { response.writeHead(404).end(); }
});
await new Promise((resolve, reject) => {
  server.once('error', reject);
  server.listen(0, '127.0.0.1', resolve);
});
const url = `http://127.0.0.1:${server.address().port}/solar-system.html`;
const errors = [];
let browser;

async function generate(page, value) {
  await page.locator('#hexagonCount').fill(String(value));
  await page.locator('#generateBtn').click();
}

async function expectAlert(page, action, message) {
  const event = page.waitForEvent('dialog');
  const pending = action();
  const dialog = await event;
  assert.equal(dialog.type(), 'alert');
  assert.match(dialog.message(), message);
  await dialog.dismiss();
  await pending;
}

async function injectGraph(page, { ids, links, disabled = [] }) {
  await page.evaluate(({ ids, links, disabled }) => {
    cancelPathAnimation();
    displayedPath = null;
    focusedHexIndex = 0;
    hexagons = ids.map((id, index) => new Hexagon(id, 100 + (index % 6) * 90, 160 + Math.floor(index / 6) * 90, 40));
    hexagons.forEach(hex => { hex.enabled = !disabled.includes(hex.id); });
    edges = links.map(([hexId1, hexId2]) => ({ hexId1, hexId2 }));
    drawHexagonGrid();
  }, { ids, links, disabled });
}

async function routeSnapshot(page) {
  return page.evaluate(() => ({
    path: displayedPath,
    enabled: hexagons.filter(hex => hex.enabled).map(hex => hex.id),
    version: pathAnimationVersion,
    progress: pathAnimationProgress,
    timers: pathAnimationTimers.length,
    partial: document.getElementById('pathInfo').classList.contains('is-partial'),
    info: document.getElementById('pathInfo').textContent,
    sequence: document.getElementById('pathSequence').textContent,
    omitted: document.getElementById('pathOmitted').textContent,
  }));
}

try {
  try { browser = await chromium.launch({ headless: true, ...(process.env.PLAYWRIGHT_CHANNEL ? { channel: process.env.PLAYWRIGHT_CHANNEL } : {}) }); }
  catch (error) {
    if (process.env.PLAYWRIGHT_CHANNEL) throw error;
    browser = await chromium.launch({ headless: true, channel: 'chrome' });
  }
  const context = await browser.newContext({ viewport: { width: 1280, height: 900 }, reducedMotion: 'no-preference' });
  const page = await context.newPage();
  page.on('pageerror', error => errors.push(error.message));
  await page.goto(`${url}?lang=en`);
  await page.waitForFunction(() => typeof findMaximumModulePath === 'function' && hexagons.length === 7);
  assert.equal(await page.locator('#pathCount').textContent(), 'Number of enabled hexagons: 7');

  for (const value of ['2.5', '0', '21', '']) {
    await page.locator('#hexagonCount').fill(value);
    await expectAlert(page, () => page.locator('#generateBtn').click(), /1.*20/);
    assert.equal(await page.evaluate(() => hexagons.length), 7, `Invalid count ${JSON.stringify(value)} changed the array`);
  }
  await generate(page, '1e1');
  assert.equal(await page.evaluate(() => hexagons.length), 10, 'Exponent notation must be interpreted as a number');
  assert.equal(await page.locator('#pathCount').textContent(), 'Number of enabled hexagons: 10');
  await page.locator('#canvas').focus();
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('Space');
  assert.equal(await page.locator('#pathCount').textContent(), 'Number of enabled hexagons: 9');
  assert.match(await page.locator('#canvas').getAttribute('aria-label'), /2.*disabled/i);
  await page.locator('#solveBtn').click();
  let result = await routeSnapshot(page);
  assert.ok(result.path.length > 0 && result.path.every(id => id !== 2), 'Disabled module leaked into the stroke');
  assert.ok(result.path.every(id => result.enabled.includes(id)));

  await generate(page, 1);
  assert.match(await page.locator('#canvas').getAttribute('aria-label'), /1.*enabled/i);
  await page.locator('#solveBtn').click();
  assert.deepEqual((await routeSnapshot(page)).path, [1]);
  await page.locator('#clearBtn').click();
  assert.equal(await page.locator('#pathCount').textContent(), 'Number of enabled hexagons: 0');
  assert.doesNotMatch(await page.locator('#canvas').getAttribute('aria-label'), /selected module \d/i);
  await expectAlert(page, () => page.locator('#solveBtn').click(), /generate honeycomb/i);
  assert.ok(await page.locator('#pathInfo.is-error').count(), 'Missing-array alert must leave a visible error');

  await generate(page, 1);
  await page.locator('#canvas').focus();
  await page.keyboard.press('Space');
  assert.match(await page.locator('#canvas').getAttribute('aria-label'), /1.*disabled/i);
  await expectAlert(page, () => page.locator('#solveBtn').click(), /enable at least one/i);
  assert.ok(await page.locator('#pathInfo.is-error').count(), 'All-disabled alert must leave a visible error');

  await injectGraph(page, { ids: [1, 2, 3, 4], links: [[1, 2], [1, 3], [1, 4]] });
  await page.locator('#solveBtn').click();
  result = await routeSnapshot(page);
  assert.equal(new Set(result.path).size, 3, 'A branched cluster must show its maximum simple path');
  assert.ok(result.partial);
  assert.match(result.info, /3\s*\/\s*4/);
  assert.match(result.sequence, /Module order:/);
  assert.match(result.omitted, /Enabled modules outside this path:/);
  await page.locator('[data-language-select]').selectOption('zh-TW');
  assert.match(await page.locator('#pathInfo').textContent(), /3\s*\/\s*4/);
  assert.match(await page.locator('#pathOmitted').textContent(), /未納入/);
  await page.locator('[data-language-select]').selectOption('en');
  assert.equal(await page.locator('#pathInfo').textContent(), result.info, 'Language switching changed route coverage');
  assert.equal(await page.locator('#pathSequence').textContent(), result.sequence, 'Language switching changed route order');

  await injectGraph(page, { ids: [10, 20, 30, 40, 50, 60, 70, 80], disabled: [40], links: [[10, 20], [20, 30], [30, 40], [40, 50], [50, 60], [60, 70], [70, 80]] });
  await page.locator('#solveBtn').click();
  result = await routeSnapshot(page);
  assert.deepEqual([...new Set(result.path)].sort((a, b) => a - b), [50, 60, 70, 80]);
  assert.match(result.info, /4\s*\/\s*7/);

  await page.evaluate(() => {
    window.labTestLabels = [];
    const drawText = ctx.fillText.bind(ctx);
    ctx.fillText = function (text, ...args) { window.labTestLabels.push(text); return drawText(text, ...args); };
  });
  await injectGraph(page, { ids: [1, 2, 3], links: [] });
  await page.locator('#solveBtn').click();
  result = await routeSnapshot(page);
  assert.equal(result.path.length, 1);
  assert.match(result.info, /1\s*\/\s*3/);
  assert.ok(await page.evaluate(() => window.labTestLabels.includes('S:1')), 'An isolated route needs a visible start marker');

  await generate(page, 20);
  await page.locator('#solveBtn').click();
  await page.waitForFunction(() => pathAnimationProgress > 0 && pathAnimationProgress < displayedPath.length - 1);
  const redraw = await page.evaluate(() => {
    const before = { progress: pathAnimationProgress, version: pathAnimationVersion };
    drawHexagonGrid();
    canvas.dispatchEvent(new Event('focus'));
    canvas.dispatchEvent(new Event('blur'));
    window.dispatchEvent(new CustomEvent('solar-theme-change'));
    window.dispatchEvent(new CustomEvent('solar-language-change'));
    return { before, after: { progress: pathAnimationProgress, version: pathAnimationVersion } };
  });
  assert.deepEqual(redraw.after, redraw.before, 'Redrawing must preserve animation progress and generation');
  await page.waitForFunction(() => pathAnimationProgress === displayedPath.length - 1);
  result = await routeSnapshot(page);
  assert.equal(result.timers, 0, 'Completed route must release its animation timers');

  for (const reset of ['clear', 'generate', 'toggle']) {
    await generate(page, 20);
    await page.locator('#solveBtn').click();
    const version = await page.evaluate(() => pathAnimationVersion);
    if (reset === 'clear') await page.locator('#clearBtn').click();
    if (reset === 'generate') await generate(page, 3);
    if (reset === 'toggle') {
      await page.locator('#canvas').focus();
      await page.keyboard.press('Space');
    }
    result = await routeSnapshot(page);
    assert.equal(result.path, null, `${reset} retained a stale route`);
    assert.equal(result.timers, 0, `${reset} retained animation timers`);
    assert.ok(result.version > version, `${reset} did not invalidate the old animation`);
    assert.ok(await page.locator('#pathSequence').isHidden());
    assert.ok(await page.locator('#pathOmitted').isHidden());
  }

  await generate(page, 20);
  await page.locator('#solveBtn').click();
  await page.waitForFunction(() => pathAnimationProgress > 0 && pathAnimationProgress < displayedPath.length - 1);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.waitForFunction(() => pathAnimationProgress === displayedPath.length - 1 && pathAnimationTimers.length === 0);
  await generate(page, 20);
  await page.locator('#solveBtn').click();
  result = await routeSnapshot(page);
  assert.equal(result.progress, result.path.length - 1, 'Reduced-motion route must render immediately');
  assert.equal(result.timers, 0, 'Reduced-motion route must not schedule animation');
  await page.setViewportSize({ width: 320, height: 900 });
  await page.locator('#canvas').scrollIntoViewIfNeeded();
  // Use rendered center points to exercise the real pointer-to-canvas coordinate mapping.
  for (const index of [0, 9, 19]) {
    const target = await page.evaluate(index => {
      const hex = hexagons[index];
      const rect = canvas.getBoundingClientRect();
      return {
        id: hex.id,
        x: rect.left + canvas.clientLeft + (hex.centerX * sceneTransform.scale + sceneTransform.x) * canvas.clientWidth / canvas.width,
        y: rect.top + canvas.clientTop + (hex.centerY * sceneTransform.scale + sceneTransform.y) * canvas.clientHeight / canvas.height,
      };
    }, index);
    await page.mouse.click(target.x, target.y);
    assert.equal(await page.evaluate(id => hexagons.find(hex => hex.id === id).enabled, target.id), false, `Scaled pointer missed module ${target.id}`);
    assert.match(await page.locator('#canvas').getAttribute('aria-label'), new RegExp(`${target.id}.*disabled`));
    result = await routeSnapshot(page);
    assert.equal(result.path, null, 'Pointer toggle retained a stale route');
  }
  await context.close();

  let layouts = 0;
  for (const width of [320, 390, 541, 600, 768, 1440]) {
    for (const language of ['en', 'zh-TW']) {
      for (const theme of ['light', 'dark']) {
        const layoutContext = await browser.newContext({ viewport: { width, height: 900 }, colorScheme: theme, reducedMotion: 'reduce' });
        const layout = await layoutContext.newPage();
        layout.on('pageerror', error => errors.push(`${width}/${language}/${theme}: ${error.message}`));
        await layout.goto(`${url}?lang=${language}`);
        await layout.waitForFunction(() => hexagons.length === 7);
        await layout.locator('#solveBtn').click();
        assert.equal(await layout.locator('html').getAttribute('lang'), language);
        assert.equal(await layout.locator('html').getAttribute('data-theme'), theme);
        assert.ok(await layout.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), `Layout overflow at ${width}/${language}/${theme}`);
        const info = await layout.locator('#pathInfo').textContent();
        assert.match(info, /7\s*\/\s*7/);
        assert.match(info, language === 'en' ? /Maximum connected stroke path/ : /[\u3400-\u9fff]/);
        assert.ok(await layout.locator('#pathSequence').isVisible());
        await layoutContext.close();
        layouts++;
      }
    }
  }
  assert.deepEqual(errors, [], 'Array Lab emitted browser errors');
  console.log(`Array Lab browser checks passed: validation, maximum paths, disabled modules, animation lifecycle, reduced motion, accessible state, and ${layouts} localized responsive layouts.`);
} finally {
  if (browser) await browser.close();
  await new Promise(resolve => server.close(resolve));
}
