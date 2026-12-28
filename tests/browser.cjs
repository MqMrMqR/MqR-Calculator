const { chromium } = require('playwright');
(async () => {
  const browser = await chromium.launch({ channel: 'chrome', headless: true });
  try {
    const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
    page.on('pageerror', (e) => console.error(e.stack));
    page.on('console', (msg) => {
      if (msg.type() === 'error') console.error(msg.text());
    });
    const click = async (ids) => {
      for (const id of ids.split(' ')) await page.locator('[data-key="' + id + '"]').click();
    };
    await page.goto('http://127.0.0.1:9910/');
    const errors = [];
    page.on('pageerror', (ex) => errors.push(ex.message));
    const touch = await browser.newPage({
      viewport: { width: 390, height: 844 },
      deviceScaleFactor: 2,
      isMobile: true,
      hasTouch: true,
    });
    touch.on('pageerror', (ex) => errors.push(ex.message));
    await touch.goto('http://127.0.0.1:9910/');
    for (const [width, height] of [
      [320, 568],
      [360, 800],
      [390, 844],
      [768, 1024],
      [1366, 768],
      [1920, 1080],
    ]) {
      await page.setViewportSize({ width, height });
      const info = await page.evaluate(() => {
        const keys = [...document.querySelectorAll('button')];
        let miss = [];
        for (const b of keys) {
          let box = b.querySelector('.cap').getBoundingClientRect(),
            x = box.left + box.width / 2,
            y = box.top + box.height / 2;
          if (document.elementFromPoint(x, y) !== b) miss.push(b.dataset.key);
        }
        return {
          keys: keys.length,
          miss,
          overflow:
            document.documentElement.scrollHeight > innerHeight + 1 ||
            document.documentElement.scrollWidth > innerWidth + 1,
        };
      });
      console.log(width, height, info);
      if (info.miss.length || info.overflow || info.keys !== 50)
        errors.push('layout ' + width + JSON.stringify(info));
    }
    const tap = async (seq) => {
      for (const id of seq.split(' ')) await touch.locator('[data-key="' + id + '"]').tap({ timeout: 3000 });
      return touch.locator('#readout').textContent();
    };
    for (let [sequence, want] of [
      ['6 × 9 =', '6×9 54'],
      ['ac alpha neg alpha dms', 'AB'],
      ['ac 9 shift sq', '9³'],
      ['ac frac 6 right 9 =', '(6)/(9) (2)/(3)'],
      ['sd', '(6)/(9) 0.6666666667'],
      ['mode 2 ( 1 + eng ) sq =', '(1+i)² 2i'],
      ['mode 1 shift mode 4 sin shift exp ÷ 2 =', 'sin(π÷2 1'],
    ]) {
      const got = await tap(sequence);
      console.log('tap', sequence, got);
      if (got !== want) errors.push(got + ' != ' + want);
    }
    for (const [sequence, want] of [
      ['mode 6', 'Matrix? 1:MatA 2:MatB 3:MatC'],
      ['1 down', 'MatA(m×n) m×n? 1:1×3 2:1×2 3:1×1'],
      ['mode 8 1', 'VctA(m) m? 1:3 2:2'],
      ['mode 7', 'f(X)='],
      ['mode 1 shift logbase 2 up 8 down 8 8 right right =', 'Argument ERROR'],
      ['ac 9 . 1 ÷ 9 =', '9.1÷9 (91)/(90)'],
      ['ac 6 6 ac up', '9.1÷9 (91)/(90)'],
    ]) {
      const got = await tap(sequence);
      if (got !== want) errors.push(got + ' != ' + want);
    }
    if ((await tap('shift ac')) !== 'MqMr') errors.push('shutdown mark');
    await touch.waitForTimeout(580);
    if (!(await touch.locator('#glass.off').count())) errors.push('off state');
    await tap('on');
    await touch.waitForTimeout(300);
    if (await touch.locator('#glass.off').count()) errors.push('on state');
    await click('ac');
    await page.keyboard.type('12+4');
    await page.keyboard.press('Enter');
    if ((await page.locator('#readout').textContent()) !== '12+4 16') errors.push('keyboard');
    // Check the actual LCD pixels. A correct text readout can still hide
    // the bottom half of a limit when the answer occupies the last row.
    const limitRows = await page.evaluate(() => {
      'ac integral sin 2 X ) sq right 0 right 3 6 0 ='.split(' ').forEach(press);
      const rows = [];
      for (let y = 13; y < 22; y++) {
        let bits = 0;
        for (let x = 7; x < 12; x++)
          bits = 2 * bits + Number(ctx.getImageData(x * 10 + 4, y * 10 + 4, 1, 1).data[3] > 0);
        if (bits) rows.push(bits);
      }
      return rows;
    });
    if (limitRows.join() !== '14,17,17,17,17,14') errors.push('Clipped integral lower bound');
    const fade = await page.evaluate(async () => {
      const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
      const read = (x, y) =>
        document
          .getElementById('lcd')
          .getContext('2d')
          .getImageData(x * 10 + 4, y * 10 + 4, 1, 1).data[3];
      press('mode');
      await pause(365);
      // upper left corner of the first MODE badge, outside the blinking cursor
      const initial = read(6, 0);
      press('4');
      const start = performance.now();
      let observations = [];
      for (let ms of [0, 40, 85, 135, 190, 240, 325, 395]) {
        await pause(Math.max(0, ms - performance.now() + start));
        observations.push([Math.round(performance.now() - start), read(6, 0), read(78, 11)]);
      }
      return { initial, observations };
    });
    const trace = fade.observations.map((point) => point[1]);
    console.log('MODE to Dec, old pixel opacity', trace);
    if (
      fade.initial !== 255 ||
      trace.at(-1) !== 0 ||
      !trace.some((v) => v > 0 && v < 255) ||
      trace.some((v, i) => i > 0 && v > trace[i - 1]) ||
      fade.observations.at(-1)[2] !== 255
    )
      errors.push('LCD transition did not settle correctly');
    console.log('Errors:', errors);
    if (errors.length) process.exitCode = 1;
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
