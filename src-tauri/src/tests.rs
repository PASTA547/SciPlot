use crate::{
    engine,
    library::{read, source, write, Library},
    local,
};
use serde_json::{json, Value as V};
use std::{fs, path::PathBuf};
use uuid::Uuid;

struct TestDir(PathBuf);
impl TestDir {
    fn new() -> Self {
        let path = std::env::temp_dir().join(format!("sciplot-preview-test-{}", Uuid::new_v4()));
        fs::create_dir(&path).unwrap();
        Self(path)
    }
    fn folder(&self, name: &str) -> PathBuf {
        let dir = self.0.join(name);
        fs::create_dir_all(&dir).unwrap();
        dir
    }
    fn open(&self) -> Library {
        Library::load(&self.0, self.0.join("models")).unwrap()
    }
}
impl Drop for TestDir {
    fn drop(&mut self) {
        if self.0.parent() == Some(std::env::temp_dir().as_path())
            && self
                .0
                .file_name()
                .unwrap()
                .to_string_lossy()
                .starts_with("sciplot-preview-test-")
        {
            let _ = fs::remove_dir_all(&self.0);
        }
    }
}

#[test]
fn origin_and_dialog_scope() {
    for url in ["http://tauri.localhost/", "tauri://localhost/index.html"] {
        assert!(local(&url.parse().unwrap()))
    }
    for url in [
        "https://example.com/",
        "http://tauri.localhost.evil/",
        "file:///tmp/",
        "http://tauri.localhost/paper/123.pdf",
    ] {
        assert!(!local(&url.parse().unwrap()))
    }
    let dir = TestDir::new();
    let mut lib = dir.open();
    assert!(lib.select(dir.0.clone()).is_ok());
    let unrelated = dir.folder("unrelated");
    fs::write(unrelated.join("file"), b"untouched").unwrap();
    assert!(lib.select(unrelated.clone()).is_err());
    assert!(!unrelated.join("library.json").exists());
    let pdf = dir.folder("archive.enlp/test.Data/PDF");
    assert_eq!(source(dir.0.join("archive.enlp"), "EndNote").unwrap(), pdf);
    assert!(source(pdf, "Zotero").is_err());
}

#[test]
fn saves_are_ordered_atomic_and_scoped() {
    let dir = TestDir::new();
    let mut lib = dir.open();
    lib.select(dir.folder("A")).unwrap();
    let record = |seq| json!({"id":lib.id,"seq":seq,"records":{"note":seq}});
    let (first, second, third) = (record(1), record(2), record(3));
    lib.persist(&first).unwrap();
    lib.persist(&second).unwrap();
    assert!(lib.persist(&first).is_err());
    let previous = lib.root.join("records/previous.json");
    let current = lib.root.join("records/personal.json");
    assert_eq!(read(&previous, V::Null).unwrap()["note"], 1);
    fs::remove_file(&previous).unwrap();
    fs::create_dir(&previous).unwrap();
    assert!(lib.persist(&third).is_err());
    assert_eq!(read(&current, V::Null).unwrap()["note"], 2);
    fs::remove_dir(&previous).unwrap();
    lib.persist(&third).unwrap();
    lib.select(dir.folder("B")).unwrap();
    assert!(lib.persist(&third).is_err());
    assert_eq!(lib.snapshot().unwrap()["records"], json!({}));
    lib.select(dir.folder("A")).unwrap();
    assert_eq!(lib.snapshot().unwrap()["records"]["note"], 3);
    write(
        &lib.root.join("library.json"),
        &json!({"format":"SciPlotDesktop/1","id":"different"}),
    )
    .unwrap();
    assert!(lib.snapshot().is_err());
}

#[test]
fn source_isolation_and_task_options() {
    let dir = TestDir::new();
    let mut lib = dir.open();
    let a = dir.folder("A");
    lib.select(a.clone()).unwrap();
    lib.configure("Zotero", json!("api")).unwrap();
    lib.configure("online", json!(true)).unwrap();
    lib.configure("autoOcr", json!(false)).unwrap();
    assert_eq!(
        engine::prepare(&lib, "sync", V::Null).unwrap()["options"]["online"],
        true
    );
    let translation = engine::prepare(&lib, "translate", V::Null).unwrap();
    assert_eq!(translation["options"]["online"], false);
    assert_eq!(translation["options"]["model"], json!(lib.model()));
    lib.select(dir.folder("B")).unwrap();
    assert_eq!(lib.settings()["online"], false);
    assert_eq!(lib.settings()["autoOcr"], false);
    assert!(engine::prepare(&lib, "sync", V::Null).is_err());
    assert!(engine::prepare(&lib, "import", json!({"files":["relative.pdf"]})).is_err());
    assert!(engine::prepare(&lib, "import", json!({"files":[a.join("other.txt")]})).is_err());
    let pending = lib.root.join("jobs/pending.json");
    write(&pending, &json!({"op":"edit","edit":{"action":"remove"}})).unwrap();
    assert!(engine::prepare(&lib, "resume", V::Null).is_err());
    write(&pending,&json!({"op":"import","files":[a.join("test.pdf")],"options":{"online":true,"copy":false,"model":"untrusted"}})).unwrap();
    assert_eq!(
        engine::prepare(&lib, "resume", V::Null).unwrap()["options"],
        json!({"copy":false,"online":false,"ocr":"","model":""})
    );
    lib.select(a.clone()).unwrap();
    let moved = dir.0.join("offline");
    fs::rename(&a, &moved).unwrap();
    let mut unplugged = dir.open();
    assert_eq!(unplugged.snapshot().unwrap()["missing"], true);
    fs::rename(&moved, &a).unwrap();
    unplugged.select(a).unwrap();
    assert_eq!(unplugged.settings()["sources"]["Zotero"], "api");
    assert_eq!(dir.open().settings()["online"], true);
}

#[test]
fn cached_figures_survive_missing_originals_and_duplicate_offsets() {
    let dir = TestDir::new();
    let mut lib = dir.open();
    lib.select(dir.folder("test")).unwrap();
    let (a, b, c) = ("a".repeat(64), "b".repeat(64), "c".repeat(64));
    let backup = dir.0.join("second.pdf");
    fs::write(&backup, b"%PDF-1.6").unwrap();
    for (sha, pid, src) in [
        (
            &a,
            "P01",
            json!({"kind":"File","sid":"1","path":dir.0.join("missing.pdf")}),
        ),
        (
            &b,
            "P02",
            json!({"kind":"Zotero","sid":"zotero:1:KEY","path":backup}),
        ),
        (&c, "P03", json!({"kind":"File","sid":"3","path":backup})),
    ] {
        let paper = lib.root.join("papers").join(sha);
        write(&paper.join("paper.json"),&json!({"pid":pid,"sha256":sha,"sources":[src],"figures":[{
          "thumb":"thumbs/sample.webp","image":if pid=="P03"{"figures/../../secret.png"}else{"figures/sample.png"}
        }]})).unwrap();
        fs::create_dir(paper.join("figures")).unwrap();
        fs::write(paper.join("figures/sample.png"), b"figure").unwrap();
    }
    write(
        &lib.root.join("duplicates.json"),
        &json!({(b):{"primary":a,"offset":1}}),
    )
    .unwrap();
    write(
        &lib.root.join("zotero.json"),
        &json!({"nodes":{"1:H":{},"1:A":{}},"members":{"KEY":["1:H","1:H","1:A","missing"]}}),
    )
    .unwrap();
    let snap = lib.snapshot().unwrap();
    let p = &snap["papers"][0];
    assert_eq!(snap["papers"].as_array().unwrap().len(), 1);
    assert_eq!(snap["last"]["results"][0]["state"], "failed");
    assert_eq!(p["collections"], json!(["1:H", "1:A"]));
    assert_eq!(p["offset"], 1);
    assert_eq!(p["duplicates"], json!(["P02"]));
    assert_eq!(lib.pdf(&a), Some(backup.clone()));
    fs::remove_file(backup).unwrap();
    assert_eq!(lib.snapshot().unwrap()["papers"][0]["available"], false);
    assert!(lib.asset(&format!("/art/{a}/figures/sample.png")).is_some());
    assert!(lib.asset(&format!("/art/{a}/figures/other.png")).is_none());
}
