//! Embeds the TypeScript half. It is built by vite, not cargo, so a missing bundle is an error
//! that says how to make it rather than a confusing `include_str!` failure.

use std::{env, fs, path::PathBuf};

fn main() {
    let bundle = PathBuf::from(env!("CARGO_MANIFEST_DIR")).join("../dist/bramble-cli.js");
    println!("cargo:rerun-if-changed={}", bundle.display());
    if !bundle.exists() {
        panic!(
            "{} is missing: run `pnpm --filter @vault/platform-cli build` first",
            bundle.display()
        );
    }
    let out = PathBuf::from(env::var("OUT_DIR").expect("OUT_DIR")).join("bramble-cli.js");
    fs::copy(&bundle, out).expect("copy the bundle");

    // The release stage from Cargo.toml's [package.metadata.bramble] ("alpha"), empty once it
    // graduates, and the version as `--version` shows it.
    let manifest = PathBuf::from(env!("CARGO_MANIFEST_DIR")).join("Cargo.toml");
    println!("cargo:rerun-if-changed={}", manifest.display());
    let stage = stage(&fs::read_to_string(&manifest).expect("read Cargo.toml"));
    let version = env::var("CARGO_PKG_VERSION").expect("CARGO_PKG_VERSION");
    let shown = if stage.is_empty() {
        version
    } else {
        format!("{version} ({stage})")
    };
    println!("cargo:rustc-env=BRAMBLE_STAGE={stage}");
    println!("cargo:rustc-env=BRAMBLE_VERSION={shown}");
}

/// `stage = "…"` in the [package.metadata.bramble] table, or "" when there is none.
fn stage(toml: &str) -> String {
    let mut inside = false;
    for line in toml.lines().map(str::trim) {
        if line.starts_with('[') {
            inside = line == "[package.metadata.bramble]";
        } else if inside {
            if let Some(value) = line.strip_prefix("stage = ") {
                return value.trim_matches('"').to_owned();
            }
        }
    }
    String::new()
}
