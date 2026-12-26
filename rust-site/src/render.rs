use crate::content::escape as e;
use serde_json::Value;
pub fn s<'a>(v: &'a Value, key: &str) -> &'a str {
    v[key].as_str().unwrap_or("")
}
pub fn array<'a>(v: &'a Value, key: &str) -> &'a [Value] {
    v[key].as_array().map(Vec::as_slice).unwrap_or(&[])
}
pub fn illustration(kind: &str, id: &str) -> String {
    crate::ILLUSTRATIONS
        .iter()
        .find(|(name, _)| *name == kind)
        .map(|(_, svg)| svg.replace("__ID__", id))
        .unwrap_or_else(|| panic!("Missing illustration: {kind}"))
}
pub fn link(href: &str, text: &str, class: &str) -> String {
    format!(
        r#"<a class="{class}" href="{}">{} <span aria-hidden="true"><svg width="0.8em" height="0.8em" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" focusable="false"><path d="M3 13 13 3M3 3h10v10"/></svg></span></a>"#,
        e(href),
        text
    )
}
pub fn stack(p: &Value) -> String {
    let items = array(p, "stack")
        .iter()
        .filter_map(Value::as_str)
        .collect::<Vec<_>>();
    let label = if items.is_empty() {
        if s(p, "advisor").is_empty() {
            s(p, "category").into()
        } else {
            s(p, "advisor").into()
        }
    } else {
        items.join(" · ")
    };
    format!(r#"<p class="eyebrow stack-label">{}</p>"#, e(&label))
}
pub fn record_url(p: &Value, research: bool) -> String {
    format!(
        "/{}/{}.html",
        if research {
            "research"
        } else if s(p, "kind") == "experience" {
            "experience"
        } else {
            "projects"
        },
        s(p, "slug")
    )
}
pub fn page(
    title: &str,
    description: &str,
    body: &str,
    home: bool,
    class: &str,
    version: &str,
    resume_url: &str,
) -> String {
    let mut head = include_str!("../templates/head.html")
        .replace("@@TITLE@@", &e(title))
        .replace("@@DESCRIPTION@@", &e(description))
        .replace("@@VERSION@@", version);
    if home {
        head = head.replace(&format!("{} | Ved Panse", e(title)), "Ved Panse");
    }
    let mut header = include_str!("../templates/header.html").to_string();
    if !home {
        for (id, href) in [
            ("projects", "/projects.html"),
            ("experience", "/work.html"),
            ("research", "/research-notes.html"),
            ("about", "/index.html#about"),
            ("writing", "/writing.html"),
        ] {
            header = header.replace(&format!("href=\"#{id}\""), &format!("href=\"{href}\""));
        }
    }
    let footer = include_str!("../templates/footer.html");
    format!(
        r#"<!doctype html><html lang="en" data-type="software"><head>{head}</head><body class="{class}">{header}<main id="main">{body}</main>{footer}<script type="module" src="/wasm/ved_site.js?v={version}"></script></body></html>"#
    )
    .replace("@@RESUME_URL@@", &e(resume_url))
}
pub fn story(records: &[Value], group: &str, research: bool) -> String {
    let mut chapters = String::new();
    let mut scenes = String::new();
    for (i, p) in records.iter().enumerate() {
        let slug = s(p, "slug");
        let name = e(s(p, "name"));
        let role = if s(p, "kind") == "experience" {
            format!(
                r#"<p class="experience-role">{}<br><span>{}</span></p>"#,
                e(s(p, "category")),
                e(s(p, "period"))
            )
        } else {
            String::new()
        };
        let paragraphs = array(p, "paragraphs")
            .iter()
            .map(|v| format!("<p>{}</p>", e(v.as_str().unwrap_or(""))))
            .collect::<String>();
        let finding = if s(p, "finding").is_empty() {
            String::new()
        } else {
            format!(r#"<p class="research-finding">{}</p>"#, e(s(p, "finding")))
        };
        let detail = if s(p, "detail").is_empty() {
            String::new()
        } else {
            format!(r#"<p class="project-detail">{}</p>"#, e(s(p, "detail")))
        };
        chapters += &format!(
            r#"<article class="work-chapter {}" id="{slug}" data-chapter="{slug}"><div class="chapter-copy">{}<h3>{name}</h3>{role}<h4>{}</h4>{paragraphs}{finding}{detail}{}</div><div class="chapter-figure">{}</div></article>"#,
            if research { "research-chapter" } else { "" },
            stack(p),
            e(s(p, "heading")),
            link(
                &record_url(p, research),
                &format!("Read about {name}"),
                "text-link"
            ),
            illustration(s(p, "scene"), &format!("{group}-static-{slug}"))
        );
        scenes += &format!(
            r#"<div class="story-scene {}" data-scene="{slug}">{}</div>"#,
            if i == 0 { "is-active" } else { "" },
            illustration(s(p, "scene"), &format!("{group}-stage-{slug}"))
        );
    }
    format!(
        r#"<div class="story-layout"><div class="chapter-list">{chapters}</div><div class="story-stage" aria-hidden="true"><div class="stage-drawings">{scenes}</div></div></div>"#
    )
}
pub fn home(site: &Value, blogs: &Value) -> String {
    let mut body = include_str!("../templates/home.html").to_string();
    for (name, records, group, research) in [
        ("PROJECTS", array(site, "projects"), "projects", false),
        ("EXPERIENCE", array(site, "experience"), "experience", false),
        ("RESEARCH", array(site, "research"), "research", true),
    ] {
        let shell = match name {
            "PROJECTS" => include_str!("../templates/projects-section.html"),
            "EXPERIENCE" => include_str!("../templates/experience-section.html"),
            _ => include_str!("../templates/research-section.html"),
        };
        body = body.replace(
            &format!("@@{name}@@"),
            &shell.replace("@@STORY@@", &story(records, group, research)),
        );
    }
    let writing = ["where-from-where-to", "ibm-7094", "the-big-room"]
        .iter()
        .filter_map(|slug| blogs.as_array()?.iter().find(|p| s(p, "slug") == *slug))
        .map(|p| article_row(p, "blog"))
        .collect::<String>();
    body.replace("@@WRITING_ROWS@@", &writing)
        .replace("@@INTRO@@", &e(s(site, "intro")))
        .replace("@@INTERESTS@@", &e(s(site, "interests")))
}
pub fn detail(p: &Value, research: bool) -> String {
    let kind = if research {
        "research"
    } else if s(p, "kind") == "experience" {
        "experience"
    } else {
        "project"
    };
    let url = if research {
        "/research-notes.html"
    } else if kind == "experience" {
        "/work.html"
    } else {
        "/projects.html"
    };
    let back = if research {
        "Research"
    } else if kind == "experience" {
        "Experience"
    } else {
        "All projects"
    };
    let slug = s(p, "slug");
    let visuals = array(p, "visuals");
    let mut chapters = String::new();
    let count = array(p, "chapters").len();
    for (i, ch) in array(p, "chapters").iter().enumerate() {
        let visual = ch["visual"].as_u64().unwrap_or(
            ((i * visuals.len()) / count.max(1)).min(visuals.len().saturating_sub(1)) as u64,
        );
        let texts = if let Some(a) = ch["text"].as_array() {
            a.iter().filter_map(Value::as_str).collect::<Vec<_>>()
        } else {
            vec![s(ch, "text")]
        };
        let paragraphs = texts
            .iter()
            .map(|t| format!("<p>{}</p>", e(t)))
            .collect::<String>();
        chapters += &format!(
            r#"<section class="detail-chapter" data-detail-chapter data-visual="{visual}"><h2>{}</h2><div>{paragraphs}{}</div></section>"#,
            e(s(ch, "title")),
            if ch["boot"].as_bool() == Some(true) {
                "<ol class=\"boot-chain\"><li>TF-A</li><li>U-Boot</li><li>Bao</li><li>Guest</li></ol>"
            } else {
                ""
            }
        );
    }
    let frames=visuals.iter().enumerate().map(|(i,v)|{let facts=array(v,"facts").iter().map(|pair|format!("<div><dt>{}</dt><dd>{}</dd></div>",e(pair[0].as_str().unwrap_or("")),e(pair[1].as_str().unwrap_or("")))).collect::<String>();format!(r#"<figure class="detail-visual-frame" data-detail-frame="{i}" {}><h2>{}</h2>{}<figcaption>{}</figcaption><dl class="visual-facts">{facts}</dl></figure>"#,if i>0{"hidden"}else{""},e(s(v,"title")),illustration(s(v,"scene"),&format!("technical-{slug}-{i}")),e(s(v,"explanation")))}).collect::<String>();
    let role = if kind == "experience" {
        format!(r#"<p class="experience-role">{}</p>"#, e(s(p, "category")))
    } else {
        String::new()
    };
    let advisor = if s(p, "advisor").is_empty() {
        String::new()
    } else {
        format!("<br>{}", e(s(p, "advisor")))
    };
    let close = if !s(p, "url").is_empty() {
        link(
            s(p, "url"),
            if s(p, "url").contains("youtu") {
                "Watch the demo"
            } else {
                "View the repository"
            },
            "text-link",
        )
    } else {
        link(
            url,
            if research {
                "More research"
            } else if kind == "experience" {
                "All experience"
            } else {
                "More projects"
            },
            "text-link",
        )
    };
    format!(
        r#"<div class="detail-layout container" data-detail-story data-record-kind="{kind}"><div class="detail-narrative"><section class="detail-hero"><a class="back-link" href="{url}">← {back}</a>{}<h1>{}</h1>{role}<p class="detail-subtitle">{}</p><p class="detail-meta">{}{advisor}</p></section><section class="detail-intro"><p>{}</p></section><div class="detail-chapters">{chapters}</div></div><aside class="detail-visual" aria-label="{} illustrated explanation">{frames}</aside></div><section class="detail-close container">{close}<a class="text-link" href="/index.html">Back to home ↑</a></section>"#,
        stack(p),
        e(s(p, "name")),
        e(s(p, "heading")),
        e(s(p, "period")),
        e(s(p, "summary")),
        e(s(p, "name"))
    )
}
pub fn record_row(p: &Value) -> String {
    format!(
        r#"<article class="work-list-row"><div>{}<h2><a href="{}">{}</a></h2>{}<p class="meta">{}</p></div><p>{}</p><a class="row-arrow" href="{}" aria-label="Read about {}"><span aria-hidden="true"><svg width="0.8em" height="0.8em" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" focusable="false"><path d="M3 13 13 3M3 3h10v10"/></svg></span></a></article>"#,
        stack(p),
        record_url(p, false),
        e(s(p, "name")),
        if s(p, "kind") == "experience" {
            format!(r#"<p class="experience-role">{}</p>"#, e(s(p, "category")))
        } else {
            String::new()
        },
        e(s(p, "period")),
        e(s(p, "summary")),
        record_url(p, false),
        e(s(p, "name"))
    )
}
pub fn article_row(p: &Value, base: &str) -> String {
    let summary = match s(p, "slug") {
        "where-from-where-to" => "My interests in infrastructure, AI, graphics, and hardware.",
        "ibm-7094" => "Running ELIZA on an IBM 7094 simulator.",
        "the-big-room" => {
            "A trip to Washington after placing first in the U.S. Cybersecurity Challenge."
        }
        _ => s(p, "excerpt"),
    };
    format!(
        r#"<a class="article-row" href="/{base}.html?post={}"><div><p class="eyebrow">{}</p><h3>{}</h3></div><p>{}</p><span class="row-arrow" aria-hidden="true"><svg width="0.8em" height="0.8em" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" focusable="false"><path d="M3 13 13 3M3 3h10v10"/></svg></span></a>"#,
        e(s(p, "slug")),
        e(if s(p, "kind").is_empty() {
            "Writing"
        } else {
            s(p, "kind")
        }),
        e(s(p, "title")),
        e(summary)
    )
}
pub fn research_rows(site: &Value) -> String {
    array(site,"research").iter().map(|p|format!(r#"<article class="research-row"><div><p class="eyebrow">{}</p><h3><a href="{}">{}</a></h3><p class="meta">{}</p></div><div><h4>{}</h4><p>{}</p>{}{}</div></article>"#,e(s(p,"category")),record_url(p,true),e(s(p,"name")),e(s(p,"advisor")),e(s(p,"heading")),e(s(p,"summary")),if s(p,"finding").is_empty(){String::new()}else{format!(r#"<p class="research-finding">{}</p>"#,e(s(p,"finding")))},link(&record_url(p,true),&format!("Read about {}",e(s(p,"name"))),"text-link"))).collect()
}
