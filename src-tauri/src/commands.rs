use crate::{
    engine,
    library::{err, is_pdf, s, source, write, Library, Result},
    updates,
};
use rfd::FileDialog;
use serde_json::{json, Value as V};
use std::{
    collections::HashSet,
    path::PathBuf,
    sync::{
        atomic::{AtomicBool, Ordering},
        Mutex, MutexGuard,
    },
    time::{SystemTime, UNIX_EPOCH},
};
use tauri::{Manager, WebviewWindow as Window};

pub struct Service {
    pub home: PathBuf,
    pub resources: PathBuf,
    pub lib: Mutex<Library>,
    pub busy: AtomicBool,
    pub cancel: AtomicBool,
    pub closing: AtomicBool,
    pub selections: Mutex<HashSet<PathBuf>>,
}
pub fn theme(value: &str) -> Option<tauri::Theme> {
    match value {
        "light" => Some(tauri::Theme::Light),
        "dark" => Some(tauri::Theme::Dark),
        _ => None,
    }
}
struct Reset<'a>(&'a AtomicBool);
impl Drop for Reset<'_> {
    fn drop(&mut self) {
        self.0.store(false, Ordering::Release)
    }
}
const BUSY: &str = "请等待当前任务完成 / Import in progress";
impl Service {
    pub fn library(&self) -> Result<MutexGuard<'_, Library>> {
        self.lib.lock().map_err(err)
    }
    fn reserve(&self) -> Result<Reset<'_>> {
        self.busy
            .compare_exchange(false, true, Ordering::AcqRel, Ordering::Acquire)
            .map_err(|_| BUSY)?;
        self.cancel.store(false, Ordering::Release);
        Ok(Reset(&self.busy))
    }
    fn execute(&self, w: &Window, key: &str, mut p: V) -> Result<V> {
        #[cfg(feature = "native-qa")]
        match key {
            "qa_report" => {
                write(&self.home.join("qa-report.json"), &p)?;
                return Ok(V::Null);
            }
            "choose" => {
                let files: Vec<_> = std::fs::read_dir(self.home.join("inputs"))
                    .map_err(err)?
                    .flatten()
                    .map(|e| e.path())
                    .filter(|p| is_pdf(p))
                    .collect();
                self.selections.lock().map_err(err)?.extend(files.clone());
                return Ok(json!(files));
            }
            _ => {}
        }
        let dialog = || FileDialog::new().set_parent(w);
        let pdf = || dialog().add_filter("PDF", &["pdf"]);
        let portable = self.resources.join(".portable").exists();
        match key {
            "snapshot" => self.library()?.snapshot(),
            "persist" => self.library()?.persist(&p),
            "theme" if matches!(s(&p), "light" | "dark" | "system") => {
                w.set_theme(theme(s(&p))).map_err(err)?;
                self.library()?.global("theme", p)?;
                Ok(V::Null)
            }
            "fullscreen" => {
                w.set_fullscreen(!w.is_fullscreen().map_err(err)?)
                    .map_err(err)?;
                Ok(V::Null)
            }
            "close_status" => Ok(json!(self.busy.load(Ordering::Acquire))),
            "close" => {
                if self.busy.load(Ordering::Acquire) {
                    if p != true {
                        return Err(BUSY.into());
                    }
                    self.cancel.store(true, Ordering::Release);
                    for _ in 0..100 {
                        if !self.busy.load(Ordering::Acquire) {
                            break;
                        }
                        std::thread::sleep(std::time::Duration::from_millis(50));
                    }
                    if self.busy.load(Ordering::Acquire) {
                        return Err(BUSY.into());
                    }
                }
                crate::save_window(w)?;
                self.closing.store(true, Ordering::Release);
                #[cfg(target_os = "macos")]
                w.app_handle().exit(0);
                #[cfg(not(target_os = "macos"))]
                w.close().map_err(err)?;
                Ok(V::Null)
            }
            "choose" => {
                let files = pdf().pick_files().unwrap_or_default();
                self.selections.lock().map_err(err)?.extend(files.clone());
                Ok(json!(files))
            }
            "settings" => {
                let _guard = self.reserve()?;
                let field = s(&p["field"]);
                let mut mode = p["mode"].clone();
                if field == "root" {
                    let Some(dir) = dialog()
                        .set_title("SciPlot · 选择空目录或已有图库 / Choose an empty folder or existing library")
                        .pick_folder()
                    else {
                        return Ok(V::Null);
                    };
                    return self.library()?.select(dir);
                }
                if matches!(field, "Zotero" | "EndNote")
                    && mode != "off"
                    && !(field == "Zotero" && mode == "api")
                {
                    let title = if field == "Zotero" {
                        "Zotero · storage"
                    } else {
                        "EndNote · .enlp / .Data / PDF"
                    };
                    // A registered EndNote package appears as a file in NSOpenPanel.
                    let picked =
                        if cfg!(target_os = "macos") && field == "EndNote" && mode == "package" {
                            dialog()
                                .set_title("EndNote · .enlp")
                                .add_filter("EndNote", &["enlp"])
                                .pick_file()
                        } else {
                            dialog().set_title(title).pick_folder()
                        };
                    let Some(dir) = picked else {
                        return Ok(V::Null);
                    };
                    mode = json!(source(dir, field)?)
                }
                self.library()?.configure(field, mode)
            }
            "directory" => {
                let lib = self.library()?;
                lib.check()?;
                open::that(&lib.root).map_err(err)?;
                Ok(V::Null)
            }
            "original" => {
                let file = self
                    .library()?
                    .pdf(s(&p))
                    .ok_or("找不到原文 / PDF unavailable")?;
                open::that(file).map_err(err)?;
                Ok(V::Null)
            }
            "doi" => {
                let id = s(&p);
                let (n, suffix) = id
                    .strip_prefix("10.")
                    .and_then(|id| id.split_once('/'))
                    .ok_or("Invalid DOI")?;
                if !(4..=9).contains(&n.len())
                    || !n.bytes().all(|c| c.is_ascii_digit())
                    || suffix.is_empty()
                    || !suffix
                        .bytes()
                        .all(|c| c.is_ascii_alphanumeric() || b"-._;()/:+".contains(&c))
                {
                    return Err("Invalid DOI".into());
                }
                open::that(format!("https://doi.org/{id}")).map_err(err)?;
                Ok(V::Null)
            }
            "export" => {
                let kind = if p["records"].is_object() {
                    "records"
                } else {
                    "report"
                };
                if let Some(file) = dialog()
                    .add_filter("JSON", &["json"])
                    .set_file_name(format!("SciPlot-{kind}.json"))
                    .save_file()
                {
                    if !file
                        .extension()
                        .is_some_and(|ext| ext.eq_ignore_ascii_case("json"))
                    {
                        return Err("Expected a .json file".into());
                    }
                    write(&file, &p)?
                }
                Ok(V::Null)
            }
            "unmatched" => {
                let lib = self.library()?;
                lib.check()?;
                if p["id"] != lib.id {
                    return Err("Library changed".into());
                }
                let ms = SystemTime::now()
                    .duration_since(UNIX_EPOCH)
                    .map_err(err)?
                    .as_millis();
                write(
                    &lib.root.join(format!("records/unmatched-{ms}.json")),
                    &p["data"],
                )?;
                Ok(V::Null)
            }
            "abstract" => {
                let (root, file) = {
                    let lib = self.library()?;
                    let Some(file) = lib.pdf(s(&p)) else {
                        return Ok(json!(""));
                    };
                    (lib.root.clone(), file)
                };
                engine::run(
                    w,
                    &self.resources,
                    &root,
                    "",
                    json!({"op":"abstract","file":file}),
                    &self.cancel,
                )
            }
            "import" | "sync" | "edit" | "migrate" | "relink" | "resume" | "translate" => {
                let _guard = self.reserve()?;
                if key == "import" {
                    let selections = self.selections.lock().map_err(err)?;
                    for file in p["files"].as_array().ok_or("Select PDFs")? {
                        let path = PathBuf::from(s(file));
                        if !is_pdf(&path) || !selections.contains(&path) {
                            return Err("请重新选择 PDF / Select PDFs again".into());
                        }
                    }
                }
                if key == "migrate" {
                    let Some(dir) = dialog()
                        .set_title("旧图库目录 · papers.csv / catalog.json")
                        .pick_folder()
                    else {
                        return Ok(V::Null);
                    };
                    p = json!({"folder":dir})
                }
                if key == "relink" {
                    let Some(file) = pdf().pick_file() else {
                        return Ok(V::Null);
                    };
                    p = json!({"files":[file],"expected":p})
                }
                let (root, id, job) = {
                    let lib = self.library()?;
                    (
                        lib.root.clone(),
                        lib.id.clone(),
                        engine::prepare(&lib, key, p)?,
                    )
                };
                engine::run(w, &self.resources, &root, &id, job, &self.cancel)
            }
            _ if key.starts_with("update_") => updates::dispatch(&self.home, portable, key, p),
            _ => Err("Unknown desktop command".into()),
        }
    }
}
#[tauri::command]
pub async fn desktop(window: Window, key: String, params: V) -> Result<V> {
    if window.label() != "main" || !crate::local(&window.url().map_err(err)?) {
        return Err("Invalid origin".into());
    }
    tauri::async_runtime::spawn_blocking(move || {
        window.state::<Service>().execute(&window, &key, params)
    })
    .await
    .map_err(err)?
}
