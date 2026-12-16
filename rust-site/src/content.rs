use regex::Regex;
use std::collections::BTreeMap;
pub fn escape(s: &str) -> String {
    s.replace('&', "&amp;")
        .replace('<', "&lt;")
        .replace('>', "&gt;")
        .replace('"', "&quot;")
        .replace('\'', "&#39;")
}
pub fn front_matter(markdown: &str) -> (BTreeMap<String, String>, String) {
    let normalized = markdown.replace("\r\n", "\n");
    let mut meta = BTreeMap::new();
    if let Some(rest) = normalized.strip_prefix("---") {
        if let Some(end) = rest.find("\n---") {
            for line in rest[..end].lines() {
                if let Some((k, v)) = line.split_once(':') {
                    meta.insert(k.trim().into(), v.trim().into());
                }
            }
            return (meta, rest[end + 4..].into());
        }
    }
    (meta, normalized)
}
pub fn title(body: &str) -> String {
    body.lines()
        .find_map(|l| l.strip_prefix("# ").map(str::to_owned))
        .unwrap_or_default()
}
pub fn excerpt(body: &str) -> String {
    body.lines()
        .map(str::trim)
        .find(|l| !l.is_empty() && !l.starts_with(['#', '!', '>', '|']))
        .unwrap_or("")
        .into()
}
pub fn inline(s: &str) -> String {
    let mut result = String::new();
    let mut rest = s;
    while let Some(start) = rest.find('`') {
        result += &inline_plain(&rest[..start]);
        if let Some(end) = rest[start + 1..].find('`') {
            result += &format!("<code>{}</code>", escape(&rest[start + 1..start + 1 + end]));
            rest = &rest[start + end + 2..];
        } else {
            result += &inline_plain(&rest[start..]);
            return result;
        }
    }
    result += &inline_plain(rest);
    result
}
fn inline_plain(s: &str) -> String {
    let mut s = escape(s);
    for (pattern, replacement) in [
        (
            r"!\[([^\]]*)\]\(([^)]+)\)",
            "<img src=\"$2\" alt=\"$1\" loading=\"lazy\" />",
        ),
        (
            r"\[([^\]]+)\]\(([^)]+)\)",
            "<a href=\"$2\" target=\"_blank\" rel=\"noopener noreferrer\">$1</a>",
        ),
        (r"\*\*([^*]+)\*\*", "<strong>$1</strong>"),
        (r"__([^_]+)__", "<strong>$1</strong>"),
        (r"\*([^*]+)\*", "<em>$1</em>"),
        (r"_([^_]+)_", "<em>$1</em>"),
    ] {
        s = Regex::new(pattern)
            .unwrap()
            .replace_all(&s, replacement)
            .into_owned();
    }
    s
}
pub fn markdown(body: &str) -> String {
    let image = Regex::new(r"^\s*!\[([^\]]*)\]\(([^)]+)\)\s*$").unwrap();
    let heading = Regex::new(r"^(#{1,6})\s+(.+)$").unwrap();
    let ordered = Regex::new(r"^\d+\.\s+(.+)").unwrap();
    let unordered = Regex::new(r"^[-*+]\s+(.+)").unwrap();
    let divider = Regex::new(r"^\s*\|?\s*[-:]+\s*(\|\s*[-:]+\s*)+\|?\s*$").unwrap();
    let normalized = body.replace("\r\n", "\n");
    let lines = normalized.lines().collect::<Vec<_>>();
    let mut out = Vec::new();
    let mut i = 0;
    let mut skipped = false;
    while i < lines.len() {
        let l = lines[i].trim_end();
        if l.trim().is_empty() {
            i += 1;
            continue;
        }
        if l.starts_with("```") {
            i += 1;
            let mut code = Vec::new();
            while i < lines.len() && !lines[i].starts_with("```") {
                code.push(lines[i]);
                i += 1
            }
            out.push(format!(
                "<pre><code>{}</code></pre>",
                escape(&code.join("\n"))
            ));
            i += 1;
            continue;
        }
        if let Some(c) = image.captures(l) {
            let alt = escape(&c[1]);
            out.push(format!(
                "<figure><img src=\"{}\" alt=\"{}\" loading=\"lazy\" />{}</figure>",
                escape(&c[2]),
                alt,
                if alt.is_empty() {
                    String::new()
                } else {
                    format!("<figcaption>{alt}</figcaption>")
                }
            ));
            i += 1;
            continue;
        }
        if i + 1 < lines.len() && l.contains('|') && divider.is_match(lines[i + 1]) {
            let row = |line: &str, tag: &str| {
                line.trim()
                    .trim_start_matches('|')
                    .trim_end_matches('|')
                    .split('|')
                    .map(|cell| format!("<{tag}>{}</{tag}>", inline(cell.trim())))
                    .collect::<String>()
            };
            let mut table = format!("<table><thead><tr>{}</tr></thead><tbody>", row(l, "th"));
            i += 2;
            while i < lines.len() && !lines[i].trim().is_empty() && lines[i].contains('|') {
                table += &format!("<tr>{}</tr>", row(lines[i], "td"));
                i += 1
            }
            table += "</tbody></table>";
            out.push(table);
            continue;
        }
        if let Some(c) = heading.captures(l) {
            let n = c[1].len();
            if n == 1 && !skipped {
                skipped = true
            } else {
                out.push(format!("<h{n}>{}</h{n}>", inline(&c[2])))
            }
            i += 1;
            continue;
        }
        if ["---", "***", "___"].contains(&l.trim()) {
            out.push("<hr />".into());
            i += 1;
            continue;
        }
        if l.starts_with("> ") {
            let mut quote = Vec::new();
            while i < lines.len() && lines[i].starts_with("> ") {
                quote.push(inline(&lines[i][2..]));
                i += 1
            }
            out.push(format!("<blockquote>{}</blockquote>", quote.join("<br />")));
            continue;
        }
        if ordered.is_match(l) || unordered.is_match(l) {
            let tag = if ordered.is_match(l) { "ol" } else { "ul" };
            let mut list = String::new();
            while i < lines.len() {
                if let Some(c) = ordered
                    .captures(lines[i])
                    .or_else(|| unordered.captures(lines[i].trim_end()))
                {
                    list += &format!("<li>{}</li>", inline(&c[1]));
                    i += 1
                } else {
                    break;
                }
            }
            out.push(format!("<{tag}>{list}</{tag}>"));
            continue;
        }
        let mut paragraph = vec![l.trim()];
        i += 1;
        while i < lines.len() {
            let next = lines[i].trim_end();
            if next.trim().is_empty()
                || heading.is_match(next)
                || image.is_match(next)
                || next.starts_with(['>', '`'])
                || ordered.is_match(next)
                || unordered.is_match(next)
                || ["---", "***", "___"].contains(&next.trim())
                || (i + 1 < lines.len() && divider.is_match(lines[i + 1]))
            {
                break;
            }
            paragraph.push(next.trim());
            i += 1
        }
        out.push(format!("<p>{}</p>", inline(&paragraph.join(" "))));
    }
    out.join("\n")
}
pub fn article_html(body: &str, slug: &str) -> String {
    let mut html = markdown(body);
    if let Some((_, art)) = crate::ART.iter().find(|(name, _)| *name == slug) {
        let re =
            Regex::new(r#"<figure><img src="/?assets/banners/[^"<>]*"[\s\S]*?</figure>"#).unwrap();
        if re.is_match(&html) {
            html = re.replacen(&html, 1, *art).into_owned()
        } else {
            html = format!("{art}{html}")
        }
    }
    html
}
pub fn valid_segment(s: &str) -> bool {
    !s.is_empty()
        && s.chars().next().unwrap().is_ascii_alphanumeric()
        && s.chars()
            .all(|c| c.is_ascii_alphanumeric() || "._-".contains(c))
        && !s.contains("..")
}
#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn markdown_preserves_documentary_images_and_replaces_banners() {
        let h = article_html(
            "# Title\n\n![photo](assets/blog/photo.png)\n\nHello **world**.",
            "cricket",
        );
        assert!(h.contains("assets/blog/photo.png"));
        assert!(h.contains("data-cricket-bat"));
        assert!(!h.contains("<h1>"));
        assert!(h.contains("<strong>world</strong>"));
        let h = article_html("![old](assets/banners/cricket.png)", "cricket");
        assert!(!h.contains("assets/banners"));
    }
    #[test]
    fn renders_tables_code_and_safe_text() {
        let h =
            markdown("# Title\n\n| A | B |\n|---|---|\n| C | D |\n\n```\n<script>\n```\n\n> quote");
        assert!(h.contains("<td>C</td>"));
        assert!(h.contains("&lt;script&gt;"));
        assert!(h.contains("<blockquote>quote</blockquote>"));
    }
    #[test]
    fn traversal_is_rejected() {
        assert!(!valid_segment("../secret"));
        assert!(!valid_segment("a/b"));
        assert!(valid_segment("my-vault"));
    }
}
