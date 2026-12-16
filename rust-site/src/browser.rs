use crate::{
    content,
    motion::{Rect, chapter_state, clamp},
};
use js_sys::{Function, Promise, Reflect};
use std::{cell::RefCell, collections::HashMap, f64::consts::TAU};
use wasm_bindgen::{JsCast, prelude::*};
use wasm_bindgen_futures::{JsFuture, spawn_local};
use web_sys::{
    CssStyleDeclaration, Element, Event, EventTarget, HtmlElement, HtmlInputElement, KeyboardEvent,
};
thread_local! {
 static APP:RefCell<Option<App>>=const{RefCell::new(None)};
 static FRAME:RefCell<Option<Closure<dyn FnMut(f64)>>>=const{RefCell::new(None)};
 static PENDING:RefCell<bool>=const{RefCell::new(false)};
}
fn win() -> web_sys::Window {
    web_sys::window().unwrap()
}
fn doc() -> web_sys::Document {
    win().document().unwrap()
}
fn qs(selector: &str) -> Option<Element> {
    doc().query_selector(selector).ok().flatten()
}
fn q(root: &Element, selector: &str) -> Option<Element> {
    root.query_selector(selector).ok().flatten()
}
fn all(root: &Element, selector: &str) -> Vec<Element> {
    root.query_selector_all(selector)
        .ok()
        .map(|nodes| {
            (0..nodes.length())
                .filter_map(|i| nodes.item(i)?.dyn_into().ok())
                .collect()
        })
        .unwrap_or_default()
}
fn roots(selector: &str) -> Vec<Element> {
    all(&doc().document_element().unwrap(), selector)
}
fn attr(el: &Element, key: &str) -> String {
    el.get_attribute(key).unwrap_or_default()
}
fn set(el: &Element, key: &str, value: &str) {
    let _ = el.set_attribute(key, value);
}
fn style(el: &Element, key: &str, value: impl ToString) {
    if let Ok(v) = Reflect::get(el, &"style".into()) {
        if let Ok(css) = v.dyn_into::<CssStyleDeclaration>() {
            let _ = css.set_property(key, &value.to_string());
        }
    }
}
fn class(el: &Element, name: &str, on: bool) {
    let _ = el.class_list().toggle_with_force(name, on);
}
fn matches(el: &Element, selector: &str) -> bool {
    el.matches(selector).unwrap_or(false)
}
fn width() -> f64 {
    win()
        .inner_width()
        .ok()
        .and_then(|v| v.as_f64())
        .unwrap_or(1200.)
}
fn height() -> f64 {
    win()
        .inner_height()
        .ok()
        .and_then(|v| v.as_f64())
        .unwrap_or(800.)
}
fn reduced() -> bool {
    win()
        .match_media("(prefers-reduced-motion: reduce)")
        .ok()
        .flatten()
        .is_some_and(|m| m.matches())
}
fn visible(el: &Element) -> bool {
    let r = el.get_bounding_client_rect();
    r.bottom() > -100. && r.top() < height() + 100.
}
fn rect(el: &Element) -> Rect {
    let r = el.get_bounding_client_rect();
    Rect {
        top: r.top(),
        height: r.height(),
    }
}
fn method(el: &Element, name: &str, arg: Option<f64>) -> Option<JsValue> {
    let f = Reflect::get(el, &name.into())
        .ok()?
        .dyn_into::<Function>()
        .ok()?;
    match arg {
        Some(v) => f.call1(el, &v.into()).ok(),
        None => f.call0(el).ok(),
    }
}
fn length(el: &Element) -> f64 {
    method(el, "getTotalLength", None)
        .and_then(|v| v.as_f64())
        .unwrap_or(0.)
}
fn point(el: &Element, distance: f64) -> (f64, f64) {
    let Some(p) = method(el, "getPointAtLength", Some(distance)) else {
        return (0., 0.);
    };
    (
        Reflect::get(&p, &"x".into())
            .ok()
            .and_then(|v| v.as_f64())
            .unwrap_or(0.),
        Reflect::get(&p, &"y".into())
            .ok()
            .and_then(|v| v.as_f64())
            .unwrap_or(0.),
    )
}
fn listen(target: &EventTarget, event: &str, handler: impl FnMut(Event) + 'static) {
    let c = Closure::<dyn FnMut(Event)>::new(handler);
    let _ = target.add_event_listener_with_callback(event, c.as_ref().unchecked_ref());
    c.forget();
}
fn request() {
    if doc().hidden() {
        return;
    }
    PENDING.with(|pending| {
        if !*pending.borrow() {
            *pending.borrow_mut() = true;
            FRAME.with(|f| {
                if let Some(c) = f.borrow().as_ref() {
                    let _ = win().request_animation_frame(c.as_ref().unchecked_ref());
                }
            })
        }
    })
}
fn close_menu() {
    if let Some(menu) = qs("[data-menu-toggle]") {
        set(&menu, "aria-expanded", "false");
        menu.set_inner_html("Menu <span aria-hidden=\"true\">+</span>");
    }
    if let Some(nav) = qs("#site-navigation") {
        class(&nav, "is-open", false)
    }
}
fn setup_menu() {
    if let Some(menu) = qs("[data-menu-toggle]") {
        listen(menu.unchecked_ref(), "click", move |_| {
            if let (Some(menu), Some(nav)) = (qs("[data-menu-toggle]"), qs("#site-navigation")) {
                let open = attr(&menu, "aria-expanded") != "true";
                set(&menu, "aria-expanded", if open { "true" } else { "false" });
                class(&nav, "is-open", open);
                menu.set_inner_html(if open {
                    "Close <span aria-hidden=\"true\">−</span>"
                } else {
                    "Menu <span aria-hidden=\"true\">+</span>"
                });
            }
        })
    }
    if let Some(nav) = qs("#site-navigation") {
        listen(nav.unchecked_ref(), "click", |e| {
            if e.target()
                .and_then(|t| t.dyn_into::<Element>().ok())
                .is_some_and(|t| t.closest("a").ok().flatten().is_some())
            {
                close_menu()
            }
        })
    }
    listen(doc().unchecked_ref(), "keydown", |e| {
        if let Some(k) = e.dyn_ref::<KeyboardEvent>() {
            if k.key() == "Escape"
                && qs("[data-menu-toggle]").is_some_and(|m| attr(&m, "aria-expanded") == "true")
            {
                close_menu();
                if let Some(menu) =
                    qs("[data-menu-toggle]").and_then(|e| e.dyn_into::<HtmlElement>().ok())
                {
                    let _ = menu.focus();
                }
            }
        }
    });
    listen(doc().unchecked_ref(), "pointerdown", |e| {
        if let Some(t) = e.target().and_then(|t| t.dyn_into::<Element>().ok()) {
            if t.closest(".atlas-header").ok().flatten().is_none() {
                close_menu()
            }
        }
    });
}
#[derive(Clone)]
struct Story {
    root: Element,
    chapters: Vec<Element>,
    scenes: Vec<Element>,
}
#[derive(Clone)]
struct Detail {
    root: Element,
    chapters: Vec<Element>,
    frames: Vec<Element>,
    graphic: Element,
}
struct Article {
    root: Element,
    route: Element,
    packet: Element,
    length: f64,
    elapsed: f64,
    last: Option<f64>,
}
struct App {
    stories: Vec<Story>,
    details: Vec<Detail>,
    graphics: Vec<Element>,
    hero: Option<Element>,
    articles: Vec<Article>,
    routes: HashMap<String, (Element, f64)>,
    hero_elapsed: f64,
    hero_last: Option<f64>,
}
impl App {
    fn new() -> Self {
        let stories = roots("[data-scroll-story]")
            .into_iter()
            .map(|root| Story {
                chapters: all(&root, "[data-chapter]"),
                scenes: all(&root, "[data-scene]"),
                root,
            })
            .collect();
        let details = roots("[data-detail-story]")
            .into_iter()
            .filter_map(|root| {
                Some(Detail {
                    chapters: all(&root, "[data-detail-chapter]"),
                    frames: all(&root, "[data-detail-frame]"),
                    graphic: q(&root, ".detail-visual")?,
                    root,
                })
            })
            .collect();
        let articles = roots(".article-story")
            .into_iter()
            .filter_map(|root| {
                let route = q(&root, "[data-article-route]")?;
                let packet = q(&root, "[data-article-packet]")?;
                Some(Article {
                    length: length(&route),
                    route,
                    packet,
                    root,
                    elapsed: 0.,
                    last: None,
                })
            })
            .collect();
        Self {
            stories,
            details,
            graphics: roots("[data-animated-graphic]"),
            hero: qs(".hero-figure"),
            articles,
            routes: HashMap::new(),
            hero_elapsed: 0.,
            hero_last: None,
        }
    }
    fn position(&mut self, root: &Element, p: f64, rm: bool) {
        for tube in all(root, "[data-telescope]") {
            set(
                &tube,
                "transform",
                &format!("rotate({})", if rm { 0. } else { (p * TAU).sin() * 4. }),
            );
        }
        for (i, star) in all(root, "[data-personal-star]").iter().enumerate() {
            style(
                star,
                "opacity",
                if rm {
                    1.
                } else {
                    0.45 + 0.55 * (1. + (p * TAU + i as f64).sin()) / 2.
                },
            );
        }
        let phase = if rm {
            2
        } else {
            ((clamp(p) * 3.).floor() as usize).min(2)
        };
        for group in all(root, "[data-diagram-phase]") {
            style(
                &group,
                "opacity",
                if rm
                    || attr(&group, "data-diagram-phase")
                        .split(',')
                        .any(|v| v.parse::<usize>() == Ok(phase))
                {
                    1.
                } else {
                    0.4
                },
            );
        }
        for (i, node) in all(root, "[data-task-node]").iter().enumerate() {
            style(
                node,
                "fill",
                if i as f64 <= (p * 5.).floor() {
                    "var(--blue)"
                } else {
                    "var(--paper)"
                },
            );
        }
        if let Some(nav) = if matches(root, ".diagram-navigation") {
            Some(root.clone())
        } else {
            q(root, ".diagram-navigation")
        } {
            for (i, step) in all(&nav, "[data-nav-step]").iter().enumerate() {
                style(step, "opacity", if i == phase { 1. } else { 0.42 });
                style(step, "font-weight", if i == phase { "500" } else { "400" })
            }
            for (selector, opacity) in [
                ("[data-nav-revisit]", if phase >= 1 { 1. } else { 0.15 }),
                ("[data-nav-replan]", if phase == 2 { 1. } else { 0.12 }),
                ("[data-nav-loop]", if phase == 0 { 0.4 } else { 1. }),
            ] {
                if let Some(el) = q(&nav, selector) {
                    style(&el, "opacity", opacity)
                }
            }
        }
        for (i, tile) in all(root, ".workload-cloud .iso-tile").iter().enumerate() {
            let a = if rm { 0.5 } else { clamp(p) };
            set(
                tile,
                "transform",
                &format!("translate({} {})", (2.5 - i as f64) * a * 6., a * 20.),
            );
        }
        for (i, stage) in all(root, "[data-evidence-stage]").iter().enumerate() {
            style(
                stage,
                "opacity",
                if rm || p > i as f64 * 0.26 { 1. } else { 0.35 },
            );
        }
        for arm in all(root, "[data-robot-arm]") {
            set(
                &arm,
                "transform",
                &format!("rotate({} 445 340)", if rm { -6. } else { -clamp(p) * 12. }),
            );
        }
        for traveler in all(root, "[data-traveler]") {
            let base = attr(&traveler, "data-traveler");
            let hardware = traveler
                .closest(".story-scene .diagram-hardware")
                .ok()
                .flatten();
            let choice = ((p * 3.).floor() as usize).min(2);
            let key = if hardware.is_some() && base.ends_with("-map") {
                format!(
                    "{base}{}",
                    if choice == 0 {
                        "-a"
                    } else if choice == 2 {
                        "-c"
                    } else {
                        ""
                    }
                )
            } else {
                base
            };
            let nav = traveler
                .closest(".diagram-navigation")
                .ok()
                .flatten()
                .is_some();
            let np = if p < 1. / 3. {
                p * 3. * 650. / 1384.
            } else if p < 2. / 3. {
                (650. + (p * 3. - 1.) * 501.) / 1384.
            } else {
                (1151. + (p * 3. - 2.) * 233.) / 1384.
            };
            let progress = if hardware.is_some() {
                (p * 3. - choice as f64).min(1.)
            } else if nav {
                np
            } else {
                p
            };
            if let Some(h) = hardware {
                for (i, device) in all(&h, "[data-processor]").iter().enumerate() {
                    style(device, "opacity", if i == choice { 1. } else { 0.58 });
                }
            }
            if !self.routes.contains_key(&key) {
                if let Some(path) = doc().get_element_by_id(&key) {
                    let len = length(&path);
                    self.routes.insert(key.clone(), (path, len));
                }
            }
            if let Some((path, len)) = self.routes.get(&key) {
                let d = len * clamp(progress);
                let (x, y) = point(path, d);
                let angle = if traveler.has_attribute("data-plane") {
                    let (a, b) = point(path, (d + 1.).min(*len));
                    let (c, d) = point(path, (d - 1.).max(0.));
                    (b - d).atan2(a - c).to_degrees() + 90.
                } else {
                    0.
                };
                style(&traveler, "transform", "");
                set(
                    &traveler,
                    "transform",
                    &format!("translate({x} {y}) rotate({angle})"),
                );
                if traveler.has_attribute("data-plane") {
                    style(
                        &traveler,
                        "transform",
                        format!("translate({x}px, {y}px) rotate({angle}deg)"),
                    );
                }
                style(&traveler, "opacity", "1");
            }
        }
    }
    fn render(&mut self, time: f64) -> bool {
        if doc().hidden() {
            self.hero_last = None;
            for a in &mut self.articles {
                a.last = None
            }
            return false;
        }
        let rm = reduced();
        let h = height();
        let wide = width() >= 800.;
        let mut animate = false;
        for story in self.stories.clone() {
            class(&story.root, "has-scroll-story", wide && !rm);
            if !visible(&story.root) || rm || !wide {
                continue;
            }
            let rects = story.chapters.iter().map(rect).collect::<Vec<_>>();
            let Some((index, p)) = chapter_state(&rects, h) else {
                continue;
            };
            let slug = attr(&story.chapters[index], "data-chapter");
            for scene in &story.scenes {
                class(scene, "is-active", attr(scene, "data-scene") == slug);
            }
            if let Some(scene) = story
                .scenes
                .iter()
                .find(|scene| attr(scene, "data-scene") == slug)
            {
                self.position(scene, p, rm);
                style(scene, "--story-progress", p);
                tiles(scene, p);
            }
        }
        for root in self.graphics.clone() {
            if !visible(&root) {
                continue;
            }
            let r = root.get_bounding_client_rect();
            let p = if rm {
                1.
            } else {
                clamp((h * 0.9 - r.top()) / (h * 0.55 + r.height() * 0.45))
            };
            if !matches(&root, ".hero-figure") {
                self.position(&root, p, rm)
            }
            for (i, line) in all(&root, "[data-terminal-line]").iter().enumerate() {
                style(
                    line,
                    "opacity",
                    if rm || p > 0.15 + i as f64 * 0.23 {
                        1.
                    } else {
                        0.
                    },
                );
            }
            for (i, line) in all(&root, "[data-draw-stroke]").iter().enumerate() {
                let len = length(line);
                let part = if rm {
                    1.
                } else {
                    clamp(p * 2. - i as f64 * 0.16)
                };
                style(line, "stroke-dasharray", len);
                style(line, "stroke-dashoffset", len * (1. - part));
            }
        }
        if let Some(hero) = self.hero.clone() {
            if visible(&hero) && !rm {
                if let Some(last) = self.hero_last {
                    self.hero_elapsed += (time - last).clamp(0., 64.);
                }
                self.hero_last = Some(time);
                let p = (self.hero_elapsed % 6000.) / 6000.;
                self.position(&hero, p, false);
                if let Some(chip) = q(&hero, ".chip") {
                    style(
                        &chip,
                        "opacity",
                        0.62 + 0.38 * (p * std::f64::consts::PI).sin(),
                    );
                }
                animate = true;
            } else {
                self.hero_last = None;
                if rm {
                    self.position(&hero, 0.48, true);
                    if let Some(chip) = q(&hero, ".chip") {
                        style(&chip, "opacity", 1.);
                    }
                }
            }
        }
        for detail in self.details.clone() {
            if !visible(&detail.root) {
                continue;
            }
            let reading = if !wide {
                (h * 0.8).min(detail.graphic.get_bounding_client_rect().bottom() + 90.)
            } else {
                h * 0.46
            };
            let rects = detail.chapters.iter().map(rect).collect::<Vec<_>>();
            let Some((i, p)) = chapter_state(&rects, reading / 0.46) else {
                continue;
            };
            let visual = attr(&detail.chapters[i], "data-visual")
                .parse::<usize>()
                .unwrap_or(0)
                .min(detail.frames.len().saturating_sub(1));
            for (j, frame) in detail.frames.iter().enumerate() {
                if j == visual {
                    let _ = frame.remove_attribute("hidden");
                } else {
                    set(frame, "hidden", "")
                }
            }
            if let Some(frame) = detail.frames.get(visual) {
                self.position(
                    frame,
                    if rm {
                        0.8
                    } else {
                        (visual as f64 + p) / detail.frames.len() as f64
                    },
                    rm,
                );
                tiles(frame, p);
            }
        }
        for article in &mut self.articles {
            if !visible(&article.root) {
                article.last = None;
                continue;
            }
            let r = article.root.get_bounding_client_rect();
            let p = if rm {
                0.6
            } else {
                clamp((h * 0.6 - r.top()) / (r.height() - h * 0.15))
            };
            if !rm {
                if let Some(last) = article.last {
                    article.elapsed += (time - last).clamp(0., 64.)
                }
                article.last = Some(time);
                animate = true
            } else {
                article.last = None
            }
            let travel = if rm {
                0.6
            } else {
                (p * 0.65 + article.elapsed / 6000.) % 1.
            };
            let (x, y) = point(&article.route, travel * article.length);
            set(&article.packet, "transform", &format!("translate({x} {y})"));
            if let Some(bat) = q(&article.root, "[data-cricket-bat]") {
                let strike = (1. - (travel - 0.65).abs() / 0.16).max(0.);
                set(
                    &bat,
                    "transform",
                    &format!("rotate({} 420 170)", -40. * strike),
                );
            }
            if let Some(bat) = q(&article.root, "[data-article-bat]") {
                set(
                    &bat,
                    "transform",
                    &format!("rotate({} 400 330)", -18. * travel),
                );
            }
        }
        animate
    }
}
fn tiles(root: &Element, p: f64) {
    let start = ((p * 5.).floor() as usize).min(4);
    for tile in all(root, "[data-terrain-tile]") {
        let i = attr(&tile, "data-terrain-tile")
            .parse::<usize>()
            .unwrap_or(0);
        if let Some(top) = q(&tile, "polygon") {
            style(
                &top,
                "fill",
                if i >= start && i < start + 3 {
                    "var(--blue)"
                } else {
                    "var(--paper)"
                },
            );
        }
    }
}
fn text(selector: &str, value: &str) {
    if let Some(el) = qs(selector) {
        el.set_text_content(Some(value));
    }
}
fn render_post(markdown: &str, fallback: &str) {
    let (meta, body) = content::front_matter(markdown);
    let title = meta
        .get("title")
        .cloned()
        .filter(|v| !v.is_empty())
        .unwrap_or_else(|| {
            let t = content::title(&body);
            if t.is_empty() { fallback.into() } else { t }
        });
    text("[data-blog-title]", &title);
    text(
        "[data-blog-date]",
        meta.get("date").map(String::as_str).unwrap_or(""),
    );
    text(
        "[data-blog-excerpt]",
        meta.get("excerpt")
            .cloned()
            .unwrap_or_else(|| content::excerpt(&body))
            .as_str(),
    );
    if let Some(root) = qs("[data-blog-label]") {
        let labels = meta.get("label").map(String::as_str).unwrap_or("Writing");
        root.set_inner_html(
            &labels
                .split(',')
                .map(|label| {
                    format!(
                        "<span class=\"blog-label-chip\">{}</span>",
                        content::escape(label.trim())
                    )
                })
                .collect::<String>(),
        );
    }
    if let Some(author) = qs("[data-blog-author]") {
        author.set_inner_html(&format!(
            "Author: <span class=\"blog-author-name\">{}</span>",
            content::escape(
                meta.get("author")
                    .map(String::as_str)
                    .unwrap_or("Ved Panse")
            )
        ));
    }
    doc().set_title(&format!("{title} | Ved Panse"));
}
fn date_key(markdown: &str) -> (u32, usize, u32) {
    let (m, _) = content::front_matter(markdown);
    let date = m
        .get("date")
        .map(String::as_str)
        .unwrap_or("")
        .replace(',', "");
    let parts = date.split_whitespace().collect::<Vec<_>>();
    if parts.len() != 3 {
        return (0, 0, 0);
    }
    (
        parts[2].parse().unwrap_or(0),
        [
            "January",
            "February",
            "March",
            "April",
            "May",
            "June",
            "July",
            "August",
            "September",
            "October",
            "November",
            "December",
        ]
        .iter()
        .position(|v| *v == parts[0])
        .unwrap_or(0),
        parts[1].parse().unwrap_or(0),
    )
}
fn setup_article() {
    let path = win().location().pathname().unwrap_or_default();
    let dir = match path.as_str() {
        "/blog.html" => "data/blogs",
        "/research.html" => "data/research",
        "/work-blog.html" => "data/work-blogs",
        _ => return,
    };
    let params =
        web_sys::UrlSearchParams::new_with_str(&win().location().search().unwrap_or_default())
            .unwrap();
    let slug = params.get("post").unwrap_or_default();
    let key = format!("{dir}/{slug}");
    let Some((_, source)) = crate::ARTICLES.iter().find(|(name, _)| *name == key) else {
        let _ = win().location().replace("/404.html");
        return;
    };
    render_post(source, "Writing");
    let (_, body) = content::front_matter(source);
    if let Some(root) = qs("[data-blog-content]") {
        root.set_inner_html(&content::article_html(&body, &slug));
    }
    let mut posts = crate::ARTICLES
        .iter()
        .filter(|(name, _)| name.starts_with(&format!("{dir}/")))
        .collect::<Vec<_>>();
    posts.sort_by_key(|(_, body)| std::cmp::Reverse(date_key(body)));
    if let Some(index) = posts.iter().position(|(name, _)| *name == key) {
        let mut links = String::new();
        for (neighbor, direction, label) in [
            (index.checked_sub(1), "previous", "← Previous"),
            (Some(index + 1), "next", "Next →"),
        ] {
            if let Some(post) = neighbor.and_then(|i| posts.get(i)) {
                let (meta, _) = content::front_matter(post.1);
                let title = meta.get("title").map(String::as_str).unwrap_or("");
                links += &format!(
                    r#"<a class="blog-pagination-link blog-pagination-link--{direction}" href="{path}?post={}" aria-label="{}: {}">{label}</a>"#,
                    post.0.rsplit('/').next().unwrap(),
                    if direction == "previous" {
                        "Previous"
                    } else {
                        "Next"
                    },
                    content::escape(title)
                );
            }
        }
        if let Some(nav) = qs("[data-blog-pagination]") {
            nav.set_inner_html(&links);
            let _ = nav.remove_attribute("hidden");
        }
    }
}
fn setup_secure() {
    let Some(form) = qs("[data-secure-form]") else {
        return;
    };
    let params =
        web_sys::UrlSearchParams::new_with_str(&win().location().search().unwrap_or_default())
            .unwrap();
    let vault = params.get("vault").unwrap_or_default();
    let post = params.get("post").unwrap_or_default();
    text("[data-secure-blog-vault]", &vault);
    text("[data-secure-blog-post]", &post);
    if !content::valid_segment(&vault) || !content::valid_segment(&post) {
        secure_error("Invalid secure blog link.");
        if let Some(button) = qs("[data-secure-submit]") {
            set(&button, "disabled", "")
        }
        return;
    }
    listen(form.unchecked_ref(), "submit", move |event| {
        event.prevent_default();
        let (vault, post) = (vault.clone(), post.clone());
        spawn_local(async move {
            let Some(input) =
                qs("[data-secure-password]").and_then(|e| e.dyn_into::<HtmlInputElement>().ok())
            else {
                return;
            };
            let password = input.value();
            input.set_value("");
            if let Some(status) = qs("[data-secure-status]") {
                set(&status, "hidden", "")
            }
            if let Some(button) = qs("[data-secure-submit]") {
                set(&button, "disabled", "");
                button.set_text_content(Some("Unlocking..."));
            }
            let result = async {
                let opts = web_sys::RequestInit::new();
                opts.set_cache(web_sys::RequestCache::NoStore);
                let request = web_sys::Request::new_with_str_and_init(
                    &format!("/data/secure-blogs/{vault}/{post}.json"),
                    &opts,
                )?;
                let response = JsFuture::from(win().fetch_with_request(&request))
                    .await?
                    .dyn_into::<web_sys::Response>()?;
                if !response.ok() {
                    return Err(JsValue::from_str(
                        "Unable to unlock this post. Check the password and link.",
                    ));
                }
                let body = JsFuture::from(response.text()?)
                    .await?
                    .as_string()
                    .unwrap_or_default();
                let payload = serde_json::from_str(&body)
                    .map_err(|_| JsValue::from_str("Invalid encrypted post"))?;
                crate::crypto::decrypt(&payload, &password).map_err(|s| JsValue::from_str(&s))
            }
            .await;
            match result {
                Ok(markdown) => {
                    render_post(&markdown, "Secure Blog");
                    let (_, body) = content::front_matter(&markdown);
                    if let Some(content) = qs("[data-blog-content]") {
                        content.set_inner_html(&content::markdown(&body))
                    }
                    if let Some(gate) = qs("[data-secure-gate]") {
                        set(&gate, "hidden", "")
                    }
                    if let Some(article) = qs("[data-secure-article]") {
                        let _ = article.remove_attribute("hidden");
                    }
                }
                Err(e) => {
                    secure_error(&e.as_string().unwrap_or_else(|| {
                        "Unable to unlock this post. Check the password and link.".into()
                    }));
                    input.select();
                }
            }
            if let Some(button) = qs("[data-secure-submit]") {
                let _ = button.remove_attribute("disabled");
                button.set_text_content(Some("Unlock"));
            }
            request();
        });
    });
}
fn secure_error(message: &str) {
    if let Some(status) = qs("[data-secure-status]") {
        status.set_text_content(Some(message));
        let _ = status.remove_attribute("hidden");
    }
}
#[wasm_bindgen(start)]
pub fn start() -> Result<(), JsValue> {
    console_error_panic_hook::set_once();
    setup_article();
    setup_secure();
    setup_menu();
    let mut app = App::new();
    for svg in roots(".atlas-diagram") {
        app.position(&svg, 0.48, reduced());
    }
    APP.with(|a| *a.borrow_mut() = Some(app));
    let frame = Closure::<dyn FnMut(f64)>::new(|time| {
        PENDING.with(|p| *p.borrow_mut() = false);
        let again = APP.with(|a| a.borrow_mut().as_mut().is_some_and(|app| app.render(time)));
        if again {
            request();
        }
    });
    FRAME.with(|f| *f.borrow_mut() = Some(frame));
    for event in ["scroll", "resize", "pageshow"] {
        listen(win().unchecked_ref(), event, move |_| {
            if event == "resize" && width() >= 701. {
                close_menu()
            }
            request()
        });
    }
    listen(doc().unchecked_ref(), "visibilitychange", |_| {
        APP.with(|a| {
            if let Some(app) = a.borrow_mut().as_mut() {
                app.hero_last = None;
                for article in &mut app.articles {
                    article.last = None
                }
            }
        });
        request();
    });
    for query in ["(prefers-reduced-motion: reduce)", "(min-width: 800px)"] {
        if let Some(media) = win().match_media(query)? {
            listen(media.unchecked_ref(), "change", |_| request());
        }
    }
    if let Ok(fonts) = Reflect::get(&doc(), &"fonts".into()) {
        if let Ok(ready) = Reflect::get(&fonts, &"ready".into()) {
            if let Ok(promise) = ready.dyn_into::<Promise>() {
                spawn_local(async move {
                    let _ = JsFuture::from(promise).await;
                    request();
                });
            }
        }
    }
    if let Some(html) = doc().document_element() {
        set(&html, "data-ready", "true");
        set(&html, "data-runtime", "rust-wasm");
    }
    request();
    Ok(())
}
