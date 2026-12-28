'use strict';
// The LCD has 96 columns, 31 data rows and a separate annunciator strip.
// Glyph rows are five-bit masks. The small face is also used in exponents.
const masks = {
  0: '0e11111111110e',
  1: '040c040404040e',
  2: '0e11010204081f',
  3: '1f02040201110e',
  4: '02060a121f0202',
  5: '1f101e0101110e',
  6: '0608101e11110e',
  7: '1f010204080808',
  8: '0e11110e11110e',
  9: '0e11110f01020c',
  A: '0e11111f111111',
  B: '1e11111e11111e',
  C: '0e11101010110e',
  D: '1e11111111111e',
  E: '1f10101e10101f',
  F: '1f10101e101010',
  G: '0e11101711110e',
  H: '1111111f111111',
  I: '0e04040404040e',
  J: '0702020202120c',
  K: '11121418141211',
  L: '1010101010101f',
  M: '111b1515111111',
  N: '11191915131311',
  O: '0e11111111110e',
  P: '1e11111e101010',
  Q: '0e11111115120d',
  R: '1e11111e141211',
  S: '0f10100e01011e',
  T: '1f040404040404',
  U: '1111111111110e',
  V: '11111111110a04',
  W: '1111111515150a',
  X: '11110a040a1111',
  Y: '11110a04040404',
  Z: '1f01020408101f',
  a: '00000e010f110f',
  b: '1010161911111e',
  c: '00000e1110110e',
  d: '01010d1311110f',
  e: '00000e111f100e',
  f: '0609081c080808',
  g: '00000f110f010e',
  h: '10101619111111',
  i: '04000c0404040e',
  j: '0200060202120c',
  k: '10101214181412',
  l: '0c04040404040e',
  m: '00001a15151515',
  n: '00001619111111',
  o: '00000e1111110e',
  p: '00001e111e1010',
  q: '00000f110f0101',
  r: '00001619101010',
  s: '00000f100e011e',
  t: '08081c08080906',
  u: '0000111111130d',
  v: '00001111110a04',
  w: '0000111115150a',
  x: '0000110a040a11',
  y: '000011110f010e',
  z: '00001f0204081f',
  '+': '0004041f040400',
  '−': '0000001f000000',
  '×': '00110a040a1100',
  '÷': '0004001f000400',
  '=': '00001f001f0000',
  '/': '00010204081000',
  '(': '02040808080402',
  ')': '08040202020408',
  '[': '0e08080808080e',
  ']': '0e02020202020e',
  π: '00001f0a0a0a13',
  '∠': '0001020408101f',
  '√': '01010202140c04',
  '∫': '03040404040418',
  Σ: '1f10080408101f',
  '!': '04040404040004',
  '?': '0e110102040004',
  '%': '18190204081303',
  '°': '0e0a0e00000000',
  '′': '06040400000000',
  '″': '0a0a0000000000',
  ':': '000c0c000c0c00',
  '.': '00000000000c0c',
  ',': '00000000000c08',
  "'": '0c040800000000',
  ';': '000c0c00000c08',
  '#': '0a0a1f0a1f0a0a',
  _: '0000000000001f',
  '^': '040a1100000000',
  '~': '00000915020000',
  '→': '0004021f020400',
  '◀': '0103070f070301',
  '▶': '10181c1e1c1810',
  '◁': '01030509050301',
  '▷': '10181412141810',
  '²': '0c1204081e0000',
  '³': '1c020c021c0000',
  '⁴': '040c141e040000',
  '⁻': '00000e00000000',
  '¹': '040c04040e0000',
  '₀': '00000e0a0a0a0e',
  '₁': '0000040c04040e',
  '₂': '00001c0204081e',
  '⌟': '0000000001011f',
  σ: '00000f1212120c',
  μ: '00001212121d10',
  θ: '0e11111f11110e',
  α: '00000915121609',
  λ: '1804040a0a1111',
  γ: '000011110a0404',
  Φ: '041f15151f0404',
  ε: '00000e100c100e',
  '∞': '00000a15150a00',
  '≠': '01021f041f0810',
  '≤': '0102040804021f',
  '<': '01020408040201',
  ζ: '1f020408100e02',
  '≈': '00091600091600',
  ħ: '08081c080a0d0b',
  ʳ: '00060a08080000',
  ᵍ: '0e0a0e020c0000',
  ȳ: '1f0011110f010e',
  ' ': '00000000000000',
  '·': '0000000c0c0000',
  '𝑥': '0000190a040a13',
};
const large = {
  0: '0e111111111111110e',
  1: '040c0404040404040e',
  2: '0e110101020408101f',
  3: '0e110101060101110e',
  4: '0202060a12121f0202',
  5: '1f1010101e0101110e',
  6: '060810101e1111110e',
  7: '1f0101020204040808',
  8: '0e1111110e1111110e',
  9: '0e1111110f0101020c',
  '(': '020408080808080402',
  ')': '080402020202020408',
  '+': '000404041f04040400',
  '×': '0011110a040a111100',
  '÷': '000004001f00040000',
  X: '1111110a040a111111',
  Y: '1111110a0404040404',
  A: '0e1111111f11111111',
  B: '1e1111111e1111111e',
  C: '0e111010101010110e',
  D: '1c121111111111121c',
  e: '00000e11111f10110e',
  f: '060908081c08080808',
  E: '1f1010101e1010101f',
  F: '1f1010101e10101010',
  M: '111b15151111111111',
  c: '00000e11101010110e',
  o: '00000e11111111110e',
  s: '00000f10100e01011e',
  i: '04000c04040404040e',
  n: '000016191111111111',
  '.': '000000000000000c0c',
  ',': '0000000000000c0c08',
};
const lcd = document.querySelector('#lcd'),
  glass = document.querySelector('#glass'),
  readout = document.querySelector('#readout'),
  strip = document.querySelector('#status');
const ink = '#29265d';
// Compose the requested frame separately from the image actually present on the LCD.
// A rapid second key press takes its starting frame from the partially faded display.
function makeBuffer() {
  const canvas = document.createElement('canvas');
  canvas.width = lcd.width;
  canvas.height = lcd.height;
  return canvas.getContext('2d');
}
const ctx = makeBuffer(),
  prior = makeBuffer(),
  panel = lcd.getContext('2d');
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
let pendingFrame = 0;
function transferFrame(immediate = false) {
  cancelAnimationFrame(pendingFrame);
  const { width, height } = lcd;
  prior.clearRect(0, 0, width, height);
  prior.drawImage(lcd, 0, 0);
  const start = performance.now();
  const duration = immediate || reducedMotion.matches ? 0 : 310;
  function tick(time) {
    const age = Math.max(0, time - start);
    const done = age >= duration;
    panel.clearRect(0, 0, width, height);
    if (!done) {
      // Vol 2 at 19.5 and 100.3 seconds. Pixels darken more quickly than they clear.
      panel.globalAlpha = (1 - age / duration) ** 3;
      panel.drawImage(prior.canvas, 0, 0);
    }
    panel.globalAlpha = done ? 1 : 1 - 0.8 * (1 - Math.min(age / 68, 1)) ** 2;
    panel.drawImage(ctx.canvas, 0, 0);
    panel.globalAlpha = 1;
    pendingFrame = done ? 0 : requestAnimationFrame(tick);
  }
  tick(start);
}
let caret = null,
  blink = true,
  blinkTimer;
function rect(x, y, w = 1, h = 1, inverse = false) {
  x = Math.round(x);
  y = Math.round(y);
  if (y >= 31 || x + w <= 0 || y + h <= 0) return;
  if (inverse) {
    ctx.clearRect(x * 10, y * 10, w * 10, h * 10);
    return;
  }
  ctx.fillStyle = ink;
  for (let u = 0; u < w; u++) for (let v = 0; v < h; v++) ctx.fillRect((x + u) * 10, (y + v) * 10, 9.45, 9.45);
}
// Six-row digits in fraction fields, limits and the editor's bottom readout.
const compact = [
  '0e111111110e',
  '040c0404040e',
  '0e110204081f',
  '1e010601110e',
  '02060a121f02',
  '1f101e01110e',
  '0e101e11110e',
  '1f0102040808',
  '0e110e11110e',
  '0e11110f020c',
];
function glyph(c, x, y, big = false, invert = false) {
  if (c === '-') c = '−';
  const pattern = (big === 'compact' ? compact[c] : big && large[c]) || masks[c] || masks['?'];
  const top = y + (big === true && pattern.length === 14 ? 1 : 0);
  for (let j = 0; j < pattern.length; j += 2) {
    const row = parseInt(pattern.slice(j, j + 2), 16);
    for (let i = 0; i < 5; i++) if (row & (16 >> i)) rect(x + i, top + j / 2, 1, 1, invert);
  }
}
function textAt(str, x, y, big = false, invert = false) {
  for (const c of String(str)) {
    if (c === '̄') {
      rect(x - 6, y, 5, 1, invert);
      continue;
    }
    if (c === '̂') {
      rect(x - 4, y, 1, 1, invert);
      rect(x - 5, y + 1, 1, 1, invert);
      rect(x - 3, y + 1, 1, 1, invert);
      continue;
    }
    if (c === 'ŷ') {
      glyph('y', x, y, big, invert);
      rect(x + 2, y, 1, 1, invert);
      rect(x + 1, y + 1, 1, 1, invert);
      rect(x + 3, y + 1, 1, 1, invert);
      x += 6;
      continue;
    }
    glyph(c, x, y, big, invert);
    x += 6;
  }
}
const widthText = (s) => [...s].filter((c) => c !== '̄' && c !== '̂').length * 6;
const block = (w, u, d, draw) => ({ w, u, d, draw });
function word(s, small = false) {
  if (small && /^\d+$/.test(s)) return block(widthText(s), 3, 2, (x, y) => textAt(s, x, y - 3, 'compact'));
  const h = small ? 3 : 4;
  return block(widthText(s), h, h, (x, y) => textAt(s, x, y - h, !small));
}
function rowBox(pieces) {
  const w = pieces.reduce((n, p) => n + p.w, 0);
  return block(w, Math.max(0, ...pieces.map((p) => p.u)), Math.max(0, ...pieces.map((p) => p.d)), (x, y) => {
    for (const p of pieces) {
      p.draw(x, y);
      x += p.w;
    }
  });
}
function raised(b) {
  const dy = 3 + b.d;
  return block(b.w, b.u + dy, 0, (x, y) => b.draw(x, y - dy));
}
function fraction(a, b) {
  const w = Math.max(a.w, b.w) + 2;
  return block(w, 2 + a.u + a.d, 2 + b.u + b.d, (x, y) => {
    a.draw(x + Math.floor((w - a.w + 1) / 2), y - 2 - a.d);
    rect(x, y, w - 1);
    b.draw(x + Math.floor((w - b.w + 1) / 2), y + 2 + b.u);
  });
}
function radical(b, power) {
  const gap = power ? power.w : 0;
  return block(gap + b.w + 6, Math.max(b.u + 2, power ? power.u + power.d + 2 : 0), b.d, (x, y) => {
    if (power) power.draw(x, y - 2 - power.d);
    x += gap;
    rect(x, y, 2);
    rect(x + 1, y + 1);
    rect(x + 2, y + 2, 1, Math.max(1, b.d - 1));
    rect(x + 3, y + b.d - 3, 1, 3);
    rect(x + 4, y - b.u - 2, 1, b.u + b.d);
    rect(x + 5, y - b.u - 2, b.w + 1);
    b.draw(x + 6, y);
  });
}
function bounds(kind, fn, from, to, compact) {
  if (kind === 'sum') {
    // Limits sit above and below sigma. Widen the stack to accommodate X= and its value.
    const width = Math.max(12 + from.w, to.w, 10);
    const top = compact ? 5 : Math.max(5, fn.u),
      bottom = compact ? 5 : Math.max(5, fn.d);
    const up = Math.max(fn.u, top + 2 + to.u + to.d);
    const down = Math.max(fn.d, bottom + 1 + Math.max(6, from.u + from.d));
    return block(width + fn.w + 12, up, down, (x, y) => {
      const center = x + Math.floor(width / 2);
      const left = center - 4;
      rect(left, y - 5, 8);
      rect(left, y + 4, 8);
      rect(left + 7, y - 4);
      rect(left + 7, y + 3);
      for (let i = 0; i < 8; i++) rect(left + 1 + Math.min(i, 7 - i), y - 4 + i);
      to.draw(center - Math.floor(to.w / 2), y - top - 2 - to.d);
      const end = center - Math.floor((12 + from.w) / 2);
      textAt('𝑥=', end, y + bottom + 1);
      from.draw(end + 12, y + bottom + 1 + from.u);
      const arg = x + width;
      textAt('(', arg, y - 4, true);
      fn.draw(arg + 6, y);
      textAt(')', arg + 6 + fn.w, y - 4, true);
    });
  }
  const w = Math.max(from.w, to.w);
  const h = compact ? 10 : 13, gap = compact ? 4 : 6;
  const up = Math.max(h, fn.u, gap + to.u + to.d);
  const down = Math.max(h, fn.d, gap + from.u + from.d);
  return block(w + 7 + fn.w + 24, up, down, (x, y) => {
    rect(x + 3, y - h + 1, 1, 2 * h - 1);
    rect(x + 4, y - h, 2);
    rect(x + 6, y - h + 1);
    rect(x + 1, y + h, 2);
    rect(x, y + h - 1);
    const left = x + 7;
    from.draw(left, y + gap + from.u);
    to.draw(left, y - gap - to.d);
    textAt('(', left + w, y - 4, true);
    fn.draw(left + w + 6, y);
    textAt(')dX', left + w + 6 + fn.w, y - 4, true);
  });
}
function tokenBox(t, small, ed) {
  if (typeof t === 'string') {
    if (t.startsWith('const:')) t = symbols[+t.slice(6)];
    if (t.startsWith('conv:')) t = conversion(+t.slice(5));
    if (t.startsWith('stat:')) t = t.slice(5);
    if (t.startsWith('base:')) t = { 2: 'b', 8: 'o', 10: 'd', 16: 'h' }[t.slice(5)];
    if (t === '°d') t = '°';
    if (t === '(−)') t = '−';
    if (t === '²' || t === '³' || t === '⁻¹')
      return raised(word(t === '²' ? '2' : t === '³' ? '3' : '−1', true));
    if (t.includes('⁻¹('))
      return rowBox([word(t.slice(0, -3), small), raised(word('−1', true)), word('(', small)]);
    return word(t, small);
  }
  const child = (i, mini = small) => expressionBox(t.f[i], mini, ed, true);
  switch (t.k) {
    case 'tinyPow': {
      const digits = t.f[0].join('');
      return block(4 * digits.length, 5, 0, (x, y) => tinyText(digits, x, y - 5));
    }
    case 'strike': {
      const factor = child(0, true);
      return block(factor.w, factor.u, factor.d, (x, y) => {
        factor.draw(x, y);
        for (let i = 0; i < factor.w; i++) {
          const line = y + factor.d - Math.round(((factor.u + factor.d) * i) / Math.max(1, factor.w - 1));
          rect(x + i, line - 1, 1, 1, true);
          rect(x + i, line);
        }
      });
    }
    case 'mixed':
      return rowBox([child(0), fraction(child(1, true), child(2, true))]);
    case 'frac':
      return fraction(child(0, true), child(1, true));
    case 'pow':
      return raised(child(0, true));
    case 'sqrt':
      return radical(child(0));
    case 'cbrt':
      return radical(child(0), word('3', true));
    case 'root':
      return radical(child(1), child(0, true));
    case 'abs': {
      const b = child(0);
      return block(b.w + 4, b.u, b.d, (x, y) => {
        rect(x, y - b.u, 1, b.u + b.d + 1);
        b.draw(x + 2, y);
        rect(x + b.w + 2, y - b.u, 1, b.u + b.d + 1);
      });
    }
    case 'logbase': {
      const sub = child(0, true);
      return rowBox([
        word('log', small),
        block(sub.w, 0, 7, (x, y) => sub.draw(x, y + 4)),
        word('('),
        child(1),
        word(')'),
      ]);
    }
    case 'deriv':
      return rowBox([
        fraction(word('d', true), word('dx', true)),
        word('('),
        child(0),
        word(')'),
        word('X=', true),
        child(1, true),
      ]);
    case 'sum':
    case 'integral':
      return bounds(t.k, child(0), child(1, true), child(2, true), small && !ed);
  }
}
function expressionBox(tokens, small = false, ed = null, slot = false) {
  const parts = [];
  for (let i = 0; i <= tokens.length; i++) {
    if (ed?.field === tokens && ed.at === i) {
      const h = small ? 3 : 4,
        empty = !tokens.length && slot;
      parts.push(
        block(empty ? 6 : 1, h, small ? 2 : h, (x, y) => {
          const height = small ? 6 : 9;
          caret = [x, y - h, empty ? 5 : 2, height];
          if (ed.insert || ed.overwrite) caret = [x, y - h + height - 1, 5, 1];
          if (!blink && empty) {
            rect(x, y - h, 5);
            rect(x, y - h + height - 1, 5);
            rect(x, y - h, 1, height - 1);
            rect(x + 4, y - h, 1, height - 1);
          }
        }),
      );
    }
    if (i < tokens.length) parts.push(tokenBox(tokens[i], small, ed));
  }
  if (!parts.length && slot) {
    const h = small ? 3 : 4;
    const height = small ? 6 : 9;
    return block(6, h, small ? 2 : h, (x, y) => {
      rect(x, y - h, 5);
      rect(x, y - h + height - 1, 5);
      rect(x, y - h, 1, height - 1);
      rect(x + 4, y - h, 1, height - 1);
    });
  }
  return rowBox(parts);
}
const indicators = [
  ['S', 0],
  ['A', 3.1],
  ['M', 6.4],
  ['STO', 10],
  ['RCL', 16.6],
  ['STAT', 22.5],
  ['CMPLX', 31],
  ['MAT', 41.5],
  ['VCT', 48],
  ['D', 54],
  ['R', 57.1],
  ['G', 60.2],
  ['FIX', 63.8],
  ['SCI', 69.2],
  ['Math', 77.1],
  ['▼', 86],
  ['▲', 89],
  ['Disp', 93],
];
for (const [s, pos] of indicators) {
  const el = document.createElement('span');
  el.textContent = s;
  el.style.left = pos + '%';
  strip.append(el);
}
function statusBar(c) {
  const m = c.menu,
    active = new Set();
  const cas = c.mode === 9;
  const marker = strip.children[5];
  const legend = cas ? 'CAS' : 'STAT';
  if (marker.textContent !== legend) marker.textContent = legend;
  if (cas && (!m || casMenu(m))) {
    active.add('CAS');
    if (m === 'cas1') {
      active.add('▼');
      if (c.records.length) active.add('▲');
    }
    if (m === 'cas2') active.add('▲');
    if (!m && c.cas) {
      active.add('R');
      active.add('Math');
      if (c.cas.step !== null || c.cas.replay) active.add('Disp');
      if (c.casDirection(-1)) active.add('▲');
      if (c.casDirection(1)) active.add('▼');
    }
    if (c.mod) active.add(c.mod === 'shift' ? 'S' : 'A');
  } else if (!m || m === 'const' || m === 'conv') {
    if (c.mode !== 4) active.add(c.settings.angle);
    active.add(c.settings.format.toUpperCase());
    if (c.natural) active.add('Math');
    active.add({ 2: 'CMPLX', 3: 'STAT', 6: 'MAT', 8: 'VCT' }[c.mode]);
    if (c.vars.M !== 0) active.add('M');
    if (c.mod) active.add({ shift: 'S', alpha: 'A', sto: 'STO', rcl: 'RCL' }[c.mod]);
    if (c.pending.length) active.add('Disp');
    if (c.replayIndex('up') >= 0 || (c.solIndex > 0 && c.solutions)) active.add('▲');
    if (c.replayIndex('down') >= 0 || (c.solutions && c.solIndex < c.solutions.length - 1)) active.add('▼');
  }
  if (m === 'setup' || m === 'base' || m === 'dimM') active.add('▼');
  if (m === 'setup2' || m === 'base2' || m === 'dimM2') active.add('▲');
  [...strip.children].forEach((el) => {
    el.className =
      (active.has(el.textContent) ? 'on ' : '') +
      (['S', 'A', 'D', 'R', 'G'].includes(el.textContent) ? 'badge' : '');
  });
}
function drawMenu(c) {
  const list = c.menus(),
    mode = ['mode', 'cas1', 'cas2'].includes(c.menu);
  const draw = (s, x, y) => {
    if (mode) {
      rect(x, y, 7, 7);
      const numbers = [
        [4, 12, 4, 4, 14],
        [14, 1, 14, 16, 31],
        [30, 1, 14, 1, 30],
        [2, 6, 10, 31, 2],
        [31, 16, 30, 1, 30],
        [14, 16, 30, 17, 14],
        [31, 1, 2, 4, 4],
        [14, 17, 14, 17, 14],
      ];
      numbers[Number(s[0]) - 1].forEach((bits, j) => {
        for (let k = 0; k < 5; k++) if (bits & (16 >> k)) rect(x + 1 + k, y + 1 + j, 1, 1, true);
      });
      textAt(s.slice(2), x + 9, y);
    } else textAt(c.menu === 'type' ? s.replace('.', '·') : s, x, y);
  };
  list.forEach((s, i) => {
    if (Array.isArray(s)) s.forEach((v, j) => draw(v, j * 48, i * 8));
    else draw(s, 0, i * 8);
  });
  if (c.menu === 'contrast') {
    rect(15, 19, 65);
    rect(15 + 6 * c.settings.contrast, 17, 4, 5);
  }
  return list.flat().join(' ');
}
// Five-dot figures in the data editors have their own typeface.
// Coordinates below are in the 96 x 31 dot area, excluding the mode strip.
const tiny = {
  0: '75557',
  1: '26222',
  2: '71747',
  3: '71717',
  4: '55711',
  5: '74717',
  6: '74757',
  7: '71111',
  8: '75757',
  9: '75717',
  a: '03135',
  b: '44656',
  c: '03443',
  d: '11353',
  A: '25755',
  B: '65656',
  C: '34443',
  X: '55255',
  Y: '55222',
  F: '74644',
  R: '65655',
  E: '74647',
  Q: '75573',
  O: '75557',
  N: '57555',
  '(': '24442',
  ')': '21112',
  '−': '00700',
  '+': '02720',
  '.': '00002',
  ',': '00024',
  ' ': '00000',
  n: '00655',
  s: '03461',
  e: '02563',
  r: '00344',
  '▶': '46664',
  '◀': '13331',
};
function tinyText(s, x, y, invert = false) {
  for (const ch of s) {
    const rows = tiny[ch] ?? '71202';
    for (let j = 0; j < 5; j++) {
      const bits = Number(rows[j]);
      for (let i = 0; i < 3; i++) if (bits & (4 >> i)) rect(x + i, y + j, 1, 1, invert);
    }
    x += 4;
  }
}
function gridNumber(v, settings) {
  if (v == null) return '';
  if (typeof v !== 'number') return String(v);
  let s = String(+v.toPrecision(6));
  if (s.length > 6) {
    for (let p = 5; p >= 1; p--) {
      s = String(+v.toPrecision(p)).replace('e+', 'E').replace('e', 'E');
      if (s.length <= 6) break;
    }
  }
  return s.replace('-', '−').replace('.', settings.comma ? ',' : '.');
}
function cellValue(g, row, col, settings) {
  let value = g.rows[row]?.[col];
  if (g.columns[col] === 'FREQ' && g.rows[row]?.[0] != null) value ??= 1;
  return gridNumber(value, settings);
}
function drawGrid(c) {
  const g = c.grid;
  const sheet = g.kind === 'stats' || g.kind === 'table';
  const equation = g.kind === 'coeff';
  const visible = Math.min(3, g.columns.length),
    count = Math.min(3, g.rows.length);
  g.top = Math.max(0, Math.min(g.y, Math.max(g.top, g.y - count + 1)));
  g.left = Math.max(0, Math.min(g.x, Math.max(g.left, g.x - visible + 1)));
  const first = g.left;
  if (sheet) rect(10, 0, 1, 24);
  else {
    const end = 6 + count * 6;
    const last = 9 + 28 * visible;
    rect(10, 6, 1, end - 6);
    rect(last + 1, 6, 1, end - 6);
    rect(11, 6);
    rect(11, end - 1);
    rect(last, 6);
    rect(last, end - 1);
    if (g.title) tinyText(g.title.slice(3), g.title.endsWith('Ans') ? 0 : 2, 1);
    if (first > 0) tinyText('◀', 6, 1);
    if (first + visible < g.columns.length) tinyText('▶', 93, 1);
  }
  if (sheet || equation) {
    for (let j = 0; j < count; j++) {
      const id = String(g.top + j + 1);
      tinyText(id, 10 - id.length * 4, 7 + j * 6);
    }
  }
  for (let i = 0; i < visible; i++) {
    const col = first + i,
      x = 12 + 28 * i;
    if (sheet || equation) {
      const title = g.columns[col];
      tinyText(title, x + 11 - title.length * 2, 1);
    }
    if (sheet) rect(x + 26, 0, 1, 24);
    for (let j = 0; j < count; j++) {
      const row = g.top + j,
        y = 6 + j * 6,
        selected = row === g.y && col === g.x;
      if (selected) rect(x, y, 24, 6);
      const value = cellValue(g, row, col, c.settings);
      tinyText(value, x + 25 - value.length * 4, y + 1, selected);
    }
  }
  const current = g.rows[g.y][g.x] ?? '';
  if (!c.ed.empty) {
    const b = expressionBox(c.ed.tree, true, c.ed);
    b.draw(Math.min(0, 95 - b.w), b.d <= 2 ? 28 : 27);
  } else if (current !== '') {
    const full =
      typeof current === 'number'
        ? decimal(current, c.settings).replace('.', c.settings.comma ? ',' : '.')
        : String(current);
    const alignRight = 96 - widthText(full);
    for (let i = 0; i < full.length; i++)
      glyph(full[i], alignRight + i * 6, /\d/.test(full[i]) ? 25 : 24, 'compact');
  }
  return [
    g.title,
    g.columns.join(' '),
    ...g.rows.slice(g.top, g.top + count).map((r) => r.join(' ')),
    c.ed.text || current,
  ].join(' ');
}
function drawExpression(c) {
  const editing = c.result === null,
    ed = c.ed;
  const inlineLabel = c.label === 'f(X)=' && !c.prompt;
  const useSmall = ![3, 4, 6, 8].includes(c.mode) && !c.natural;
  const formula = expressionBox(ed.tree, useSmall, editing ? ed : null);
  const input = inlineLabel ? rowBox([word('f(X)='), formula]) : formula;
  const header = c.prompt ? c.prompt.keys[c.prompt.index] + '?' : inlineLabel ? '' : c.label;
  const top = header ? 9 : 0;
  if (header) textAt(header, 0, 0);
  if (c.prompt && ed.empty) {
    const val = c.prompt.values[c.prompt.index];
    const b = expressionBox(resultTokens(val, c), true);
    b.draw(96 - b.w, 26);
    return header + ' ' + val;
  }
  if (c.mode === 4) textAt({ 2: 'Bin', 8: 'Oct', 10: 'Dec', 16: 'Hex' }[c.base], 78, 11, true);
  let y = Math.max(useSmall ? 3 : 5, input.u) + top;
  if (y + input.d > 30) y = 30 - input.d;
  if (editing) {
    // Measure the caret in document coordinates before scrolling the expression.
    if (input.w > 96 || input.u + input.d + top > 30) {
      input.draw(0, y);
      ctx.clearRect(0, top * 10, 960, 310 - top * 10);
      if (caret) {
        const [x, cy, w, h] = caret;
        if (cy < top) y += top - cy;
        if (cy + h > 31) y -= cy + h - 31;
        c.scroll = Math.max(0, Math.min(x - 3, Math.max(c.scroll, x + w - 94)));
      }
    } else c.scroll = 0;
    input.draw(-c.scroll, y);
    if (c.scroll) textAt('◀', 0, 23);
    if (input.w > 96 + c.scroll) textAt('▶', 90, 23);
    const lineAnswer = [3, 4, 6, 8].includes(c.mode) && !c.prompt && !c.label;
    if (lineAnswer) {
      const previous = c.history.at(-1)?.value;
      const value = typeof previous === 'number' ? previous : 0;
      const str =
        c.mode === 4 ? (value === 0 ? '0' : numberResult(value, c).join('')) : decimal(value, c.settings);
      textAt(str, 96 - widthText(str), 22, true);
    }
    return (inlineLabel ? c.label : header) + ed.text;
  }
  const tokens = resultTokens(c.result, c),
    out = expressionBox(tokens, useSmall);
  const outY = 30 - out.d;
  if (c.solution) {
    textAt(c.solution.v + '=', 0, 0);
    textAt(String(+c.solution.x.toPrecision(10)).slice(0, 16), 0, 8);
    textAt('L-R=', 0, 16);
    textAt(String(+c.solution.diff.toPrecision(7)).slice(0, 16), 0, 24);
    return c.solution.v + '=' + c.solution.x + ' L-R=' + c.solution.diff;
  }
  if (c.pair) {
    const [a, u, b, v] = c.pair;
    textAt(a + '=' + +u.toPrecision(10), 0, 2);
    textAt(b + '=' + +v.toPrecision(10), 0, 18);
    return a + '=' + u + ' ' + b + '=' + v;
  }
  if (input.w > 96 || (input.w && y + input.d >= outY - out.u - 1 && input.w + out.w > 94)) {
    // Fit the whole input above the answer. Clipping this row can hide
    // the lower limit of an integral or the denominator of a fraction.
    const height = Math.max(1, outY - out.u - 1);
    const source = input.w > 120 || input.u + input.d + 1 > height ? expressionBox(ed.tree, true) : input;
    ctx.save();
    const scaleX = source.w > 120 ? 1 : Math.min(1, 96 / source.w);
    ctx.scale(scaleX, Math.min(1, height / (source.u + source.d + 1)));
    source.draw(0, source.u);
    ctx.restore();
    if (source.w > 120) {
      rect(89, 0, 7, 9, true);
      textAt('▶', 90, 1);
    }
  } else input.draw(0, y);
  if (out.w > 96) {
    // Reserve the rightmost dots for the two-digit exponent.
    ctx.save();
    ctx.scale(96 / out.w, 1);
    out.draw(0, outY);
    ctx.restore();
  } else out.draw(96 - out.w, outY);
  return (header || ed.text) + ' ' + literal(tokens);
}
// Uppercase M, lowercase q with a descender and lowercase r, on the 96-dot grid.
function mqmrMark() {
  function capital(x) {
    rect(x, 7, 4, 14);
    rect(x + 13, 7, 4, 14);
    for (let j = 0; j < 11; j++) {
      const p = Math.min(7, Math.floor(j * 0.6) + 2);
      rect(x + p, 7 + j, 3);
      rect(x + 14 - p, 7 + j, 3);
    }
  }
  capital(15);
  rect(42, 10, 4, 15);
  for (let j = 0; j < 11; j++) {
    const inset = Math.max(0, 2 - Math.min(j, 10 - j));
    rect(34 + inset, 10 + j, j < 3 || j > 7 ? 9 - inset : 4);
  }
  capital(49);
  rect(69, 10, 4, 11);
  rect(73, 11, 3, 4);
  rect(75, 10, 6, 3);
}

let powerTimer,
  powerPhase = '';
function powerTransition(off) {
  clearTimeout(powerTimer);
  powerPhase = off ? 'logo' : 'start';
  glass.classList.toggle('shutdown', off);
  powerTimer = setTimeout(
    () => {
      powerPhase = '';
      glass.classList.remove('shutdown');
      paint();
    },
    off ? 550 : 265,
  );
}
function redraw() {
  const c = calculator;
  caret = null;
  ctx.clearRect(0, 0, 960, 310);
  glass.classList.toggle('off', (!c.on && powerPhase !== 'logo') || powerPhase === 'start');
  if (powerPhase === 'logo') {
    strip.style.opacity = 0;
    mqmrMark();
    transferFrame();
    readout.value = 'MqMr';
    return;
  }
  const contrast = 0.53 + 0.047 * c.settings.contrast;
  lcd.style.opacity = contrast;
  lcd.style.setProperty('--ink-opacity', contrast);
  strip.style.opacity = contrast;
  statusBar(c);
  let spoken = '';
  if (c.on) {
    if (c.message) {
      textAt(c.message, 0, 0);
      textAt('[AC]  :Cancel', 0, 16);
      textAt('[◀][▶]:Goto', 0, 24);
      spoken = c.message;
    } else if (c.menu) spoken = drawMenu(c);
    else if (c.mode === 9) spoken = drawCas(c);
    else if (c.grid) spoken = drawGrid(c);
    else spoken = drawExpression(c);
    if (blink && caret) rect(...caret);
  }
  transferFrame(!c.on || powerPhase === 'start');
  if (readout.value !== spoken) readout.value = spoken;
}
function paint() {
  clearInterval(blinkTimer);
  blink = true;
  redraw();
  if (caret)
    blinkTimer = setInterval(() => {
      blink = !blink;
      redraw();
    }, 530);
}
