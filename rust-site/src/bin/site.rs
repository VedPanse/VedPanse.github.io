use serde_json::Value;
use std::{
    fs,
    path::{Path, PathBuf},
};
use ved_site::{
    content::{escape, front_matter},
    render::*,
};
fn read(path: &str) -> Value {
    serde_json::from_str(&fs::read_to_string(path).expect(path)).expect(path)
}
fn write(path: &str, contents: &str) {
    if let Some(p) = Path::new(path).parent() {
        fs::create_dir_all(p).unwrap()
    }
    fs::write(path, contents).unwrap()
}
fn main() {
    std::env::set_current_dir(Path::new(env!("CARGO_MANIFEST_DIR")).parent().unwrap()).unwrap();
    match std::env::args().nth(1).as_deref() {
        Some("build") | None => build(),
        Some("check") => check(),
        Some("encrypt") => encrypt(),
        _ => panic!("Use site build | check | encrypt"),
    }
}
fn build() {
    refresh_content_indexes();
    if !Path::new("wasm/ved_site.js").exists() {
        panic!("Build the Wasm bindings first with ./scripts/build-wasm.sh")
    }
    let mut bindings = fs::read_to_string("wasm/ved_site.js").unwrap();
    // Generated module startup; no application behavior is implemented here.
    if let Some(index) = bindings.find("\n// Rust packager: generated startup") {
        bindings.truncate(index);
    }
    use sha2::{Digest, Sha256};
    let wasm_hash = format!(
        "{:x}",
        Sha256::digest(fs::read("wasm/ved_site_bg.wasm").unwrap())
    );
    bindings.push_str(&format!("\n// Rust packager: generated startup\nawait __wbg_init({{module_or_path: new URL('ved_site_bg.wasm?v={}', import.meta.url)}});\n", &wasm_hash[..12]));
    write("wasm/ved_site.js", &bindings);
    let version = version();
    let site = read("data/site.json");
    let archive = read("data/archive-stories.json");
    let blogs = read("data/blogs/feed.json");
    let description = s(&site, "description");
    let resume_url = site["resume"].as_str().expect("missing résumé URL");
    write(
        "cv/index.html",
        &include_str!("../../templates/cv.html").replace("@@RESUME_URL@@", &escape(resume_url)),
    );
    let publish = |path: &str, title: &str, body: &str, home: bool, class: &str, desc: &str| {
        write(
            path,
            &page(title, desc, body, home, class, &version, resume_url),
        )
    };
    publish(
        "index.html",
        "Ved Panse",
        &home(&site, &blogs),
        true,
        "home-page",
        description,
    );
    for (group, research) in [
        ("projects", false),
        ("experience", false),
        ("research", true),
    ] {
        for p in array(&site, group)
            .iter()
            .chain(array(&archive, group).iter())
        {
            let path = record_url(p, research);
            let html = page(
                s(p, "name"),
                s(p, "summary"),
                &detail(p, research),
                false,
                "detail-page",
                &version,
                resume_url,
            );
            write(&path[1..], &html);
            if group == "experience"
                && array(&site, "experience")
                    .iter()
                    .any(|v| v["slug"] == p["slug"])
            {
                write(
                    &format!("projects/{}.html", s(p, "slug")),
                    &html.replace(
                        "</head>",
                        &format!(
                            r#"<link rel="canonical" href="https://vedpanse.com{path}"></head>"#
                        ),
                    ),
                );
            }
        }
    }
    let projects = read("data/projects.json");
    let archived=array(&projects,"projects").iter().filter(|p|!array(&site,"projects").iter().chain(array(&site,"experience")).any(|v|v["name"]==p["name"])).map(|p|{
 let record=array(&archive,"projects").iter().find(|v|v["name"]==p["name"]).unwrap();let href=record_url(record,false);let mut desc=s(p,"description").strip_prefix("is ").unwrap_or(s(p,"description")).to_string();if let Some(ch)=desc.chars().next(){desc=ch.to_uppercase().collect::<String>()+&desc[ch.len_utf8()..]}
 format!(r#"<article><h3><a href="{href}">{}</a></h3><p>{}</p><p class="meta">{}</p>{}</article>"#,escape(s(p,"name")),escape(&desc),array(p,"stack").iter().take(4).filter_map(Value::as_str).collect::<Vec<_>>().join(" / "),link(&href,&format!("Read about {}",escape(s(p,"name"))),"text-link"))}).collect::<String>();
    let body = format!(
        r#"<section class="page-title container"><h1>Projects.</h1><p>Software I’m building and projects I’ve completed.</p></section><section class="container work-list">{}</section><section class="archive-section container"><h2>More projects.</h2><div class="project-archive">{archived}</div></section>"#,
        array(&site, "projects")
            .iter()
            .map(record_row)
            .collect::<String>()
    );
    publish("projects.html", "Projects", &body, false, "", description);
    let earlier=array(&archive,"experience").iter().map(|p|{let brief=match s(p,"slug"){"spuddie"=>"Built a long-term memory system for an AI companion.","findability-sciences"=>"Built outlier detection and data validation for ML training pipelines.",_=>"Led frontend work on real-time market analytics dashboards."};format!(r#"<article class="work-list-row"><h3><a href="{}">{}</a></h3><p>{brief}</p>{}</article>"#,record_url(p,false),escape(s(p,"name")),link(&record_url(p,false),&format!("Read about {}",escape(s(p,"name"))),"text-link"))}).collect::<String>();
    publish(
        "work.html",
        "Experience",
        &format!(
            r#"<section class="page-title container"><h1>Experience.</h1><p>Engineering roles and internships.</p></section><section class="container work-list">{}</section><section class="container archive-section"><h2>Earlier experience.</h2>{earlier}</section>"#,
            array(&site, "experience")
                .iter()
                .map(record_row)
                .collect::<String>()
        ),
        false,
        "",
        description,
    );
    let notes = read("data/research/feed.json");
    publish(
        "research-notes.html",
        "Research",
        &format!(
            r#"<section class="page-title container"><h1>Research.</h1><p>Agent monitoring and embodied-agent navigation.</p></section><section class="container standalone-research">{}</section><section class="container archive-section"><h2>Research notes.</h2><p class="archive-intro">Working notes on agents, navigation, and tool use.</p>{}</section>"#,
            research_rows(&site),
            notes
                .as_array()
                .unwrap()
                .iter()
                .map(|p| article_row(p, "research"))
                .collect::<String>()
        ),
        false,
        "",
        description,
    );
    let blogs = read("data/blogs/feed.json");
    publish(
        "writing.html",
        "Writing",
        &format!(
            r#"<section class="page-title container"><h1>Writing.</h1><p>Build logs and personal notes.</p></section><section class="container writing-index">{}</section>"#,
            blogs
                .as_array()
                .unwrap()
                .iter()
                .rev()
                .map(|p| article_row(p, "blog"))
                .collect::<String>()
        ),
        false,
        "",
        description,
    );
    for (path, title, body) in [
        (
            "about.html",
            "About",
            include_str!("../../templates/about.html"),
        ),
        (
            "404.html",
            "Page not found",
            include_str!("../../templates/404.html"),
        ),
        (
            "blog.html",
            "Writing",
            include_str!("../../templates/blog.html"),
        ),
        (
            "research.html",
            "Research note",
            include_str!("../../templates/research.html"),
        ),
        (
            "work-blog.html",
            "Work",
            include_str!("../../templates/work-blog.html"),
        ),
        (
            "secure-blog.html",
            "Encrypted post",
            include_str!("../../templates/secure-blog.html"),
        ),
    ] {
        let mut html = page(
            title,
            description,
            &body.replace("@@INTERESTS@@", &escape(s(&site, "interests"))),
            false,
            if path.contains("blog") || path == "research.html" {
                "atlas-reader"
            } else {
                ""
            },
            &version,
            resume_url,
        );
        if path == "secure-blog.html" {
            html = html.replace(
                "</head>",
                "<meta name=\"robots\" content=\"noindex, nofollow\"></head>",
            )
        }
        write(path, &html)
    }
    println!("Built Rust static pages with Wasm application version {version}.");
    check();
}
fn version() -> String {
    use sha2::{Digest, Sha256};
    let mut hash = Sha256::new();
    for path in [
        "wasm/ved_site.js",
        "wasm/ved_site_bg.wasm",
        "styles/atlas.css",
    ] {
        hash.update(fs::read(path).unwrap())
    }
    format!("{:x}", hash.finalize())[..12].into()
}
fn check() {
    let baseline: Value = serde_json::from_str(include_str!("../../design-baseline.json")).unwrap();
    let script = regex::Regex::new(r#"<script[^>]*src="([^"]+)""#).unwrap();
    let refs = regex::Regex::new(r#"(?:href|src)="([^"]+)""#).unwrap();
    let ids = regex::Regex::new(r#"\bid="([^"]+)""#).unwrap();
    for file in baseline["pages"]
        .as_array()
        .unwrap()
        .iter()
        .filter_map(Value::as_str)
    {
        let html = fs::read_to_string(file).unwrap();
        assert!(!html.contains("@@"), "{file}: unresolved template value");
        let mut seen = std::collections::HashSet::new();
        for id in ids.captures_iter(&html) {
            assert!(
                seen.insert(id[1].to_string()),
                "{file}: duplicate ID {}",
                &id[1]
            );
        }
        assert!(
            !html.contains("<script type=\"module\" src=\"/scripts/"),
            "{file}: legacy JS runtime"
        );
        for c in script.captures_iter(&html) {
            assert!(c[1].starts_with("/wasm/"), "{file}: handwritten JS");
        }
        for c in refs.captures_iter(&html) {
            let href = &c[1];
            if href.starts_with("http") || href.starts_with("mailto:") || href.starts_with("data:")
            {
                continue;
            }
            let path = href.split(['?', '#']).next().unwrap();
            let target = if path.is_empty() {
                PathBuf::from(file)
            } else if path.starts_with('/') {
                PathBuf::from(&path[1..])
            } else {
                Path::new(file).parent().unwrap().join(path)
            };
            assert!(target.exists(), "{file}: missing {href}");
        }
        assert!(
            !regex::Regex::new(r"(?i)UCSD|UC\s+San\s+Diego|University of California,?\s+San Diego")
                .unwrap()
                .is_match(&html)
        );
    }
    let binding = fs::read_to_string("wasm/ved_site.js").unwrap();
    assert!(
        binding.contains("__wbindgen") && binding.contains("await __wbg_init({module_or_path:")
    );
    for (_, source) in ved_site::ARTICLES {
        let (_, body) = front_matter(source);
        assert!(!ved_site::content::markdown(&body).is_empty());
    }
    println!(
        "PASS: all routes, assets, unique SVG IDs, institution wording, Markdown, and generated-only JavaScript."
    );
}
fn encrypt() {
    let root = Path::new("secure-blogs");
    if !root.exists() {
        return;
    }
    for vault in fs::read_dir(root).unwrap().flatten() {
        if !vault.path().is_dir() {
            continue;
        }
        let vault_env = format!(
            "SECURE_BLOG_PASSWORD_{}",
            vault
                .file_name()
                .to_string_lossy()
                .chars()
                .map(|c| if c.is_ascii_alphanumeric() {
                    c.to_ascii_uppercase()
                } else {
                    '_'
                })
                .collect::<String>()
        );
        let password = std::env::var(&vault_env)
            .or_else(|_| std::env::var("SECURE_BLOG_PASSWORD"))
            .ok()
            .or_else(|| {
                fs::read_to_string(vault.path().join(".password"))
                    .ok()
                    .map(|v| v.trim().to_string())
            })
            .expect("Set SECURE_BLOG_PASSWORD or provide the vault .password file");
        for post in fs::read_dir(vault.path()).unwrap().flatten() {
            if post.path().extension().and_then(|s| s.to_str()) != Some("md") {
                continue;
            }
            let payload =
                ved_site::crypto::encrypt(&fs::read_to_string(post.path()).unwrap(), &password)
                    .unwrap();
            write(
                &format!(
                    "data/secure-blogs/{}/{}.json",
                    vault.file_name().to_string_lossy(),
                    post.path().file_stem().unwrap().to_string_lossy()
                ),
                &serde_json::to_string_pretty(&payload).unwrap(),
            );
        }
    }
    println!("Encrypted secure posts; no plaintext copied to public assets.")
}

fn refresh_content_indexes() {
    for dir in ["data/blogs", "data/research", "data/work-blogs"] {
        let mut files = fs::read_dir(dir)
            .unwrap()
            .flatten()
            .map(|e| e.path())
            .filter(|path| path.extension().and_then(|v| v.to_str()) == Some("md"))
            .collect::<Vec<_>>();
        files.sort();
        let names = files
            .iter()
            .map(|path| path.file_name().unwrap().to_string_lossy().to_string())
            .collect::<Vec<_>>();
        write(
            &format!("{dir}/index.json"),
            &(serde_json::to_string_pretty(&names).unwrap() + "\n"),
        );
        if !Path::new(&format!("{dir}/feed.json")).exists() {
            continue;
        }
        let feed = files.iter().map(|path| {
            let (meta, body) = front_matter(&fs::read_to_string(path).unwrap());
            let title = meta.get("title").cloned().unwrap_or_else(|| ved_site::content::title(&body));
            serde_json::json!({"kind":meta.get("label").map(|v|v.split(',').next().unwrap_or("Writing").trim()).unwrap_or("Writing"),"title":title,"date":meta.get("date").map(String::as_str).unwrap_or(""),"author":meta.get("author").map(String::as_str).unwrap_or("Ved Panse"),"excerpt":meta.get("excerpt").cloned().unwrap_or_else(||ved_site::content::excerpt(&body)),"imageAlt":title,"slug":path.file_stem().unwrap().to_string_lossy()})
        }).collect::<Vec<_>>();
        write(
            &format!("{dir}/feed.json"),
            &(serde_json::to_string_pretty(&feed).unwrap() + "\n"),
        );
    }
}
