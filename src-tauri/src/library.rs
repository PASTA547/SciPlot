use serde_json::{json, Value as V};
use std::{
    collections::{HashMap, HashSet},
    fs,
    io::Write,
    path::{Component, Path, PathBuf},
};
use uuid::Uuid;

pub type Result<T> = std::result::Result<T, String>;
pub fn err(e: impl std::fmt::Display) -> String {
    e.to_string()
}
pub fn s(v: &V) -> &str {
    v.as_str().unwrap_or_default()
}
pub fn read(file: &Path, fallback: V) -> Result<V> {
    match fs::read_to_string(file) {
        Ok(raw) => serde_json::from_str(raw.trim_start_matches('\u{feff}')).map_err(|e| {
            format!(
                "{}: {e}",
                file.file_name().unwrap_or_default().to_string_lossy()
            )
        }),
        Err(e) if e.kind() == std::io::ErrorKind::NotFound => Ok(fallback),
        Err(e) => Err(err(e)),
    }
}
pub fn write(file: &Path, v: &V) -> Result<()> {
    let parent = file.parent().ok_or("Invalid path")?;
    fs::create_dir_all(parent).map_err(err)?;
    let tmp = parent.join(format!(".{}.tmp", Uuid::new_v4()));
    let mut out = fs::File::create_new(&tmp).map_err(err)?;
    let result = (|| {
        out.write_all(&serde_json::to_vec_pretty(v).map_err(err)?)
            .map_err(err)?;
        out.sync_all().map_err(err)?;
        drop(out);
        fs::rename(&tmp, file).map_err(err)
    })();
    if result.is_err() {
        let _ = fs::remove_file(&tmp);
    }
    result
}
fn valid_id(id: &str) -> bool {
    !id.is_empty()
        && id.len() <= 128
        && id
            .bytes()
            .all(|c| c.is_ascii_alphanumeric() || b"_-".contains(&c))
        && !matches!(
            id,
            "__proto__" | "constructor" | "prototype" | "toString" | "valueOf" | "hasOwnProperty"
        )
}
fn identity(dir: &Path) -> Result<String> {
    if dir.as_os_str().is_empty() {
        return Ok(String::new());
    }
    if !dir.is_absolute() {
        return Err("Invalid library path".into());
    }
    let file = dir.join("library.json");
    if !dir.exists() || !file.try_exists().map_err(err)? {
        return Ok(String::new());
    }
    let v = read(&file, V::Null)?;
    let id = s(&v["id"]);
    if v["format"] != "SciPlotDesktop/1" || !valid_id(id) {
        return Err("无效的图库 / Invalid library.json".into());
    }
    Ok(id.into())
}
fn safe_dir(path: &Path) -> Result<()> {
    let meta = path.symlink_metadata().map_err(err)?;
    if !meta.is_dir() || meta.is_symlink() {
        return Err("Invalid library path".into());
    }
    #[cfg(windows)]
    {
        use std::os::windows::fs::MetadataExt;
        if meta.file_attributes() & 0x400 != 0 {
            return Err("请选择不含链接的图库 / No junctions in library".into());
        }
    }
    Ok(())
}
fn check_library(root: &Path) -> Result<()> {
    safe_dir(root)?;
    for name in ["papers", "originals", "jobs", "records"] {
        let dir = root.join(name);
        if dir.exists() {
            safe_dir(&dir)?
        }
    }
    Ok(())
}
fn create(root: &Path) -> Result<String> {
    check_library(root)?;
    let mut id = identity(root)?;
    if id.is_empty() {
        if fs::read_dir(root).map_err(err)?.next().is_some() {
            return Err(
                "请选择空目录或桌面图库副本 / Choose an empty directory or a desktop library copy"
                    .into(),
            );
        }
        id = Uuid::new_v4().to_string();
        write(
            &root.join("library.json"),
            &json!({"format":"SciPlotDesktop/1","id":id}),
        )?;
    }
    for name in ["papers", "originals", "jobs", "records"] {
        fs::create_dir_all(root.join(name)).map_err(err)?
    }
    Ok(id)
}
pub fn source(mut dir: PathBuf, kind: &str) -> Result<PathBuf> {
    let endnote = kind == "EndNote";
    let children = |d: &Path| -> Result<Vec<PathBuf>> {
        Ok(fs::read_dir(d)
            .map_err(err)?
            .flatten()
            .map(|x| x.path())
            .filter(|p| p.is_dir())
            .collect())
    };
    if endnote && dir.to_string_lossy().to_lowercase().ends_with(".enlp") {
        let list: Vec<_> = children(&dir)?
            .into_iter()
            .filter(|p| p.to_string_lossy().to_lowercase().ends_with(".data"))
            .collect();
        if list.len() == 1 {
            dir = list[0].clone()
        }
    }
    let name = if endnote { "PDF" } else { "storage" };
    let matches = |p: &PathBuf| p.file_name().is_some_and(|n| n.eq_ignore_ascii_case(name));
    if matches(&dir) {
        return Ok(dir);
    }
    children(&dir)?
        .into_iter()
        .find(matches)
        .ok_or(format!("请选择 / Choose {kind} …/{name}"))
}
fn binding(v: &V) -> Result<V> {
    let mut sources = json!({});
    if !v["sources"].is_null() {
        for (key, value) in v["sources"].as_object().ok_or("Invalid sources")? {
            if !matches!(key.as_str(), "Zotero" | "EndNote")
                || !(key == "Zotero" && value == "api" || Path::new(s(value)).is_absolute())
            {
                return Err("Invalid source path".into());
            }
            sources[key] = value.clone();
        }
    }
    Ok(json!({"sources":sources,"online":v["online"]==true}))
}
pub fn valid_sha(name: &str) -> bool {
    name.len() == 64
        && name
            .bytes()
            .all(|c| c.is_ascii_hexdigit() && !c.is_ascii_uppercase())
}
pub fn is_pdf(p: &Path) -> bool {
    p.is_absolute() && p.extension().is_some_and(|e| e.eq_ignore_ascii_case("pdf"))
}
fn valid_image(value: &V) -> bool {
    let Some((kind, file)) = s(value).split_once('/') else {
        return false;
    };
    matches!(kind, "figures" | "thumbs")
        && file
            .bytes()
            .all(|b| b.is_ascii_alphanumeric() || b"._-".contains(&b))
        && matches!(
            file.rsplit('.')
                .next()
                .unwrap_or("")
                .to_lowercase()
                .as_str(),
            "jpg" | "png" | "webp"
        )
}
fn manifest(dir: &Path, sha: &str) -> Result<V> {
    safe_dir(dir)?;
    let mut p = read(&dir.join("paper.json"), V::Null)?;
    let num = s(&p["pid"])
        .strip_prefix('P')
        .and_then(|x| x.parse::<u64>().ok());
    if p["sha256"] != sha
        || num.is_none()
        || !p["sources"].is_array()
        || !p["figures"].as_array().is_some_and(|figs| {
            figs.iter()
                .all(|f| valid_image(&f["image"]) && valid_image(&f["thumb"]))
        })
    {
        return Err("Invalid manifest".into());
    }
    if let Some(rows) = p["pages"].as_array() {
        p["pages"] = json!(rows.len())
    }
    Ok(p)
}
fn organize(mut map: HashMap<String, V>, aliases: V, taxonomy: &V) -> Vec<V> {
    for (sha, link) in aliases.as_object().into_iter().flatten() {
        let primary = s(&link["primary"]);
        let Some(offset) = link["offset"].as_i64() else {
            continue;
        };
        if primary == sha || !aliases[primary].is_null() || !map.contains_key(primary) {
            continue;
        }
        let Some(other) = map.remove(sha) else {
            continue;
        };
        let p = map.get_mut(primary).unwrap();
        if !p["duplicates"].is_array() {
            p["duplicates"] = json!([])
        }
        p["duplicates"]
            .as_array_mut()
            .unwrap()
            .push(other["pid"].clone());
        let sources = p["sources"].as_array_mut().unwrap();
        for src in other["sources"].as_array().unwrap() {
            if !src.is_object() || sources.iter().any(|x| x["sid"] == src["sid"]) {
                continue;
            }
            let mut src = src.clone();
            if s(&src["sha256"]).is_empty() {
                src["sha256"] = json!(sha)
            }
            src["offset"] = json!(offset.saturating_add(src["offset"].as_i64().unwrap_or(0)));
            src["from"] = other["pid"].clone();
            sources.push(src);
        }
    }
    let mut list: Vec<_> = map.into_values().collect();
    for p in &mut list {
        let mut ids = Vec::new();
        let mut zotero = false;
        for src in p["sources"]
            .as_array()
            .unwrap()
            .iter()
            .filter(|x| x["kind"] == "Zotero")
        {
            zotero = true;
            let sid = s(&src["sid"]);
            let key = if sid.starts_with("zotero:") {
                sid.rsplit(':').next()
            } else {
                s(&src["path"]).rsplit(['/', '\\']).nth(1)
            };
            for id in taxonomy["members"][key.unwrap_or_default().to_uppercase()]
                .as_array()
                .into_iter()
                .flatten()
            {
                if !taxonomy["nodes"][s(id)].is_null() && !ids.contains(id) {
                    ids.push(id.clone())
                }
            }
        }
        p["collections"] = V::Array(ids);
        p["zotero"] = json!(zotero);
    }
    list.sort_by_key(|p| s(&p["pid"])[1..].parse::<u64>().unwrap_or(0));
    list
}
fn resolve(p: &V, root: &Path) -> Option<(PathBuf, i64)> {
    let sources = p["sources"].as_array()?;
    for local in [true, false] {
        for src in sources
            .iter()
            .filter(|src| (src["kind"] == "SciPlot") == local)
        {
            let path = Path::new(s(&src["path"]));
            let file = if local {
                if !path.starts_with("originals")
                    || !path.components().all(|c| matches!(c, Component::Normal(_)))
                {
                    continue;
                }
                root.join(path)
            } else {
                path.to_owned()
            };
            if is_pdf(&file) && file.is_file() && fs::File::open(&file).is_ok() {
                return Some((file, src["offset"].as_i64().unwrap_or(0)));
            }
        }
    }
    None
}

#[derive(Default)]
pub struct Library {
    pub prefs: V,
    config: PathBuf,
    pub root: PathBuf,
    pub id: String,
    pub models: PathBuf,
    assets: HashMap<String, PathBuf>,
    known: HashSet<String>,
    sequence: u64,
}
impl Library {
    pub fn load(home: &Path, models: PathBuf) -> Result<Self> {
        let config = home.join("desktop.json");
        let mut prefs = read(&config, json!({}))?;
        if !prefs.is_object() {
            return Err("Invalid desktop.json".into());
        }
        if prefs["libraries"].is_null() {
            prefs["libraries"] = json!({})
        }
        for (id, v) in prefs["libraries"].as_object().ok_or("Invalid libraries")? {
            if !valid_id(id) {
                return Err("Invalid library ID".into());
            }
            binding(v)?;
        }
        let root = PathBuf::from(s(&prefs["root"]));
        let id = identity(&root)?;
        if !prefs["sources"].is_null() || !prefs["online"].is_null() {
            let mut legacy = binding(&prefs)?;
            prefs.as_object_mut().unwrap().remove("sources");
            prefs.as_object_mut().unwrap().remove("online");
            if id.is_empty() {
                legacy["root"] = json!(root);
                prefs["pendingMigration"] = legacy
            } else {
                prefs["libraries"][&id] = legacy
            }
        }
        Ok(Self {
            config,
            prefs,
            root,
            id,
            models,
            ..Default::default()
        })
    }
    pub fn settings(&self) -> V {
        let mut v = self.prefs.clone();
        let obj = v.as_object_mut().unwrap();
        obj.remove("pendingMigration");
        obj.remove("libraries");
        let bound = &self.prefs["libraries"][&self.id];
        v["online"] = json!(bound["online"] == true);
        v["sources"] = if bound["sources"].is_object() {
            bound["sources"].clone()
        } else {
            json!({})
        };
        v
    }
    fn save(&mut self, next: V) -> Result<()> {
        write(&self.config, &next)?;
        self.prefs = next;
        Ok(())
    }
    pub fn global(&mut self, name: &str, value: V) -> Result<()> {
        if self.prefs[name] == value {
            return Ok(());
        }
        let mut next = self.prefs.clone();
        next[name] = value;
        self.save(next)
    }
    pub fn select(&mut self, dir: PathBuf) -> Result<V> {
        let id = create(&dir)?;
        let mut next = self.prefs.clone();
        next["root"] = json!(dir);
        if next["pendingMigration"]["root"] == next["root"] {
            next["libraries"][&id] = binding(&next["pendingMigration"])?;
            next.as_object_mut().unwrap().remove("pendingMigration");
        }
        if next["libraries"][&id].is_null() {
            next["libraries"][&id] = binding(&V::Null)?
        }
        self.save(next)?;
        self.id = id;
        self.root = dir;
        self.sequence = 0;
        self.assets.clear();
        self.known.clear();
        Ok(self.settings())
    }
    pub fn check(&self) -> Result<()> {
        if self.id.is_empty() || identity(&self.root)? != self.id {
            return Err("请重新选择图库 / Choose the library again".into());
        }
        check_library(&self.root)
    }
    pub fn configure(&mut self, key: &str, v: V) -> Result<V> {
        if key == "autoOcr" {
            self.global(key, json!(v == true))?
        } else {
            self.check()?;
            let mut next = self.prefs.clone();
            let mut b = binding(&next["libraries"][&self.id])?;
            match key {
                "online" => b["online"] = json!(v == true),
                "Zotero" | "EndNote" => {
                    if v == "off" {
                        b["sources"].as_object_mut().unwrap().remove(key);
                    } else {
                        b["sources"][key] = v
                    }
                }
                _ => return Err("Unknown setting".into()),
            }
            next["libraries"][&self.id] = binding(&b)?;
            self.save(next)?;
        }
        Ok(self.settings())
    }
    pub fn snapshot(&mut self) -> Result<V> {
        self.assets.clear();
        self.known.clear();
        if self.id.is_empty() || identity(&self.root)?.is_empty() {
            return Ok(
                json!({"settings":self.settings(),"missing":!self.root.as_os_str().is_empty(),"ready":false,"papers":[],"records":{}}),
            );
        }
        self.check()?;
        let dir = self.root.join("papers");
        let mut papers = HashMap::new();
        let mut last = read(
            &self.root.join("jobs/last.json"),
            json!({"results":[],"skipped":0}),
        )?;
        if !last["results"].is_array() {
            return Err("Invalid job report".into());
        }
        if dir.exists() {
            for entry in fs::read_dir(&dir).map_err(err)? {
                let entry = entry.map_err(err)?;
                let name = entry.file_name().to_string_lossy().into_owned();
                if !valid_sha(&name) {
                    continue;
                }
                match manifest(&entry.path(), &name) {
                    Ok(p) => {
                        papers.insert(name, p);
                    }
                    Err(detail) => last["results"]
                        .as_array_mut()
                        .unwrap()
                        .push(json!({"name":name,"state":"failed","detail":detail})),
                }
            }
        }
        let taxonomy = read(
            &self.root.join("zotero.json"),
            json!({"nodes":{},"members":{}}),
        )?;
        let aliases = read(&self.root.join("duplicates.json"), json!({}))?;
        let mut list = organize(papers, aliases, &taxonomy);
        for p in &mut list {
            let sha = s(&p["sha256"]).to_owned();
            self.known.insert(sha.clone());
            let pdf = resolve(p, &self.root);
            p["available"] = json!(pdf.is_some());
            p["offset"] = json!(pdf.as_ref().map_or(0, |(_, offset)| *offset));
            if let Some((file, _)) = pdf {
                self.assets.insert(format!("/paper/{sha}.pdf"), file);
            }
            for f in p["figures"].as_array().unwrap() {
                for name in [s(&f["image"]), s(&f["thumb"])] {
                    self.assets
                        .insert(format!("/art/{sha}/{name}"), dir.join(&sha).join(name));
                }
            }
        }
        let tools = json!({"ocr":self.ocr().is_dir(),"model":self.model().is_dir()});
        Ok(
            json!({"ready":true,"settings":self.settings(),"libraryId":self.id,"papers":list,
            "folders":taxonomy["nodes"],"tools":tools,"records":read(&self.root.join("records/personal.json"),json!({}))?,
            "last":last,"pending":self.root.join("jobs/pending.json").is_file()}),
        )
    }
    pub fn ocr(&self) -> PathBuf {
        self.models.join("tessdata")
    }
    pub fn model(&self) -> PathBuf {
        self.models.join("translate-en_zh-1_9")
    }
    pub fn known(&self, sha: &str) -> bool {
        self.known.contains(sha)
    }
    pub fn asset(&self, key: &str) -> Option<PathBuf> {
        let path = self.assets.get(key)?;
        if key.starts_with("/art/")
            && !path
                .canonicalize()
                .ok()?
                .starts_with(self.root.join("papers").canonicalize().ok()?)
        {
            return None;
        }
        Some(path.clone())
    }
    pub fn pdf(&self, sha: &str) -> Option<PathBuf> {
        self.asset(&format!("/paper/{sha}.pdf"))
            .filter(|p| p.is_file())
    }
    pub fn persist(&mut self, p: &V) -> Result<V> {
        self.check()?;
        let seq = p["seq"].as_u64().ok_or("Missing save sequence")?;
        if p["id"] != self.id || seq <= self.sequence || !p["records"].is_object() {
            return Err("拒绝过期的保存 / Stale save".into());
        }
        let dir = self.root.join("records");
        let dst = dir.join("personal.json");
        if dst.exists() {
            write(&dir.join("previous.json"), &read(&dst, V::Null)?)?
        }
        write(&dst, &p["records"])?;
        self.sequence = seq;
        Ok(json!(seq))
    }
}
