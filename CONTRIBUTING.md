# Contributing to MqR Calculator

Thanks for helping. You can contribute with a worked example, a correction to the [guide](docs/Guide.md), a browser test or a code change.

## Report an incorrect result

Search [existing issues](https://github.com/MqMrMqR/MqR-Calculator/issues) first. Include the edition, mode, angle setting, input or key sequence, expected result and actual result. For a problem with steps, mention the first incorrect page and explain the transformation you expected. Check domain restrictions and equivalent forms before reporting an algebra error.

## Make a change

1. Fork the repository, create a branch and open `site/index.html` in a browser. You can also run `node serve.cjs` and open [the local calculator](http://127.0.0.1:9910/).
2. Reproduce the problem and add a focused regression test. For a layout change, compare both editions at a phone and desktop width.
3. Edit the source files. Rebuild the kernel if you changed the Python source. Keep the site usable from a local file with networking disabled.
4. Run the relevant tests and open a pull request with your test results. Include before and after screenshots for visible changes. Keep personal files and device recordings out of the pull request.

## Future projects

To improve the [Rust desktop app](desktop/README.md) or help design the calculator operating system, [start a discussion in an issue](https://github.com/MqMrMqR/MqR-Calculator/issues/new). For desktop layout issues, include the display resolution and Windows scaling percentage.


## Development

- `site/keys.js` maps key positions, touch events and keyboard shortcuts.
- `site/display.js` draws the dot-matrix LCD, indicators and shutdown animation.
- `site/editor.js` handles templates, fields and cursor movement.
- `site/calculator.js` manages modes, settings, tables and memory.
- `site/math-engine.js` parses numeric input and formats results. The site includes Math.js 15.3.0 and license notices under `site/vendor`.
- `site/cas.js` connects CAS to the editor and display. `site/cas-runtime.js` loads and runs the symbolic engine in a worker.
- `tools/cas_engine.py` evaluates symbolic expressions and `tools/cas_steps.py` builds the step pages. Run `node tools/build-cas.cjs` after changing either file to regenerate `site/cas-kernel.js`. The calculator runs without a local Python installation.
- `site/vendor/cas-data.js` bundles Pyodide 0.27.7, SymPy 1.13.3 and mpmath 1.3.0. See the [license files](site/vendor/licenses/). To rebuild the runtime bundle, pass the build script a folder containing `node_modules/pyodide` and the SymPy and mpmath wheels named in pyodide-lock.json. The build script verifies both checksums.

## Testing

Run `node tests/calculator.cjs` to check numeric calculations and input handling without installing packages. The constant and conversion tests check that all 40 codes in each group return numbers. Separate cases check selected values.

For browser tests, install Google Chrome and run `npm install --no-save --package-lock=false playwright@1.66.1`.

- Run `node serve.cjs` in one terminal and `node tests/browser.cjs` in another to check key positions, touch input, keyboard controls and power transitions.
- Run `node tests/cas.cjs` to test both editions, symbolic calculations, history and solution steps directly from the local file with the browser offline.
