'use strict';
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const root = path.resolve(__dirname, '../site');
const source = ['math-engine', 'editor', 'calculator']
  .map((s) => fs.readFileSync(path.join(root, s + '.js'), 'utf8'))
  .join('\n');
const { Calculator, literal, resultTokens } = vm.runInNewContext(
  source + '\n;({Calculator,literal,resultTokens})',
  { math: require('../site/vendor/math.js') },
);
let passed = 0;
function run(sequence) {
  const c = new Calculator();
  for (const id of sequence.split(' ')) {
    try {
      c.key(id);
    } catch (ex) {
      c.fail(ex);
    }
  }
  return c;
}
function check(sequence, want, property = 'result') {
  const c = run(sequence);
  const actual =
    property === 'text'
      ? c.ed.text
      : property === 'display'
        ? literal(resultTokens(c.result, c))
        : property === 'solution'
          ? c.solution.x
          : property === 'cell'
            ? c.grid.rows.at(-1).at(-1)
            : c[property];
  const description = sequence + ' = ' + String(actual) + ' (expected ' + want + ') ' + (c.message || '');
  if (typeof want === 'number')
    assert.ok(typeof actual === 'number' && Math.abs(actual - want) <= 1e-10 * Math.abs(want), description);
  else assert.equal(actual, want, description);
  passed++;
}
for (const [seq, v] of [
  ['6 × 9 =', 54],
  ['9 shift sq =', 729],
  ['frac 6 down 9 =', 2 / 3],
  ['2 + 3 × 4 =', 14],
  ['( 2 + 3 ) × 4 =', 20],
  ['2 ( 3 + 4 ) =', 14],
  ['neg 3 sq =', -9],
  ['2 pow 3 right + 4 =', 12],
  ['sqrt 2 5 =', 5],
  ['shift sqrt 2 7 =', 3],
  ['shift pow 3 right 8 =', 2],
  ['logbase 2 right 8 =', 3],
  ['log 1 0 0 =', 2],
  ['ln alpha exp =', 1],
  ['shift log 3 =', 1000],
  ['3 inv =', 1 / 3],
  ['shift frac 2 right 1 right 3 =', 7 / 3],
  ['1 0 0 × 5 shift ( =', 5],
  ['2 dms 3 dms 4 dms =', 2 + 3 / 60 + 4 / 3600],
  ['shift hyp neg 3 =', 3],
  ['sin 3 0 =', 0.5],
  ['shift sin 1 =', 90],
  ['cos 6 0 =', 0.5],
  ['tan 4 5 =', 1],
  ['shift mode 4 sin shift exp ÷ 2 =', 1],
  ['shift mode 5 sin 1 0 0 =', 1],
  ['hyp 1 0 =', 0],
  ['5 shift inv =', 120],
  ['1 0 shift × 3 =', 720],
  ['5 shift ÷ 2 =', 10],
  ['1 . 2 exp 3 =', 1200],
  ['1 − 0 . 9 − 0 . 1 =', 0],
  ['0 . 1 + 0 . 2 − 0 . 3 =', 0],
  ['7 shift rcl neg ac alpha neg × 2 =', 14],
  ['5 mem ac 2 shift mem ac rcl mem', 3],
  ['6 × 9 = ÷ 3 =', 18],
  ['6 × 9 = ac ans + 1 =', 55],
  ['2 + 3 = 4 + 5 = up', 5],
  ['2 + 3 = left del 5 =', 7],
  ['2 alpha ) + 3 calc 4 =', 11],
  ['integral alpha ) sq right 0 right 3 =', 9],
  ['shift integral alpha ) sq right 3 =', 6],
  ['shift logbase alpha ) right 1 right 5 =', 15],
  ['shift 7 2 8 =', 299792458],
  ['1 shift 8 0 1 =', 2.54],
  ['1 0 0 shift 8 3 8 =', 212],
  ['shift + 3 shift ) 4 ) =', 5],
  ['mode 3 1 2 = 4 = 6 = ac shift 1 4 2 =', 4],
  ['mode 3 1 2 = 4 = 6 = ac shift 1 3 2 =', 12],
  ['mode 3 1 1 = 2 = 3 = ac shift 1 5 1 0 =', 0.5],
  ['mode 4 log 1 1 + 1 =', 4],
  ['mode 4 pow 1 tan + 1 =', 32],
  ['mode 4 6 shift 3 1 3 =', 2],
  ['mode 5 3 1 = 5 = 6 = =', -2],
  ['mode 5 3 1 = 5 = 6 = = =', -3],
  ['mode 5 1 1 = 1 = 5 = 1 = neg 1 = 1 = =', 3],
  ['mode 5 4 1 = neg 6 = 1 1 = neg 6 = =', 3],
  ['mode 6 1 5 1 = 2 = 3 = 4 = ac shift 4 7 shift 4 3 ) =', -2],
  ['mode 8 1 2 3 = 4 = ac shift hyp shift 5 3 ) =', 5],
  ['mode 8 1 2 1 = 2 = shift 5 2 2 2 3 = 4 = ac shift 5 3 shift 5 7 shift 5 4 =', 11],
])
  check(seq, v);
for (const [seq, v] of [
  ['frac 6 down 9 =', '(2)/(3)'],
  ['frac 6 right 9 = sd', '0.6666666667'],
  ['sqrt 2 =', '√(2)'],
  ['shift exp ÷ 6 =', '(π)/(6)'],
  ['sqrt 2 right + 2 =', '2+√(2)'],
  ['mode 2 ( 1 + eng ) sq =', '2i'],
  ['mode 4 log 1 1 + 1 =', '0000000000000100'],
  ['shift mode 6 2 8 ÷ 3 =', '2.67'],
  ['shift mode 7 4 2 0 0 0 =', '2.000×10^(3)'],
  ['shift 7 0 1 =', '1.672621898×10^(−27)'],
])
  check(seq, v, 'display');
check('alpha neg alpha dms', 'AB', 'text');
check('9 shift sq', '9³', 'text');
check('mode', 'mode', 'menu');
check('shift mode down', 'setup2', 'menu');
check('shift mode down up', 'setup', 'menu');
check('shift ac 1', false, 'on');
check('shift ac on', true, 'on');
check('alpha ) sq − 2 shift calc 1 =', Math.SQRT2, 'solution');
check('9 = ac alpha ) sq − 4 shift calc 1 = ac ans =', 2);
// Sampling only at quarter turns used to give 0 and 360 for these integrals.
check('integral sin 2 alpha ) ) sq right 0 right 3 6 0 =', 180);
check('integral cos 4 alpha ) ) right 0 right 3 6 0 =', 0);
check('integral sin 2 alpha ) ) sq right 3 6 0 right 0 =', -180);
check('integral sqrt alpha ) right right 0 right 1 =', 2 / 3);
check('integral shift ln neg 1 0 0 0 0 0 0 alpha ) right right 0 right 1 =', 1e-6);
check('integral shift hyp alpha ) − 0 . 3 right right 0 right 1 =', 0.29);
check('shift mode 4 integral sin alpha ) ) right 0 right shift exp =', 2);
check('integral 1 ÷ alpha ) right neg 1 right 1 =', 'Math ERROR', 'message');
check('shift integral 1 ÷ alpha ) right 0 =', 'Math ERROR', 'message');
check('shift integral shift hyp alpha ) right right 0 =', 'Math ERROR', 'message');
check('shift integral shift sqrt alpha ) right right 0 =', 'Math ERROR', 'message');
check('shift mode 4 shift integral sin 1 0 0 0 0 alpha ) ) right 0 =', 10000);
check('shift integral alpha ) sq + 2 right 0 =', 0);
check('shift integral alpha ) pow 4 right right 0 =', 0);
check('shift mode 4 shift integral sin alpha ) ) right 0 =', 1);
check('shift mode 4 shift integral sin alpha ) ) right 1 0 0 0 0 0 0 =', Math.cos(1e6));
check('shift integral 1 ÷ alpha ) right 1 exp neg 5 =', -1e10);
check('sin 1 8 0 0 ) =', 0);
check('cos 9 0 0 9 0 ) =', 0);
check('tan 9 0 0 9 0 ) =', 'Math ERROR', 'message');
check('shift mode 5 cos 1 0 0 1 0 0 ) =', 0);
check('shift − 1 shift ) 9 0 ) =', 0);
check('sin 1 exp neg 1 5 right ) =', 1e-15 * Math.PI / 180);
check('mode 7 alpha ) sq = 1 = 5 = 1 =', 25, 'cell');
check('1 ÷ 0 =', 'Math ERROR', 'message');
check('sqrt neg 1 =', 'Math ERROR', 'message');
check('2 + =', 'Syntax ERROR', 'message');
check('tan 9 0 =', 'Math ERROR', 'message');
for (let i = 1; i <= 40; i++) {
  const code = String(i).padStart(2, '0').split('').join(' ');
  assert.ok(Number.isFinite(run('shift 7 ' + code + ' =').result));
  passed++;
  assert.ok(Number.isFinite(run('1 shift 8 ' + code + ' =').result));
  passed++;
}
check('0 pow 0 =', 'Math ERROR', 'message');
check('3 shift log 2 =', 300);
check('shift mode 2 3 frac 1 frac 2 =', 3.5);
check('shift mode 2 3 frac 1 frac 2 = shift sd', '3⌟1⌟2', 'display');
check('shift mode 2 integral alpha ) sq shift ) 0 shift ) 3 ) =', 9);
check('mode 4 1 5 × 3 7 = pow', '0000022B', 'display');
check('mode 4 1 5 × 3 7 = log', '0000001000101011', 'display');
check('mode 4 1 5 × 3 7 = ln', '00000001053', 'display');
const regression = 'mode 3 2 1 = 2 = 3 = up up up right 3 = 5 = 7 = ac ';
check(regression + '4 shift 1 5 5 =', 9);
check(regression + '9 shift 1 5 4 =', 4);
// Sequences from the second recording, including the keys pressed after each menu.
check('mode 3 ac', 3, 'mode');
assert.equal(run('mode 3 ac shift 1 2').grid.kind, 'stats');
passed++;
check('mode 4 9 + 9 =', 18);
check('mode 6 1 down', 'dimM2', 'menu');
check('mode 6 1 down up', 'dimM', 'menu');
check('mode 6 1 9', 'dimM', 'menu');
for (let n = 1; n <= 9; n++) {
  const matrix = run('mode 6 1 ' + (n > 6 ? 'down ' + (n - 6) : n)).grid;
  assert.deepEqual(
    [matrix.rows.length, matrix.columns.length],
    [3 - Math.floor((n - 1) / 3), 3 - ((n - 1) % 3)],
  );
  passed++;
}
const example = run('mode 6 1 5 9 = 8 = 7 = 6 =');
assert.equal(JSON.stringify(example.vars.MatA), '[[9,8],[7,6]]');
assert.deepEqual([example.grid.x, example.grid.y], [1, 1]);
passed += 2;
const coefficients = run('mode 5 1 9 = 2 2 = down left up');
assert.deepEqual([coefficients.grid.x, coefficients.grid.y, coefficients.grid.rows[0][1]], [1, 0, 22]);
passed++;
coefficients.key('ac');
assert.equal(JSON.stringify(coefficients.grid.rows), '[[0,0,0],[0,0,0]]');
passed++;
const vector = run('mode 8 1 1 9 = 9 = left left');
assert.deepEqual([vector.grid.x, ...vector.vars.VctA], [0, 9, 9, 0]);
passed++;
const sigma = 'shift logbase 2 up 8 down 8 8 right right';
check(sigma, 'Σ(2,88,8)', 'text');
check(sigma + ' =', 'Argument ERROR', 'message');
check('shift logbase 2 up 8 down 1 right right =', 16);
check('9 . 1 ÷ 9 =', '(91)/(90)', 'display');
check('9 . 1 ÷ 9 = sd', '1.011111111', 'display');
check('9 . 1 ÷ 9 = ac 6 6 ac up', '(91)/(90)', 'display');
const replay = '2 + 3 = 4 + 5 = 6 × 7 = ';
check(replay + 'up up', 5);
check(replay + 'up up down down', 42);
check(replay + 'ac up', 42);
check(replay + 'ac down', 5);
check(replay + 'ac 7 3 up down', '73', 'text');
check(replay + 'up left 1 up', '4+51', 'text');
check(replay + 'ac 2 del up', 42);
check(replay + 'ac frac 1 down 2 up 3', '(13)/(2)', 'text');
check(replay + 'ac alpha ) up', 'X', 'text');
// Continuing a recalled answer must use that answer, even after newer calculations.
check('9 = 4 = up × 2 =', 18);
check('9 = 4 = ac down sq =', 81);
check('5 shift rcl neg ac 2 = ac rcl neg + 2 =', 7);
const polarReplay = run('shift + 3 shift ) 4 ) = 2 = up');
assert.equal(polarReplay.pair[0], 'r');
assert.equal(polarReplay.pair[1], 5);
assert.ok(Math.abs(polarReplay.pair[3] - 53.13010235415598) < 1e-10);
passed += 3;

// Repeating = after a radix conversion must not read decimal 10 as binary 10.
check('mode 4 1 0 = log =', '0000000000001010', 'display');
check('mode 4 log 1 0 = sq =', 2);
check('mode 4 1 0 = log left + 1 =', 11);
check('mode 4 1 0 = log 1 = up', '10', 'display');

check('shift mode 6 2 1 . 0 0 5 =', '1.01', 'display');
check('shift mode 6 2 neg 2 . 6 7 5 =', '−2.68', 'display');
check('shift mode 6 2 neg 0 . 0 0 1 =', '0.00', 'display');
check('shift mode 7 3 1 . 0 0 5 =', '1.01×10^(0)', 'display');
check('log 2 shift ) 8 ) =', 3);
check('log 2 shift ) 8 shift ) 1 ) =', 'Syntax ERROR', 'message');
check('alpha . 1 shift ) 3 shift ) 5 ) =', 'Syntax ERROR', 'message');
for (const keys of [
  'logbase 0 right 2 =',
  'logbase 1 right 2 =',
  'log 0 shift ) 2 ) =',
  'shift pow 0 right 1 =',
  '1 ÷ 0 inv =',
  '1 ÷ ( 1 ÷ 0 ) =',
  'sqrt neg 1 right sq =',
])
  check(keys, 'Math ERROR', 'message');
check('mode 2 sqrt neg 1 right sq =', -1);

const largeStats = 'mode 3 1 1 0 0 0 0 0 0 0 0 = 1 0 0 0 0 0 0 0 1 = ac shift 1 4 ';
check(largeStats + '3 =', 0.5);
check(largeStats + '4 =', Math.SQRT1_2);
const weighted = 'shift mode down 4 1 mode 3 1 1 = 5 = up up right ';
check(weighted + '3 = 1 = ac shift 1 4 3 =', Math.sqrt(3));
check(weighted + '0 = 1 = ac shift 1 6 1 =', 5);
check(weighted + 'neg 2 =', 'Math ERROR', 'message');
check(weighted + '1 . 5 =', 'Math ERROR', 'message');
check('mode 5 1 1 = 1 = 2 = 2 = 2 = 4 = =', 'Math ERROR', 'message');
// A small quadratic root must survive cancellation in the usual formula.
const largeQuadratic = 'mode 5 3 1 = 1 0 0 0 0 0 0 0 0 = 1 = =';
check(largeQuadratic, -1e-8);
check(largeQuadratic + ' down', -1e8);
check('mode 5 3 1 = 0 = 0 = =', 0);
check('mode 5 3 1 = 0 = 1 = =', 'i', 'display');
check('mode 5 3 1 = neg 2 = 1 = =', 1);
check('mode 3 3 1 = 2 = up up right 1 = 2 = ac shift 1 5 1 =', 'Math ERROR', 'message');
const fit = 'mode 3 3 1 = 2 = 3 = up up up right 6 = 1 7 = 3 4 = ac shift 1 5 ';
check(fit + '1 =', 1);
check(fit + '2 =', 2);
check(fit + '3 =', 3);
check('mode 5 1 1 = 1 = 2 = 2 = 2 = 7 = =', 'Math ERROR', 'message');
check('mode 5 2 1 = 2 = 3 = 4 = 2 = 4 = 6 = 8 = 0 = 0 = 1 = 2 = =', 'Math ERROR', 'message');
check('mode 5 2 1 = 0 = 0 = 4 = 0 = 1 = 0 = 3 = 0 = 0 = 1 = 2 = = = =', 2);
check('1 ÷ 3 + 1 ÷ 3 + 1 ÷ 3 − 1 =', 0);
check('0 . 3 ÷ 0 . 1 − 3 =', 0);
check('0 . 1 × 3 − 0 . 3 =', 0);
check('1 exp neg 2 0 right + 1 exp neg 2 0 =', 2e-20);
check('mode shift ac', false, 'on');
check('1 ÷ 0 = shift ac', false, 'on');
check('1 ÷ 0 = shift ac on 2 + 3 =', 5);
console.log(passed + ' checks passed');
