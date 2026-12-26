use crate::library::{err, is_pdf, read, s, Library, Result};
use serde_json::{json, Value as V};
use std::{
    io::{BufRead, BufReader, Read, Write},
    path::Path,
    process::{Command, Stdio},
    sync::atomic::{AtomicBool, Ordering},
    thread,
    time::{Duration, Instant},
};
use tauri::Emitter;
use uuid::Uuid;

pub fn prepare(lib: &Library, key: &str, p: V) -> Result<V> {
    lib.check()?;
    let prefs = lib.settings();
    let mut job = match key {
        "import" => json!({"op":"import","files":p["files"],"options":{"copy":p["copy"]!=false}}),
        "sync" => json!({"op":"sync"}),
        "relink" if lib.known(s(&p["expected"])) => {
            json!({"op":"import","expected":p["expected"],"files":p["files"],"options":{"copy":false}})
        }
        "translate" => json!({"op":"translate"}),
        "migrate" => json!({"op":"migrate","folder":p["folder"]}),
        "edit" if lib.known(s(&p["sha"])) => json!({"op":"edit","edit":p}),
        "resume" => {
            let old = read(&lib.root.join("jobs/pending.json"), V::Null)?;
            match s(&old["op"]) {
                "sync" => json!({"op":"sync"}),
                "import" => {
                    json!({"op":"import","files":old["files"],"expected":old["expected"],"options":{"copy":old["options"]["copy"]!=false}})
                }
                "migrate" => json!({"op":"migrate","folder":old["folder"]}),
                _ => return Err("No pending task".into()),
            }
        }
        _ => return Err("Invalid task or paper".into()),
    };
    let op = s(&job["op"]).to_owned();
    if op == "sync" {
        if !prefs["sources"].as_object().is_some_and(|m| !m.is_empty()) {
            return Err("请先连接文献来源 / Select a source".into());
        }
        job["sources"] = prefs["sources"].clone()
    }
    if op == "import"
        && !job["files"]
            .as_array()
            .is_some_and(|files| !files.is_empty() && files.iter().all(|f| is_pdf(Path::new(s(f)))))
    {
        return Err("仅支持本地 PDF / Only local PDFs".into());
    }
    if op == "migrate" && !Path::new(s(&job["folder"])).is_absolute() {
        return Err("Invalid migration folder".into());
    }
    job["root"] = json!(lib.root);
    job["translate"] = json!(p["translate"] == true);
    job["options"]["online"] =
        json!(prefs["online"] == true && !matches!(op.as_str(), "edit" | "translate"));
    job["options"]["ocr"] = if prefs["autoOcr"] != false || job["edit"]["action"] == "ocr" {
        json!(lib.ocr())
    } else {
        json!("")
    };
    job["options"]["model"] =
        if job["translate"] == true || op == "translate" || job["edit"]["action"] == "translate" {
            json!(lib.model())
        } else {
            json!("")
        };
    Ok(job)
}

// The engine owns the library lock and pending.json. No executable path or arguments come from the webview.
pub fn run(
    window: &tauri::WebviewWindow,
    resources: &Path,
    root: &Path,
    id: &str,
    job: V,
    cancel: &AtomicBool,
) -> Result<V> {
    let task = Uuid::new_v4().to_string();
    let preview = job["op"] == "abstract";
    let binary = resources
        .join("engine")
        .join(format!("SciPlotEngine{}", std::env::consts::EXE_SUFFIX));
    let mut command = Command::new(binary);
    #[cfg(windows)]
    {
        use std::os::windows::process::CommandExt;
        command.creation_flags(0x08000000);
    }
    let mut child = command
        .current_dir(root)
        .env("PYTHONUTF8", "1")
        .env("PYTHONDONTWRITEBYTECODE", "1")
        .stdin(Stdio::piped())
        .stdout(Stdio::piped())
        .stderr(Stdio::piped())
        .spawn()
        .map_err(err)?;
    let stdout = child.stdout.take().unwrap();
    let stderr = child.stderr.take().unwrap();
    let win = window.clone();
    let library = id.to_owned();
    let output = thread::spawn(move || {
        let mut result = Err("任务已中断 / Process stopped".to_owned());
        for line in BufReader::new(stdout)
            .lines()
            .map_while(std::result::Result::ok)
        {
            let Ok(mut value) = serde_json::from_str::<V>(&line) else {
                continue;
            };
            if let Some(e) = value["error"].as_str() {
                result = Err(e.to_owned())
            }
            if !value["result"].is_null() {
                result = Ok(value["result"].take())
            }
            if !preview && !value["progress"].is_null() {
                value["libraryId"] = json!(library);
                value["taskId"] = json!(task);
                let _ = win.emit("progress", value);
            }
        }
        result
    });
    let errors = thread::spawn(move || {
        let mut stderr = stderr;
        let mut chunk = [0; 2048];
        let mut tail = Vec::new();
        while let Ok(n) = stderr.read(&mut chunk) {
            if n == 0 {
                break;
            }
            tail.extend_from_slice(&chunk[..n]);
            tail.drain(..tail.len().saturating_sub(1400));
        }
        String::from_utf8_lossy(&tail).into_owned()
    });
    let start = Instant::now();
    let sent = child
        .stdin
        .take()
        .unwrap()
        .write_all(job.to_string().as_bytes());
    let status = loop {
        if sent.is_err()
            || (!preview && cancel.load(Ordering::Acquire))
            || (preview && start.elapsed() > Duration::from_secs(15))
        {
            let _ = child.kill();
            break child.wait().map_err(err)?;
        }
        if let Some(status) = child.try_wait().map_err(err)? {
            break status;
        }
        thread::sleep(Duration::from_millis(40))
    };
    let result = output.join().map_err(|_| "Invalid engine output")?;
    let tail = errors.join().unwrap_or_default();
    if !status.success() && !tail.is_empty() {
        return Err(tail);
    }
    let value = result?;
    if !status.success() {
        return Err("任务已中断 / Process stopped".into());
    }
    if preview {
        Ok(value["abstract"].clone())
    } else {
        Ok(value)
    }
}
