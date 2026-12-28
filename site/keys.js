'use strict';
// Positions are measured in the front view's 1420 by 1420 coordinate space.
const buttons = new Map(),
  pad = document.getElementById('keys');
const pct = (n) => n + '%';
let repeatDelay, repeatTimer, idle;
function press(id) {
  if (!calculator.on && id !== 'on') return;
  clearTimeout(idle);
  const wasOn = calculator.on;
  try {
    calculator.key(id);
  } catch (error) {
    calculator.fail(error);
  }
  if (wasOn !== calculator.on) powerTransition(!calculator.on);
  else if (powerPhase === 'start' && id !== 'on') powerPhase = '';
  paint();
  resetIdleTimer();
}
function resetIdleTimer() {
  clearTimeout(idle);
  if (calculator.on)
    idle = setTimeout(() => {
      calculator.off();
      powerTransition(true);
      paint();
    }, 600000);
}
function stopRepeat() {
  clearTimeout(repeatDelay);
  clearInterval(repeatTimer);
}
function addKey(id, label, x, y, w, h, dx, dy, radius = '20%') {
  const button = document.createElement('button');
  button.type = 'button';
  button.dataset.key = id;
  button.setAttribute('aria-label', label);
  const cap = document.createElement('span');
  cap.className = 'cap';
  const width = w + 2 * dx,
    height = h + 2 * dy;
  Object.assign(button.style, {
    left: pct((x - 400 - dx) / 6.18),
    top: pct((y - 61 - dy) / 12.98),
    width: pct(width / 6.18),
    height: pct(height / 12.98),
  });
  Object.assign(cap.style, {
    left: pct((100 * dx) / width),
    top: pct((100 * dy) / height),
    width: pct((100 * w) / width),
    height: pct((100 * h) / height),
    borderRadius: radius,
    backgroundSize: pct(142000 / w) + ' auto',
    backgroundPosition: pct((100 * x) / (1420 - w)) + ' ' + pct((100 * y) / (1420 - h)),
  });
  button.append(cap);
  pad.append(button);
  buttons.set(id, button);
  button.onmousedown = (e) => e.preventDefault();
  button.onpointerdown = (e) => {
    if (e.button !== 0) return;
    releaseCalculatorFocus();
    button.setPointerCapture(e.pointerId);
    button.classList.add('down');
    stopRepeat();
    press(id);
    if (['left', 'right', 'down', 'up', 'del'].includes(id)) {
      repeatDelay = setTimeout(() => {
        repeatTimer = setInterval(() => press(id), 104);
      }, 460);
    }
  };
  button.onlostpointercapture =
    button.onpointercancel =
    button.onpointerup =
      () => {
        stopRepeat();
        button.classList.remove('down');
      };
  button.onclick = (e) => {
    if (e.detail === 0) press(id);
  };
  button.oncontextmenu = (e) => e.preventDefault();
}
for (const [i, x] of [463, 545, 821, 903].entries()) {
  addKey(
    ['shift', 'alpha', 'mode', 'on'][i],
    ['SHIFT', 'ALPHA', 'MODE SETUP', 'ON'][i],
    x,
    542,
    51,
    50,
    13,
    14,
    '50%',
  );
}
addKey('up', 'Replay up', 686, 536, 45, 60, 5, 5, '30% 30% 48% 48%');
addKey('down', 'Replay down', 686, 619, 45, 60, 5, 6, '48% 48% 30% 30%');
addKey('left', 'Replay left', 612, 586, 68, 43, 4, 8, '22% 45% 45% 22%');
addKey('right', 'Replay right', 737, 586, 68, 43, 4, 8, '45% 22% 22% 45%');
const science = [
  ['calc', 'integral', null, null, 'inv', 'logbase'],
  ['frac', 'sqrt', 'sq', 'pow', 'log', 'ln'],
  ['neg', 'dms', 'hyp', 'sin', 'cos', 'tan'],
  ['rcl', 'eng', '(', ')', 'sd', 'mem'],
];
const labels = {
  calc: 'CALC',
  integral: 'Integral',
  inv: 'x⁻¹',
  logbase: 'Logarithm with base',
  frac: 'Fraction',
  sqrt: '√',
  sq: 'x²',
  pow: 'Power',
  neg: '(−)',
  dms: '°′″',
  rcl: 'RCL',
  eng: 'ENG',
  sd: 'S⇔D',
  mem: 'M+',
  del: 'DEL',
  ac: 'AC',
  exp: '×10ˣ',
  ans: 'Ans',
};
science.forEach((row, j) =>
  row.forEach((id, i) => {
    if (id)
      addKey(
        id,
        labels[id] || id,
        [455, 542, 630, 717, 804, 892][i],
        648 + 75 * j,
        72,
        44,
        7.4,
        j ? 15 : 10,
        '18% / 25%',
      );
  }),
);
[
  ['7', '8', '9', 'del', 'ac'],
  ['4', '5', '6', '×', '÷'],
  ['1', '2', '3', '+', '−'],
  ['0', '.', 'exp', 'ans', '='],
].forEach((row, j) =>
  row.forEach((id, i) => {
    addKey(
      id,
      labels[id] || id,
      [455, 560, 666, 771, 876][i],
      [959, 1050, 1142, 1233][j],
      88,
      63,
      8.5,
      14,
      '14% / 19%',
    );
  }),
);
const keyboard = {
  Enter: '=',
  Escape: 'ac',
  Backspace: 'del',
  Delete: 'del',
  '*': '×',
  '/': '÷',
  '-': '−',
  ',': '.',
  '^': 'pow',
  ArrowRight: 'right',
  ArrowLeft: 'left',
  ArrowUp: 'up',
  ArrowDown: 'down',
  F1: 'shift',
  F2: 'alpha',
  F3: 'mode',
  F4: 'on',
  s: 'sin',
  c: 'cos',
  t: 'tan',
  r: 'sqrt',
  a: 'ans',
  l: 'log',
  n: 'ln',
  f: 'frac',
  p: 'π',
  x: 'X',
  y: 'Y',
  e: 'e',
  '%': '%',
  '!': '!',
};
// Keep native Enter/Space behavior for tab navigation. Once a calculation
// starts, Enter and the arrows belong to the calculator again.
function releaseCalculatorFocus() {
  const el = document.activeElement;
  if (el?.matches('button, .editions input, #guide summary, #guide .notes')) el.blur();
}
document.addEventListener('keydown', (e) => {
  if (e.altKey || e.metaKey || e.ctrlKey) return;
  if (guide.open && e.key === 'Escape') {
    e.preventDefault();
    guide.open = false;
    releaseCalculatorFocus();
    return;
  }
  if (e.key === 'Enter' && document.activeElement?.matches('button:focus-visible')) return;
  if (e.target.matches?.('.notes') && e.key.startsWith('Arrow')) return;
  if (e.target.matches?.('summary:focus-visible') && ['Enter', ' '].includes(e.key)) return;
  if (e.target.matches?.('input:focus-visible') && e.key.startsWith('Arrow')) return;
  const casInput = calculator.mode === 9 && !calculator.menu;
  const id =
    (casInput ? { k: 'calc', K: 'calc', z: 'Z', i: 'i', '^': '^' }[e.key] : null) ?? keyboard[e.key] ?? e.key;
  const casKey = casInput && ['Z', 'i', '^', 'A', 'B', 'C', 'D', 'E', 'F', 'M'].includes(id);
  if (!casKey && !buttons.has(id) && !['π', 'X', 'Y', 'e', '%', '!'].includes(id)) return;
  e.preventDefault();
  releaseCalculatorFocus();
  closeOverlappingGuide();
  buttons.get(id)?.classList.add('down');
  press(id);
});
document.addEventListener('keyup', (e) =>
  buttons.get(e.key.toLowerCase() === 'k' ? 'calc' : (keyboard[e.key] ?? e.key))?.classList.remove('down'),
);
window.addEventListener('blur', () => {
  stopRepeat();
  for (const b of buttons.values()) b.classList.remove('down');
});
press('on');

const editions = { Main: calculator };
const guide = document.getElementById('guide');
const editionInputs = document.querySelectorAll('input[name=edition]');
function switchEdition(name) {
  if (!['Main', 'MqR'].includes(name)) name = 'Main';
  stopRepeat();
  clearTimeout(powerTimer);
  powerPhase = '';
  glass.classList.remove('shutdown');
  calculator.save();
  if (name === 'MqR') editions.MqR ??= new MqRCalculator();
  calculator = editions[name];
  document.body.dataset.edition = name;
  guide.open = false;
  guide.querySelector('summary').textContent = name === 'MqR' ? 'CAS Guide' : 'Key Guide';
  guide.querySelector('.notes').scrollTop = 0;
  for (const input of editionInputs) input.checked = input.value === name;
  try {
    localStorage.setItem('perfect-edition', name);
  } catch {}
  resetIdleTimer();
  paint();
}
let editionFlash;
for (const input of editionInputs) {
  input.onchange = () => {
    switchEdition(input.value);
    editionFlash?.cancel();
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
      editionFlash = glass.animate([{ filter: 'brightness(1.12) contrast(.8)' }, { filter: 'none' }], {
        duration: 210,
        easing: 'ease-out',
      });
    }
  };
  input.onclick = (e) => {
    if (e.detail) input.blur();
  };
}
function closeOverlappingGuide() {
  if (!guide.open) return;
  const notes = guide.querySelector('.notes').getBoundingClientRect();
  if (notes.left < document.querySelector('main').getBoundingClientRect().right) guide.open = false;
}
document.addEventListener('pointerdown', (e) => {
  if (guide.contains(e.target)) return;
  if (pad.contains(e.target)) closeOverlappingGuide();
  else guide.open = false;
});
document.addEventListener('paste', (e) => {
  const state = calculator.cas;
  if (!calculator.on || calculator.menu || !state || state.busy) return;
  e.preventDefault();
  releaseCalculatorFocus();
  closeOverlappingGuide();
  try {
    const tokens = casTokens(e.clipboardData.getData('text/plain'));
    if (!tokens.length) return;
    if (literal(tokens).length + (state.answers ? 0 : calculator.ed.text.length) > 110)
      throw Error('Range ERROR');
    if (state.answers) calculator.beginOperation(state.command, state.fields.length);
    calculator.cas.error = null;
    for (const token of tokens) calculator.ed.add(token);
    resetIdleTimer();
  } catch (err) {
    state.error = err.message;
  }
  paint();
});
let initial = new URLSearchParams(location.search).get('edition');
try {
  initial ??= localStorage.getItem('perfect-edition');
} catch {}
if (initial === 'MqR') switchEdition(initial);
else for (const input of editionInputs) input.checked = input.value === 'Main';
