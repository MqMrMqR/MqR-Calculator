# MqR Calculator for Windows

[Download the Windows x64 EXE](https://github.com/MqMrMqR/MqR-Calculator/releases/latest/download/MqR-Calculator-Windows-x64.exe) · [Calculator guide](../docs/Guide.md) · [Release notes](https://github.com/MqMrMqR/MqR-Calculator/releases/latest)

The portable application uses the Windows WebView2 runtime. Start the EXE, drag the dotted grip to move it, and choose Main or MqR on the top strip. The active edition is highlighted in green. Use **?** to read the guide for the current edition.

| Control | Action |
| --- | --- |
| Up arrow in the toolbar | Toggle **Always on top**. Green means pinned. The app starts unpinned. |
| Magnifying glasses, Ctrl + or Ctrl − | Enlarge or shrink the window while keeping the calculator's proportions. |
| Ctrl and mouse wheel | Adjust the window size in steps. |
| Bottom grip | Drag vertically to resize. Double-click to reset. |
| Ctrl 0 | Return to the default size for your screen. |

The app remembers your last size and fits it to the available desktop at startup. The edition animation respects reduced motion settings.

## Build from source

On Windows x64, install stable Rust with the MSVC toolchain, Visual Studio C++ Build Tools with a Windows SDK, and [WebView2 Runtime](https://developer.microsoft.com/microsoft-edge/webview2/). From the repository root, run

```powershell
cargo build --release --locked --manifest-path desktop/Cargo.toml
.\desktop\target\release\mqr-calculator.exe
```

Rust sets the window size from the monitor work area and DPI. It combines two rounded Windows regions to let clicks pass through the gap and corners. Tauri embeds the files from `site/` at build time. The desktop toolbar and styles are injected only in the app. Changes to the shared calculator require a new build.

The web interface, numerical engine and local SymPy worker are shared with the browser edition. No local web server or Python installation is needed. See [third-party credits](../site/CREDITS.txt).

## Tests

```powershell
cargo test --release --locked --manifest-path desktop/Cargo.toml
cargo clippy --release --locked --manifest-path desktop/Cargo.toml -- -D warnings
node tests/calculator.cjs
npm install --no-save --package-lock=false playwright@1.66.1
node tests/desktop.cjs
```

Build the release EXE before running the desktop test. It opens a temporary window with an isolated WebView2 profile, disables the network for the calculator test, checks the keypad and symbolic steps, switches editions, then tests minimize, restore, window shape and close. Only the test process enables a local debugging port. Pass a path to `node tests/desktop.cjs` to test a downloaded executable.
