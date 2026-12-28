"""Worked LCD pages. Each page is an actual intermediate expression or a check."""
import sympy as s


def build_steps(op, x, a, parsed, fields, answers, values, denominators,
                divisions, reductions, draw, equations, sides):
    pages = []
    result = values[0]
    # A typed square, a power template and the key sequence "^2" draw
    # the same expression. Give them the same identity for slide comparison.
    def signature(items):
        parts = []
        for token in items:
            if isinstance(token, str):
                parts.append(token.replace('²','^2').replace('³','^3').replace('−','-').replace('⁻¹','^-1'))
            else:
                fields = [signature(f) for f in token['f']]
                if token['k']=='pow' and fields[0].lstrip('-').isdigit():
                    parts.append('^'+fields[0])
                else:
                    parts.append(token['k']+'('+','.join(fields)+')')
        return ''.join(parts)
    var = str(x)

    def tokens(*items):
        line = []
        for item in items:
            if isinstance(item, list):
                line.extend(item)
            elif isinstance(item, str):
                line.extend(item)
            else:
                line.extend(draw(s.sympify(item)))
        return line

    def put(title, *items):
        exact = tokens(*items)
        if not exact or len(exact) > 220 or len(pages) >= 42:
            return
        if pages and signature(pages[-1]['exact']) == signature(exact):
            return
        pages.append(dict(title=title, exact=exact))

    def frac(n, d):
        return [dict(k='frac', f=[tokens(n), tokens(d)])]

    def par(value):
        return tokens('(', value, ')')

    def signed(value):
        return par(value) if value.could_extract_minus_sign() or value.is_Add else draw(value)

    def join(items, sep):
        out = []
        for i, item in enumerate(items):
            if i:
                out.extend(sep)
            out.extend(tokens(item))
        return out

    def sum_terms(items):
        out = []
        for term in items:
            if out and not term.could_extract_minus_sign():
                out.append('+')
            out.extend(draw(term, 10))
        return out

    def replace_variable(expr, value):
        # Substitute in display tokens so the page shows the unevaluated arithmetic.
        def walk(nodes):
            out = []
            for t in nodes:
                if isinstance(t, dict):
                    out.append(dict(k=t['k'], f=[walk(f) for f in t['f']]))
                elif t == var:
                    out.extend(par(value))
                else:
                    out.append(t)
            return out
        return walk(draw(expr))

    def difference(expr):
        # Keep the positive term first, e.g. Y−X instead of −X+Y.
        if expr.is_Add and len(expr.args) == 2:
            first, second = expr.as_ordered_terms()
            if first.could_extract_minus_sign() and not second.could_extract_minus_sign():
                return tokens(second, '−', signed(-first))
        return draw(expr)

    def difference_of_cubes(expr):
        if not expr.is_Add or len(expr.args) != 2:
            return False
        terms = [(-t if t.could_extract_minus_sign() else t) for t in expr.args]
        return (sum(t.could_extract_minus_sign() for t in expr.args) == 1
                and all(t.is_Pow and t.exp == 3 for t in terms))

    def domains():
        exclusions = {}
        for term in s.ordered(denominators):
            put('Domain', difference(term), '≠0')
            # Show restrictions on every factor, including a factor that
            # contains only a secondary variable such as Z in Z²(4-X).
            if not term.is_polynomial() or any(s.degree(term,v)>12 for v in term.free_symbols):
                continue
            for factor in s.Mul.make_args(s.factor(term)):
                base = factor.base if factor.is_Pow else factor
                for symbol in [x] + list(s.ordered(base.free_symbols-{x})):
                    if not base.has(symbol):
                        continue
                    poly = base.as_poly(symbol)
                    if poly is None or poly.degree()!=1:
                        continue
                    m, b = poly.all_coeffs()
                    if m.is_number and m.is_zero is False:
                        exclusions.setdefault(symbol,set()).add(-b/m)
                        break
        for symbol, excluded in exclusions.items():
            put('Exclude', str(symbol)+'≠', join(s.ordered(excluded), ','))

    def quad_steps(expr):
        # Split the middle term of a monic quadratic, or use a difference of squares.
        for term in s.Mul.make_args(expr):
            if not term.is_Add:
                continue
            poly = term.as_poly(x)
            if poly is None or poly.degree() != 2:
                continue
            u, b, c = poly.all_coeffs()
            if u != 1 or not (b.is_Integer and c.is_Integer):
                continue
            if not b and c < 0 and s.sqrt(-c).is_Integer:
                put('Diff sq.', term, '=', x, '²−', s.sqrt(-c), '²')
                put('Factor', s.factor(term))
                continue
            disc = s.sqrt(b*b-4*c)
            if not disc.is_Integer or c == 0:
                continue
            p, q = (b-disc)/2, (b+disc)/2
            put('Sum', p, '+', signed(q), '=', b)
            put('Product', signed(p), '×', signed(q), '=', c)
            put('Split', sum_terms([x**2, p*x, q*x, c]))
            put('Group', x, par(x+p), '−' if q < 0 else '+', abs(q), par(x+p))
            put('Factor', s.factor(term))

    def fraction_steps():
        n, d = pair
        if not (n.is_polynomial(x) and d.is_polynomial(x)):
            return
        if max(s.degree(n, x), s.degree(d, x)) > 32:
            return
        if n != 0 and s.degree(n, x) <= 12:
            quad_steps(n)
        nf = s.factor(n)
        df = s.factor(d)
        if nf != n:
            put('Diff cubes' if difference_of_cubes(n) else 'Factor N', nf)
        if df != d:
            quad_steps(d)
            put('Factor D', df)
        if nf!=n or df!=d:
            put('Factors', frac(nf, difference(df)))
        common = s.factor(s.gcd(n, d))
        if common not in (1, -1, 0):
            nn, dd = s.factor(s.cancel(n/common)), s.factor(s.cancel(d/common))
            if dd == -1 and common.is_Add:
                # Move the sign into the numerator, keeping the original denominator.
                original = difference(d)
                put('Flip sign', difference(common), '=−', par(original))
                cross = [dict(k='strike', f=[par(original)])]
                put('Cancel', frac(tokens('−', par(nn), cross), cross))
                put('Reduced', '−', par(nn))
                return
            put('Common', common)
            # Show matching factors crossed out in both rows before removing them.
            def marked(rest):
                if rest == 1:
                    return [dict(k='strike', f=[draw(common, 20)])]
                sep = ['×'] if common.is_number else []
                return draw(rest, 20) + sep + [dict(k='strike', f=[draw(common, 20)])]
            put('Cancel', frac(marked(nn), marked(dd)))
            if dd.could_extract_minus_sign():
                nn, dd = -nn, -dd
                put('Flip sign', frac(nn,dd) if dd!=1 else nn)
            put('Reduced', frac(nn, dd) if dd != 1 else nn)
        else:
            nn, dd = nf, df
        if result is not None and op in ('simplify', 'join'):
            den = s.fraction(result)[1]
            if dd != den and s.expand(dd) == den:
                product_steps(dd, 'Expand D')
                put('Combine', den)

    def product_steps(expr, title='Expand'):
        factors = []
        for part in s.Mul.make_args(expr):
            if part.is_Pow and part.base.is_Add and part.exp.is_Integer and 1 < part.exp <= 6:
                factors += [part.base]*int(part.exp)
            else:
                factors.append(part)
        if len(factors) < 2:
            return
        if expr.is_Pow:
            put('Multiply', join([draw(p, 20) for p in factors], ''))
        product = factors[0]
        for i, factor in enumerate(factors[1:]):
            parts = product.as_ordered_terms()
            others = factor.as_ordered_terms()
            if len(parts)*len(others) > 32:
                break
            if title=='Expand' and len(parts)*len(others)<=6:
                put('Distribute', join([tokens(signed(p),'×',signed(t)) for p in parts for t in others], '+'))
            terms = [p*t for p in parts for t in others]
            put(title if len(factors) == 2 else 'Product '+str(i+1), sum_terms(terms))
            product = sum(terms)
            if len(factors) > 2:
                put('Collect', product)

    def arithmetic():
        for left, sign, right, val in reductions[:8]:
            if sign == '^':
                if right.is_Integer and 2<=right<=8:
                    put('Power', join([signed(left)]*int(right),'×'), '=', val)
                elif right.is_Integer and right<0 and left!=0:
                    put('Inverse', frac(1, tokens(signed(left),[dict(k='pow',f=[draw(-right)])])), '=',val)
                continue
            if sign in ('+', '−', '-') and left.is_Rational and right.is_Rational:
                n1, d1 = s.fraction(left)
                n2, d2 = s.fraction(right)
                if d1!=1 or d2!=1:
                    common = d1*d2/s.gcd(d1,d2)
                    t1,t2 = n1*common/d1, n2*common/d2
                    put('Common D', 'D=',common)
                    put('Scale', frac(t1,common),sign,frac(t2,common))
                    put('Combine', frac(tokens(t1,sign,signed(t2)),common))
                    n = t1+t2 if sign=='+' else t1-t2
                    put('Add' if sign=='+' else 'Subtract',frac(n, common))
                    if abs(s.gcd(n,common))>1:
                        put('GCD', s.gcd(n,common))
                    continue
            if sign == '√':
                coeff, _ = val.as_coeff_Mul()
                if coeff>1:
                    def root(t):
                        return [dict(k='sqrt', f=[tokens(t)])]
                    rem = left/coeff**2
                    put('Square', left, '=', coeff,'²×', rem)
                    put('Split', root(tokens(coeff, '²')), '×', root(rem))
                    put('Extract', coeff, '×', root(rem))
                continue
            if sign in ('+', '−', '-') and not val.is_number:
                p, u = left.as_coeff_Mul()
                q, v = right.as_coeff_Mul()
                if u == v:
                    put('Collect', par(tokens(p, sign, signed(q))), draw(u, 20))
                    put('Add' if sign=='+' else 'Subtract', p, sign, signed(q), '=', p+q if sign=='+' else p-q)
                    continue
            if sign == '×' and val.is_Add and (left.is_Add or right.is_Add):
                pairs = [(p,q) for p in left.as_ordered_terms() for q in right.as_ordered_terms()]
                if len(pairs)<=8:
                    put('Distribute',join([tokens(signed(p),'×',signed(q)) for p,q in pairs], '+'))
                    put('Multiply',sum_terms([p*q for p,q in pairs]))
                continue
            if sign in ('×', '÷') and (left == 1 or right == 1):
                continue
            if sign == '÷':
                put('Divide', frac(left, right), '=', val)
            else:
                put('Calculate', signed(left), sign, signed(right), '=', val)

    def trig_steps():
        for fn in s.ordered(a.atoms(s.sin, s.cos)):
            t = fn.args[0]
            si, co = s.sin(t)**2, s.cos(t)**2
            if a.has(si) and a.has(co):
                put('Identity', si, '+', co, '=1')
                put('Replace', si, '=1−', co)
                put('Collect', s.expand(a.subs(si, 1-co)))
                return
        expanded = s.expand_trig(a)
        if expanded != a:
            put('Trig rule', expanded)
        else:
            as_sines = a.rewrite(s.sin)
            if as_sines != a:
                put('Use sin', as_sines)

    def algebra():
        if denominators:
            domains()
        if op == 'expand':
            if a.is_Mul or a.is_Pow:
                product_steps(a)
            if a.is_Add:
                for term in a.as_ordered_terms()[:6]:
                    if s.expand(term) != term:
                        put('Expand', term, '=', s.expand(term))
            if len(pages) < 2:
                arithmetic()
            return
        if op == 'trig' or (op == 'simplify' and a.has(s.sin, s.cos, s.tan)):
            trig_steps()
            return
        if op in ('join', 'simplify', 'apart') and a.is_Add and pair[1] != 1:
            n, d = pair
            put('Common D', d)
            parts = [s.cancel(t*d) for t in a.as_ordered_terms()]
            put('Combine', frac(sum_terms(parts), d))
            put('Collect', frac(n, d))
        if op == 'apart':
            n, d = pair
            put('Factor D', s.factor(d))
            if result.is_Add and d.is_polynomial(x) and s.degree(d,x)<=8:
                for factor in s.Mul.make_args(s.factor(d)):
                    if not factor.has(x) or s.degree(factor,x)!=1:
                        continue
                    m,b = factor.as_poly(x).all_coeffs()
                    root = -b/m
                    reduced = s.cancel(factor*a)
                    coeff = reduced.subs(x,root)
                    if coeff.has(s.nan,s.zoo):
                        continue
                    put('Multiply', draw(factor,20),'×F=', reduced)
                    put('At '+var, x, '=', root)
                    put('Coeff', replace_variable(reduced,root), '=', coeff)
                    put('Term', coeff/factor)
                put('Rejoin', s.together(result))
            return
        if pair[1] != 1:
            if a.is_number and not denominators and any(sign in ('+','-','−') for _,sign,_,_ in reductions):
                arithmetic()
            else:
                fraction_steps()
        elif op == 'factor':
            quad_steps(a)
            if result.is_Mul:
                factors = result.as_ordered_factors()
                if len(pages) == 1 and len(factors) > 1:
                    factor = factors[0]
                    put('Factor', factor)
                    put('Divide', frac(a, factor), '=', s.cancel(a/factor))
                    put('Product', result)
        else:
            arithmetic()
            if a != result and a.is_polynomial(x):
                if result.is_Add and a.is_Mul:
                    product_steps(a)
                elif a.is_Add:
                    parts=a.as_ordered_terms()
                    if any(s.expand(t)!=t for t in parts):
                        for t in parts[:6]:
                            if s.expand(t)!=t:
                                put('Expand',t,'=',s.expand(t))
                        put('Collect',sum_terms([s.expand(t) for t in parts]))
                    elif result == s.factor(a):
                        quad_steps(a)

    def solve_steps():
        domains()
        put('To zero', a, '=0')
        n, d = a.as_numer_denom()
        if d != 1:
            put('Clear D', n, '=0')
        poly = n.as_poly(x)
        if poly is not None and poly.degree() == 1:
            m, b = poly.all_coeffs()
            put('Isolate', m*x, '=', -b)
            if m==1 and len(parsed)==2 and parsed[0].is_Add and not parsed[1].has(x):
                c = parsed[0].subs(x,0)
                if c!=0:
                    put('Move term',x,'=',parsed[1],'−',signed(c))
            if m!=1:
                put('Divide', x, '=', frac(-b, m))
        elif poly is not None and 2 <= poly.degree() <= 32:
            factored = s.factor(n)
            if factored != n:
                quad_steps(n)
                put('Product', factored, '=0')
                for item in s.Mul.make_args(factored):
                    if item.has(x):
                        put('Set zero', item, '=0')
            if factored.is_Pow and factored.exp.is_positive:
                put('Set zero', factored.base, '=0')
            if poly.degree() == 2 and not factored.is_Mul and not factored.is_Pow:
                m, b, c = poly.all_coeffs()
                det = b*b-4*m*c
                put('a,b,c', join([m,b,c], ','))
                put('D=b²−4ac', signed(b), '²−4×', signed(m), '×', signed(c))
                put('Discrim.', 'D=', det)
                for sign in (['−','+'] if det != 0 else ['+']):
                    put('Formula', x, '=', frac(tokens(-b,sign,[dict(k='sqrt',f=[draw(det)])]),2*m))
        elif a.has(s.sin, s.cos, s.tan):
            for fn in sorted(a.atoms(s.sin,s.cos,s.tan), key=str):
                other = a - fn
                if not other.has(x):
                    put('Isolate', fn, '=', -other)
                    inv = {s.sin:s.asin,s.cos:s.acos,s.tan:s.atan}[fn.func]
                    if values[0] is not None:
                        if not denominators:
                            put('Principal', fn.args[0], '=', inv(-other))
                        put('Period', s.pi if fn.func == s.tan else 2*s.pi)
                    break
        for answer,value in zip(answers[:6],values[:6]):
            if answer['label']==var+'=' and value is not None and s.count_ops(value) <= 8:
                if s.count_ops(a) < 20 and a.subs(x, value).is_zero:
                    put('Check', replace_variable(a, value), '=0')

    def system_steps():
        domains()
        variables = [s.Symbol(k) for k in 'XYZ'[:len(equations)]]
        work = list(equations)
        for i, eq in enumerate(work):
            put('Eq'+str(i+1), eq, '=0')
        for variable in variables:
            candidates = [(i, eq) for i, eq in enumerate(work)
                          if eq.has(variable) and eq.is_polynomial(variable)
                          and s.degree(eq,variable)==1 and eq.diff(variable).is_number]
            if not candidates:
                continue
            index, pivot = candidates[0]
            work.pop(index)
            isolated = -pivot.subs(variable, 0)/pivot.diff(variable)
            put('Isolate', variable, '=', isolated)
            for i, eq in enumerate(work):
                if eq.has(variable):
                    work[i] = s.expand(eq.subs(variable, isolated))
                    put('Subst '+str(variable), work[i], '=0')
        if [answer['label'] for answer in answers] == [str(v)+'=' for v in variables]:
            chosen = dict(zip(variables, values))
            for eq in equations:
                if eq.subs(chosen) == 0:
                    put('Check', eq, '→0')


    def differentiation():
        if op == 'nth' and parsed[1]>1:
            previous = a
            for i in range(1, int(parsed[1])+1):
                previous = s.diff(previous, x)
                put('Order '+str(i), previous)
            return
        n, d = a.as_numer_denom()
        if d.has(x):
            put('Quotient', frac("U'V−UV'", 'V²'))
            put('U', 'U=', n)
            put('V', 'V=', d)
            dn, dd = s.diff(n,x), s.diff(d,x)
            put('dU', "U'=", dn)
            put('dV', "V'=", dd)
            put('Apply', frac(tokens(par(dn),par(d),'−',par(n),par(dd)),tokens(par(d),'²')))
        elif a.is_Add:
            for term in a.as_ordered_terms()[:10]:
                put('Sum rule', par(term), "'=", s.diff(term, x))
        elif a.is_Mul:
            const, dep = a.as_independent(x, as_Add=False)
            if const != 1:
                put('Constant', const, par(dep), "'")
            if dep.is_Mul:
                u = dep.as_ordered_factors()[0]
                v = dep/u
                du, dv = s.diff(u,x), s.diff(v,x)
                put('Product', "U'V+UV'")
                put('U', par(u), "'=", du)
                put('V', par(v), "'=", dv)
                put('Apply', signed(du), '×', signed(v), '+', signed(u), '×', signed(dv))
            else:
                put('d/d'+var, par(dep), "'=", s.diff(dep,x))
        elif a.is_Pow and not a.exp.has(x):
            u, n = a.base, a.exp
            put('Power', 'nU', [dict(k='pow',f=[list('n−1')])], "U'")
            put('Exponent', 'n=', n)
            put('Inner', 'U=', u)
            put('Chain', "U'=", s.diff(u,x))
            put('Apply', signed(n), '×', par(u), [dict(k='pow',f=[draw(n-1)])], '×', signed(s.diff(u,x)))
        elif a.is_Function and len(a.args) == 1:
            u = a.args[0]
            z = s.Symbol('U')
            deriv = s.diff(a.func(z),z)
            if not deriv.has(s.Derivative):
                put('Inner', 'U=', u)
                put('Outer', par(a.func(z)), "'=", deriv)
                put('Chain', "U'=", s.diff(u,x))
                put('Apply', signed(deriv.subs(z,u)), '×', signed(s.diff(u,x)))
        elif a.is_Pow and a.base == x and a.exp == x:
            put('Log diff', 'ln(Y)=', x, 'ln(', x, ')')
            put('Derive', frac("Y'",'Y'), '=ln(', x, ')+1')
        else:
            put('d/d'+var, par(a), "'=", s.diff(a,x))
        put('Combine', s.diff(a,x))

    def integrate_steps():
        antiderivative = result
        if op == 'area':
            low, high = parsed[1:3]
            put('Bounds', var+'=', low, '→', high)
            # An indefinite integral may be impractical even with known bounds.
            if not (a.is_polynomial(x) or a.func in (s.sin,s.cos,s.exp) and s.degree(a.args[0],x)==1):
                put('Integral', [dict(k='integral', f=[draw(a),draw(low),draw(high)])])
                return
            antiderivative = s.integrate(a,x)
        if a.is_polynomial(x):
            put('Power rule', frac(tokens(var,[dict(k='pow',f=[list('n+1')])]),'n+1'))
            for term in a.as_ordered_terms()[:10]:
                k = s.degree(term,x) if term else 0
                coeff = term.coeff(x,k)
                power = k+1
                put('n+1', k, '+1=', power)
                put('Integrate', '∫', par(term), 'd'+var, '=', frac(coeff*x**power, power))
        elif a.is_Mul and a.has(x) and (a/x).func in (s.exp,s.sin,s.cos) and (a/x).args==(x,):
            dv = a/x
            v = s.integrate(dv,x)
            put('By parts', 'UV−∫VdU')
            put('Choose U', 'U=', x)
            put('Choose dV', 'dV=', dv, 'd'+var)
            put('Find V', 'V=', v)
            put('Apply', x, par(v), '−∫', par(v), 'd'+var)
        elif a == 1/x:
            put('Log rule', '∫', frac(1,x), 'd'+var, '=ln(', x, ')')
        else:
            put('Integrate', '∫', par(a), 'd'+var)
        put('Primitive', 'F=', antiderivative)
        if op == 'area':
            upper, lower = antiderivative.subs(x, high), antiderivative.subs(x, low)
            if not (upper-lower).has(s.nan,s.zoo) and s.simplify(upper-lower-result)==0:
                put('At upper', 'F', par(high), '=', upper)
                put('At lower', 'F', par(low), '=', lower)
                put('Subtract', signed(upper), '−', signed(lower))
        elif s.count_ops(antiderivative)<45:
            deriv = s.diff(antiderivative,x)
            if not deriv.has(s.Derivative):
                put('Check', "F'=", deriv)

    def limit_steps():
        point = parsed[1]
        put('Approach', var, '→', point)
        n, d = pair
        if point in (s.oo,-s.oo):
            if n.is_polynomial(x) and d.is_polynomial(x) and n!=0:
                p, q = n.as_poly(x), d.as_poly(x)
                put('Degrees', p.degree(), ',', q.degree())
                put('Leading', frac(p.LC()*x**p.degree(), q.LC()*x**q.degree()))
            elif a.is_Pow and a.exp.has(x):
                put('Log form', a.exp, 'ln', par(a.base))
        else:
            num, den = n.subs(x,point), d.subs(x,point)
            if num == den == 0:
                put('Form', frac(0,0))
                if n.is_polynomial(x) and d.is_polynomial(x):
                    put('Factor', frac(s.factor(n),s.factor(d)))
                    reduced = s.cancel(n/d)
                    if reduced!=n/d:
                        put('Cancel', reduced)
                        put('Subst', replace_variable(reduced,point))
                elif n.func==s.sin and n.args==(x,) and d==x:
                    put('Near 0', '0<', [dict(k='abs', f=[[var]])], '<', frac(s.pi,2))
                    put('Squeeze', 'cos(',x,')≤', frac(n,d), '≤1')
                    put('Bounds', 'cos(0)=1')
                elif n.has(s.sin,s.cos,s.exp,s.log) and d.is_polynomial(x):
                    dn, dd = n.diff(x), d.diff(x)
                    if dd.subs(x,point).is_zero is False and not dn.subs(x,point).has(s.zoo,s.nan,s.oo,-s.oo):
                        put("L'Hopital", frac(dn, dd))
                        put('Subst', replace_variable(dn/dd,point))
            elif den != 0:
                put('Subst', replace_variable(a,point))
            else:
                put('Form', frac(num,den))
        if sides:
            put('From left', 'L=',sides[0])
            put('From right', 'R=',sides[1])
            put('Compare', 'L=R' if sides[0]==sides[1] else 'L≠R')

    def series_steps():
        point, order = parsed[1:3]
        put('Center', 'a=', point)
        put('Order', 'n=', order)
        if result.is_polynomial(x) and s.count_ops(a) < 24:
            put('Taylor', frac(tokens('f',[dict(k='pow',f=[list('(n)')])],'(a)'),'n!'),
                par(var+'−a'), [dict(k='pow',f=[['n']])])
            deriv = a
            for i in range(min(int(order),10)+1):
                if i:
                    deriv = deriv.diff(x)
                if s.count_ops(deriv)>60:
                    break
                value = deriv.subs(x,point)
                if value.has(s.zoo,s.nan,s.oo,-s.oo,s.Derivative):
                    break
                put('Order '+str(i), deriv, '→', value)
                if value == 0:
                    continue
                coeff = value/s.factorial(i)
                put('Coeff '+str(i), frac(value, s.factorial(i)), '=', coeff)
                put('Term '+str(i), coeff*(x-point)**i)

    def sum_steps():
        lo, hi = parsed[1:3]
        put('Bounds', var, '=', lo, '→', hi)
        if lo.is_Integer and (hi.is_Integer or hi == s.oo) and hi>=lo:
            count = min(5,int(hi-lo+1)) if hi != s.oo else 5
            terms = [a.subs(x,lo+i) for i in range(count)]
            more = hi-lo+1>count
            put('Terms', sum_terms(terms), '+...' if more else '')
            put('Partial' if more else 'Add', sum(terms))
            if lo==1 and a==1/x**2 and hi == s.oo:
                put('Basel', 'ζ(2)=', frac(tokens('π²'),6))
            elif lo==1 and a==x and hi.is_Integer:
                put('Pair ends', frac(tokens(hi,'×',par(tokens(hi,'+1'))),2))
            elif lo==1 and a==x**2 and hi.is_Integer:
                put('Sum sq.', frac(tokens(hi,'×',par(hi+1),'×',par(2*hi+1)),6))
            elif all(terms) and a.has(x):
                ratio = s.cancel(a.subs(x,x+1)/a)
                if not ratio.has(x) and ratio!=1:
                    put('Ratio', 'r=',ratio)
                    if hi == s.oo and (abs(ratio)-1).is_negative:
                        put('Geometric', frac(terms[0],tokens('1−',signed(ratio))))
                    elif hi.is_Integer:
                        put('Geometric', frac(tokens(terms[0],'×',par(1-ratio**(hi-lo+1))),1-ratio))

    # Derivations are optional. Large or unsupported cases keep their verified
    # input, any applicable transformations and the original engine result.
    pair = (a, s.S.One)
    try:
        if equations:
            for i, field in enumerate(fields):
                put('Input '+str(i+1), field)
        elif op == 'solve':
            put('Equation', fields[0] + ([] if '=' in fields[0] else ['=', '0']))
        else:
            put('Input', fields[0])
        if s.count_ops(a) < 100 and not any(p.exp.is_Integer and abs(p.exp)>80 for p in a.atoms(s.Pow)):
            if op in ('simplify','factor','join','apart','limit'):
                pair = a.as_numer_denom()
                for n, d in reversed(divisions):
                    if n/d==a:
                        pair = (n,d)
                        break
                # Keep the entered expression intact. Replacing it with the
                # computed fraction hides intermediate sums such as 1/2+1/3.
            if op in ('simplify','factor','expand','trig','join','apart'):
                algebra()
            elif op == 'solve':
                solve_steps()
            elif op == 'system':
                system_steps()
            elif op in ('diff','nth'):
                differentiation()
            elif op in ('integral','area'):
                integrate_steps()
            elif op=='limit':
                limit_steps()
            elif op=='subst':
                put('Replace', x,'=',parsed[1])
                put('Subst', replace_variable(a,parsed[1]))
            elif op=='series':
                series_steps()
            elif op=='sum':
                sum_steps()
    except (ValueError, ArithmeticError, TypeError, AttributeError, IndexError,
            NotImplementedError, RecursionError, s.PolynomialError):
        # Some expressions have no applicable polynomial or elementary rule.
        pass
    final = [dict(title='Result',exact=tokens(answer['label'],answer['exact']),
                  plain=answer['label']+answer['plain']) for answer in answers]
    # A solution is a sequence of distinct transformations. Never repeat
    # the same LCD formula as a separate page merely because the title changed.
    results = {signature(page['exact']) for page in final}
    seen = set()
    worked = []
    for page in pages:
        key = signature(page['exact'])
        if key in seen or key in results:
            continue
        worked.append(page)
        seen.add(key)
    if not worked:
        # An unchanged expression can still be a useful answer. State why
        # there is nothing to step through instead of displaying it twice.
        if op in ('simplify','factor','expand','trig','join','apart','subst'):
            return [dict(title='No change',exact=final[0]['exact'],plain=final[0]['plain'])]
        return final
    return worked+final

