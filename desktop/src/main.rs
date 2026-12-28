#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

use tauri::{WebviewUrl, WebviewWindowBuilder};

const BAR: f64 = 38.0;
const GAP: f64 = 6.0;
const ASPECT: f64 = 618.0 / 1298.0;

fn fit(width: f64, height: f64) -> (f64, f64) {
    let available = (height - 24.0 - BAR - GAP).max(1.0);
    let w = (available * ASPECT)
        .min(width - 16.0)
        .min(384.0)
        .floor()
        .max(1.0);
    (w, BAR + GAP + (w / ASPECT).round())
}

// Transparent WebView pixels still intercept clicks on Windows. Give Windows
// the two rounded silhouettes so the gap and corners belong to the desktop.
#[cfg(windows)]
fn shape(window: &tauri::WebviewWindow) -> tauri::Result<()> {
    use windows_sys::Win32::Graphics::Gdi::{
        CombineRgn, CreateRoundRectRgn, DeleteObject, SetWindowRgn, RGN_OR,
    };
    let hwnd = window.hwnd()?.0;
    let size = window.inner_size()?;
    let (w, h) = (size.width as i32, size.height as i32);
    let scale = window.scale_factor()?;
    let top = (BAR * scale).round() as i32;
    let start = ((BAR + GAP) * scale).round() as i32;
    if w <= 0 || h <= start {
        return Ok(());
    }
    // Leave the antialiased edge of each surface inside the clipping area.
    let corner = (w as f64 * 0.215).round() as i32;
    let cap = (26.0 * scale).round() as i32;
    // SAFETY: hwnd belongs to this live window. Both regions are newly allocated.
    // Only a successful SetWindowRgn transfers ownership of the union to Windows.
    unsafe {
        let shell = CreateRoundRectRgn(0, start, w + 1, h + 1, corner, corner);
        let bar = CreateRoundRectRgn(0, 0, w + 1, top + 1, cap, cap);
        if !shell.is_null()
            && (bar.is_null()
                || CombineRgn(shell, shell, bar, RGN_OR) == 0
                || SetWindowRgn(hwnd, shell, 1) == 0)
        {
            DeleteObject(shell);
        }
        if !bar.is_null() {
            DeleteObject(bar);
        }
    }
    Ok(())
}

fn main() {
    tauri::Builder::default()
        .setup(|app| {
            let (left, top, screen_w, screen_h) =
                app.primary_monitor()?
                    .map_or((0., 0., 1024., 720.), |monitor| {
                        let area = monitor.work_area();
                        let origin = area.position.to_logical::<f64>(monitor.scale_factor());
                        let size = area.size.to_logical::<f64>(monitor.scale_factor());
                        (origin.x, origin.y, size.width, size.height)
                    });
            let (width, height) = fit(screen_w, screen_h);
            let script = include_str!("titlebar.js")
                .replace("/* desktop-css */", include_str!("titlebar.css"))
                .replace("__BAR__", &BAR.to_string())
                .replace("__GAP__", &GAP.to_string());
            let window = WebviewWindowBuilder::new(app, "main", WebviewUrl::default())
                .title("MqR Calculator")
                .inner_size(width, height)
                .position(
                    left + (screen_w - width) / 2.,
                    top + (screen_h - height) / 2.,
                )
                .resizable(false)
                .maximizable(false)
                .decorations(false)
                .shadow(false)
                .transparent(true)
                .visible(false)
                .disable_drag_drop_handler()
                .initialization_script(script)
                .on_navigation(|url| {
                    matches!(
                        (url.scheme(), url.host_str()),
                        ("http", Some("tauri.localhost")) | ("tauri", Some("localhost"))
                    )
                })
                .build()?;
            #[cfg(windows)]
            {
                shape(&window)?;
                let handle = window.clone();
                window.on_window_event(move |event| {
                    if matches!(
                        event,
                        tauri::WindowEvent::Resized(_)
                            | tauri::WindowEvent::ScaleFactorChanged { .. }
                    ) {
                        let _ = shape(&handle);
                    }
                });
            }
            Ok(())
        })
        .run(tauri::generate_context!())
        .expect("Could not launch MqR Calculator");
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn fits_work_area_at_common_display_scales() {
        for (w, h, dpi) in [
            (1920., 1032., 1.),
            (1366., 720., 1.25),
            (2560., 1392., 1.5),
            (1080., 1872., 2.),
        ] {
            let (width, height) = fit(w / dpi, h / dpi);
            assert!(width * dpi <= w && height * dpi <= h);
            assert!((height - BAR - GAP - width / ASPECT).abs() <= 0.5);
        }
    }
}
