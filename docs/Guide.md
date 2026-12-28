# MqR Calculator guide

[Open Main](https://mqmrmqr.github.io/MqR-Calculator/?edition=Main) · [Open MqR](https://mqmrmqr.github.io/MqR-Calculator/?edition=MqR) · [Project overview](../README.md)

Both editions open in COMP. Choose an edition at the top of the page. Use `MODE 4` to open BASE-N in Main or CAS in MqR. Press `SHIFT AC` to see the MqMr shutdown mark. Press `ON` to start again.

Switching editions keeps the current problem in each edition while the page stays open. If local storage is available, settings and memory values are saved separately. The hosted and downloaded versions may have separate storage.

## Controls

Click or tap the calculator keys. Press `MODE` followed by a number to select a mode. Press `SHIFT MODE` to open SETUP and use ▲ and ▼ to switch pages.

For a stacked fraction, enter the numerator, press ▼ or ▶ to move to the denominator, then press ▶ to leave the fraction.

| Keyboard | Calculator action |
| --- | --- |
| Digits and `+ - * / ( )` | Enter numbers, operators and parentheses |
| Enter or = | Evaluate or confirm a field |
| Escape and Backspace | AC and DEL |
| Arrow keys | Move the cursor, navigate fields or browse history |
| F1, F2, F3, F4 | SHIFT, ALPHA, MODE, ON |
| f, r, ^ | Fraction, square root, power |
| s, c, t | sin, cos, tan |
| x, y, p | X, Y, π |

## Symbolic calculations in MqR

Press `MODE 4` or `SHIFT 3`. Choose an operation by number. Press ▼ to open the second page and ▲ to return to the first. Confirm each field with `=`. When you are outside a fraction or power template, press ▲ to return to a previous field.

| Key | Page 1 | Page 2 |
| --- | --- | --- |
| 1 | Simp simplifies an expression | Apart decomposes a rational expression into partial fractions |
| 2 | Factor finds factors | Series expands about a point to a specified order |
| 3 | Expand multiplies out products and powers | Σ sums between two bounds |
| 4 | Solve solves an equation | ∫a,b evaluates a definite integral |
| 5 | d/dx differentiates | d/dx n computes the nth derivative |
| 6 | ∫dx finds an antiderivative | Subst substitutes a value or expression |
| 7 | Limit finds a limit at a point or infinity | Trig simplifies trigonometric expressions |
| 8 | System solves two or three simultaneous equations | Join combines and reduces fractions |

### Enter expressions

- Press `CALC` to insert the current variable, initially X. Use `RCL` to choose another variable.
- In System, use `CALC` for X, `ALPHA S⇔D` for Y and `ALPHA M+` for Z.
- Press `ALPHA CALC` to enter an equals sign within an equation. Solve and System assume a right side of zero when you enter only an expression.
- Use `ENG` for infinity and `ALPHA ENG` for the imaginary unit. CAS uses radians.
- Paste an expression such as `(x^2-1)/(x-1)` or `sin(x)^2+cos(x)^2` into an open field. Use `pi` for π, `inf` for infinity and `e` for Euler's number. The keyboard caret enters a linear exponent in CAS. The calculator's power key opens a raised exponent field.

### Examples

| Task | Keys in order | Result |
| --- | --- | --- |
| Factor a polynomial | `MODE 4 2 CALC x² − 1 =` | `(X−1)(X+1)` |
| Solve a quadratic | `MODE 4 4 CALC x² − 2 =` | `−√2`, then `√2` with ▼ |
| Find a limit | `MODE 4 7 sin CALC ) ÷ CALC = 0 =` | `1` |
| Sum an infinite series | `MODE 4 ▼ 3 1 ÷ CALC x² = 1 = ENG =` | `π²/6` |

### Read and reuse results

Use ▲ and ▼ to browse multiple solutions. Use ◀ and ▶ to scroll long results. Press `S⇔D` to switch between an exact result and a decimal approximation when available.

Press `=` on a result to edit the original problem. Press `AC` to clear the current input or cancel a running calculation. Choose another operation with `SHIFT 3` and insert the selected result with `Ans`. For indefinite integrals, the display includes the integration constant and Ans stores the antiderivative without that constant.

### Review the solution steps

Press `CALC` on a result or use the keyboard key `K` to start at the first step. Press ▲ on a result to work backwards from the preceding step. Press ▼ to start from the beginning. For multiple solutions, the arrows visit adjacent solutions first. The header shows the operation and highlights the step number. A single **No change** screen means the selected operation left the expression unchanged.

| Key | Action in step view |
| --- | --- |
| ▼ and ▲ | Next and previous step |
| ◀ and ▶ | Scroll a long expression |
| CALC, = or AC | Return to the previous screen and keep the result |

**Cancel a common factor.** Press `MODE 4 1`, paste `5x(x^2+4x+3)/((x-6)(x^2-9))`, then press `=` and `CALC`. This example has 19 pages.

1. Domain and Exclude identify the values that make the original denominator zero. They are −3, 3 and 6.
2. Sum, Product, Split and Group show how to factor `X²+4X+3` into `(X+1)(X+3)`. Diff sq. identifies a difference of squares in the denominator.
3. Factors shows the factored fraction. Cancel crosses out `X+3` in both rows. Reduced leaves `(X−6)(X−3)` in the denominator.
4. Expand D and Combine multiply out the denominator and collect like terms to get `X²−9X+18`. The original restriction at −3 still applies.

**Reverse a difference.** In Simp, paste `(x^3-y^3)/(y-x)`. The numerator factors into `(X−Y)(X²+XY+Y²)`. Flip sign shows `X−Y=−(Y−X)`. Cancel removes the matching factors and leaves `−X²−XY−Y²`, valid for `X≠Y`.

The number of steps depends on the problem. The calculator shows intermediate transformations and checks where available. Some complex problems may show only the input and result.

### Recall a problem

In either edition, press ▲ on a blank input to recall the latest problem or ▼ to recall the oldest. Use ▲ for older problems and ▼ for newer ones. While editing a nonempty expression, the arrow keys navigate within the expression and its fields.

CAS keeps up to 30 distinct successful problems per session. From a result, use `AC ▲` for the latest saved problem or `SHIFT ▲` to jump directly to the previous one. From the first CAS menu page, ▲ recalls the most recent problem.

**Hist Simp #1 ×3** means the first entry in history is a simplification you calculated three times. The count appears after the second calculation. Repeating a problem moves its entry to the end and keeps the latest editable input. For example, using the fraction and cube keys and then pasting `(x^3-y^3)/(y-x)` gives one entry marked `×2` and the same nine steps. Different expressions that happen to give the same result stay separate. Changing the operation, variable, other fields or the value of Ans also makes a new entry.

Press `=` for the saved result, `CALC` for its steps or `DEL` to edit a copy with all its fields. Reviewing a result or its steps leaves the count unchanged. Ans uses the selected result while the engine is running. Pressing `ON` clears the problem history.

### Limits and conventions

The symbolic engine runs locally in a modern browser with WebAssembly, Web Workers and DecompressionStream. It loads when you open CAS and may take a few seconds to start. Each input field accepts up to 110 characters. A calculation can run for 16 seconds after startup. Canceling a calculation or reaching the time limit can restart the engine and clear symbolic Ans.

Solve includes complex roots for polynomial equations. For nonrational equations involving trigonometric or exponential functions, it searches the real numbers. Some algebraic roots appear as approximations first. If a two-sided limit does not exist, use the arrows after **No limit** to inspect both one-sided limits.

In a periodic solution, n represents an integer. Press ▼ to check for restrictions. For example, solving `sin(x)/x=0` gives `X=πn` followed by `n≠0` because the original denominator cannot be zero. A restriction applies to the preceding family of solutions. Selecting an excluded value and pressing Ans gives **No Ans**. In System, `Y free` means you can choose Y and use it to find the other variables.

Derivative orders range from 1 to 12 and series orders from 1 to 20. Conditional solutions and very long expressions may exceed the display's capabilities. Check domain restrictions when canceling factors or working with symbolic coefficients.

## More examples

- In MATRIX, press `MODE 6 1` to select MatA. Press ▼ for the second page, then 1 for a 1×3 matrix. Press ▲ from that page to return to the first set of dimensions.
- In COMP, press SHIFT and the logarithm-with-base key to enter Σ. Enter the function, then use ▲ for the upper bound and ▼ for the lower bound. An upper bound of 8 and lower bound of 88 produces **Argument ERROR**.
- In the default MathO mode, 9.1÷9 returns 91/90. Press AC, enter 66, press AC again and press ▲ to recall the previous result.

COMP uses numerical estimates for integrals and derivatives. Use the correct angle setting when integrating trigonometric functions. Very sharp peaks, rapid oscillations and discontinuities can affect accuracy or cause a timeout. Numerical rounding, simplification of radicals and some error messages can differ from a physical calculator.

## References

- [Casio model page](https://www.casio.com/intl/scientific-calculators/product.FX-991ESPLUS-2/) and [front image](https://www.casio.com/content/dam/casio/product-info/locales/intl/en/calc/product/scientific/F/FX/FX9/fx-991ESPLUS-2/assets/fx-991ES_PLUS-2_F.png). The image and trademarks belong to Casio. MqR is an independent project and has no affiliation with Casio.
- [Second edition user guide](https://support.casio.com/global/en/calc/manual/fx-570ESPLUS_991ESPLUS_en/)
- [Scientific constants](https://support.casio.com/global/en/calc/manual/fx-570ESPLUS_991ESPLUS_en/function_calculations/scientific_constants.html) and [metric conversions](https://support.casio.com/global/en/calc/manual/fx-570ESPLUS_991ESPLUS_en/function_calculations/metric_conversion.html)
- [NIST CODATA 2014 values](https://physics.nist.gov/cuu/Constants/archive2014.html)
