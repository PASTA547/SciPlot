use crate::library::{err, read, s, write, Result};
use serde_json::{json, Value as V};
use std::{path::Path, time::Duration};
use ureq::tls::{RootCerts, TlsConfig, TlsProvider};

const RELEASES: &str = "https://github.com/PASTA547/SciPlot/releases";
const LIST: &str = "https://api.github.com/repos/PASTA547/SciPlot/releases?per_page=100";
fn file(portable: bool) -> String {
    let targets: V = serde_json::from_str(include_str!("../../desktop/targets.json")).unwrap();
    let key = format!(
        "{}-{}",
        if cfg!(windows) {
            "win32"
        } else if cfg!(target_os = "macos") {
            "darwin"
        } else {
            "linux"
        },
        if cfg!(target_arch = "aarch64") {
            "arm64"
        } else {
            "x64"
        }
    );
    s(&targets[key][if portable { "portable" } else { "installer" }]).to_owned()
}
fn release_url(url: &str, asset: &str) -> bool {
    let Some(rest) = url.strip_prefix(RELEASES) else {
        return false;
    };
    let tag = rest.strip_prefix("/tag/").or_else(|| {
        rest.strip_prefix("/download/")?
            .strip_suffix(&format!("/{asset}"))
    });
    let Some(tag) = tag.and_then(|t| t.strip_prefix("desktop-v").or_else(|| t.strip_prefix('v')))
    else {
        return false;
    };
    tag.split('.').count() == 3
        && tag
            .split('.')
            .all(|n| !n.is_empty() && n.len() <= 8 && n.bytes().all(|c| c.is_ascii_digit()))
}
pub fn dispatch(home: &Path, portable: bool, key: &str, p: V) -> Result<V> {
    let prefs = home.join("updates.json");
    match key {
        "update_read" => read(&prefs, json!({"enabled":false})),
        "update_write" if p.is_object() => {
            write(&prefs, &p)?;
            Ok(V::Null)
        }
        "update_open" if release_url(s(&p), &file(portable)) => {
            open::that(s(&p)).map_err(err)?;
            Ok(V::Null)
        }
        "update_get" => {
            let url = s(&p);
            let feeds = [
                "",
                "-darwin-arm64",
                "-darwin-x64",
                "-linux-arm64",
                "-linux-x64",
                "-linux-arm64-portable",
                "-linux-x64-portable",
            ];
            if url != LIST
                && !feeds.iter().any(|suffix| {
                    url == format!(
                        "https://pasta547.github.io/SciPlot/desktop-version{suffix}.json"
                    )
                })
            {
                return Err("Invalid update source".into());
            }
            let agent = ureq::Agent::config_builder()
                .timeout_global(Some(Duration::from_secs(30)))
                .max_redirects(0)
                .tls_config(
                    TlsConfig::builder()
                        .provider(TlsProvider::NativeTls)
                        .root_certs(RootCerts::PlatformVerifier)
                        .build(),
                )
                .build()
                .new_agent();
            let mut response = agent
                .get(url)
                .header("User-Agent", "SciPlot")
                .header("Accept", "application/json")
                .call()
                .map_err(err)?;
            if !response.status().is_success() {
                return Err("Update unavailable".into());
            }
            let bytes = response
                .body_mut()
                .with_config()
                .limit(4_000_000)
                .read_to_string()
                .map_err(err)?;
            Ok(V::String(bytes))
        }
        _ => Err("Invalid update request".into()),
    }
}
#[test]
fn release_allowlist() {
    assert!(release_url(
        &format!("{RELEASES}/download/desktop-v1.0.2/app.exe"),
        "app.exe"
    ));
    for t in [
        "/tag/..",
        "/tag/v1.2.3?evil",
        "/download/v1.2.3/other.exe",
        "/download/v1.2.3/../app.exe",
    ] {
        assert!(!release_url(&format!("{RELEASES}{t}"), "app.exe"))
    }
}
