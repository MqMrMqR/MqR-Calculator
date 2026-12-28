'use strict';
// The edition has its own memory and editor. Mode 9 is private to MqR so the
// BASE-N input paths (and their integer-only restrictions) stay in Main.
const casPages = [
  [
    ['simplify', 'Simp'],
    ['factor', 'Factor'],
    ['expand', 'Expand'],
    ['solve', 'Solve'],
    ['diff', 'd/dx'],
    ['integral', '∫dx'],
    ['limit', 'Limit', 'To'],
    ['system', 'System'],
  ],
  [
    ['apart', 'Apart'],
    ['series', 'Series', 'At', 'Order'],
    ['sum', 'Σ', 'From', 'To'],
    ['area', '∫a,b', 'From', 'To'],
    ['nth', 'd/dx n', 'Order'],
    ['subst', 'Subst', 'Value'],
    ['trig', 'Trig'],
    ['join', 'Join'],
  ],
];
const casVariables = ['X', 'Y', 'Z', 'A', 'B', 'C', 'D', 'E', 'F', 'M'];
const casMenu = (m) => ['cas1', 'cas2', 'casSystem', 'casVar'].includes(m);
class MqRCalculator extends Calculator {
  constructor() {
    super('esplus-mqr');
    this.variable = 'X';
    this.lastIndex = 0;
    this.lastId = null;
    this.sequence = 0;
    this.records = [];
    // Inherit the normal COMP startup screen. CAS is available through MODE 4.
  }
  get natural() {
    return this.mode === 9 || super.natural;
  }
  get name() {
    return this.mode === 9 ? 'CAS' : super.name;
  }
  cancelCas() {
    if (this.cas?.busy) {
      this.cas.busy = false;
      symbolicEngine.cancel();
    }
  }
  reset() {
    this.cancelCas();
    super.reset();
    this.cas = null;
    if (this.mode === 9) this.menu = 'cas1';
  }
  off() {
    this.cancelCas();
    this.mod = '';
    super.off();
  }
  select(mode) {
    super.select(mode === 4 ? 9 : mode);
    if (this.mode === 9) {
      this.menu = 'cas1';
      symbolicEngine.prepare().catch(() => {});
    }
  }
  menus() {
    if (this.menu === 'mode') return paired(modes.slice(1).map((s, i) => (i === 3 ? 'CAS' : s)));
    if (this.menu === 'cas1' || this.menu === 'cas2')
      return paired(casPages[this.menu === 'cas2' ? 1 : 0].map((item) => item[1]));
    if (this.menu === 'casSystem') return ['System', '1: 2 Unknowns', '2: 3 Unknowns'];
    if (this.menu === 'casVar') return ['Variable?', '1:X 2:Y 3:Z 4:A', '5:B 6:C 7:D 8:E', '9:F 0:M'];
    return super.menus();
  }
  beginOperation(command, dimensions = 1) {
    const [op, title, ...more] = command;
    const labels =
      op === 'system' ? Array.from({ length: dimensions }, (_, i) => 'Eq' + (i + 1)) : ['', ...more];
    const fields = labels.map(() => new Editor());
    this.cas = {
      command,
      op,
      title,
      labels,
      fields,
      index: 0,
      record: null,
      replay: false,
      step: null,
      steps: [],
      answers: null,
      at: 0,
      decimal: false,
      offset: 0,
    };
    this.ed = fields[0];
    this.mod = '';
    this.menu = null;
  }
  // Immutable input snapshots keep Replay edits separate from previous results.
  remember(id, inputKey) {
    const s = this.cas;
    // Match the parser's operations across keypad and text entry. Keep the
    // original editor trees for recall, even with an older cached kernel.
    const fingerprint = JSON.stringify([
      s.op,
      this.variable,
      inputKey ?? s.fields.map((f) => f.tree),
      s.answers.map((a) => [a.label, a.plain]),
    ]);
    const previous = this.records.findIndex((record) => record.fingerprint === fingerprint);
    const runs = previous < 0 ? 1 : this.records[previous].runs + 1;
    if (previous >= 0) this.records.splice(previous, 1);
    s.record = {
      id,
      fingerprint,
      runs,
      command: s.command,
      variable: this.variable,
      fields: s.fields.map((f) => copy(f.tree)),
      answers: s.answers,
      steps: s.steps,
      at: 0,
      decimal: s.decimal,
    };
    this.records.push(s.record);
    if (this.records.length > 30) this.records.shift();
    this.lastId = id;
  }
  recordIndex(delta) {
    const s = this.cas;
    if (s.answers) return this.records.indexOf(s.record) + delta;
    return delta < 0 ? this.records.length - 1 : 0;
  }
  casDirection(delta, historyOnly = this.mod === 'shift') {
    const s = this.cas;
    if (s.busy || s.error) return false;
    if (s.step !== null) return s.steps[s.step + delta] ? 'step' : false;
    // Results and history are separate views. A regular arrow at a result
    // never silently changes problems, even when the history is full.
    if (s.answers && !s.replay && !historyOnly) {
      if (s.answers[s.at + delta]) return 'answer';
      return s.steps.length ? 'openSteps' : false;
    }
    if (s.answers || s.fields.every((f) => f.empty)) {
      if (this.records[this.recordIndex(delta)]) return 'record';
      if (s.answers || this.records.length) return false;
    }
    return s.fields[s.index + delta] ? 'field' : false;
  }
  navigate(delta, historyOnly = false) {
    const s = this.cas;
    if (!s.answers && this.ed.move(delta < 0 ? 'up' : 'down')) return;
    const action = this.casDirection(delta, historyOnly);
    if (!action) return;
    if (action === 'openSteps') return this.openSteps(delta < 0);
    s.offset = 0;
    if (action === 'step') {
      s.step += delta;
      return;
    }
    if (action === 'field') return this.field(s.index + delta);
    if (action === 'answer') {
      s.record.at = this.lastIndex = s.at += delta;
      return;
    }
    const record = this.records[this.recordIndex(delta)];
    this.beginOperation(record.command, record.fields.length);
    Object.assign(this.cas, {
      record,
      replay: true,
      answers: record.answers,
      steps: record.steps,
      decimal: record.decimal,
      at: record.at,
      fields: record.fields.map((tree) => new Editor(copy(tree))),
    });
    this.variable = record.variable;
    this.lastId = record.id;
    this.lastIndex = record.at;
    this.field(0);
  }
  field(index) {
    if (!this.cas.fields[index]) return;
    this.cas.index = index;
    this.ed = this.cas.fields[index];
  }
  choose(id) {
    this.mod = '';
    const n = Number(id);
    if (id === 'ac') {
      if (this.menu === 'casSystem') this.menu = 'cas1';
      else if (this.cas) this.menu = null;
      else this.select(1);
      return;
    }
    if (this.menu === 'casVar') {
      if (/^[0-9]$/.test(id)) {
        this.variable = casVariables[(n + 9) % 10];
        this.menu = null;
      }
      return;
    }
    if (this.menu === 'casSystem') {
      if (n === 1 || n === 2) this.beginOperation(casPages[0][7], n + 1);
      return;
    }
    if (this.menu === 'cas1' && id === 'up' && this.records.length) {
      this.beginOperation(casPages[0][0]);
      return this.navigate(-1);
    }
    if (['down', 'right'].includes(id)) this.menu = 'cas2';
    if (['up', 'left'].includes(id)) this.menu = 'cas1';
    const command = casPages[this.menu === 'cas1' ? 0 : 1][n - 1];
    if (!command) return;
    if (command[0] === 'system') this.menu = 'casSystem';
    else this.beginOperation(command);
  }
  openSteps(backwards = false) {
    const s = this.cas;
    if (!s.answers || !s.steps.length || s.step !== null) return;
    s.answerOffset = s.offset;
    s.offset = 0;
    const firstResult = s.steps.findIndex((entry) => entry.title === 'Result');
    s.step = backwards ? Math.max(0, firstResult - 1) : 0;
  }
  async submit(decimal) {
    const state = this.cas;
    if (this.ed.empty) return;
    if (state.index < state.fields.length - 1) return this.field(state.index + 1);
    const empty = state.fields.findIndex((f) => f.empty);
    if (empty >= 0) return this.field(empty);
    const job = (state.busy = {});
    const current = () => this.cas === state && state.busy === job;
    try {
      await symbolicEngine.prepare();
      if (!current()) return;
      const id = ++this.sequence;
      const answer = await symbolicEngine.run({
        id,
        ansId: this.lastId,
        keepIds: this.records.map((record) => record.id),
        op: state.op,
        fields: state.fields.map((f) => f.tree),
        variable: this.variable,
        ans: this.lastIndex,
      });
      if (!current()) return;
      if (answer.error) state.error = answer.error;
      else {
        state.answers = answer.answers;
        state.steps = answer.steps || [];
        state.decimal = decimal && !answer.answers[0].numericFirst;
        this.lastIndex = state.at = state.offset = 0;
        this.remember(id, answer.inputKey);
      }
    } catch (err) {
      if (current()) state.error = err.message;
    } finally {
      if (current()) {
        state.busy = false;
        if (state.answers && job.key) {
          if (job.key === 'calc') this.openSteps();
          else this.navigate(job.key === 'up' ? -1 : 1, job.historyOnly);
        }
        if (calculator === this) paint();
      }
    }
  }
  pan(id) {
    const state = this.cas;
    state.offset = Math.max(0, Math.min(state.maxOffset, state.offset + (id === 'left' ? -30 : 30)));
  }
  key(id) {
    if (id === 'on') {
      this.records = [];
      if (!this.on) {
        this.variable = 'X';
        this.select(1);
      }
    }
    if (id === 'on' || !this.on) return super.key(id);
    if (id === 'ac' && this.mod === 'shift') return this.off();
    if (id === '3' && this.mod === 'shift') {
      this.mod = '';
      if (this.mode !== 9) return this.select(4);
      this.cancelCas();
      this.menu = 'cas1';
      return;
    }
    if (id === 'shift' && (this.menu || this.cas?.error)) {
      this.mod = this.mod === 'shift' ? '' : 'shift';
      return;
    }
    if (this.mode !== 9) return super.key(id);
    if (id === 'mode') {
      this.cancelCas();
      this.menu = this.mod === 'shift' ? 'setup' : 'mode';
      this.mod = '';
      return;
    }
    if (this.menu) {
      if (casMenu(this.menu)) return this.choose(id);
      this.mod = '';
      super.key(id);
      if (this.mode === 9 && !this.menu && !this.cas) this.menu = 'cas1';
      return;
    }
    if (!this.cas) {
      this.menu = 'cas1';
      return;
    }
    const state = this.cas;
    if (state.busy) {
      if (id === 'ac') return this.cancelCas();
      if (['calc', 'up', 'down'].includes(id)) {
        state.busy.key = id;
        state.busy.historyOnly = id !== 'calc' && this.mod === 'shift';
        this.mod = '';
      }
      if (id === 'shift') this.mod = this.mod ? '' : 'shift';
      return;
    }
    if (state.error) {
      state.error = null;
      this.mod = '';
      if (!axes.includes(id)) return;
    }
    if (id === 'shift' || id === 'alpha') return super.key(id);
    const mod = this.mod;
    this.mod = '';
    if (id === 'up' || id === 'down') return this.navigate(id === 'up' ? -1 : 1, mod === 'shift');
    if (state.step !== null) {
      if (['calc', 'ac', '=', 'del'].includes(id)) {
        state.step = null;
        state.offset = state.answerOffset;
      } else if (id === 'left' || id === 'right') {
        if (state.maxOffset > 0) this.pan(id);
        else this.navigate(id === 'left' ? -1 : 1);
      }
      return;
    }
    if (state.answers && id === 'calc') return this.openSteps();
    if (id === 'ac') {
      if (!state.answers && state.fields.every((f) => f.empty)) {
        this.menu = casPages[0].includes(state.command) ? 'cas1' : 'cas2';
      } else this.beginOperation(state.command, state.fields.length);
      return;
    }
    if (state.answers) {
      if (state.replay) {
        if ((id === 'left' || id === 'right') && state.maxOffset > 0) return this.pan(id);
        state.replay = false;
        state.offset = 0;
        if (id === '=') return;
        if (id === 'left' || id === 'right' || id === 'del') {
          state.answers = null;
          this.field(0);
          this.ed.seek(this.ed.tree, id === 'right' ? 0 : this.ed.tree.length);
          return;
        }
      }
      if (id === 'sd') {
        state.record.decimal = state.decimal = !state.decimal;
        state.offset = 0;
        return;
      }
      if (id === 'left' || id === 'right') {
        return this.pan(id);
      }
      state.answers = null;
      state.offset = 0;
      this.field(0);
      if (id === '=' || id === 'del') return;
      if (id !== 'rcl') {
        this.beginOperation(state.command, state.fields.length);
        const operator = mod === 'shift' ? shifted[id] : mod === 'alpha' ? alphaMap[id] : id;
        if (['+', '−', '×', '÷', 'pow', '^', 'sq', '³', 'inv', 'frac', '!', '%'].includes(operator))
          this.input('Ans');
      }
    }
    if (id === '=') return this.submit(mod === 'shift');
    if (id === 'rcl' && this.cas.op !== 'system') {
      this.menu = 'casVar';
      return;
    }
    if (id === 'calc')
      return this.input(mod === 'alpha' ? '=' : this.cas.op === 'system' ? 'X' : this.variable);
    if (id === 'eng') return this.input(mod === 'alpha' ? 'i' : '∞');
    if (id === 'mem') return this.input(mod === 'alpha' ? 'Z' : 'M');
    if (id === 'rcl' || (id === 'dms' && mod !== 'alpha') || (mod === 'shift' && /^[0-9]$/.test(id))) return;
    this.mod = mod;
    return super.key(id);
  }
}

// Accept pasted math as editable keys, never as Python or JavaScript code.
function casTokens(str) {
  const input = str.replace(/\s+/g, '').replace(/\*\*/g, '^');
  const pattern =
    /(?:asinh|acosh|atanh|sinh|cosh|tanh|asin|acos|atan|sin|cos|tan|abs|exp|ln|log|sqrt|√)\(|infinity|inf|pi|ans|[xyzmabcdefiπ∞×÷−²³.()+*/^!=%0-9-]/iy;
  const aliases = {
    '-': '−',
    '/': '÷',
    '*': '×',
    pi: 'π',
    inf: '∞',
    infinity: '∞',
    ans: 'Ans',
    'abs(': 'Abs(',
    'sqrt(': '√(',
    'asin(': 'sin⁻¹(',
    'acos(': 'cos⁻¹(',
    'atan(': 'tan⁻¹(',
  };
  const result = [];
  while (pattern.lastIndex < input.length) {
    const match = pattern.exec(input);
    if (!match) throw Error('Syntax ERROR');
    const token = match[0];
    result.push(
      aliases[token.toLowerCase()] ||
        (/^[xyzmabcdf]$/i.test(token) ? token.toUpperCase() : token === 'E' ? 'E' : token.toLowerCase()),
    );
  }
  return result;
}

// Keep both rows of tall fractions by using the data editor's 3x5 exponent digits.
function compactPowers(nodes) {
  return nodes.map((t) => {
    if (t === '²' || t === '³') return form('tinyPow', [t === '²' ? '2' : '3']);
    if (typeof t === 'string') return t;
    if (t.k === 'pow' && t.f[0].length && t.f[0].every((d) => typeof d === 'string' && /^\d+$/.test(d)))
      return form('tinyPow', t.f[0]);
    return form(t.k, ...t.f.map(compactPowers));
  });
}

// Share the original LCD typesetter, including its natural fraction fields and
// its retained-pixel animation. Scroll in dot columns instead of shrinking text.
function drawCas(c) {
  const state = c.cas;
  if (!state) return '';
  if (state.busy || state.error) {
    const loadingSteps = state.busy && state.busy.key && !state.busy.historyOnly;
    const message = state.error || (loadingSteps ? 'Loading steps...' : 'Processing...');
    textAt(message, 0, 0);
    textAt(state.error ? '[AC]:Return' : '[AC]:Cancel', 0, 24);
    return message;
  }
  const step = state.step !== null ? state.steps[state.step] : null;
  const replay = state.replay && !step;
  const answer = step || (replay ? { exact: c.ed.tree } : state.answers?.[state.at]);
  const decimals = answer && state.decimal !== !!answer.numericFirst && answer.decimal;
  const tokens = answer ? decimals || answer.exact : c.ed.tree;
  let box = expressionBox(tokens, false, answer ? null : c.ed);
  let header = state.title.replace('dx', 'd' + c.variable.toLowerCase());
  const stage = state.labels[state.index];
  if (answer) {
    if (step) header = step.title;
    else if (replay) header = 'Hist ' + header;
    else if (answer.label?.endsWith('≠')) header = 'Domain';
    else if (answer.label) header = state.answers.length > 1 ? answer.label : header + ' ' + answer.label;
    if (decimals) header = header.replace(/=$/, '') + '≈';
    if (box.u + box.d > 21 || (step && box.w > 96 && box.w <= 100))
      box = expressionBox(compactPowers(tokens), true);
    if (box.u + box.d > 21) box = word(answer.plain || literal(tokens));
    // Keep each exclusion together so the number cannot be mistaken for a root.
    if (answer.label?.endsWith('≠')) box = rowBox([word(answer.label), box]);
  } else if (stage) header += ' ' + stage;
  else if (!['diff', 'integral', 'nth', 'system'].includes(state.op)) header += '(' + c.variable + ')';
  const count = step
    ? state.steps.length
    : replay
      ? c.records.length
      : answer
        ? state.answers.length
        : state.fields.length;
  const index = step ? state.step : replay ? c.records.indexOf(state.record) : answer ? state.at : state.index;
  const runs = replay ? state.record.runs : 1;
  const page = replay ? '#' + (index + 1) : count > 1 ? index + 1 + '/' + count : '';
  const max = Math.max(0, box.w + (answer ? 0 : 3) - 96);
  let y = box.u + Math.floor((22 - box.u - box.d - 1) / 2) + 9;
  if (!answer) {
    if (max || box.u + box.d > 21) {
      box.draw(0, y);
      ctx.clearRect(0, 0, 960, 310);
      if (caret) {
        const [x, cy, w, h] = caret;
        state.offset = Math.max(0, Math.min(x - 4, Math.max(state.offset, x + w - 94)));
        if (cy < 9) y += 9 - cy;
        if (cy + h > 31) y -= cy + h - 31;
      }
    } else state.offset = 0;
  }
  state.maxOffset = max;
  state.offset = Math.min(max, state.offset);
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 90, 960, 220);
  ctx.clip();
  box.draw(answer && !max ? 96 - box.w : -state.offset, y);
  ctx.restore();
  const arrows = (state.offset ? '◀' : '') + (state.offset < max ? '▶' : '');
  // Reserve the right edge for the history position and run count. Only
  // step numbers use the inverted background on the 16-character LCD.
  let counter = page;
  if (runs > 1) counter += ' ×' + (runs > 999 ? '999+' : runs);
  if (step && page && header.length + arrows.length + page.length <= 10) counter = 'Step ' + page;
  const info = arrows + counter;
  const space = 16 - info.length;
  textAt(header.slice(0, space), 0, 0);
  textAt(arrows, space * 6, 0);
  if (step && counter) rect(96 - widthText(counter) - 2, 0, widthText(counter) + 2, 9);
  textAt(counter, 96 - widthText(counter) - (step ? 1 : 0), step ? 1 : 0, false, !!step);
  if (step) return [header, page, literal(tokens)].filter(Boolean).join(' ');
  if (replay) return header + ' ' + page + (runs > 1 ? ' ×' + runs : '') + ' ' + c.ed.text;
  if (answer && state.steps.length) {
    const available = space - header.length - (info ? 2 : 1);
    const hint = available >= 10 ? 'CALC:Steps' : available >= 9 ? 'CALC:Step' : available >= 4 ? 'CALC' : '';
    if (hint) textAt(hint, 6 * (space - hint.length - (info ? 1 : 0)), 0);
  }
  if (answer) return answer.label + (decimals ? literal(decimals) : answer.plain);
  return header + ' ' + c.ed.text;
}
