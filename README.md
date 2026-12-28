<img src="site/mark.svg" width="60" alt="MqR Calculator icon">

# MqR Calculator

**Windows x64 · Web · Scientific calculator · Symbolic algebra**

Use a 50-key scientific calculator with a dot-matrix display. Switch to the MqR edition to factor a polynomial, differentiate a function or follow a cancellation one step at a time. Calculations run locally on your computer or in your browser.

**[Download for Windows x64](https://github.com/MqMrMqR/MqR-Calculator/releases/latest/download/MqR-Calculator-Windows-x64.exe)** · **[Open in browser](https://mqmrmqr.github.io/MqR-Calculator/)** · [Offline web ZIP](https://github.com/MqMrMqR/MqR-Calculator/releases/latest/download/MqR-Calculator.zip) · [User guide](docs/Guide.md) · [Roadmap](#roadmap) · [Help wanted](#help-wanted)

[![MqR Calculator displaying the factors of X squared minus one](Preview/Calculator.png)](https://mqmrmqr.github.io/MqR-Calculator/?edition=MqR)

## Windows desktop

<img align="right" src="Preview/Windows.png" width="170" alt="Windows app showing the final factoring step with a floating toolbar">

Run the portable EXE on Windows x64 with [Microsoft Edge WebView2](https://developer.microsoft.com/microsoft-edge/webview2/). The calculator floats directly on the desktop. Both editions and the symbolic engine work offline.

- Drag the dotted grip to move the calculator.
- Choose **Main** or **MqR** to switch without clearing either screen. The buttons stay in place as the green selection slides across.
- Click **↑** to keep the calculator on top of other windows. Click again to release it.
- Use the two magnifying glasses or drag the bottom edge to resize. Press **Ctrl 0** to reset.
- Select **?** for the current edition's guide.
- Use **−** to minimize and **×** to quit. **SHIFT AC** turns off just the calculator display.

The Rust app uses Tauri to manage the window and embeds the same keypad, LCD and calculation engines as the website. [Build and test the desktop app](desktop/README.md).

<br clear="right">

## Choose an edition

Both editions start in COMP. Switch between them without losing the problem on either screen.

| Edition | Press MODE 4 | Try it |
| --- | --- | --- |
| [Main](https://mqmrmqr.github.io/MqR-Calculator/?edition=Main) | BASE-N | Work in binary, octal, decimal or hexadecimal. |
| [MqR](https://mqmrmqr.github.io/MqR-Calculator/?edition=MqR) | CAS | Choose from 16 symbolic operations, including factoring, equations, limits, integrals and series. |

Both editions support fractions, complex numbers, statistics, matrices, equations, tables and vectors. Use the keyboard or tap the keys. Press `SHIFT AC` to power off and `ON` to restart.

## Try a worked example

Why does simplifying `(x³−y³)/(y−x)` leave a minus sign?

1. [Open MqR](https://mqmrmqr.github.io/MqR-Calculator/?edition=MqR), then press `MODE` → `4` → `1` for **Simp**.
2. Paste `(x^3-y^3)/(y-x)` and press `=`.
3. Press `CALC` or the keyboard key `K`. Use ▲ and ▼ to move through the nine steps. Use ◀ and ▶ to scroll long expressions.

| Enter the fraction | Reverse the difference |
| --- | --- |
| ![Step 1, the original fraction](Preview/Input.png) | ![Step 6, X minus Y is the negative of Y minus X](Preview/Flip.png) |
| **Cancel the common factor** | **Read the result** |
| ![Step 7, matching factors crossed out](Preview/Cancel.png) | ![Step 9, negative X squared minus XY minus Y squared](Preview/Result.png) |

The numerator contains `X−Y`, while the denominator is `Y−X`. Reversing the difference introduces a factor of −1. The result is **−X²−XY−Y²**, valid only when **X ≠ Y**.

[More examples](docs/Guide.md#examples) · [Keyboard shortcuts](docs/Guide.md#controls) · [Recall a problem](docs/Guide.md#recall-a-problem) · [Limits and conventions](docs/Guide.md#limits-and-conventions)

## Run offline

Extract the [offline ZIP](https://github.com/MqMrMqR/MqR-Calculator/releases/latest/download/MqR-Calculator.zip) and open `index.html`. Keep the other files in the same folder. From a source checkout, open `site/index.html` or run `node serve.cjs` and visit [localhost](http://127.0.0.1:9910/).

The symbolic engine loads on first use. It runs SymPy in a Web Worker through Pyodide and requires a modern browser with WebAssembly. Some expressions have limited intermediate steps. Long calculations can time out.

## Roadmap

| Stage | Status | Goal |
| --- | --- | --- |
| 1 · Web calculator | Available | Improve accuracy, solution steps and mobile controls. |
| 2 · Rust desktop app | Available for Windows x64 | Test more display scales and expand desktop support. |
| 3 · Calculator operating system | Planned after the app | Build a dedicated OS that boots directly into the calculator. |

## Help wanted

Contributions are welcome at every stage. A single equation with the expected result and the first incorrect step makes a useful bug report. You can also test a browser, improve the Windows app, or help design the future OS.

[Report an issue](https://github.com/MqMrMqR/MqR-Calculator/issues/new) · [Contributing and tests](CONTRIBUTING.md) · [Release notes](https://github.com/MqMrMqR/MqR-Calculator/releases/latest) · [Contributors](https://github.com/MqMrMqR/MqR-Calculator/graphs/contributors)

## Credits

MqR Calculator is an independent simulation. The front photograph and original trademarks belong to Casio. See [device references](docs/Guide.md#references) and [third-party credits](site/CREDITS.txt). The bundled [Math.js](site/vendor/NOTICE), [Python, Pyodide, SymPy and mpmath](site/vendor/licenses/) files retain their respective licenses.
