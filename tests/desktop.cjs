'use strict';
const { chromium } = require('playwright');
const { spawn, execFileSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { setTimeout: wait } = require('node:timers/promises');
const assert = require('node:assert/strict');

(async () => {
  const profile = fs.mkdtempSync(path.join(os.tmpdir(), 'mqr-test-'));
  const exe = process.argv[2] || path.join(__dirname, '../desktop/target/release/mqr-calculator.exe');
  const app = spawn(exe, [], {
    stdio: 'inherit',
    env: {
      ...process.env,
      WEBVIEW2_USER_DATA_FOLDER: profile,
      WEBVIEW2_ADDITIONAL_BROWSER_ARGUMENTS: '--remote-debugging-port=0',
    },
  });
  const exited = new Promise((resolve) => app.once('exit', resolve));
  let browser;
  try {
    const portFile = path.join(profile, 'EBWebView', 'DevToolsActivePort');
    for (let i = 0; i < 150 && !fs.existsSync(portFile) && app.exitCode === null; i++) await wait(100);
    assert.equal(app.exitCode, null, 'App stopped before startup');
    const port = Number(fs.readFileSync(portFile, 'utf8').split('\n')[0]);
    browser = await chromium.connectOverCDP('http://127.0.0.1:' + port);
    const context = browser.contexts()[0];
    const page = context.pages()[0] || (await context.waitForEvent('page'));
    page.setDefaultTimeout(10000);
    page.on('pageerror', (e) => console.error(e.message));
    page.on('console', (msg) => {
      if (msg.type() === 'error') console.error(msg.text());
    });
    await page.waitForURL('http://tauri.localhost/**', { waitUntil: 'load' });
    assert.equal(await page.title(), 'MqR Calculator');
    const shot = async () => {
      if (process.env.MQR_SHOT) await page.screenshot({ path: process.env.MQR_SHOT, omitBackground: true });
    };
    await page.locator('.control.close').waitFor();
    await context.setOffline(true);
    assert.equal(await page.locator('#keys button').count(), 50);
    const layout = await page.evaluate(() => {
      const box = (selector) => document.querySelector(selector).getBoundingClientRect();
      return {
        clear: [document.documentElement, document.body].every(
          (el) => getComputedStyle(el).backgroundColor === 'rgba(0, 0, 0, 0)',
        ),
        fits:
          box('#face').bottom <= innerHeight + 1 &&
          box('.editions').bottom < box('#face').top &&
          box('.close').right <= innerWidth,
      };
    });
    assert.deepEqual(layout, { clear: true, fits: true });
    const nativeCheck = (check) =>
      execFileSync(
        'powershell.exe',
        ['-NoProfile', '-File', path.join(__dirname, 'window.ps1'), String(app.pid), check],
        { stdio: 'inherit', windowsHide: true },
      );
    const positions = () =>
      page.evaluate(() =>
        [...document.querySelectorAll('.picker label, #guide summary, .control, #face')].map((el) => {
          const { x, y, width, height } = el.getBoundingClientRect();
          return [x, y, width, height];
        }),
      );
    const controls = await positions();
    const width = () => page.evaluate(() => innerWidth);
    const initial = await width();
    const checkSize = async (target) => {
      await page.waitForFunction((w) => Math.abs(innerWidth - w) <= 1, target);
      const [w, h, right] = await page.evaluate(() => [
        innerWidth,
        document.querySelector('#face').getBoundingClientRect().height,
        document.querySelector('.close').getBoundingClientRect().right,
      ]);
      assert.ok(Math.abs((w * 1298) / 618 - h) < 3 && right <= w, 'aspect ratio and toolbar at ' + w);
    };
    await page.locator('#guide summary').click();
    assert.ok(await page.locator('.main-guide').isVisible());
    await page.keyboard.press('Escape');
    await page.locator('.pin').click();
    await page.locator('.pin[aria-pressed=true]').waitFor();
    nativeCheck('Pinned');
    await page.locator('.smaller').click();
    await checkSize(Math.max(224, initial - 24));
    await page.locator('.larger').click();
    await checkSize(initial);
    await page.keyboard.press('Control+-');
    await checkSize(Math.max(224, initial - 24));
    await page.keyboard.press('Control+0');
    await checkSize(initial);
    const edge = await page.locator('.resize-edge').boundingBox();
    const x = edge.x + edge.width / 2;
    const y = edge.y + edge.height / 2;
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x, y - 100);
    await page.mouse.up();
    await checkSize(Math.max(224, initial - 48));
    for (let i = 0; i < 8; i++) await page.keyboard.press('Control+-');
    await checkSize(224);
    const small = await positions();
    await page.locator('[for=mqr-edition]').click();
    assert.deepEqual(await positions(), small);
    await page.locator('[for=main-edition]').click();
    await page.keyboard.press('Control+0');
    await checkSize(initial);
    console.log('Zoom buttons, shortcut, drag, minimum size and reset passed');
    const read = () => page.locator('#readout').textContent();
    const tap = async (keys) => {
      for (const key of keys.split(' ')) await page.locator('[data-key="' + key + '"]').click();
    };
    await tap('6 × 9 =');
    assert.equal(await read(), '6×9 54');
    await page.locator('[for=mqr-edition]').click();
    assert.deepEqual(await positions(), controls);
    await page.locator('#guide summary').click();
    assert.ok(await page.locator('.notes').isVisible());
    await page.keyboard.press('Escape');
    await tap('mode 4 2 calc sq − 1 =');
    await page.waitForFunction(() => !calculator.cas?.busy, null, { timeout: 60000 });
    console.log('CAS', await read());
    assert.equal(await read(), '(X − 1)×(X + 1)');
    await tap('calc');
    const step = await read();
    await tap('down');
    const next = await read();
    assert.match(step, /1\/3/);
    assert.match(next, /2\/3/);
    console.log('Steps', step, next);
    await page.locator('[for=main-edition]').click();
    assert.equal(await read(), '6×9 54');
    await page.locator('[for=mqr-edition]').click();
    assert.equal(await read(), next);
    await page.keyboard.press('ArrowDown');
    assert.match(await read(), /3\/3/);
    await wait(450);
    nativeCheck('Pinned');
    await shot();
    await page.locator('.pin').click();
    await page.locator('.pin[aria-pressed=false]').waitFor();
    nativeCheck('Unpinned');
    await page.locator('.minimize').click();
    nativeCheck('Restore');
    assert.match(await read(), /3\/3/);
    await page.locator('.close').click();
    assert.equal(await Promise.race([exited, wait(4000).then(() => 'timeout')]), 0);
    console.log('Desktop checks passed');
  } finally {
    if (app.exitCode === null) app.kill();
    if (browser) await browser.close().catch(() => {});
    await exited;
    await wait(850);
    await fs.promises
      .rm(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 250 })
      .catch((e) => console.warn('Test profile still in use', e.code));
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
