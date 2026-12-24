'use strict';
const form = (k, ...f) => ({ k, f });
const fieldCount = {
  frac: 2,
  mixed: 3,
  pow: 1,
  sqrt: 1,
  cbrt: 1,
  root: 2,
  abs: 1,
  integral: 3,
  deriv: 2,
  sum: 3,
  logbase: 2,
};
const spell = {
  frac: '/',
  mixed: 'mixed',
  pow: '^',
  sqrt: '√',
  root: 'root',
  cbrt: '³√',
  abs: 'Abs',
  sum: 'Σ',
  deriv: 'd/dx',
  integral: '∫',
  logbase: 'log',
};
const literal = (list) =>
  list
    .map((t) =>
      typeof t === 'string'
        ? t
        : t.k === 'frac'
          ? '(' + literal(t.f[0]) + ')/(' + literal(t.f[1]) + ')'
          : (spell[t.k] || t.k) + '(' + t.f.map(literal).join(',') + ')',
    )
    .join('');
const copy = (x) => JSON.parse(JSON.stringify(x));
function parentOf(root, field) {
  for (let index = 0; index < root.length; index++) {
    const node = root[index];
    if (!node.f) continue;
    for (let slot = 0; slot < node.f.length; slot++) {
      if (field === node.f[slot]) return { outer: root, index, node, slot };
      const parent = parentOf(node.f[slot], field);
      if (parent) return parent;
    }
  }
}
class Editor {
  constructor(tree = []) {
    this.tree = tree;
    this.seek(tree);
    this.insert = false;
    this.overwrite = false;
  }
  seek(field, index = field.length) {
    this.field = field;
    this.at = index;
  }
  get empty() {
    return !this.tree.length;
  }
  get text() {
    return literal(this.tree);
  }
  up() {
    return parentOf(this.tree, this.field);
  }
  move(key) {
    const left = key === 'left',
      back = left || key === 'up';
    if (key === 'left' || key === 'right') {
      const item = this.field[this.at - (left ? 1 : 0)];
      if (item !== undefined) {
        if (item.f) {
          const target = left ? item.f.at(-1) : item.f[0];
          this.seek(target, left ? target.length : 0);
        } else this.at += left ? -1 : 1;
        return true;
      }
    }
    let p = this.up();
    if (!p) return false;
    const { slot, node, outer, index } = p;
    if ((node.k === 'sum' || node.k === 'integral') && (key === 'up' || key === 'down')) {
      // Function, lower bound, upper bound. Vertical arrows follow the visual layout.
      const target = node.f[key === 'up' ? 2 : 1];
      this.seek(target);
      return true;
    }
    const next = node.f[slot + (back ? -1 : 1)];
    if (next) this.seek(next, left ? next.length : Math.min(this.at, next.length));
    else this.seek(outer, index + (back ? 0 : 1));
    return true;
  }
  del() {
    if (this.at > 0) {
      const last = this.field[this.at - 1];
      if (last.f && last.f.some((f) => f.length)) {
        this.move('left');
        return;
      }
      this.field.splice(--this.at, 1);
    } else if (this.up()) {
      const { slot, node, index, outer } = this.up();
      if (slot) {
        this.move('left');
        return;
      }
      outer.splice(index, 1, ...node.f.flat());
      this.seek(outer, index);
    } else if (this.field.length) this.field.shift();
  }
  add(t) {
    if (this.text.length >= 110) return;
    if (t in fieldCount) {
      let depth = 0,
        p = this.field;
      while (p !== this.tree) {
        p = parentOf(this.tree, p).outer;
        depth++;
      }
      if (depth >= 8) return;
      const n = form(t, ...Array.from({ length: fieldCount[t] }, () => []));
      let slot = 0;
      if (this.insert && this.at < this.field.length) {
        n.f[t === 'root' ? 1 : 0].push(...this.field.splice(this.at));
        this.insert = false;
      }
      if ((t === 'frac' || t === 'mixed') && this.at) {
        let i = this.at;
        let brackets = 0;
        while (i) {
          const s = this.field[i - 1];
          if (s === ')') brackets++;
          if (typeof s === 'string' && s.endsWith('(')) {
            if (!brackets) break;
            brackets--;
          }
          if (!brackets && ['+', '−', '×', '÷', ',', ':', '='].includes(s)) break;
          i--;
        }
        if (i < this.at) {
          n.f[0] = this.field.splice(i, this.at - i);
          this.at = i;
          slot = 1;
        }
      }
      this.field.splice(this.at, 0, n);
      this.seek(n.f[slot]);
      return;
    }
    this.field.splice(this.at++, this.overwrite ? 1 : 0, t);
    this.insert = false;
  }
}
