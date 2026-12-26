//! Keep the native menu from closing the whole app when the reader has multiple tabs.
use tauri::{
    menu::{Menu, MenuEvent, MenuItem, PredefinedMenuItem as Item, Submenu, WINDOW_SUBMENU_ID},
    AppHandle, Emitter, Manager, Wry,
};

pub fn menu(app: &AppHandle) -> tauri::Result<Menu<Wry>> {
    let application = Submenu::with_items(
        app,
        "SciPlot",
        true,
        &[
            &Item::about(app, Some("About SciPlot"), None)?,
            &Item::separator(app)?,
            &Item::services(app, None)?,
            &Item::separator(app)?,
            &Item::hide(app, None)?,
            &Item::hide_others(app, None)?,
            &Item::show_all(app, None)?,
            &Item::separator(app)?,
            &MenuItem::with_id(app, "quit", "Quit SciPlot", true, Some("Cmd+Q"))?,
        ],
    )?;
    let edit = Submenu::with_items(
        app,
        "Edit",
        true,
        &[
            &Item::undo(app, None)?,
            &Item::redo(app, None)?,
            &Item::separator(app)?,
            &Item::cut(app, None)?,
            &Item::copy(app, None)?,
            &Item::paste(app, None)?,
            &Item::select_all(app, None)?,
        ],
    )?;
    let view = Submenu::with_items(app, "View", true, &[&Item::fullscreen(app, None)?])?;
    let window = Submenu::with_id_and_items(
        app,
        WINDOW_SUBMENU_ID,
        "Window",
        true,
        &[
            &Item::minimize(app, None)?,
            &Item::maximize(app, None)?,
            &Item::separator(app)?,
            &MenuItem::with_id(app, "close-tab", "Close PDF Tab", true, Some("Cmd+W"))?,
            &MenuItem::with_id(
                app,
                "close-window",
                "Close Window",
                true,
                Some("Cmd+Shift+W"),
            )?,
        ],
    )?;
    Menu::with_items(app, &[&application, &edit, &view, &window])
}

pub fn on_menu(app: &AppHandle, event: MenuEvent) {
    if let Some(window) = app.get_webview_window("main") {
        match event.id().as_ref() {
            "close-tab" => {
                let _ = window.emit("close-tab", ());
            }
            "close-window" | "quit" => {
                let _ = window.emit("request-close", ());
            }
            _ => {}
        }
    }
}
