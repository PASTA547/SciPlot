#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]
mod commands;
mod engine;
mod library;
#[cfg(target_os = "macos")]
mod macos;
#[cfg(test)]
mod tests;
mod updates;
use commands::{desktop, Service};
use library::{err, is_pdf, s, Library, Result};
use serde_json::{json, Value as V};
use std::{
    borrow::Cow,
    fs,
    sync::{atomic::Ordering, Mutex},
};
use tauri::{
    webview::NewWindowResponse, DragDropEvent, Emitter, Manager, WebviewWindow as Window,
    WebviewWindowBuilder, WindowEvent,
};

fn local(url: &tauri::Url) -> bool {
    matches!(
        (url.scheme(), url.host_str()),
        ("http" | "https", Some("tauri.localhost")) | ("tauri", Some("localhost"))
    ) && matches!(url.path(), "" | "/" | "/index.html")
}
fn restore(w: &Window, saved: &V) -> tauri::Result<()> {
    let n = |k: &str, d: i64| saved[k].as_i64().unwrap_or(d);
    let monitors = w.available_monitors()?;
    let (x, y) = (n("x", 0), n("y", 0));
    let (width, height) = (
        n("width", 1280).clamp(780, 16000),
        n("height", 840).clamp(560, 10000),
    );
    if saved["x"].is_number()
        && x.abs_diff(0) < i32::MAX as u64
        && y.abs_diff(0) < i32::MAX as u64
        && monitors.iter().any(|m| {
            let area = m.work_area();
            let (left, top) = (area.position.x as i64, area.position.y as i64);
            let right = left + area.size.width as i64;
            let bottom = top + area.size.height as i64;
            (x + width).min(right) - x.max(left) >= 120 && y >= top && y + 48 <= bottom
        })
    {
        w.set_size(tauri::PhysicalSize::new(width as u32, height as u32))?;
        // Wayland compositors may manage placement themselves.
        let _ = w.set_position(tauri::PhysicalPosition::new(x as i32, y as i32));
    } else {
        if let Some(m) = w.primary_monitor()? {
            let max = m.work_area().size;
            let size = w.inner_size()?;
            w.set_size(tauri::PhysicalSize::new(
                size.width.min(max.width),
                size.height.min(max.height.saturating_sub(42)),
            ))?;
        }
        let _ = w.center();
    }
    if saved["maximized"] == true {
        w.maximize()?
    }
    Ok(())
}
fn save_window(w: &Window) -> Result<()> {
    let service = w.state::<Service>();
    if w.is_fullscreen().map_err(err)? || w.is_minimized().map_err(err)? {
        return Ok(());
    }
    let maximized = w.is_maximized().map_err(err)?;
    let mut saved = if maximized {
        service.library()?.prefs["window"].clone()
    } else {
        let size = w.inner_size().map_err(err)?;
        let mut bounds = json!({"width":size.width,"height":size.height});
        if let Ok(pos) = w.outer_position() {
            bounds["x"] = json!(pos.x);
            bounds["y"] = json!(pos.y);
        }
        bounds
    };
    saved["maximized"] = json!(maximized);
    service.library()?.global("window", saved)?;
    Ok(())
}
fn setup(app: &mut tauri::App) -> std::result::Result<(), Box<dyn std::error::Error>> {
    #[cfg(not(feature = "native-qa"))]
    let home = app.path().app_config_dir()?;
    #[cfg(feature = "native-qa")]
    let home = std::path::PathBuf::from(std::env::var("SCIPLOT_TEST_DIR")?);
    let exe = std::env::current_exe()?;
    let base = exe.parent().unwrap();
    let resources = if cfg!(target_os = "macos") {
        base.join("../Resources")
    } else {
        base.join("resources")
    };
    let lib = Library::load(&home, resources.join("models")).map_err(std::io::Error::other)?;
    let saved = lib.prefs["window"].clone();
    // Only an explicitly staged settings export. Never open the stable user's profile.
    let prefs = library::read(&home.join("ui-import.json"), V::Null).unwrap_or(V::Bool(false));
    let theme = commands::theme(s(&lib.prefs["theme"]));
    let portable = resources.join(".portable").is_file();
    app.manage(Service {
        home,
        resources,
        lib: Mutex::new(lib),
        busy: Default::default(),
        closing: Default::default(),
        cancel: Default::default(),
        selections: Default::default(),
    });
    let handle = app.handle().clone();
    let info = json!({"platform":if cfg!(windows){"win32"}else if cfg!(target_os="macos"){"darwin"}else{"linux"},
                "arch":if cfg!(target_arch="aarch64"){"arm64"}else{"x64"},"portable":portable,
                "preferences":prefs,"version":env!("CARGO_PKG_VERSION")});
    let builder = WebviewWindowBuilder::from_config(app, &app.config().app.windows[0])?;
    #[cfg(feature = "native-qa")]
    let builder = builder
        .data_directory(app.state::<Service>().home.join("qa-webview"))
        .initialization_script(include_str!("../../tests/preview-native.js"));
    #[cfg(all(feature = "native-qa", target_os = "macos"))]
    let builder = builder.profile_identifier(
        *uuid::Uuid::parse_str(&std::env::var("SCIPLOT_QA_PROFILE")?)?.as_bytes(),
    );
    let w = builder
        .initialization_script(format!(
            "Object.defineProperty(window,'sciHost',{{value:Object.freeze({info})}})"
        ))
        .theme(theme)
        .on_navigation(local)
        .on_new_window(|_, _| NewWindowResponse::Deny)
        .on_web_resource_request(move |request, response| {
            let path = request.uri().path();
            if path.ends_with(".mjs") {
                response
                    .headers_mut()
                    .insert("content-type", "text/javascript".parse().unwrap());
            }
            if !path.starts_with("/paper/") && !path.starts_with("/art/") {
                return;
            }
            let file = handle
                .state::<Service>()
                .library()
                .ok()
                .and_then(|lib| lib.asset(path));
            let mime = match path
                .rsplit('.')
                .next()
                .unwrap_or("")
                .to_lowercase()
                .as_str()
            {
                "pdf" => "application/pdf",
                "png" => "image/png",
                "jpg" => "image/jpeg",
                "webp" => "image/webp",
                _ => "application/octet-stream",
            };
            let bytes = file.and_then(|f| fs::read(f).ok());
            *response.status_mut() = if bytes.is_some() {
                tauri::http::StatusCode::OK
            } else {
                tauri::http::StatusCode::NOT_FOUND
            };
            let headers = response.headers_mut();
            headers.insert("content-type", mime.parse().unwrap());
            headers.insert("cache-control", "no-store".parse().unwrap());
            headers.insert("x-content-type-options", "nosniff".parse().unwrap());
            *response.body_mut() = Cow::Owned(bytes.unwrap_or_default());
        })
        .build()?;
    restore(&w, &saved)?;
    let win = w.clone();
    w.on_window_event(move |event| {
        let service = win.state::<Service>();
        match event {
            WindowEvent::DragDrop(d) => {
                let data = match d {
                    DragDropEvent::Enter { paths, .. } if paths.iter().any(|f| is_pdf(f)) => {
                        json!({"type":"enter"})
                    }
                    DragDropEvent::Leave => json!({"type":"leave"}),
                    DragDropEvent::Drop { paths, .. } => {
                        let files: Vec<_> = paths.iter().filter(|f| is_pdf(f)).cloned().collect();
                        if let Ok(mut selected) = service.selections.lock() {
                            selected.extend(files.clone())
                        }
                        json!({"type":"drop","files":files})
                    }
                    _ => return,
                };
                let _ = win.emit("pdf-drop", data);
            }
            WindowEvent::CloseRequested { api, .. } if !service.closing.load(Ordering::Acquire) => {
                api.prevent_close();
                let _ = win.emit("request-close", ());
            }
            _ => (),
        }
    });
    w.show()?;
    Ok(())
}
fn main() {
    let builder = tauri::Builder::default();
    #[cfg(target_os = "macos")]
    let builder = builder.menu(macos::menu).on_menu_event(macos::on_menu);
    let result = builder
        .plugin(tauri_plugin_single_instance::init(|app, _, _| {
            if let Some(w) = app.get_webview_window("main") {
                let _ = w.unminimize();
                let _ = w.show();
                let _ = w.set_focus();
            }
        }))
        .invoke_handler(tauri::generate_handler![desktop])
        .setup(setup)
        .run(tauri::generate_context!());
    if let Err(e) = result {
        #[cfg(feature = "native-qa")]
        panic!("SciPlot initialization failed: {e}");
        #[cfg(not(feature = "native-qa"))]
        rfd::MessageDialog::new()
            .set_level(rfd::MessageLevel::Error)
            .set_title("SciPlot")
            .set_description(e.to_string())
            .show();
    }
}
