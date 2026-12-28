"""Symbolic kernel for the MqR edition. Input is a tree of calculator key tokens."""
import json
import re
import sympy as s
from cas_steps import build_steps

names = {k: s.Symbol(k) for k in 'XYABCDEFZM'}
atoms = {**names, 'π': s.pi, 'e': s.E, 'i': s.I, '∞': s.oo, '10': s.Integer(10)}
functions = {
    'sin': s.sin, 'cos': s.cos, 'tan': s.tan,
    'sin⁻¹': s.asin, 'cos⁻¹': s.acos, 'tan⁻¹': s.atan,
    'sinh': s.sinh, 'cosh': s.cosh, 'tanh': s.tanh,
    'asinh': s.asinh, 'acosh': s.acosh, 'atanh': s.atanh,
    'ln': s.log, 'log': lambda v: s.log(v, 10), 'exp': s.exp,
    'Abs': s.Abs, '√': s.sqrt, '³√': lambda v: indexed_root(v, s.Integer(3)),
}
saved = []
history_values = {}
X, Y = names['X'], names['Y']


class CasError(Exception):
    pass


def require(ok, message='Syntax ERROR'):
    if not ok:
        raise CasError(message)


def checked_power(a, b):
    b = s.Integer(b) if isinstance(b, int) else b
    if b.is_number:
        require(b.is_finite is not False and abs(b) <= 10000, 'Range ERROR')
        if a.is_Integer:
            require(abs(b)*max(1, int(a).bit_length()) < 32000, 'Range ERROR')
    require(not (a == 0 and b == 0), 'Math ERROR')
    return a**b


def indexed_root(value, index):
    require(index.is_zero is not True, 'Math ERROR')
    if index.is_Integer and index.is_odd and value.is_negative:
        # The radical key selects the real odd root, as it does in COMP.
        return s.real_root(value, index)
    return checked_power(value, 1 / index)


def checked_sum(expr, var, low, high, denominators):
    # Simplification may already have removed a zero denominator from a term.
    # Check the discrete interval, never the whole continuous interval.
    if low.is_Integer and (high.is_Integer or high == s.oo):
        for term in s.ordered(denominators):
            if not term.has(var):
                continue
            holes = s.solveset(term, var, domain=s.Range(low, high + 1))
            require(holes.is_empty is not False, 'Math ERROR')
            require(holes.is_empty is True, "Can't Solve")
    return s.summation(expr, (var, low, high))


class Parser:
    """Pratt parser. No Python or SymPy source strings are evaluated."""
    def __init__(self, tokens, var, ans, denominators, divisions=None, reductions=None, syntax=None):
        self.tokens = tokens
        self.pos = 0
        self.var = var
        self.ans = ans
        self.denominators = denominators
        self.divisions = divisions if divisions is not None else []
        self.reductions = reductions if reductions is not None else []
        # Record the entered operations in postfix order, before simplification.
        # Templates and typed operators then match without losing precedence,
        # canceled factors, or the distinction between e.g. X/X and 1.
        self.syntax = syntax if syntax is not None else []

    def peek(self):
        return self.tokens[self.pos] if self.pos < len(self.tokens) else None

    def take(self):
        item = self.peek()
        require(item is not None)
        self.pos += 1
        return item

    def child(self, field):
        return Parser(field, self.var, self.ans, self.denominators, self.divisions,
                      self.reductions, self.syntax).parse()

    def divide(self, a, b):
        self.divisions.append((a, b))
        return a / self.denominator(b)

    def denominator(self, v):
        require(v != 0, 'Math ERROR')
        if v.free_symbols:
            self.denominators.add(v)
        return v

    def square_root(self, value):
        result = s.sqrt(value)
        if value.is_Integer and value > 0:
            self.reductions.append((value, '√', s.S.One, result))
        return result

    def power(self, base, exponent):
        if s.sympify(exponent).is_nonpositive:
            self.denominator(base)
        value = checked_power(base, exponent)
        if base.is_number and value.is_number and len(self.reductions) < 12:
            self.reductions.append((base, '^', s.sympify(exponent), value))
        return value

    def template(self, obj):
        op = obj['k']
        if op in ('sum', 'deriv', 'integral'):
            # X in the function is bound here. A restriction on that variable
            # must not leak to an unrelated X elsewhere in the expression.
            local = set()
            fn = Parser(obj['f'][0], self.var, self.ans, local, syntax=self.syntax).parse()
            self.denominators.update(d for d in local if not d.has(self.var))
            args = [self.child(f) for f in obj['f'][1:]]
            if op == 'sum':
                return checked_sum(fn, self.var, *args, local)
            if op == 'deriv':
                require(allowed({self.var: args[0]}, local), 'Math ERROR')
                return s.diff(fn, self.var).subs(self.var, args[0])
            return s.integrate(fn, (self.var, *args))
        parts = [self.child(f) for f in obj['f']]
        a = parts[0]
        if op == 'frac':
            return self.divide(a, parts[1])
        if op == 'mixed':
            return a + parts[1]/self.denominator(parts[2])
        if op == 'sqrt':
            return self.square_root(a)
        if op == 'cbrt':
            return indexed_root(a, s.Integer(3))
        if op == 'root':
            index = self.denominator(a)
            if index.is_negative:
                self.denominator(parts[1])
            return indexed_root(parts[1], index)
        if op == 'abs':
            return s.Abs(a)
        if op == 'logbase':
            require(a not in (0, 1) and parts[1] != 0, 'Math ERROR')
            return s.log(parts[1], a)
        raise CasError('Syntax ERROR')

    def atom(self):
        t = self.take()
        if isinstance(t, dict):
            value = self.template(t)
            self.syntax.append({'frac': '÷', 'sqrt': '√(', 'abs': 'Abs('}.get(t['k'], t['k']))
            return value
        if t in ('−', '-', '(−)', '+'):
            value = self.expr(35)
            self.syntax.append('pos' if t == '+' else 'neg')
            return value if t == '+' else -value
        if t in atoms:
            self.syntax.append(t)
            return atoms[t]
        if t == 'Ans':
            require(self.ans is not None, 'No Ans')
            self.syntax.append(('Ans', plain(self.ans)))
            return self.ans
        if t in '0123456789.' and len(t) == 1:
            while isinstance(self.peek(), str) and len(self.peek()) == 1 and self.peek() in '0123456789.':
                t += self.take()
            require(t.count('.') < 2 and t != '.')
            self.syntax.append(t)
            return s.Rational(t)
        if t.endswith('('):
            v = self.expr(0)
            if self.peek() == ')':
                self.take()
            else:
                require(self.peek() is None)
            if t == '(':
                return v
            self.syntax.append(t)
            if t == '√(':
                return self.square_root(v)
            require(t[:-1] in functions)
            if t in ('ln(', 'log('):
                self.denominator(v)
            if t == 'tan(':
                self.denominator(s.cos(v))
            result = functions[t[:-1]](v)
            # A later reciprocal could otherwise turn a pole into zero.
            require(not result.has(s.zoo, s.nan), 'Math ERROR')
            return result
        raise CasError('Syntax ERROR')

    def expr(self, minimum):
        a = self.atom()
        priority = {'+': 10, '−': 10, '-': 10, '×': 20, '÷': 20, '^': 40}
        while self.peek() is not None:
            t = self.peek()
            if t in (')', '=', ',', ':'):
                break
            if isinstance(t, dict) and t['k'] == 'pow':
                a = self.power(a, self.child(self.take()['f'][0]))
                self.syntax.append('^')
                continue
            if t in ('²', '³', '⁻¹', '!', '%'):
                self.take()
                if t == '!':
                    self.syntax.append(t)
                    require(not a.is_number or (a.is_Integer and 0 <= a <= 400), 'Range ERROR')
                    a = s.factorial(a)
                elif t == '%':
                    self.syntax.append(t)
                    a /= 100
                else:
                    exponent = {'²': 2, '³': 3, '⁻¹': -1}[t]
                    self.syntax.extend(('1', 'neg', '^') if exponent == -1 else (str(exponent), '^'))
                    a = self.power(a, exponent)
                continue
            implicit = not isinstance(t, str) or t not in priority
            p = 30 if implicit else priority[t]
            if p < minimum:
                break
            if not implicit:
                self.take()
            b = self.expr(p if t == '^' else p+1)
            self.syntax.append('×' if implicit else '−' if t == '-' else t)
            left = a
            if implicit or t == '×':
                a *= b
            elif t == '÷':
                a = self.divide(a, b)
            elif t == '^':
                a = self.power(a, b)
            elif t == '+':
                a += b
            else:
                a -= b
            if len(self.reductions) < 12 and t != '^' and s.count_ops(a) < 12:
                sign = '×' if implicit else t
                like_terms = sign in ('+', '-', '−') and left.as_coeff_Mul()[1] == b.as_coeff_Mul()[1]
                distributes = sign == '×' and (left.is_Add or b.is_Add) and a.is_Add
                if a.is_number or like_terms or distributes or s.count_ops(a) < s.count_ops(left) + s.count_ops(b) + 1:
                    self.reductions.append((left, sign, b, a))
        return a

    def parse(self):
        value = self.expr(0)
        require(self.peek() is None)
        require(not value.has(s.zoo, s.nan), 'Math ERROR')
        return value


def special(k, *args):
    return {'k': k, 'f': list(args)}


def plain(v):
    # Keep register E distinct from Euler's constant in text and tall results.
    if isinstance(v, s.Basic) and v.has(names['E']):
        v = v.subs(names['E'], s.Symbol('Ereg'))
    text = str(v).replace('**', '^').replace('*', '×').replace('-', '−').replace('log(', 'ln(')
    aliases = {'pi': 'π', 'oo': '∞', 'I': 'i', 'E': 'e', 'Ereg': 'E'}
    return re.sub(r'\b(pi|oo|I|E|Ereg)\b', lambda match: aliases[match[0]], text)


def draw(v, parent=0):
    """Return the same fraction, power, radical and text tokens the LCD editor uses."""
    if v == s.oo:
        return ['∞']
    if v == -s.oo:
        return ['−', '∞']
    if v == s.pi:
        return ['π']
    if v == s.E:
        return ['e']
    if v == s.I:
        return ['i']
    if v.could_extract_minus_sign() and not v.is_Add:
        return ['−'] + draw(-v, 15)
    if v.is_Integer or v.is_Symbol:
        return list(str(v))
    if v.is_Float:
        f = str(v)
        if 'e' in f:
            base, power = f.split('e')
            return list(base.rstrip('0').rstrip('.')+'×10') + [special('pow', list(plain(int(power))))]
        return list(f.rstrip('0').rstrip('.') or '0')
    if v.is_Add:
        out = []
        for i, term in enumerate(v.as_ordered_terms()):
            if term.could_extract_minus_sign():
                out += ['−'] + draw(-term, 10)
            else:
                out += (['+'] if i else []) + draw(term, 10)
        return ['('] + out + [')'] if parent > 10 else out
    num, den = s.fraction(v)
    if den != 1:
        return [special('frac', draw(num), draw(den))]
    if v.is_Mul:
        out = []
        for factor in v.as_ordered_factors():
            if out and (factor.is_Number or factor.is_Float):
                out.append('×')
            out += draw(factor, 20)
        return ['('] + out + [')'] if parent > 20 else out
    if v.is_Pow:
        base, exp = v.args
        if exp == s.S.Half:
            return [special('sqrt', draw(base))]
        if exp == s.Rational(1, 3):
            return [special('cbrt', draw(base))]
        left = draw(base, 31)
        if base.could_extract_minus_sign() or base.is_Rational and not base.is_Integer:
            left = ['('] + draw(base) + [')']
        out = left + [special('pow', draw(exp))]
        return ['(']+out+[')'] if parent > 30 else out
    if v.func == s.exp:
        return ['e', special('pow', draw(v.args[0]))]
    if v.func == s.Abs:
        return [special('abs', draw(v.args[0]))]
    if v.is_Function:
        fname = {'log': 'ln', 'asin': 'sin⁻¹', 'acos': 'cos⁻¹', 'atan': 'tan⁻¹'}.get(v.func.__name__, v.func.__name__)
        out = list(fname+'(')
        for i, arg in enumerate(v.args):
            out += ([','] if i else []) + draw(arg)
        return out + [')']
    return list(plain(v))


def allowed(values, denominators):
    return all(term.subs(values).is_zero is not True for term in denominators)


def exclusions(terms, variable, domain):
    """Return finite exclusions, or None when a whole family is invalid."""
    rows = []
    for term in s.ordered(terms):
        if term.is_zero is True:
            return None
        if not term.has(variable) or term.is_zero is False:
            continue
        excluded = s.solveset(term, variable, domain=domain)
        if excluded == domain:
            return None
        if excluded is s.S.EmptySet:
            continue
        require(isinstance(excluded, s.FiniteSet), "Can't Solve")
        for root in s.ordered(excluded):
            row = (str(variable)+'≠', root)
            if row not in rows:
                rows.append(row)
    return rows


def solve_single(expr, var, denominators):
    # Record restrictions before automatic cancellation turns X/X into 1.
    if expr == 0:
        holes = exclusions(denominators, var, s.S.Complexes)
        if holes is None:
            return [('', 'No solution')]
        return [('', 'All except' if holes else 'All values')] + holes
    if var not in expr.free_symbols:
        return [('', 'No solution')]
    if expr.is_rational_function(var):
        poly = s.together(expr).as_numer_denom()[0].as_poly(var)
        require(poly.degree() <= 32, 'Range ERROR')
        solutions = [v for v in s.solve(expr, var, check=True)
                     if allowed({var: v}, denominators)]
        if solutions:
            return [(str(var)+'=', v) for v in solutions]
        if not (expr.free_symbols - {var}):
            return [('', 'No solution')]
        raise CasError("Can't Solve")
    # Solve the numerator and check the original denominator separately.
    # This also handles a periodic family minus isolated holes, e.g. sin(X)/X.
    numerator, denominator = s.together(expr).as_numer_denom()
    if denominator.has(var):
        denominators.add(denominator)
    solutions = s.solveset(numerator, var, domain=s.S.Reals)
    require(not solutions.has(s.ConditionSet), "Can't Solve")
    if solutions is s.S.EmptySet:
        return [('', 'No real root')]
    if isinstance(solutions, s.FiniteSet):
        rows = [(str(var)+'=', v) for v in s.ordered(solutions) if allowed({var: v}, denominators)]
        return rows or [('', 'No real root')]
    rows = []
    families = []
    n = s.Symbol('n', integer=True)
    for item in (solutions.args if isinstance(solutions, s.Union) else [solutions]):
        if isinstance(item,s.ImageSet) and item.base_set==s.S.Integers:
            fn = item.lamda
            families.append(fn.expr.subs(fn.variables[0], n))
        elif isinstance(item,s.FiniteSet):
            rows += [(str(var)+'=',v) for v in s.ordered(item) if allowed({var: v}, denominators)]
        else:
            raise CasError("Can't Solve")
    # Interleaved families such as 2πn and 2πn+π share one parameter
    # after halving the spacing. Apply exclusions to that parameter.
    if len(families) == 2:
        first, second = families
        spacing = first.diff(n)
        if not spacing.has(n) and spacing != 0 and second.diff(n) == spacing:
            if s.simplify(2 * (second - first) / spacing).is_odd:
                families = [first.subs(n, n/2)]
    for value in families:
        holes = exclusions([d.subs(var, value) for d in denominators], n, s.S.Integers)
        if holes is not None:
            rows.append((str(var)+'=', value))
            rows.extend(holes)
    return rows or [('', 'No real root')]


def process(data):
    global saved
    op = data['op']
    fields = data['fields']
    target = data.get('variable','X')
    require(target in names)
    v = names[target]
    previous = data.get('ans',0)
    source = history_values.get(data['ansId'], []) if data.get('ansId') is not None else saved
    ans = source[previous] if 0 <= previous < len(source) else None
    divisions, reductions, parsed, input_key = [], [], [], []

    denominators = set()

    def parse(tokens):
        parser = Parser(tokens, v, ans, denominators, divisions, reductions)
        value = parser.parse()
        input_key.append(parser.syntax)
        parsed.append(value)
        return value

    def equation(tokens):
        if '=' not in tokens:
            return parse(tokens)
        i = tokens.index('=')
        lhs = parse(tokens[:i])
        input_key.append('=')
        return lhs - parse(tokens[i+1:])

    def integer(tokens, low, high):
        value = parse(tokens)
        require(value.is_Integer and low <= value <= high, 'Range ERROR')
        return int(value)

    rows = None
    suffix = ''
    a = equation(fields[0]) if op in ('solve','system') else parse(fields[0])
    if op == 'simplify':
        result = s.simplify(a)
        # A shorter printed fraction can still have a polynomial divisor in
        # common. Cancel that divisor, leaving already reduced forms alone.
        num, den = s.fraction(result)
        if (den.free_symbols and num.is_polynomial() and den.is_polynomial()
                and not any(p.exp.is_Integer and p.exp > 80 for p in result.atoms(s.Pow))
                and s.gcd(num, den).free_symbols):
            result = s.cancel(result)
        if (result.is_Add and result.is_polynomial(v) and result.free_symbols == {v}
                and s.degree(result,v) <= 12 and s.count_ops(result) <= 48):
            factored = s.factor(result)
            if s.count_ops(factored) < s.count_ops(result):
                result = factored
    elif op == 'expand':
        result = s.expand(a)
    elif op == 'factor':
        result = s.factor(a)
    elif op == 'solve':
        rows = solve_single(a, v, denominators)
    elif op == 'diff':
        result = s.simplify(s.diff(a,v))
    elif op == 'integral':
        result = s.integrate(a,v)
        suffix = '+K' if names['C'] in a.free_symbols or v == names['C'] else '+C'
    elif op == 'limit':
        point = parse(fields[1])
        require(v not in point.free_symbols)
        if point in (s.oo,-s.oo):
            result = s.limit(a,v,point)
        else:
            right = s.limit(a,v,point,dir='+')
            left = s.limit(a,v,point,dir='-')
            if left == right:
                result = left
            else:
                rows = [('', 'No limit'),('L=',left),('R=',right)]
    elif op == 'system':
        equations = [a] + [equation(f) for f in fields[1:]]
        unknowns = (X,Y) if len(fields)==2 else (X,Y,names['Z'])
        solutions = [{}] if all(t == 0 for t in equations) else s.solve(equations,unknowns,dict=True,check=True)
        solutions = [entry for entry in solutions if allowed(entry, denominators)]
        rows = []
        for i, values in enumerate(solutions):
            restrictions = {term.subs(values) for term in denominators}
            # A parameter can also enter a denominator during elimination:
            # XY=1 gives X=1/Y, with Y nonzero.
            restrictions.update(value.as_numer_denom()[1] for value in values.values())
            for variable in sorted(unknowns, key=lambda symbol: symbol not in values):
                label = str(variable) + (str(i+1) if len(solutions)>1 else '')
                if variable in values:
                    rows.append((label+'=', values[variable]))
                    continue
                holes = exclusions(restrictions, variable, s.S.Complexes)
                require(holes is not None, "Can't Solve")
                if holes:
                    rows.extend(holes)
                elif values or restrictions:
                    rows.append(('', label+' free'))
        if not rows:
            rows = [('', 'All values' if solutions else 'No solution')]
    elif op == 'apart':
        result = s.apart(a,v)
    elif op == 'series':
        point = parse(fields[1])
        order = integer(fields[2],1,20)
        result = s.series(a,v,point,order+1).removeO()
    elif op == 'sum':
        restrictions = denominators.copy()
        result = checked_sum(a, v, parse(fields[1]), parse(fields[2]), restrictions)
    elif op == 'area':
        result = s.integrate(a,(v,parse(fields[1]),parse(fields[2])))
    elif op == 'nth':
        result = s.simplify(s.diff(a,v,integer(fields[1],1,12)))
    elif op == 'subst':
        restrictions = denominators.copy()
        point = parse(fields[1])
        require(allowed({v: point}, restrictions), 'Math ERROR')
        result = s.simplify(a.subs(v, point))
    elif op == 'trig':
        result = s.trigsimp(a)
    elif op == 'join':
        result = s.cancel(s.together(a))
    else:
        raise CasError('Syntax ERROR')
    if rows is None:
        rows = [('', result)]
    require(len(rows)<=64, 'Range ERROR')
    answers, values = [], []
    for label, value in rows:
        if isinstance(value, str):
            answers.append(dict(label=label, exact=list(value), plain=value))
            values.append(None)
            continue
        require(not value.has(s.Integral,s.Derivative,s.Sum,s.Limit,s.Piecewise,s.ConditionSet,s.AccumBounds), "Can't Solve")
        require(not value.has(s.nan,s.zoo), 'Math ERROR')
        require(s.count_ops(value)<=250 and len(str(value))<=720,'Result too long')
        item = dict(label=label, exact=draw(value)+list(suffix), plain=plain(value)+suffix)
        if value.is_number and value.is_finite:
            approx = s.N(value,10)
            if approx != value and not value.is_Integer:
                item['decimal'] = draw(approx) + list(suffix)
                if value.has(s.CRootOf):
                    item['numericFirst'] = True
        answers.append(item)
        # A domain exclusion is not a solution to reuse via Ans.
        values.append(None if label.endswith('≠') else value)
    try:
        steps = build_steps(op, v, a, parsed, fields, answers, values, denominators,
                            divisions, reductions, draw, equations if op == 'system' else [],
                            (left, right) if op == 'limit' and point not in (s.oo, -s.oo) else None)
    except Exception:
        # An optional explanation must never discard a successful computation.
        steps = [dict(title='Steps', exact=list('Not available'))]
    saved = values
    if 'id' in data:
        if 'keepIds' in data:
            # Keep the same entries as the calculator after duplicate removal.
            for old in list(history_values):
                if old not in data['keepIds']:
                    del history_values[old]
        elif len(history_values)>=30:
            del history_values[next(iter(history_values))]
        history_values[data['id']] = values
    return {'answers': answers, 'steps': steps, 'inputKey': input_key}


def run_cas(message):
    try:
        return json.dumps(process(json.loads(message)),ensure_ascii=False)
    except CasError as err:
        return json.dumps({'error': str(err)})
    except (ZeroDivisionError, OverflowError, ArithmeticError):
        return '{"error":"Math ERROR"}'
    except (NotImplementedError, RecursionError, s.PolynomialError):
        return '{"error":"Can\'t Solve"}'
    except (SyntaxError, TypeError, KeyError, IndexError, ValueError):
        return '{"error":"Syntax ERROR"}'

