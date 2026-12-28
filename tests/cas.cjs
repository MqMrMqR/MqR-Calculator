'use strict';
const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

(async () => {
  const browser = await chromium.launch({ channel: 'chrome', headless: true });
  try {
    const page = await browser.newPage({ viewport: { width: 1280, height: 900 }, hasTouch: true });
    const errors = [],
      network = [];
    page.on('pageerror', (error) => errors.push(error.message));
    page.on('request', (r) => {
      if (/^https?:/.test(r.url())) network.push(r.url());
    });
    await page.context().setOffline(true);
    await page.goto(pathToFileURL(path.join(__dirname, '../site/index.html')).href);
    const read = () => page.locator('#readout').textContent();
    const pressKeys = (keys) => page.evaluate((list) => list.forEach(press), keys.split(' '));
    const tap = async (keys) => {
      for (const key of keys.split(' ')) await page.locator('[data-key="' + key + '"]').tap();
    };
    const select = (version) => page.locator('label[for="' + version + '-edition"]').click();
    const waitAnswer = () => page.waitForFunction(() => !calculator.cas?.busy, null, { timeout: 60000 });
    let checks = 0;
    async function check(keys, want) {
      if (keys) await pressKeys(keys);
      await waitAnswer();
      assert.equal(await read(), want, keys + ': ' + (await read()));
      checks++;
    }
    async function paste(expr) {
      await page.evaluate((text) => {
        const data = new DataTransfer();
        data.setData('text/plain', text);
        document.dispatchEvent(new ClipboardEvent('paste', { clipboardData: data, cancelable: true }));
      }, expr);
    }
    assert.equal(await page.title(), 'MqR Calculator');
    const mark = page.locator('#face .brand[aria-label="MqR"]');
    assert.ok(await mark.isVisible());
    assert.equal(await page.locator('.cas-legend').isVisible(), false);
    await check('6 × 9 =', '6×9 54');
    assert.equal(await page.evaluate(() => typeof window.mqrAssets), 'undefined');
    await select('mqr');
    assert.ok(await mark.isVisible());
    assert.ok(await page.locator('.cas-legend').isVisible());
    await check('', '');
    assert.equal(await page.evaluate(() => calculator.name), 'COMP');
    assert.equal(await page.evaluate(() => typeof window.mqrAssets), 'undefined');
    await check('8 × 7 =', '8×7 56');
    await check('ac', '');
    assert.equal(await page.locator('#guide summary').textContent(), 'CAS Guide');
    await page.locator('#guide summary').click();
    assert.ok(
      await page.evaluate(
        () =>
          document.documentElement.lang === 'en' &&
          getComputedStyle(document.querySelector('.notes')).direction === 'ltr' &&
          !/[\u0600-\u06ff]/u.test(document.body.innerHTML),
      ),
    );
    await page.locator('#guide summary').click();
    await tap('mode');
    assert.match(await read(), /4:CAS/);
    await tap('4 2 calc sq − 1 =');
    await select('main');
    await check('', '6×9 54');
    await pressKeys('mode');
    assert.match(await read(), /4:BASE-N/);
    await pressKeys('4');
    assert.equal(await page.evaluate(() => calculator.mode), 4);
    await select('mqr');
    await check('', '(X − 1)×(X + 1)');
    await check('=', 'Factor(X) X²−1');
    await check('del 9 =', '(X − 3)×(X + 3)');
    await check('shift 3 3 ans =', 'X^2 − 9');
    await check('shift 3 4 calc sq − 2 alpha calc 0 =', 'X=−sqrt(2)');
    await check('down', 'X=sqrt(2)');
    await check('sd', 'X=1.414213562');
    await check('shift 3 1 ans sq =', '2');
    await check('shift 3 5 calc shift sq =', '3×X^2');
    await check('shift 3 5 rcl 2 calc sq + alpha ) =', '2×Y');
    await check('shift 3 6 rcl 1 calc sq =', 'X^3/3+C');
    await check('shift 3 7 sin calc ) ÷ calc = 0 =', '1');
    await check('shift 3 8 1 calc + alpha sd alpha calc 3 = calc − alpha sd alpha calc 1 =', 'X=2');
    await check('down', 'Y=1');
    await check('shift 3 down 3 frac 1 right calc sq = 1 = eng =', 'π^2/6');
    await check('shift 3 down 4 calc sq = 0 = 1 =', '1/3');
    await check('sd', '0.3333333333');
    await check('shift 3 4 calc ÷ calc alpha calc 1 =', 'All except');
    await check('down', 'X≠0');
    await check('ac calc sq + 1 =', 'X=−i');
    await check('down', 'X=i');
    await check('shift 3 1 1 ÷ 0 =', 'Math ERROR');
    await check('ac del 2 =', '1/2');
    await check('shift 3 5 calc pow 4 right + calc sq =', '4×X^3 + 2×X');
    await pressKeys('shift 3 4');
    await page.keyboard.type('x^3-6x^2+11x-6');
    await page.keyboard.press('Enter');
    await check('', 'X=1');
    await check('down down', 'X=3');
    await pressKeys('shift 3 2');
    await paste('x^4-5x^2+4');
    await check('=', '(X − 2)×(X − 1)×(X + 1)×(X + 2)');
    await pressKeys('right');
    assert.ok(await page.evaluate(() => calculator.cas.offset > 0));
    await pressKeys('ac');
    await paste('x@2');
    await check('', 'Syntax ERROR');
    await pressKeys('ac');
    await paste('1+x');
    await check('=', 'X + 1');

    // Navigate the same natural fraction as on the physical keypad, including
    // both rows of powers, cancellation marks and all original domain holes.
    await pressKeys('on 1 frac 5 calc ( calc sq + 4 calc + 3 ) down ( calc − 6 ) ( calc sq − 9 ) =');
    const sample = '5×X×(X + 1)/(X^2 − 9×X + 18)';
    await check('', sample);
    await tap('calc');
    assert.match(await read(), /^Input 1\/19/);
    assert.equal(await page.evaluate(() => calculator.cas.maxOffset), 0);
    await tap('down down');
    await check('', 'Exclude 3/19 X≠−3,3,6');
    await check('down down down down', 'Group 7/19 X(X+1)+3(X+1)');
    await check('down down down down down down down', 'Common 14/19 X+3');
    await tap('down');
    const cancellation = await read();
    assert.equal(cancellation.split('strike((X+3))').length - 1, 2);
    await check('down', 'Reduced 16/19 (5X(X+1))/((X−6)(X−3))');
    await check('up', cancellation);
    await check('down down down down down', 'Result 19/19 (5X(X+1))/(X^(2)−9X+18)');
    await check('=', sample);
    await check('shift 3 5 calc sq =', '2×X');
    await check('shift 3 7 sin calc ) ÷ calc = 0 =', '1');
    await check('shift up', 'Hist d/dx #2 X²');
    await check('up', 'Hist Simp #1 (5X(X²+4X+3))/((X−6)(X²−9))');
    await check('=', sample);
    await check('shift down down', 'Hist Limit #3 sin(X)÷X');
    await check('=', '1');
    await check('ac up', 'Hist Limit #3 sin(X)÷X');
    await check('del down', 'Limit To 0');
    await check('del 2 up down', 'Limit To 2');
    await check('ac up up', 'Hist d/dx #2 X²');
    await check('calc down up', 'Input 1/7 X²');
    await check('ac', 'Hist d/dx #2 X²');
    await check('shift 3 1 ans + 1 =', '2×X + 1');
    await check('ac 7 3 up down', 'Simp(X) 73');
    await check('del del up', 'Hist Simp #4 Ans+1');
    await check('up up del + 1 up down', 'd/dx X²+1');
    await check('ac up up up', 'Hist d/dx #2 X²');
    await check('shift 3 up', 'Hist Simp #4 Ans+1');
    await check('shift 3 4 calc sq − 2 =', 'X=−sqrt(2)');
    await check('down', 'X=sqrt(2)');
    await check('calc up ac', 'X=sqrt(2)');
    await check('up', 'X=−sqrt(2)');
    await check('shift up', 'Hist Simp #4 Ans+1');
    await check('down =', 'X=−sqrt(2)');
    await check('shift 3 3 ( calc + 2 ) pow 5 =', 'X^5 + 10×X^4 + 40×X^3 + 80×X^2 + 80×X + 32');
    await pressKeys('calc down right');
    assert.ok(await page.evaluate(() => calculator.cas.step === 1 && calculator.cas.offset > 0));
    await pressKeys('up');
    assert.equal(await page.evaluate(() => calculator.cas.offset), 0);
    await check('ac ac', 'Expand(X) ');

    await check('shift 3 1 sqrt 7 2 =', '6×sqrt(2)');
    await check('calc down', 'Square 2/5 72=6²×2');
    await check('ac', '6×sqrt(2)');
    await check('ac calc + calc =', '2×X');
    await check('calc down', 'Collect 2/4 (1+1)X');
    await check('ac', '2×X');

    // Reversing the denominator changes the sign, never the excluded point.
    const opposite = '−X^2 − X×Y − Y^2';
    await check('ac frac calc shift sq − alpha sd shift sq down alpha sd − calc =', opposite);
    await check('calc down down', 'Exclude 3/9 X≠Y');
    await check('down down down', 'Flip sign 6/9 X−Y=−(Y−X)');
    await pressKeys('down');
    assert.equal((await read()).split('strike((Y−X))').length - 1, 2);
    assert.equal(await page.evaluate(() => calculator.cas.maxOffset), 0);
    await check('down', 'Reduced 8/9 −(X^(2)+XY+Y^(2))');
    await check('down', 'Result 9/9 −X^(2)−XY−Y^(2)');
    await check('ac', opposite);
    await check('ans + calc sq + calc alpha sd + alpha sd sq =', '0');

    // Five submissions of the screenshot problem should still give one
    // history entry. Walk the exact same nine pages using both input devices.
    const cubeKeys = 'frac calc shift sq − alpha sd shift sq down alpha sd − calc =';
    await pressKeys('on 1');
    let firstSteps;
    for (let i = 0; i < 5; i++) {
      await check((i ? 'ac ' : '') + cubeKeys, opposite);
      const trace = await page.evaluate(() => ({
        history: calculator.records.length,
        steps: calculator.cas.steps,
      }));
      assert.equal(trace.history, 1);
      assert.equal(trace.steps.length, 9);
      if (i === 0) firstSteps = trace.steps;
      else assert.deepEqual(trace.steps, firstSteps);
      if (i === 0) await tap('up');
      else await page.keyboard.press('ArrowUp');
      await check('', 'Reduced 8/9 −(X^(2)+XY+Y^(2))');
      await tap('up');
      assert.match(await read(), /^Cancel 7\/9/);
      await check('up', 'Flip sign 6/9 X−Y=−(Y−X)');
      await check('up up up up up', 'Input 1/9 (X³−Y³)/(Y−X)');
      await check('ac', opposite);
    }
    const repeatedCubes = 'Hist Simp #1 ×5 (X³−Y³)/(Y−X)';
    await check('ac up', repeatedCubes);
    await check('up down calc down ac', repeatedCubes);
    await check('=', opposite);
    await page.keyboard.press('k');
    await check('', 'Input 1/9 (X³−Y³)/(Y−X)');
    await check('right', 'Domain 2/9 Y−X≠0');
    await check('left ac', opposite);
    await check('down', 'Input 1/9 (X³−Y³)/(Y−X)');
    await check('ac ac ' + cubeKeys + ' up', 'Reduced 8/9 −(X^(2)+XY+Y^(2))');
    await check('ac ac ' + cubeKeys + ' calc', 'Input 1/9 (X³−Y³)/(Y−X)');
    await check('ac ac 1 ÷ 2 + 1 ÷ 3 =', '5/6');
    await check('calc', 'Input 1/5 1÷2+1÷3');
    await check('down', 'Common D 2/5 D=6');
    await check('down', 'Scale 3/5 (3)/(6)+(2)/(6)');
    await check('down', 'Combine 4/5 (3+2)/(6)');
    await check('down', 'Result 5/5 (5)/(6)');
    await check('ac ac calc sq + 1 =', 'X^2 + 1');
    await check('calc', 'No change X^(2)+1');
    await check('up down ac', 'X^2 + 1');
    await check('shift 3 4 calc ÷ calc alpha calc 1 =', 'All except');
    assert.ok(
      await page.evaluate(() =>
        calculator.cas.steps.every((step) => step.title !== 'Root' && literal(step.exact) !== 'X=0'),
      ),
    );
    // Repeated problems must not evict a different problem's symbolic Ans.
    for (let i = 0; i < 32; i++) await check('shift 3 1 1 + 2 =', '3');
    await check('ac up', 'Hist Simp #5 ×32 1+2');
    await check('ac down =', opposite);
    await check('shift 3 1 ans + calc sq + calc alpha sd + alpha sd sq =', '0');

    // The keypad, power template and pasted text can encode the same
    // operations differently. Keep the latest editable input and one count.
    await check('on 1 ' + cubeKeys, opposite);
    await check('ac 4 + 5 =', '9');
    await check('ac frac calc pow 3 right − alpha sd pow 3 right down alpha sd − calc =', opposite);
    await check('ac up', 'Hist Simp #2 ×2 (X^(3)−Y^(3))/(Y−X)');
    await check('up', 'Hist Simp #1 4+5');
    for (const expr of ['(x^3-y^3)/(y-x)', '(x³-y³)/(y-x)', '(x^(3)-y^(3))/(y-x)']) {
      await paste(expr);
      await check('=', opposite);
      assert.equal(await page.evaluate(() => calculator.records.length), 2);
      await check('up', 'Reduced 8/9 −(X^(2)+XY+Y^(2))');
      await check('ac', opposite);
    }
    await check('ac up', 'Hist Simp #2 ×5 (X^(3)−Y^(3))÷(Y−X)');
    await check('del', 'Simp(X) (X^(3)−Y^(3))÷(Y−X)');
    // Queue SHIFT ▲ in the same event turn as =. It must skip the duplicate
    // and consume SHIFT even if the worker has not returned a result yet.
    await check('= shift up', 'Hist Simp #1 4+5');
    assert.equal(await page.evaluate(() => calculator.mod), '');
    await check('down', 'Hist Simp #2 ×6 (X^(3)−Y^(3))÷(Y−X)');
    await check('calc down', 'Domain 2/9 Y−X≠0');
    await check('ac up =', '9');
    await check('shift 3 1 ans + 1 =', '10');
    await check('ac ans + 1 =', '11');
    await check('ac up', 'Hist Simp #4 Ans+1');
    await check('up =', '10');
    // Equal results alone do not make different inputs the same problem.
    await check('on 1 calc ÷ calc =', '1');
    await check('ac 1 =', '1');
    await check('ac 2 ÷ 2 =', '1');
    await check('ac frac 2 down 2 =', '1');
    await check('ac up', 'Hist Simp #3 ×2 (2)/(2)');
    await check('up', 'Hist Simp #2 1');
    await check('up', 'Hist Simp #1 X÷X');
    await check('= shift up', '1');
    // Do not collapse distinct grouping, fields or Ans values, even when
    // the final answer is unchanged. A failed calculation never counts.
    await check('on 1 ( 1 + 2 ) + 3 =', '6');
    await check('ac 1 + ( 2 + 3 ) =', '6');
    await check('ac 1 ÷ 0 =', 'Math ERROR');
    await check('ac ac up', 'Hist Simp #2 1+(2+3)');
    await check('shift 3 7 6 = 1 =', '6');
    await check('ac 6 = 2 =', '6');
    await check('ac up', 'Hist Limit #4 6');
    await check('shift 3 1 2 =', '2');
    await check('ac ans sq =', '4');
    await check('ac neg 2 =', '−2');
    await check('ac ans sq =', '4');
    await check('ac up', 'Hist Simp #8 Ans²');

    // Radicals on the keypad select a real odd root. Bound-variable checks
    // still apply after the symbolic engine has cancelled a common factor.
    await check('shift 3 1 shift sqrt neg 8 =', '−2');
    await check('shift 3 1 shift pow 5 right neg 3 2 =', '−2');
    await check('shift 3 1 logbase 0 right 2 =', 'Math ERROR');
    await check('ac ac shift 3 1 logbase 1 right 2 =', 'Math ERROR');
    await check('ac ac shift 3 1 logbase 2 right 8 =', '3');
    await check('shift 3 1 shift logbase calc ÷ calc right 0 right 1 =', 'Math ERROR');
    await check('ac ac shift 3 1 shift integral calc ÷ calc right 0 =', 'Math ERROR');
    await check('ac ac shift 3 1 shift integral calc sq right 3 =', '6');
    await check('shift 3 4 sin calc ) ÷ calc alpha calc 0 =', 'X=π×n');
    await check('down', 'n≠0');
    // The readout combines both rows. Check that ≠ actually sits next to 0 on the LCD.
    const inequality = await page.evaluate(() => {
      const rows = [];
      for (let y = 16; y <= 22; y++) {
        let bits = 0;
        for (let x = 84; x < 89; x++)
          bits = 2 * bits + Number(ctx.getImageData(x * 10 + 4, y * 10 + 4, 1, 1).data[3] > 0);
        rows.push(bits);
      }
      return rows;
    });
    assert.deepEqual(inequality, [1, 2, 31, 4, 31, 8, 16]);
    checks++;
    await check('shift 3 1 ans =', 'No Ans');
    await check('ac ac sin calc ) ÷ sin calc ) =', '1');
    await check('calc down', 'Domain 2/3 sin(X)≠0');
    await check('down', 'Result 3/3 1');
    await check('ac', '1');

    const cases = [
      ['simplify', ['1/tan(pi/2)'], 'Math ERROR'],
      ['simplify', ['1/(tan(pi/2)+1)'], 'Math ERROR'],
      ['subst', ['x^0', '0'], 'Math ERROR'],
      ['subst', ['tan(x)^(-1)', 'pi/2'], 'Math ERROR'],
      ['solve', ['sin(x)*x/x=0'], ['X=π×n', 'n≠0']],
      ['solve', ['sin(x)/x=0'], ['X=π×n', 'n≠0']],
      ['solve', ['sin(x)/(x-pi)=0'], ['X=π×n', 'n≠1']],
      ['solve', ['tan(x)=0'], ['X=π×n']],
      ['solve', ['sin(x)*sin(x)/sin(x)=0'], ['No real root']],
      ['system', ['x/x=1', 'y/y=1'], ['X≠0', 'Y≠0']],
      ['system', ['x/x=1', 'y=2'], ['Y=2', 'X≠0']],
      ['system', ['x+y=2', 'x+y=2'], ['X=2 − Y', 'Y free']],
      ['system', ['x*y=1', 'x*y=1'], ['X=1/Y', 'Y≠0']],
      ['system', ['x/x=1', 'x=0'], ['No solution']],
      ['subst', ['x/x', '0'], 'Math ERROR'],
      ['subst', ['(x-1)^2/(x-1)', '1'], 'Math ERROR'],
      ['subst', ['(x-1)^2/(x-1)', '3'], ['2']],
      ['subst', ['(x^2-1)/(x-1)', '1'], 'Math ERROR'],
      ['limit', ['(x^2-1)/(x-1)', '1'], ['2']],
      ['limit', ['x/x', '0'], ['1']],
      ['sum', ['x/x', '0', '1'], 'Math ERROR'],
      ['sum', ['(x-1)^2/(x-1)', '1', '3'], 'Math ERROR'],
      ['sum', ['(2x-1)/(2x-1)', '0', '1'], ['2']],
      ['sum', ['x/x', '1', '5'], ['5']],
      ['simplify', ['exp(1)+E'], ['E + e']],
      ['solve', ['x+E=0'], ['X=−E']],
      ['simplify', ['x^2+2x+1'], ['(X + 1)^2']],
      ['simplify', ['(x+1)^2-(x-1)^2'], ['4×X']],
      ['simplify', ['(xz-4z)/(z^2(4-x))'], ['−1/Z']],
      ['expand', ['2(x+1)'], ['2×X + 2']],
      ['simplify', ['(x^3-y^3)/(x-y)'], ['X^2 + X×Y + Y^2']],
      ['simplify', ['(x^3-y^3)/(y-x)'], [opposite]],
      ['simplify', ['(x^2-y^2)/(y-x)'], ['−X − Y']],
      ['simplify', ['(x^3+y^3)/(x+y)'], ['X^2 − X×Y + Y^2']],
      ['simplify', ['(x^2-1)/(x-1)'], ['X + 1']],
      ['factor', ['x^3-8'], ['(X − 2)×(X^2 + 2×X + 4)']],
      ['expand', ['(x+2)^3'], ['X^3 + 6×X^2 + 12×X + 8']],
      ['solve', ['sin(x)=1/2'], ['X=2×π×n + π/6', 'X=2×π×n + 5×π/6']],
      ['solve', ['(x-1)^2/(x-1)=0'], ['No solution']],
      ['diff', ['ln(x^2+1)'], ['2×X/(X^2 + 1)']],
      ['integral', ['x*exp(x)'], ['(X − 1)×exp(X)+C']],
      ['limit', ['1/x', '0'], ['No limit', 'L=−∞', 'R=∞']],
      ['limit', ['(1+1/x)^x', 'inf'], ['e']],
      ['system', ['x+y+z=6', 'x-y=-1', 'z=3'], ['X=1', 'Y=2', 'Z=3']],
      ['apart', ['(2x+3)/(x^2-1)'], ['−1/(2×(X + 1)) + 5/(2×(X − 1))']],
      ['series', ['exp(x)', '0', '4'], ['X^4/24 + X^3/6 + X^2/2 + X + 1']],
      ['sum', ['1/x^2', '1', 'inf'], ['π^2/6']],
      ['area', ['sin(x)', '0', 'pi'], ['2']],
      ['nth', ['sin(x)', '3'], ['−cos(X)']],
      ['subst', ['x^2+1', 'sqrt(2)'], ['3']],
      ['trig', ['sin(x)^2+cos(x)^2'], ['1']],
      ['join', ['1/x+1/(x+1)'], ['(2×X + 1)/(X^2 + X)']],
      ['nth', ['x', '13'], 'Range ERROR'],
    ];
    for (const [op, expr, want] of cases) {
      const actual = await page.evaluate(
        async ({ op, expr }) => {
          const result = await symbolicEngine.run({ op, fields: expr.map(casTokens) });
          if (result.answers) {
            const seen = new Set();
            for (const step of result.steps) {
              const key = literal(step.exact).replaceAll('^(2)', '²').replaceAll('^(3)', '³');
              if (seen.has(key)) throw Error('Duplicate page in ' + op + ' ' + expr + ' ' + key);
              seen.add(key);
            }
            if (!result.steps?.length || result.steps.at(-1).title !== 'Result')
              throw Error(op + ' steps missing');
            for (const step of result.steps) {
              if (!expressionBox(step.exact).w) throw Error(op + ' empty step');
            }
          }
          return result.answers?.map((v) => v.label + v.plain) ?? result.error;
        },
        { op, expr },
      );
      assert.deepEqual(actual, want, op + ' ' + JSON.stringify(actual));
      checks++;
    }
    // A previously clicked summary must not intercept Enter or reopen on
    // mobile while the user is working through a problem with the keyboard.
    await page.setViewportSize({ width: 390, height: 844 });
    await page.locator('#guide summary').click();
    await page.locator('#guide summary').click();
    await tap('shift 3 1');
    await page.keyboard.type('x^2+2x+1');
    await page.keyboard.press('Enter');
    await check('', '(X + 1)^2');
    assert.equal(await page.locator('#guide[open]').count(), 0);
    await page.locator('#guide summary').click();
    await page.keyboard.press('Escape');
    await check('', '(X + 1)^2');
    await page.locator('#guide summary').click();
    await paste('x+x');
    await page.keyboard.press('Enter');
    await check('', '2×X');
    assert.equal(await page.locator('#guide[open]').count(), 0);
    await page.keyboard.press('k');
    await page.keyboard.press('ArrowDown');
    await check('', 'Collect 2/4 (1+1)X');
    await page.setViewportSize({ width: 1280, height: 900 });
    await check('shift 3 1 2 + 3 =', '5');
    await page.keyboard.type('^2');
    await page.keyboard.press('Enter');
    await check('', '25');
    await check('ac 5 =', '5');
    await page.keyboard.type('!');
    await page.keyboard.press('Enter');
    await check('', '120');
    await check('shift ( =', '6/5');
    await check('ac 5 =', '5');
    await check('shift sq =', '125');
    await check('ac 1 ÷ 0 =', 'Math ERROR');
    await check('shift ac', 'MqMr');
    await check('on', '');
    await pressKeys('shift 3 6 calc sq = ac');
    await check('', '∫dx X²');
    await check('=', 'X^3/3+C');
    await check('shift ac', 'MqMr');
    await select('main');
    await check('mode 1 shift ac', 'MqMr');
    await select('mqr');
    await page.waitForTimeout(580);
    assert.equal(await page.locator('#glass.off').count(), 1);
    await check('on', '');
    assert.equal(await page.evaluate(() => calculator.name), 'COMP');
    await check('1 + 2 =', '1+2 3');
    await pressKeys('shift 3');
    assert.match(await read(), /2:Factor/);
    for (const [width, height] of [
      [320, 568],
      [390, 844],
      [768, 1024],
      [1280, 900],
      [1920, 1080],
    ]) {
      await page.setViewportSize({ width, height });
      const locations = () =>
        page.evaluate(() =>
          [...document.querySelectorAll('.picker label, #guide summary, #face')].map((element) =>
            element.getBoundingClientRect().toJSON(),
          ),
        );
      const initial = await locations();
      await select('main');
      assert.deepEqual(await locations(), initial, 'Main controls moved at ' + width);
      await select('mqr');
      assert.deepEqual(await locations(), initial, 'MqR controls moved at ' + width);
      assert.ok(await page.evaluate(() => document.querySelector('#glass').getAnimations().length <= 1));
      checks += 3;
      const ok = await page.evaluate(() => {
        const frame = document.querySelector('main').getBoundingClientRect();
        const controls = document.querySelector('.editions').getBoundingClientRect();
        return (
          (controls.bottom <= frame.top || controls.left >= frame.right) &&
          document.documentElement.scrollWidth <= innerWidth &&
          document.documentElement.scrollHeight <= innerHeight + 1
        );
      });
      assert.ok(ok, 'layout ' + width);
      checks++;
    }
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await select('main');
    assert.equal(await page.evaluate(() => document.querySelector('#glass').getAnimations().length), 0);
    checks++;
    assert.deepEqual(errors, []);
    assert.deepEqual(network, []);
    console.log(checks + ' MqR checks passed, offline');
  } finally {
    await browser.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
