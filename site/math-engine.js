'use strict';
// Constants are in the order printed inside the hard case. CODATA 2014.
const symbols =
  'mp mn me mμ a₀ h μN μB ħ α re λC γp λp λn R∞ u μp μe μn μμ F e NA k Vm R C₀ C₁ C₂ σ ε₀ μ₀ Φ₀ g G₀ Z₀ t G atm'.split(
    ' ',
  );
const constants = [
  1.672621898e-27,
  1.674927471e-27,
  9.10938356e-31,
  1.883531594e-28,
  5.2917721067e-11,
  6.62607004e-34,
  5.050783699e-27,
  9.274009994e-24,
  1.0545718e-34,
  7.2973525664e-3,
  2.8179403227e-15,
  2.4263102367e-12,
  2.6752219e8,
  1.32140985396e-15,
  1.31959090481e-15,
  10973731.568508,
  1.66053904e-27,
  1.4106067873e-26,
  -9.28476462e-24,
  -9.662365e-27,
  -4.49044826e-26,
  96485.33289,
  1.6021766208e-19,
  6.022140857e23,
  1.38064852e-23,
  0.022710947,
  8.3144598,
  299792458,
  3.74177179e-16,
  0.0143877736,
  5.670367e-8,
  1 / (4e-7 * Math.PI * 299792458 ** 2),
  4e-7 * Math.PI,
  2.067833831e-15,
  9.80665,
  7.748091731e-5,
  4e-7 * Math.PI * 299792458,
  273.15,
  6.67408e-11,
  101325,
];
const units = [
  'in cm',
  'ft m',
  'yd m',
  'mile km',
  'nmi m',
  'acre m²',
  'galUS L',
  'galUK L',
  'pc km',
  'km/h m/s',
  'oz g',
  'lb kg',
  'atm Pa',
  'mmHg Pa',
  'hp kW',
  'kgf/cm² Pa',
  'kgf.m J',
  'psi kPa',
  '°F °C',
  'J cal',
];
const factors = [
  2.54,
  0.3048,
  0.9144,
  1.609344,
  1852,
  4046.8564224,
  3.785411784,
  4.54609,
  3.085678e13,
  1 / 3.6,
  28.349523125,
  0.45359237,
  101325,
  133.3224,
  0.74569987158227,
  98066.5,
  9.80665,
  6.894757293168,
  5 / 9,
  1 / 4.1858,
];
function conversion(i) {
  let u = units[i >> 1].split(' ');
  return (i % 2 ? u.reverse() : u).join('▶');
}
function convert(x, i) {
  const n = factors[i >> 1];
  if (i === 36) return (x - 32) * n;
  if (i === 37) return x / n + 32;
  return i % 2 ? x / n : x * n;
}
const radian = { D: Math.PI / 180, R: 1, G: Math.PI / 200 };
const error = (message = 'Math ERROR') => {
  throw new Error(message);
};
const syntax = () => error('Syntax ERROR');
const real = (x) => (typeof x === 'number' ? x : x?.im === 0 ? x.re : error());
const finite = (x) => (Number.isFinite(x) && Math.abs(x) < 1e100 ? x : error());
// Reduce whole turns before converting to radians, and keep the axes exact.
function trig(name, value, unit) {
  const quarter = unit === 'D' ? 90 : unit === 'G' ? 100 : Math.PI / 2;
  const reduced = unit === 'R' ? value : value % (4 * quarter);
  const turns = reduced / quarter;
  if (Number.isSafeInteger(turns) && turns * quarter === reduced) {
    const i = ((turns % 4) + 4) % 4;
    if (name === 'tan' && i % 2) error();
    return name === 'sin' ? [0, 1, 0, -1][i] : name === 'cos' ? [1, 0, -1, 0][i] : 0;
  }
  return Math[name](reduced * radian[unit]);
}
function simplify(v) {
  if (Array.isArray(v)) return v.map(simplify);
  if (v?.isComplex) {
    const re = finite(v.re),
      im = finite(v.im);
    if (!im || Math.abs(im) < 1e-14 * Math.abs(re)) return re;
    return math.complex(Math.abs(re) < 1e-14 * Math.abs(im) ? 0 : re, im);
  }
  return finite(v);
}
// Positive nodes and weights for the nested 7-point Gauss / 15-point
// Kronrod rules. Uneven sampling avoids aliasing a periodic integrand at
// the same phase at both endpoints, the midpoint and both quarter points.
const quadrature = [
  [0.9914553711208126, 0.02293532201052922, 0],
  [0.9491079123427585, 0.06309209262997855, 0.1294849661688697],
  [0.8648644233597691, 0.1047900103222502, 0],
  [0.7415311855993945, 0.1406532597155259, 0.2797053914892766],
  [0.5860872354676911, 0.1690047266392679, 0],
  [0.4058451513773972, 0.1903505780647854, 0.3818300505051189],
  [0.2077849550078985, 0.2044329400752989, 0],
];
function integrate(fn, a, b) {
  if (a === b) return 0;
  if (a > b) return -integrate(fn, b, a);
  // Preserve error checks for undefined bounds. Interior nodes never
  // evaluate the endpoints of a subinterval.
  const start = fn(a), end = fn(b);
  let budget = 3200, magnitude = 0, minTolerance = 0;
  function step(l, r, fl, fr, tolerance, depth) {
    if (--budget < 0) error('Time Out');
    const mid = (l + r) / 2, half = (r - l) / 2, center = fn(mid);
    let coarse = 0.4179591836734694 * center;
    let fine = 0.2094821410847278 * center;
    let size = Math.abs(fine);
    for (const [node, wk, wg] of quadrature) {
      const u = fn(mid - half * node), v = fn(mid + half * node);
      fine += wk * (u + v);
      coarse += wg * (u + v);
      size += wk * (Math.abs(u) + Math.abs(v));
    }
    // Update the scale if subdivision reveals a previously missed peak.
    // A small panel with a corner can use some of this global allowance.
    const local = 1e-12 * half * size;
    minTolerance = Math.max(minTolerance, local / 256);
    tolerance = Math.max(tolerance, local, minTolerance);
    // A narrow peak at a bound may be missed by both interior rules.
    const peak = Math.max(Math.abs(fl), Math.abs(fr));
    const missedPeak = peak > 256 * size && peak * half > tolerance;
    if (!missedPeak && half * Math.abs(fine - coarse) <= tolerance + 1e-13 * half * size) {
      magnitude += half * size;
      return half * fine;
    }
    if (!depth || mid === l || mid === r) error('Time Out');
    const next = tolerance / 2;
    return step(l, mid, fl, center, next, depth - 1) + step(mid, r, center, fr, next, depth - 1);
  }
  const result = step(a, b, start, end, 0, 32);
  return Math.abs(result) <= 8 * Number.EPSILON * magnitude ? 0 : result;
}
function derivative(fn, x, checkSides = true) {
  // The centered stencil alone misses poles at x and averages away corners.
  const center = checkSides ? fn(x) : 0;
  // Keep the stencil local even far from zero, and small enough near
  // a singularity at zero. A binary step limits roundoff in x ± h.
  const scale = Math.abs(x) || 1;
  const spacing = Math.max(scale * 2 ** -36, Math.min(scale * 0.000125, 0.001));
  let h = 2 ** Math.floor(Math.log2(spacing)), initialGap, previous;
  let ll = fn(x - 2 * h), rr = fn(x + 2 * h);
  for (let i = 0; i < 16; i++, h /= 2) {
    if (x - h === x || x + h === x) error();
    const l = fn(x - h), r = fn(x + h);
    const slope = (8 * (r - l) - (rr - ll)) / (12 * h);
    if (!checkSides) return slope;
    const left = (4 * (center - l) - (center - ll)) / (2 * h);
    const right = (4 * (r - center) - (rr - center)) / (2 * h);
    const noise = 16 * Number.EPSILON * Math.max(Math.abs(center), Math.abs(l), Math.abs(r)) / h;
    const gap = Math.abs(left - right);
    initialGap ??= gap;
    // Compare two scales as well. A vertical tangent like cbrt(X) at 0
    // has matching left/right estimates but no finite limiting slope.
    const matchingSides = gap <= noise + 1e-7 * Math.abs(slope);
    if (matchingSides && previous !== undefined && Math.abs(previous - slope) <= noise + 1e-10 * Math.abs(slope))
      return slope;
    // At a flat extremum the two estimates can approach zero from
    // opposite sides. At a cusp their gap persists as h shrinks.
    if (gap < initialGap * 0.001 && Math.abs(slope) <= noise) return 0;
    if (matchingSides && i >= 4 && Math.abs(slope) < 1e-16 && Math.abs(slope) < 0.25 * Math.abs(previous))
      return 0;
    previous = slope;
    ll = l;
    rr = r;
  }
  error();
}
function solve(fn, guess) {
  let x = guess;
  for (let n = 0; n < 80; n++) {
    const y = fn(x);
    if (y === 0) return [x, 0];
    const d = derivative(fn, x, false);
    if (Math.abs(d) < 1e-14) {
      x += 0.1;
      continue;
    }
    const next = x - y / d;
    if (Math.abs(next - x) <= 1e-12 * Math.max(1, Math.abs(next))) {
      const diff = fn(next);
      if (Math.abs(diff) < 1e-7) return [next, diff];
    }
    x = next;
  }
  error("Can't Solve");
}
const prec = {
  or: 1,
  xor: 1,
  xnor: 1,
  and: 2,
  '+': 3,
  '−': 3,
  '×': 4,
  '÷': 4,
  Dot: 4,
  nPr: 5,
  nCr: 5,
  '∠': 5,
  '^': 8,
  '⌟': 8,
  'ˣ√': 8,
};
function addNumbers(a, b, subtract = false) {
  const op = subtract ? math.subtract : math.add;
  if (typeof a !== 'number' || typeof b !== 'number') return op(a, b);
  // Evaluate decimal sums without binary cancellation in expressions such as 0.1+0.2-0.3.
  const sum = op(a, b);
  if (Number.isSafeInteger(sum)) return sum;
  // Do not round each third or seventh to 15 digits before the next addition.
  // Preserve full intermediate precision and only discard cancellation noise.
  const result = Number(op(math.bignumber(String(a)), math.bignumber(String(b))));
  return Math.abs(result) <= Number.EPSILON * Math.max(Math.abs(a), Math.abs(b)) ? 0 : result;
}
function power(x, y) {
  if (x === 0 && y === 0) error();
  if (Array.isArray(x) && y === -1) return math.inv(x);
  if (typeof x === 'number' && x < 0 && typeof y === 'number' && !Number.isInteger(y)) {
    for (let d = 3; d <= 99; d += 2)
      if (Math.abs(y * d - Math.round(y * d)) < 1e-12) return (-1) ** Math.round(y * d) * Math.pow(-x, y);
  }
  return math.pow(x, y);
}
function evaluate(tokens, calc, vars = calc.vars, budget = { left: 350000 }) {
  // Parse only tokens originating from the keyboard. No execution of expression strings.
  const prefs = calc.settings,
    angle = radian[prefs.angle],
    base = calc.mode === 4 ? calc.base : 0;
  let at = 0;
  const peek = () => tokens[at],
    take = () => tokens[at++];
  const sub = (t, v = vars) => evaluate(t, calc, v, budget);
  function logarithm(value, radix) {
    if (radix === 0 || radix === 1 || value === 0) error();
    if (calc.mode !== 2 && (value < 0 || radix < 0)) error();
    return math.log(value, radix);
  }
  function root(value, index) {
    if (index === 0) error();
    return power(value, 1 / index);
  }
  function structured({ k, f }) {
    if (k === 'integral' || k === 'deriv' || k === 'sum') {
      const fn = (x) => real(sub(f[0], { ...vars, X: x })),
        a = real(sub(f[1]));
      if (k === 'deriv') return derivative(fn, a);
      const b = real(sub(f[2]));
      if (k === 'integral') return integrate(fn, a, b);
      if (!Number.isInteger(a) || !Number.isInteger(b) || a > b) error('Argument ERROR');
      if (b - a > 100000) error('Time Out');
      let total = 0;
      for (let i = 0; i <= b - a; i++) total += fn(a + i);
      return total;
    }
    const [a, b, c] = f.map((v) => sub(v));
    switch (k) {
      case 'frac':
        return math.divide(a, b);
      case 'mixed':
        return Math.sign(a || 1) * (Math.abs(a) + b / c);
      case 'sqrt':
        return math.sqrt(a);
      case 'cbrt':
        return Math.cbrt(real(a));
      case 'root':
        return root(b, a);
      case 'abs':
        return math.abs(a);
      case 'logbase':
        return logarithm(b, a);
      default:
        syntax();
    }
  }
  function apply(name, args) {
    const [a, b] = args;
    const expected = ['Pol', 'Rec', 'RanInt#'].includes(name) ? 2 : 1;
    if (args.length !== expected && !(name === 'log' && args.length === 2)) syntax();
    if (['sin', 'cos', 'tan'].includes(name)) return trig(name, real(a), prefs.angle);
    if (['sin⁻¹', 'cos⁻¹', 'tan⁻¹'].includes(name)) return Math['a' + name.slice(0, 3)](a) / angle;
    if (['sinh', 'cosh', 'tanh', 'asinh', 'acosh', 'atanh'].includes(name)) return Math[name](a);
    switch (name) {
      case '':
        return a;
      case '√':
        return math.sqrt(a);
      case '³√':
        return Math.cbrt(a);
      case 'Abs':
        return Array.isArray(a) ? math.norm(a) : math.abs(a);
      case 'log':
        return b === undefined ? math.log10(a) : logarithm(b, a);
      case 'ln':
        return math.log(a);
      case 'Rnd':
        return +decimal(real(a), prefs).replace('−', '-');
      case 'P':
        return (1 + math.erf(a / Math.SQRT2)) / 2;
      case 'Q':
        return math.erf(a / Math.SQRT2) / 2;
      case 'R':
        return (1 - math.erf(a / Math.SQRT2)) / 2;
      case 'arg':
        return math.arg(a) / angle;
      case 'Conjg':
        return math.conj(a);
      case 'det':
        return math.det(a);
      case 'Trn':
        return math.transpose(a);
      case 'Not':
        return ~a;
      case 'Neg':
        return -a;
      case 'Pol':
      case 'Rec': {
        const polar = name === 'Pol';
        if (polar && a === 0 && b === 0) error();
        const first = polar ? Math.hypot(a, b) : a * trig('cos', real(b), prefs.angle),
          second = polar ? Math.atan2(b, a) / angle : a * trig('sin', real(b), prefs.angle);
        vars.X = first;
        vars.Y = second;
        calc.pair = [polar ? 'r' : 'X', first, polar ? 'θ' : 'Y', second];
        return first;
      }
      case 'RanInt#':
        if (!Number.isInteger(a) || !Number.isInteger(b) || a >= b) error('Argument ERROR');
        return a + Math.floor(Math.random() * (b - a + 1));
      default:
        syntax();
    }
  }
  function number(radix = base) {
    let s = '';
    while (typeof peek() === 'string' && (radix ? /^[0-9A-F]$/ : /^[0-9.]$/).test(peek())) s += take();
    if (!s) syntax();
    if (radix) {
      if ([...s].some((d) => parseInt(d, 16) >= radix)) syntax();
      let v = parseInt(s, radix);
      if (radix !== 10) {
        const max = radix === 2 ? 65536 : 4294967296;
        if (v >= max) error();
        if (v >= max / 2) v -= max;
      }
      return v;
    }
    if (Number.isNaN(+s)) syntax();
    if (peek() === '×10') {
      take();
      let sign = '';
      if (peek() === '−' || peek() === '(−)') {
        take();
        sign = '-';
      } else if (peek() === '+') take();
      let digits = '';
      while (/^\d$/.test(peek())) digits += take();
      if (!digits) syntax();
      s += 'e' + sign + digits;
    }
    return +s;
  }
  function atom() {
    if (--budget.left < 0) error('Time Out');
    const t = peek();
    if (t === undefined) syntax();
    if (typeof t === 'object') return structured(take());
    if ((base ? /^[0-9A-F]$/ : /^[0-9.]$/).test(t)) return number();
    take();
    if (t === '−' || t === '(−)') return math.unaryMinus(expr(7));
    if (t === '+') return expr(7);
    if (t === '10') return 10;
    if (t === 'π') return Math.PI;
    if (t === 'e') return Math.E;
    if (t === 'i') {
      if (calc.mode !== 2) syntax();
      return math.complex(0, 1);
    }
    if (t === 'Ran#') return Math.floor(Math.random() * 1000) / 1000;
    if (t === '×10') {
      at--;
      tokens = [...tokens];
      tokens.splice(at, 0, '1');
      return number();
    }
    if (t.startsWith('const:')) return constants[+t.slice(6)];
    if (t.startsWith('base:')) return number(+t.slice(5));
    if (t.startsWith('stat:')) return calc.statValue(t.slice(5));
    if (Object.hasOwn(vars, t)) return vars[t];
    if (['∫(', 'd/dx(', 'Σ('].includes(t)) {
      const fields = [[]];
      let depth = 0;
      while (at < tokens.length) {
        const token = take();
        if (typeof token === 'string' && token.endsWith('(')) depth++;
        if (token === ')' && --depth < 0) break;
        if (token === ',' && depth === 0) fields.push([]);
        else fields.at(-1).push(token);
      }
      const k = { '∫(': 'integral', 'd/dx(': 'deriv', 'Σ(': 'sum' }[t];
      if (fields.length !== fieldCount[k]) syntax();
      return structured({ k, f: fields });
    }
    if (t.endsWith('(')) {
      const args = [expr(0)];
      while (peek() === ',') {
        take();
        args.push(expr(0));
      }
      if (peek() === ')') take();
      else if (peek() !== undefined) syntax();
      return apply(t.slice(0, -1), args);
    }
    syntax();
  }
  function validateOperand(value) {
    // Reject invalid intermediate values even when the outer operation
    // could turn them back into a finite real number, e.g. 1 ÷ (0⁻¹).
    if (typeof value === 'number' && !Number.isFinite(value)) error();
    if (
      value?.isComplex &&
      ((calc.mode !== 2 && value.im !== 0) || !Number.isFinite(value.re) || !Number.isFinite(value.im))
    )
      error();
    return value;
  }
  function expr(min) {
    let a = atom();
    while (at < tokens.length) {
      validateOperand(a);
      const t = peek();
      if (t === ')' || t === ',' || t === ':' || t === '=') break;
      if (t?.k === 'pow') {
        take();
        a = power(a, sub(t.f[0]));
        continue;
      }
      if (t === '²' || t === '³' || t === '⁻¹') {
        take();
        a = power(a, t === '²' ? 2 : t === '³' ? 3 : -1);
        continue;
      }
      if (['stat:x̂', 'stat:ŷ', 'stat:x̂1', 'stat:x̂2'].includes(t)) {
        take();
        a = estimate(calc, a, t.slice(5));
        continue;
      }
      if (t === '▶t') {
        take();
        a = (a - calc.statValue('x̄')) / calc.statValue('σx');
        continue;
      }
      if (t === '!') {
        take();
        if (a < 0 || !Number.isInteger(a) || a > 69) error();
        a = math.factorial(a);
        continue;
      }
      if (t === '%') {
        take();
        a = math.divide(a, 100);
        continue;
      }
      if (t === '°') {
        take();
        for (let i = 1; i <= 2 && /^\d$/.test(peek()); i++) {
          a += number() / 60 ** i;
          if (take() !== '°') syntax();
        }
        continue;
      }
      if (['°d', 'ʳ', 'ᵍ'].includes(t)) {
        take();
        a *= radian[{ '°d': 'D', ʳ: 'R', ᵍ: 'G' }[t]] / angle;
        continue;
      }
      if (typeof t === 'string' && t.startsWith('conv:')) {
        if (min > 1) break;
        take();
        a = convert(a, +t.slice(5));
        continue;
      }
      const implicit = !Object.hasOwn(prec, t);
      const priority = implicit ? 6 : prec[t];
      if (priority < min) break;
      if (!implicit) take();
      else if ((/^\d$/.test(t) || t === '.') && tokens[at - 1] !== ')') syntax();
      const b = expr(priority + 1);
      switch (implicit ? '×' : t) {
        case '+':
          a = addNumbers(a, b);
          break;
        case '−':
          a = addNumbers(a, b, true);
          break;
        case '×':
          a = calc.mode === 8 && Array.isArray(a) && Array.isArray(b) ? math.cross(a, b) : math.multiply(a, b);
          break;
        case '÷':
          a = math.divide(a, b);
          break;
        case '⌟':
          if (peek() === '⌟') {
            take();
            const denom = expr(priority + 1);
            a = Math.sign(a || 1) * (Math.abs(a) + b / denom);
          } else a = math.divide(a, b);
          break;
        case 'Dot':
          a = math.dot(a, b);
          break;
        case '∠':
          a = math.complex({ r: a, phi: b * angle });
          break;
        case '^':
          a = power(a, b);
          break;
        case 'ˣ√':
          a = root(b, a);
          break;
        case 'nPr':
        case 'nCr':
          if (a < b || b < 0 || !Number.isInteger(a) || !Number.isInteger(b) || a >= 1e10) error();
          if ((t === 'nCr' ? Math.min(b, a - b) : b) > 500) error();
          a = t === 'nPr' ? math.permutations(a, b) : math.combinations(a, b);
          break;
        case 'and':
          a = a & b;
          break;
        case 'or':
          a = a | b;
          break;
        case 'xor':
          a = a ^ b;
          break;
        case 'xnor':
          a = ~(a ^ b);
          break;
      }
      if (base) a = Math.trunc(a);
    }
    return validateOperand(a);
  }
  let v = simplify(expr(0));
  if (at < tokens.length) syntax();
  if (v?.isComplex && calc.mode !== 2) error();
  if (typeof v === 'number' && Math.abs(v) < 1e-99) v = 0;
  if (base) {
    const limit = base === 2 ? 32768 : 2147483648;
    if (v < -limit || v >= limit) error();
  }
  return v;
}

// Display formatting is independent of the stored Ans precision.
function decimal(x, s) {
  if (!x) x = 0;
  const v = Number(x.toPrecision(10)),
    a = Math.abs(v);
  // Round from the calculator's decimal precision, not the binary value
  // just below a halfway point (e.g. 1.005 in Fix 2).
  if (s.format === 'Fix' && a < 1e10) {
    const rounded = math.bignumber(x.toPrecision(15)).toFixed(s.digits);
    return Number(rounded) === 0 ? rounded.replace('-', '') : rounded;
  }
  if (s.format === 'Sci') return math.bignumber(x.toPrecision(15)).toExponential((s.digits || 10) - 1);
  if (a >= 1e10 || (a !== 0 && a < (s.norm === 2 ? 1e-9 : 0.01))) return v.toExponential();
  return String(v);
}
function ratio(x, max = 9999) {
  if (x === 0 || !Number.isFinite(x) || Math.abs(x) > 1e9) return null;
  const sign = Math.sign(x);
  x = Math.abs(x);
  let a = 0,
    b = 1,
    c = 1,
    d = 0,
    v = x;
  for (let i = 0; i < 25; i++) {
    const n = Math.floor(v);
    [a, b] = [b, n * b + a];
    [c, d] = [d, n * d + c];
    if (d > max || b > 9999999999) break;
    if (b && Math.abs(x - b / d) <= Math.abs(x) * 2e-13) return [sign * b, d];
    v = 1 / (v - n);
  }
  return null;
}
function digits(x) {
  return [...String(x).replaceAll('-', '−')];
}
// Match simple sums of two quadratic surds using small square-free radicands.
function radicalPair(x) {
  const roots = [1, 2, 3, 5, 6, 7, 10, 11, 13, 14, 15, 17, 19, 21, 22, 23, 26, 30];
  const part = (a, b) => [
    ...(Math.abs(a) === 1 && b !== 1 ? [] : digits(Math.abs(a))),
    ...(b === 1 ? [] : [form('sqrt', digits(b))]),
  ];
  for (let den = 1; den <= 12; den++)
    for (let i = 0; i < roots.length; i++) {
      const u = roots[i],
        p = Math.sqrt(u);
      for (let a = 1; a <= 12; a++)
        for (let j = i + 1; j < roots.length; j++) {
          const v = roots[j],
            q = Math.sqrt(v);
          for (const sign of [1, -1]) {
            const b = Math.round((x * den - sign * a * p) / q);
            if (!b || Math.abs(b) > 12 || Math.abs(x - (sign * a * p + b * q) / den) > 1e-13 * Math.abs(x))
              continue;
            const top = [...(sign < 0 ? ['−'] : []), ...part(a, u), b < 0 ? '−' : '+', ...part(b, v)];
            return den > 1 ? [form('frac', top, digits(den))] : top;
          }
        }
    }
}
function numberResult(x, calc) {
  const s = calc.settings,
    style = calc.style;
  if (calc.mode === 4) {
    if (calc.base !== 10 && x < 0) x += calc.base === 2 ? 65536 : 4294967296;
    const size = { 2: 16, 8: 11, 10: 1, 16: 8 }[calc.base];
    return digits(x.toString(calc.base).toUpperCase().padStart(size, '0'));
  }
  if (style === 'dms') {
    const n = Math.round(Math.abs(x) * 360000) / 100;
    return digits(
      (x < 0 ? '-' : '') +
        Math.floor(n / 3600) +
        '°' +
        Math.floor((n % 3600) / 60) +
        '′' +
        +(n % 60).toFixed(2) +
        '″',
    );
  }
  if (style === 'eng' && x) {
    const power = calc.eng;
    return [...digits(+(x / 10 ** power).toPrecision(10)), '×', '1', '0', form('pow', digits(power))];
  }
  const exact =
    (style === 'exact' ||
      (s.output === 'math' && s.format === 'Norm' && style !== 'decimal' && !calc.approx)) &&
    calc.natural;
  if (exact && x && !Number.isInteger(x)) {
    let r = ratio(x),
      unit = [];
    if (!r) {
      r = ratio(x / Math.PI, 100);
      if (r && Math.abs(r[0]) <= 1000) unit = ['π'];
      else r = null;
    }
    if (!r) {
      for (let i = 2; i <= 200; i++) {
        if (Number.isInteger(Math.sqrt(i))) continue;
        const q = ratio(x / Math.sqrt(i), 99);
        if (q && Math.abs(q[0]) <= 999) {
          r = q;
          unit = [form('sqrt', digits(i))];
          break;
        }
      }
    }
    if (!r && Math.abs(x) < 100 && /√|sin|cos|tan|\^/.test(calc.ed.text)) {
      const pair = radicalPair(x);
      if (pair) return pair;
    }
    if (r && String(Math.abs(r[0])).length + String(r[1]).length <= 10) {
      const [n, d] = r,
        sign = n < 0 ? ['−'] : [],
        abs = Math.abs(n);
      if (!unit.length && abs > d && d > 1 && (calc.mixed ?? s.mixed))
        return [...sign, ...digits(Math.floor(abs / d)), form('frac', digits(abs % d), digits(d))];
      const top = [...(unit.length && abs === 1 ? [] : digits(abs)), ...unit];
      return [...sign, ...(d === 1 ? top : [form('frac', top, digits(d))])];
    }
  }
  if (!calc.natural && style === 'exact') {
    const r = ratio(x);
    if (r && r[1] !== 1) {
      if ((calc.mixed ?? s.mixed) && Math.abs(r[0]) > r[1])
        return digits(Math.trunc(r[0] / r[1]) + '⌟' + Math.abs(r[0] % r[1]) + '⌟' + r[1]);
      return digits(r[0] + '⌟' + r[1]);
    }
  }
  const [mantissa, power] = decimal(x, s).split('e');
  const out = digits(s.comma ? mantissa.replace('.', ',') : mantissa);
  if (power != null) out.push('×', '1', '0', form('pow', digits(+power)));
  return out;
}
function resultTokens(v, calc) {
  if (v?.isComplex) {
    if (calc.polar ?? calc.settings.polar)
      return [
        ...numberResult(math.abs(v), calc),
        '∠',
        ...numberResult(math.arg(v) / radian[calc.settings.angle], calc),
      ];
    return [
      ...(v.re ? numberResult(v.re, calc) : []),
      ...(v.im < 0 ? ['−'] : v.re ? ['+'] : []),
      ...(Math.abs(v.im) === 1 ? [] : numberResult(Math.abs(v.im), calc)),
      'i',
    ];
  }
  return numberResult(v, calc);
}
function estimate(calc, x, kind) {
  const a = calc.statValue('A'),
    b = calc.statValue('B'),
    t = calc.statType;
  if (t === 3) {
    const c = calc.statValue('C');
    if (kind === 'ŷ') return a + b * x + c * x * x;
    return (-b + (kind === 'x̂1' ? 1 : -1) * Math.sqrt(b * b - 4 * c * (a - x))) / (2 * c);
  }
  if (kind === 'ŷ') {
    switch (t) {
      case 2:
        return a + b * x;
      case 4:
        return a + b * Math.log(x);
      case 5:
        return a * Math.exp(b * x);
      case 6:
        return a * b ** x;
      case 7:
        return a * x ** b;
      case 8:
        return a + b / x;
    }
  }
  switch (t) {
    case 2:
      return (x - a) / b;
    case 4:
      return Math.exp((x - a) / b);
    case 5:
      return Math.log(x / a) / b;
    case 6:
      return Math.log(x / a) / Math.log(b);
    case 7:
      return (x / a) ** (1 / b);
    case 8:
      return b / (x - a);
  }
}
function statistics(rows, type, freq, name) {
  const data = rows
    .filter((r) => r[0] != null && (!freq || r.at(-1) !== 0))
    .map((r) => [r[0], r[1] ?? 0, freq ? (r.at(-1) ?? 1) : 1]);
  const sum = (f) => data.reduce((s, [x, y, w]) => s + w * f(x, y), 0),
    n = sum(() => 1);
  if (!n) error();
  const X = sum((x) => x),
    Y = sum((x, y) => y),
    XX = sum((x) => x * x),
    XY = sum((x, y) => x * y),
    YY = sum((x, y) => y * y);
  // Center first. Subtracting two sums of squares loses the spread when
  // values are close together and far from zero. Keep frequency weights.
  const vx = sum((x) => (x - X / n) ** 2),
    vy = sum((x, y) => (y - Y / n) ** 2);
  const values = {
    'Σx²': XX,
    Σx: X,
    'Σy²': YY,
    Σy: Y,
    Σxy: XY,
    'Σx³': sum((x) => x ** 3),
    'Σx²y': sum((x, y) => x * x * y),
    'Σx⁴': sum((x) => x ** 4),
    n,
    x̄: X / n,
    σx: Math.sqrt(vx / n),
    sx: Math.sqrt(vx / (n - 1)),
    ȳ: Y / n,
    σy: Math.sqrt(vy / n),
    sy: Math.sqrt(vy / (n - 1)),
    minX: Math.min(...data.map((r) => r[0])),
    maxX: Math.max(...data.map((r) => r[0])),
    minY: Math.min(...data.map((r) => r[1])),
    maxY: Math.max(...data.map((r) => r[1])),
  };
  if (Object.hasOwn(values, name)) return finite(values[name]);
  if (type === 3) {
    // A quadratic needs three distinct abscissas, regardless of frequency.
    if (new Set(data.map(([x]) => x)).size < 3) error();
    const mean = X / n;
    const scale = Math.max(...data.map(([x]) => Math.abs(x - mean)));
    const z = (x) => (x - mean) / scale;
    const z1 = sum(z), z2 = sum((x) => z(x) ** 2), z3 = sum((x) => z(x) ** 3);
    const [p, q, r] = math
      .lusolve(
        [
          [n, z1, z2],
          [z1, z2, z3],
          [z2, z3, sum((x) => z(x) ** 4)],
        ],
        [Y, sum((x, y) => z(x) * y), sum((x, y) => z(x) ** 2 * y)],
      )
      .flat();
    const c = r / scale ** 2, b = q / scale - 2 * c * mean;
    return finite({ A: p - mean * (b + c * mean), B: b, C: c }[name]);
  }
  const f = (x) => (type === 4 || type === 7 ? Math.log(x) : type === 8 ? 1 / x : x);
  const g = (y) => ([5, 6, 7].includes(type) ? Math.log(y) : y);
  const mx = sum((x) => f(x)) / n,
    my = sum((x, y) => g(y)) / n;
  const cov = sum((x, y) => (f(x) - mx) * (g(y) - my)),
    ax = sum((x) => (f(x) - mx) ** 2),
    ay = sum((x, y) => (g(y) - my) ** 2);
  const b = cov / ax,
    a = my - b * mx;
  return finite(
    {
      A: [5, 6, 7].includes(type) ? Math.exp(a) : a,
      B: type === 6 ? Math.exp(b) : b,
      r: cov / Math.sqrt(ax * ay),
    }[name],
  );
}
