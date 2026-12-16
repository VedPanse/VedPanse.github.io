use std::{env, fs, path::Path};
fn main() {
    let root = Path::new(env!("CARGO_MANIFEST_DIR")).parent().unwrap();
    let mut out = String::new();
    for (constant, folder, ext) in [
        ("ARTICLES", "data", "md"),
        ("ART", "rust-site/article-art", "svg"),
        ("ILLUSTRATIONS", "rust-site/illustrations", "svg"),
    ] {
        out += &format!("pub static {constant}: &[(&str,&str)] = &[\n");
        let folders = if constant == "ARTICLES" {
            vec![
                "data/blogs".to_string(),
                "data/research".to_string(),
                "data/work-blogs".to_string(),
            ]
        } else {
            vec![folder.to_string()]
        };
        for dir in folders {
            let mut entries = fs::read_dir(root.join(&dir))
                .unwrap()
                .map(|e| e.unwrap().path())
                .collect::<Vec<_>>();
            entries.sort();
            for path in entries {
                if path.extension().and_then(|s| s.to_str()) != Some(ext) {
                    continue;
                }
                let key = if constant == "ARTICLES" {
                    format!("{}/{}", dir, path.file_stem().unwrap().to_str().unwrap())
                } else {
                    path.file_stem().unwrap().to_str().unwrap().into()
                };
                println!("cargo:rerun-if-changed={}", path.display());
                out += &format!("({key:?},include_str!({:?})),\n", path.to_str().unwrap());
            }
            println!("cargo:rerun-if-changed={}", root.join(dir).display());
        }
        out += "];\n";
    }
    fs::write(
        Path::new(&env::var("OUT_DIR").unwrap()).join("content.rs"),
        out,
    )
    .unwrap();
}
