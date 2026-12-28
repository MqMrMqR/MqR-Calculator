'use strict';
const defaults = () => ({
  angle: 'D',
  input: 'math',
  output: 'math',
  format: 'Norm',
  digits: 0,
  norm: 1,
  mixed: false,
  comma: false,
  polar: false,
  freq: false,
  contrast: 5,
});
const freshVars = () => ({ A: 0, B: 0, C: 0, D: 0, E: 0, F: 0, X: 0, Y: 0, M: 0, Ans: 0 });
const letters = { neg: 'A', dms: 'B', hyp: 'C', sin: 'D', cos: 'E', tan: 'F', ')': 'X', sd: 'Y', mem: 'M' };
const normal = {
  neg: '(−)',
  inv: '⁻¹',
  sq: '²',
  dms: '°',
  sin: 'sin(',
  cos: 'cos(',
  tan: 'tan(',
  log: 'log(',
  ln: 'ln(',
  ans: 'Ans',
  exp: '×10',
};
const shifted = {
  integral: 'deriv',
  inv: '!',
  logbase: 'sum',
  frac: 'mixed',
  sqrt: 'cbrt',
  sq: '³',
  pow: 'root',
  neg: '∠',
  hyp: 'abs',
  sin: 'sin⁻¹(',
  cos: 'cos⁻¹(',
  tan: 'tan⁻¹(',
  '(': '%',
  ')': ',',
  '×': 'nPr',
  '÷': 'nCr',
  '+': 'Pol(',
  '−': 'Rec(',
  0: 'Rnd(',
  '.': 'Ran#',
  exp: 'π',
};
const alphaMap = { ...letters, calc: '=', integral: ':', eng: 'i', '.': 'RanInt#(', exp: 'e' };
const baseKeys = { sq: 10, pow: 16, log: 2, ln: 8 };
const axes = ['left', 'right', 'up', 'down'];
const modes = ['', 'COMP', 'CMPLX', 'STAT', 'BASE-N', 'EQN', 'MATRIX', 'TABLE', 'VECTOR'];
const dims = [
  [3, 3],
  [3, 2],
  [3, 1],
  [2, 3],
  [2, 2],
  [2, 1],
  [1, 3],
  [1, 2],
  [1, 1],
];
const paired = (items) =>
  items.reduce((rows, s, i) => {
    if (i % 2) rows.at(-1).push(i + 1 + ':' + s);
    else rows.push([i + 1 + ':' + s]);
    return rows;
  }, []);
const menuRows = {
  mode: paired(modes.slice(1)),
  setup: paired(['MthIO', 'LineIO', 'Deg', 'Rad', 'Gra', 'Fix', 'Sci', 'Norm']),
  setup2: paired(['ab/c', 'd/c', 'CMPLX', 'STAT', 'Disp', '◀CONT▶']),
  math: [['1:MathO', '2:LineO']],
  Fix: ['Fix 0~9?'],
  Sci: ['Sci 0~9?'],
  Norm: ['Norm 1~2?'],
  contrast: ['   Contrast', '◀ Light   Dark ▶', '', '      [AC]'],
  polar: ['CMPLX', ['1:a+bi', '2:r∠θ']],
  freq: ['STAT', 'Frequency?', ['1:ON', '2:OFF']],
  comma: ['Disp', ['1:Dot', '2:Comma']],
  clear: ['Clear?', ['1:Setup', '2:Memory'], '3:All'],
  complete: ['Complete', '', '  Press [AC] key'],
  hyp: paired(['sinh', 'cosh', 'tanh', 'sinh⁻¹', 'cosh⁻¹', 'tanh⁻¹']),
  drg: [['1:°  2:ʳ  3:ᵍ']],
  cmplx: paired(['arg', 'Conjg', '▶r∠θ', '▶a+bi']),
  type: paired(['1-VAR', 'A+BX', '_+CX²', 'ln X', 'e^X', 'A.B^X', 'A.X^B', '1/X']),
  eqn: ['1:anX+bnY=cn', '2:anX+bnY+cnZ=dn', '3:aX²+bX+c=0', '4:aX³+bX²+cX+d=0'],
  matrix: paired(['Dim', 'Data', 'MatA', 'MatB', 'MatC', 'MatAns', 'det', 'Trn']),
  vector: paired(['Dim', 'Data', 'VctA', 'VctB', 'VctC', 'VctAns', 'Dot']),
  base: paired(['and', 'or', 'xor', 'xnor', 'Not', 'Neg', 'd', 'h']),
  base2: [['9:b', '0:o']],

  distr: paired(['P(', 'Q(', 'R(', '▶t']),
};
const statsItems = {
  sum: ['Σx²', 'Σx', 'Σy²', 'Σy', 'Σxy', 'Σx³', 'Σx²y', 'Σx⁴'],
  var: ['n', 'x̄', 'σx', 'sx', 'ȳ', 'σy', 'sy'],
  range: ['minX', 'maxX', 'minY', 'maxY'],
  reg: ['A', 'B', 'r', 'x̂', 'ŷ'],
};
class Calculator {
  constructor(storageKey = 'esplus1') {
    this.storageKey = storageKey;
    this.on = true;
    this.settings = defaults();
    this.vars = freshVars();
    this.mode = 1;
    try {
      const data = JSON.parse(localStorage.getItem(this.storageKey));
      if (data) {
        Object.assign(this.settings, data.settings);
        Object.assign(this.vars, data.vars);
        for (const k in this.vars)
          if (this.vars[k]?.mathjs === 'Complex') this.vars[k] = math.complex(this.vars[k].re, this.vars[k].im);
      }
    } catch {}
    this.reset();
  }
  save() {
    try {
      localStorage.setItem(this.storageKey, JSON.stringify({ settings: this.settings, vars: this.vars }));
    } catch {}
  }
  get natural() {
    return this.settings.input === 'math' && ![3, 4, 6, 8].includes(this.mode) && !this.prompt;
  }
  get vector() {
    return this.mode === 8;
  }
  get prefix() {
    return this.vector ? 'Vct' : 'Mat';
  }
  get name() {
    return modes[this.mode];
  }
  off() {
    this.on = false;
    this.save();
  }
  clear() {
    this.ed = new Editor();
    this.result = null;
    this.style = 'auto';
    this.mod = '';
    this.menu = null;
    this.message = null;
    this.prompt = null;
    this.pair = null;
    this.solution = null;
    this.solutions = null;
    this.pending = [];
    this.mixed = null;
    this.polar = null;
    this.label = '';
    this.approx = false;
    this.hist = this.history.length;
    this.calcAgain = null;
    this.scroll = 0;
  }
  reset() {
    this.history = [];
    this.grid = null;
    this.base = 10;
    this.clear();
  }
  select(mode) {
    if (this.mode !== mode) {
      this.statData = null;
      for (const k of Object.keys(this.vars)) if (/^(Mat|Vct)/.test(k)) delete this.vars[k];
    }
    this.mode = mode;
    this.reset();
    this.menu = { 3: 'type', 5: 'eqn', 6: 'choose', 8: 'choose' }[mode] || null;
    this.editData = false;
    if (mode === 7) this.label = 'f(X)=';
  }
  fail(ex) {
    const msg = ex.message || '';
    this.message =
      /^(Syntax ERROR|Math ERROR|Time Out|Can't Solve|Argument ERROR|Dimension ERROR|Insufficient MEM|Variable ERROR)$/.test(
        msg,
      )
        ? msg
        : /dimension|matrix|square|shape/i.test(msg)
          ? 'Dimension ERROR'
          : 'Math ERROR';
    this.mod = '';
    this.menu = null;
  }
  menus() {
    const m = this.menu;
    if (m === 'confirm')
      return [['', 'Setup', 'Memory', 'All'][this.clearWhat] + '?', '', '[=]:Yes', '[AC]:Cancel'];
    if (m === 'const' || m === 'conv')
      return [m.toUpperCase() + ' 01~40', '', this.code + '_'.repeat(2 - this.code.length)];
    if (m === 'choose')
      return [this.vector ? 'Vector?' : 'Matrix?', ...paired(['A', 'B', 'C'].map((k) => this.prefix + k))];
    if (m === 'dimV') return [this.dataKey + '(m) m?', ['1:3', '2:2']];
    if (m === 'dimM' || m === 'dimM2') {
      // The keypad choices start again at 1 on the second page.
      const page = m === 'dimM' ? dims.slice(0, 6) : dims.slice(6);
      return [this.dataKey + '(m×n) m×n?', ...paired(page.map(([r, c]) => r + '×' + c))];
    }
    if (m === 'stat')
      return paired(['Type', 'Data', 'Sum', 'Var', this.statType === 1 ? 'Distr' : 'Reg', 'MinMax']);
    if (m === 'statEdit') return paired(['Type', 'Data', 'Edit']);
    if (m === 'edit') return ['1:Ins', '2:Del-A'];
    if (statsItems[m]) return paired(this.statOptions(m));
    return menuRows[m] || [];
  }
  statOptions(m) {
    if (this.statType === 1) return statsItems[m].slice(0, m === 'var' ? 4 : 2);
    if (m === 'reg' && this.statType === 3) return ['A', 'B', 'C', 'x̂1', 'x̂2', 'ŷ'];
    return statsItems[m];
  }
  statValue(tag) {
    return statistics(this.statData, this.statType, this.settings.freq, tag);
  }
  menuKey(id) {
    const m = this.menu,
      s = this.settings,
      n = Number(id),
      digit = /^[0-9]$/.test(id);
    if (id === 'ac') {
      this.menu = null;
      this.mod = '';
      // AC from the statistics type menu enters the STAT calculation screen.
      if (m === 'type') {
        if (!this.statData) this.startStats(1);
        this.grid = null;
        this.clear();
      }
      if (m === 'eqn' && !this.coeff) this.select(1);
      return;
    }
    if (m === 'contrast') {
      if (id === 'left' || id === 'right')
        s.contrast = Math.min(10, Math.max(0, s.contrast + (id === 'right' ? 1 : -1)));
      return;
    }
    if (m === 'dimM' && id === 'down') {
      this.menu = 'dimM2';
      return;
    }
    if (m === 'dimM2' && id === 'up') {
      this.menu = 'dimM';
      return;
    }
    if (m === 'setup' && id === 'down') {
      this.menu = 'setup2';
      return;
    }
    if (m === 'setup2' && id === 'up') {
      this.menu = 'setup';
      return;
    }
    if (m === 'base' && id === 'down') {
      this.menu = 'base2';
      return;
    }
    if (m === 'base2' && id === 'up') {
      this.menu = 'base';
      return;
    }
    if (m === 'confirm' && id === '=') {
      if (this.clearWhat !== 1) this.vars = freshVars();
      if (this.clearWhat !== 2) {
        this.settings = defaults();
        this.mode = 1;
      }
      this.reset();
      this.menu = 'complete';
      this.save();
      return;
    }
    if (!digit) return;
    if (m === 'const' || m === 'conv') {
      this.code += id;
      if (this.code.length < 2) return;
      let code = Number(this.code) - 1;
      this.menu = null;
      if (code < 0 || code >= 40) syntax();
      return this.input(m + ':' + code);
    }
    if (m === 'Fix' || m === 'Sci' || (m === 'Norm' && [1, 2].includes(n))) {
      s.format = m;
      if (m === 'Norm') s.norm = n;
      else s.digits = n;
      this.menu = null;
      this.save();
      return;
    }
    if (m === 'base' || m === 'base2') {
      const t = ['base:8', 'and', 'or', 'xor', 'xnor', 'Not(', 'Neg(', 'base:10', 'base:16', 'base:2'][n];
      this.menu = null;
      return this.input(t);
    }
    if (!n) return;
    const limit = {
      mode: 8,
      setup: 8,
      setup2: 6,
      math: 2,
      clear: 3,
      hyp: 6,
      drg: 3,
      cmplx: 4,
      type: 8,
      eqn: 4,
      matrix: 8,
      vector: 7,
      choose: 3,
      dimM: 6,
      dimM2: 3,
      dimV: 2,
      stat: 6,
      statEdit: 3,
      edit: 2,
      distr: 4,
      polar: 2,
      freq: 2,
      comma: 2,
    };
    if (n > (limit[m] || (statsItems[m] ? this.statOptions(m).length : 0))) return;
    this.menu = null;
    if (m === 'mode') return this.select(n);
    if (m === 'setup') {
      if (n === 1) this.menu = 'math';
      if (n === 2) {
        s.input = s.output = 'line';
        this.reset();
      }
      if (n >= 3 && n <= 5) s.angle = 'DRG'[n - 3];
      if (n >= 6) this.menu = ['Fix', 'Sci', 'Norm'][n - 6];
    } else if (m === 'setup2') {
      if (n < 3) s.mixed = n === 1;
      else this.menu = ['polar', 'freq', 'comma', 'contrast'][n - 3];
    } else if (m === 'math') {
      s.input = 'math';
      s.output = n === 1 ? 'math' : 'line';
      this.reset();
    } else if (m === 'freq' || m === 'polar' || m === 'comma') {
      s[m] = m === 'freq' ? n === 1 : n === 2;
      if (m === 'freq' && this.mode === 3) this.startStats(this.statType || 1);
    } else if (m === 'clear') {
      this.menu = 'confirm';
      this.clearWhat = n;
    } else if (m === 'hyp') this.input(['sinh(', 'cosh(', 'tanh(', 'asinh(', 'acosh(', 'atanh('][n - 1]);
    else if (m === 'drg') this.input(['°d', 'ʳ', 'ᵍ'][n - 1]);
    else if (m === 'cmplx') {
      if (n <= 2) this.input(n === 1 ? 'arg(' : 'Conjg(');
      else this.polar = n === 3;
    } else if (m === 'eqn') this.startEq(n);
    else if (m === 'type') this.startStats(n);
    else if (m === 'stat' || m === 'statEdit') {
      if (n === 1) this.menu = 'type';
      else if (n === 2) this.openStats();
      else
        this.menu =
          m === 'statEdit' ? 'edit' : ['sum', 'var', this.statType === 1 ? 'distr' : 'reg', 'range'][n - 3];
    } else if (m === 'edit') {
      const rows = this.statData,
        g = this.grid;
      if (n === 1) {
        rows.splice(g.y, 0, []);
        rows.pop();
      } else {
        rows.forEach((_, i) => (rows[i] = []));
        g.x = g.y = g.top = g.left = 0;
      }
    } else if (statsItems[m]) {
      const tag = this.statOptions(m)[n - 1];
      if (tag) this.input('stat:' + tag);
    } else if (m === 'distr') this.input(['P(', 'Q(', 'R(', '▶t'][n - 1]);
    else if (m === 'matrix' || m === 'vector') {
      if (n < 3) {
        this.editData = n === 2;
        this.menu = 'choose';
      } else
        this.input(
          [
            this.prefix + 'A',
            this.prefix + 'B',
            this.prefix + 'C',
            this.prefix + 'Ans',
            this.vector ? 'Dot' : 'det(',
            'Trn(',
          ][n - 3],
        );
    } else if (m === 'choose') {
      this.dataKey = this.prefix + 'ABC'[n - 1];
      if (this.editData && this.vars[this.dataKey]) this.openArray(this.dataKey);
      else this.menu = this.vector ? 'dimV' : 'dimM';
    } else if (m === 'dimM' || m === 'dimM2' || m === 'dimV') {
      const [r, c] = this.vector ? [1, 4 - n] : dims[(m === 'dimM2' ? 6 : 0) + n - 1];
      this.vars[this.dataKey] = this.vector
        ? Array(c).fill(0)
        : Array.from({ length: r }, () => Array(c).fill(0));
      this.openArray(this.dataKey);
    }
    this.save();
  }
  openGrid(kind, rows, columns, title = '') {
    this.clear();
    this.grid = { kind, rows, columns, title, x: 0, y: 0, top: 0, left: 0 };
  }
  openArray(key, answer = false) {
    const rows = this.vector ? [this.vars[key]] : this.vars[key];
    this.openGrid(
      answer ? 'arrayResult' : 'array',
      rows,
      Array.from({ length: rows[0].length }, (_, i) => String(i + 1)),
      key,
    );
  }
  startStats(type) {
    const prev = this.statType;
    this.statType = type;
    const cols = (type === 1 ? 1 : 2) + Number(this.settings.freq);
    if (!this.statData || this.statData.length !== Math.floor(80 / cols) || (prev === 1) !== (type === 1))
      this.statData = Array.from({ length: Math.floor(80 / cols) }, () => []);
    this.openStats();
  }
  openStats() {
    const cols = this.statType === 1 ? ['X'] : ['X', 'Y'];
    if (this.settings.freq) cols.push('FREQ');
    this.openGrid('stats', this.statData, cols);
  }
  startEq(n) {
    this.eqType = n;
    const r = [2, 3, 1, 1][n - 1],
      c = [3, 4, 3, 4][n - 1];
    this.coeff = Array.from({ length: r }, () => Array(c).fill(0));
    this.openGrid('coeff', this.coeff, 'abcd'.slice(0, c).split(''));
  }
  solveEq() {
    const t = this.eqType,
      a = this.coeff;
    let answers;
    if (t <= 2) {
      const matrix = a.map((r) => r.slice(0, -1));
      // A dependent system can yield an arbitrary solution in LU solve.
      // EQN has room for a single solution only. Scale each row first.
      const scaled = matrix.map((row) => {
        const scale = Math.max(...row.map(Math.abs));
        if (!scale) error();
        return row.map((entry) => entry / scale);
      });
      if (Math.abs(math.det(scaled)) <= 8 * Number.EPSILON) error();
      answers = math
        .lusolve(
          matrix,
          a.map((r) => r.at(-1)),
        )
        .flat();
    } else {
      if (!a[0][0]) error();
      const [leading, linear, constant] = a[0];
      const discriminant = linear * linear - 4 * leading * constant;
      if (t === 3 && discriminant > 0) {
        // Use the sign that adds magnitudes, then recover the smaller
        // root from the product. Subtraction can round it all the way to 0.
        const q = -0.5 * (linear + (linear < 0 ? -1 : 1) * Math.sqrt(discriminant));
        answers = [q / leading, constant / q];
      } else answers = math.polynomialRoot(...a[0].slice().reverse());
      answers.sort((x, y) => math.re(y) - math.re(x) || math.im(y) - math.im(x));
    }
    this.grid = null;
    this.solutions = answers.map(simplify);
    this.solIndex = 0;
    this.showSolution();
  }
  showSolution() {
    const i = this.solIndex;
    this.result = this.solutions[i];
    this.style = 'auto';
    this.vars.Ans = this.result;
    this.label = (this.eqType < 3 ? 'XYZ'[i] : 'X' + (this.solutions.length > 1 ? i + 1 : '')) + '=';
  }
  gridKey(id) {
    const g = this.grid,
      cols = g.columns.length,
      rows = g.rows.length;
    if (id === 'ac') {
      if (!this.ed.empty) {
        this.ed = new Editor();
        return true;
      }
      if (g.kind === 'coeff') {
        g.rows.forEach((r) => r.fill(0));
        g.x = g.y = g.top = g.left = 0;
        return true;
      }
      this.grid = null;
      this.clear();
      if (g.kind === 'table') this.label = 'f(X)=';
      return true;
    }
    if (id === 'del' && this.ed.empty && g.kind === 'stats') {
      g.rows.splice(g.y, 1);
      g.rows.push([]);
      return true;
    }
    if (axes.includes(id) && this.ed.empty) {
      if (id === 'right') g.x = Math.min(cols - 1, g.x + 1);
      if (id === 'left') g.x = Math.max(0, g.x - 1);
      if (id === 'down') g.y = Math.min(rows - 1, g.y + 1);
      if (id === 'up') g.y = Math.max(0, g.y - 1);
      return true;
    }
    if (g.kind === 'arrayResult' && ['+', '−', '×', '÷', 'sq', 'inv'].includes(id)) {
      this.grid = null;
      this.ed.add(this.prefix + 'Ans');
      return false;
    }
    if (['table', 'arrayResult'].includes(g.kind)) return true;
    if (id !== '=') return false;
    if (g.kind === 'coeff' && this.ed.empty) {
      this.solveEq();
      return true;
    }
    if (!this.ed.empty) {
      const v = real(evaluate(this.ed.tree, this));
      const row = g.rows[g.y];
      if (g.columns[g.x] === 'FREQ' && (!Number.isInteger(v) || v < 0)) error();
      row[g.x] = v;
      if (g.kind === 'stats' && this.settings.freq && row[cols - 1] == null) row[cols - 1] = 1;
      this.ed = new Editor();
    }
    if (g.kind === 'stats') g.y = Math.min(rows - 1, g.y + 1);
    else if (g.x < cols - 1) g.x++;
    else if (g.y < rows - 1) {
      g.x = 0;
      g.y++;
    } else if (g.kind === 'coeff') g.x = g.y = 0;
    // Mat/Vct leave the last cell selected after confirming its value.
    return true;
  }
  ask(type, keys, values, tree) {
    this.prompt = { type, keys, values, tree, index: 0 };
    this.ed = new Editor();
    this.result = null;
  }
  startCalc(solveIt) {
    let tree = this.ed.tree;
    if (!tree.length) return;
    let target = 'X';
    if (solveIt && tree.at(-2) === ',' && Object.values(letters).includes(tree.at(-1))) {
      target = tree.at(-1);
      tree = tree.slice(0, -2);
    }
    const collect = (nodes) => nodes.flatMap((t) => (t.f ? t.f.flatMap(collect) : [t]));
    let keys = [...new Set(collect(tree).filter((t) => Object.values(letters).includes(t)))];
    if (solveIt) {
      if (!keys.includes(target)) error('Variable ERROR');
      keys = keys.filter((k) => k !== target);
      keys.push(target);
    } else if (tree[1] === '=') keys = keys.filter((k) => k !== tree[0]);
    if (!keys.length) return this.calculate();
    this.ask(
      solveIt ? 'solve' : 'calc',
      keys,
      keys.map((k) => this.vars[k]),
      tree,
    );
  }
  respond() {
    const p = this.prompt;
    if (!this.ed.empty) p.values[p.index] = evaluate(this.ed.tree, this);
    if (p.type !== 'table') this.vars[p.keys[p.index]] = p.values[p.index];
    this.ed = new Editor();
    if (++p.index < p.keys.length) return;
    this.prompt = null;
    this.ed = new Editor(p.tree);
    if (p.type === 'table') {
      const [start, end, step] = p.values;
      if (end <= start || step <= 0) error();
      const count = Math.floor((end - start) / step + 1e-10) + 1;
      if (count > 30) error('Insufficient MEM');
      const rows = Array.from({ length: count }, (_, i) => {
        const x = +(start + step * i).toPrecision(14);
        let y;
        try {
          y = evaluate(p.tree, this, { ...this.vars, X: x });
        } catch {
          y = 'ERROR';
        }
        return [x, y];
      });
      this.tableTree = p.tree;
      this.openGrid('table', rows, ['X', 'F(X)']);
    } else if (p.type === 'solve') {
      const v = p.keys.at(-1),
        cut = p.tree.indexOf('=');
      const fn = (x) => {
        const vars = { ...this.vars, [v]: x };
        if (cut === -1) return real(evaluate(p.tree, this, vars));
        return (
          real(evaluate(p.tree.slice(0, cut), this, vars)) - real(evaluate(p.tree.slice(cut + 1), this, vars))
        );
      };
      const [x, diff] = solve(fn, p.values.at(-1));
      this.vars.Ans = this.vars[v] = x;
      this.solution = { v, x, diff };
      this.result = x;
    } else {
      this.calculate();
      this.calcAgain = p.tree;
    }
    this.save();
  }
  calculate(decimalOnly = false) {
    if (this.prompt) return this.respond();
    if (this.mode === 7) {
      if (this.ed.empty) return;
      return this.ask('table', ['Start', 'End', 'Step'], [1, 5, 1], this.ed.tree);
    }
    if (this.solutions) {
      if (this.solIndex + 1 < this.solutions.length) {
        this.solIndex++;
        this.showSolution();
      } else this.openGrid('coeff', this.coeff, 'abcd'.slice(0, this.coeff[0].length).split(''));
      return;
    }
    if (this.calcAgain && !this.pending.length) {
      this.ed = new Editor(this.calcAgain);
      return this.startCalc(false);
    }
    if (
      this.mode === 4 &&
      this.result !== null &&
      !this.pending.length &&
      this.history[this.hist]?.base !== this.base
    ) {
      // A change of display radix must not reinterpret the old input digits.
      return;
    }
    if (this.ed.empty && this.history.length) {
      const previous = this.history.at(-1);
      this.ed = new Editor(copy(previous.tree));
      if (this.mode === 4) this.base = previous.base;
    }
    if (this.ed.empty) return;
    let tree = this.ed.tree;
    if (this.pending.length) tree = this.pending.shift();
    else if (tree.includes(':')) {
      let groups = [[]];
      for (const t of tree) {
        if (t === ':') groups.push([]);
        else groups.at(-1).push(t);
      }
      tree = groups.shift();
      this.pending = groups;
    }
    this.ed = new Editor(tree);
    this.pair = null;
    const assign = tree[1] === '=' && Object.values(letters).includes(tree[0]);
    const v = evaluate(assign ? tree.slice(2) : tree, this);
    if (assign) this.vars[tree[0]] = v;
    if (Array.isArray(v)) {
      const key = this.prefix + 'Ans';
      this.vars[key] = v;
      this.openArray(key, true);
      return;
    }
    this.result = v;
    this.vars.Ans = v;
    this.style = decimalOnly ? 'decimal' : tree.includes('°') ? 'dms' : 'auto';
    // A decimal operand can still produce an exact fraction under MathO (e.g. 9.1 ÷ 9).
    const expression = this.ed.text;
    this.approx =
      /Ran#|∫|d\/dx|conv:|const:|×10/.test(expression) ||
      (expression.includes('.') && !/[÷/]/.test(expression));
    if (!this.natural && tree.includes('⌟') && !decimalOnly) this.style = 'exact';
    this.mixed = null;
    this.scroll = 0;
    this.history.push({
      tree: copy(tree),
      value: v,
      approx: this.approx,
      style: this.style,
      pair: this.pair,
      base: this.base,
    });
    while (this.history.length > 1 && this.history.reduce((len, h) => len + literal(h.tree).length, 0) > 200)
      this.history.shift();
    this.hist = this.history.length - 1;
    this.save();
  }
  get canReplay() {
    return (
      !this.grid && !this.prompt && !this.label && !this.solutions && (this.result !== null || this.ed.empty)
    );
  }
  replayIndex(id) {
    if (!this.canReplay || !this.history.length) return -1;
    if (this.result === null) return id === 'up' ? this.history.length - 1 : 0;
    const i = this.hist + (id === 'up' ? -1 : 1);
    return i >= 0 && i < this.history.length ? i : -1;
  }
  recallHistory(id) {
    const i = this.replayIndex(id);
    if (i < 0) return;
    const h = this.history[i];
    this.clear();
    this.hist = i;
    this.ed = new Editor(copy(h.tree));
    this.result = h.value;
    if (this.mode === 4) this.base = h.base;
    this.pair = h.pair;
    this.approx = h.approx;
    this.style = h.style;
  }
  input(t) {
    if (this.result !== null) {
      const chain =
        [
          '+',
          '−',
          '×',
          '÷',
          '!',
          '%',
          '²',
          '³',
          '⁻¹',
          'pow',
          'nPr',
          'nCr',
          '∠',
          'frac',
          '°d',
          'ʳ',
          'ᵍ',
          'and',
          'or',
          'xor',
          'xnor',
        ].includes(t) || t.startsWith('conv:');
      // Continue the number on screen, including a recalled result or variable.
      if (chain) this.vars.Ans = this.result;
      this.clear();
      if (chain) this.ed.add('Ans');
    }
    if (t === '×10' && this.natural) {
      if (
        this.ed.at &&
        !['+', '−', '×', '÷', '(−)', '(', ':', ',', '='].includes(this.ed.field[this.ed.at - 1])
      )
        this.ed.add('×');
      this.ed.add('1');
      this.ed.add('0');
      this.ed.add('pow');
      return;
    }
    if (!this.natural) {
      t =
        {
          integral: '∫(',
          deriv: 'd/dx(',
          sum: 'Σ(',
          frac: '⌟',
          mixed: '⌟',
          sqrt: '√(',
          cbrt: '³√(',
          root: 'ˣ√',
          pow: '^',
          abs: 'Abs(',
          logbase: 'log(',
        }[t] || t;
    }
    this.ed.add(t);
  }
  storeVariable(id, store) {
    const k = letters[id];
    if (!k) return;
    this.mod = '';
    if (store) {
      const v = this.result ?? (this.ed.empty ? this.vars.Ans : evaluate(this.ed.tree, this));
      this.vars[k] = v;
      this.result = v;
      this.ed.add('→' + k);
    } else {
      this.clear();
      this.ed.add(k);
      this.result = this.vars[k];
    }
    this.save();
  }
  memory(sign) {
    const v = this.result ?? (this.ed.empty ? this.vars.Ans : evaluate(this.ed.tree, this));
    this.vars.M = math.add(this.vars.M, math.multiply(sign, v));
    this.result = v;
    this.vars.Ans = v;
    this.ed.add(sign === 1 ? 'M+' : 'M−');
    this.save();
  }
  key(id) {
    if (id === 'on') {
      this.on = true;
      this.reset();
      if (this.mode === 7) this.label = 'f(X)=';
      if (this.mode === 3 && !this.statData) this.menu = 'type';
      if (this.mode === 5) this.menu = 'eqn';
      return;
    }
    if (!this.on) return;
    if (id === 'ac' && this.mod === 'shift') {
      this.mod = '';
      return this.off();
    }
    if (this.message || this.menu) {
      if (id === 'shift') {
        this.mod = this.mod === 'shift' ? '' : 'shift';
        return;
      }
      this.mod = '';
    }
    if (this.message) {
      const edit = axes.includes(id);
      this.message = null;
      if (!edit) {
        this.clear();
        return;
      }
      this.result = null;
      this.ed.seek(this.ed.tree, id === 'right' ? 0 : this.ed.tree.length);
      return;
    }
    if (this.menu && id === 'mode') {
      this.menu = 'mode';
      return;
    }
    if (this.menu) return this.menuKey(id);
    if (id === 'shift' || id === 'alpha') {
      this.mod = this.mod === id ? '' : id;
      return;
    }
    const mod = this.mod,
      shift = mod === 'shift',
      alpha = mod === 'alpha';
    this.mod = '';
    if (id === 'mode') {
      this.menu = shift ? 'setup' : 'mode';
      return;
    }
    if (id === 'ac') {
      if (this.grid) return this.gridKey(id);
      if (this.solutions) {
        this.openGrid('coeff', this.coeff, 'abcd'.slice(0, this.coeff[0].length).split(''));
        return;
      }
      this.clear();
      if (this.mode === 7) this.label = 'f(X)=';
      return;
    }
    if (mod === 'sto' || mod === 'rcl') return this.storeVariable(id, mod === 'sto');
    if (shift && id === 'del') {
      if (this.natural) this.ed.insert = !this.ed.insert;
      else this.ed.overwrite = !this.ed.overwrite;
      return;
    }
    if (shift && /^[1-9]$/.test(id)) {
      const m = ['', 'stat', 'cmplx', 'base', 'matrix', 'vector', '', 'const', 'conv', 'clear'][+id];
      if (!m) return;
      if (+id < 6 && m !== this.name.toLowerCase() && !(id === '3' && this.mode === 4)) return;
      if ((this.mode === 4 && ['7', '8'].includes(id)) || (this.mode === 7 && id === '8')) return;
      this.menu = m === 'stat' && this.grid ? 'statEdit' : m;
      this.code = '';
      return;
    }
    if (this.grid && this.gridKey(id)) return;
    if (this.mode === 4 && !shift && !alpha) {
      if (baseKeys[id]) {
        if (baseKeys[id] === 2 && this.result !== null && (this.result < -32768 || this.result >= 32768))
          error();
        this.base = baseKeys[id];
        return;
      }
      if (letters[id] && 'ABCDEF'.includes(letters[id])) {
        if (this.base === 16 || this.ed.tree.includes('base:16')) this.input(letters[id]);
        return;
      }
      if (id === '.' || id === 'exp') return;
    }
    if (alpha && alphaMap[id]) return this.input(alphaMap[id]);
    if (id === 'rcl') {
      this.mod = shift ? 'sto' : 'rcl';
      return;
    }
    if (id === 'calc') {
      if (this.prompt) return this.respond();
      return this.startCalc(shift);
    }
    if (id === '=') return this.calculate(shift);
    if (id === 'del') {
      if (this.result !== null) return;
      this.ed.del();
      return;
    }
    if (axes.includes(id)) {
      if (id === 'up' || id === 'down') {
        if (this.solutions) {
          this.solIndex = Math.max(
            0,
            Math.min(this.solutions.length - 1, this.solIndex + (id === 'up' ? -1 : 1)),
          );
          return this.showSolution();
        }
        if (this.result === null && this.ed.move(id)) return;
        if (this.canReplay) this.recallHistory(id);
      } else {
        if (this.result !== null) {
          if (this.mode === 4 && this.history[this.hist]) this.base = this.history[this.hist].base;
          this.result = null;
          this.pending = [];
          this.pair = null;
          this.solution = null;
          this.label = '';
          this.calcAgain = null;
          this.ed.seek(this.ed.tree, id === 'left' ? this.ed.tree.length : 0);
        } else if (!this.ed.move(id) && this.ed.field === this.ed.tree)
          this.ed.at = id === 'left' ? this.ed.tree.length : 0;
      }
      return;
    }
    if (id === 'sd') {
      if (this.result !== null) {
        if (shift) {
          this.mixed = !(this.mixed ?? this.settings.mixed);
          this.style = 'exact';
        } else
          this.style =
            this.style === 'exact' ||
            (this.style === 'auto' &&
              this.natural &&
              this.settings.output === 'math' &&
              !this.approx &&
              this.settings.format === 'Norm')
              ? 'decimal'
              : 'exact';
      }
      return;
    }
    if (id === 'dms' && this.result !== null) {
      this.style = this.style === 'dms' ? 'decimal' : 'dms';
      return;
    }
    if (id === 'mem') return this.memory(shift ? -1 : 1);
    if (id === 'eng') {
      if (this.mode === 2 && !shift) return this.input('i');
      if (this.result === null && !this.ed.empty) this.calculate();
      if (this.result !== null && this.result) {
        const power = Math.floor(Math.log10(Math.abs(this.result)) / 3) * 3;
        this.eng = this.style === 'eng' ? this.eng + (shift ? 3 : -3) : power + (shift ? 3 : 0);
        this.style = 'eng';
      }
      return;
    }
    if (shift && id === 'ans') {
      this.menu = 'drg';
      return;
    }
    if (!shift && id === 'hyp') {
      this.menu = 'hyp';
      return;
    }
    if (shift && ['ln', 'log'].includes(id)) {
      this.input(id === 'ln' ? 'e' : '10');
      return this.input('pow');
    }
    const t = shift ? shifted[id] : (normal[id] ?? id);
    if (t) this.input(t);
  }
}
let calculator = new Calculator();
