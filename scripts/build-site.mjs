import { fileURLToPath } from "node:url";
import fs from "node:fs";
import { createHash } from "node:crypto";
import { diagram } from "./atlas-diagrams.mjs";
process.chdir(fileURLToPath(new URL("../", import.meta.url)));
// Version the reader dependency chain so cached modules cannot hide new graphics.
const digest = (value) => createHash("sha256").update(value).digest("hex").slice(0, 12);
const graphicVersion = digest(fs.readFileSync("scripts/article-graphics.js"));
const readerPath = "scripts/post-page.js";
fs.writeFileSync(readerPath, fs.readFileSync(readerPath, "utf8").replace(/\.\/article-graphics\.js(?:\?[^"\s]*)?/g, `./article-graphics.js?v=${graphicVersion}`));
const readerVersion = digest(fs.readFileSync(readerPath));
for (const reader of ["blog-post.js", "research-post.js", "work-blog-post.js"])
  fs.writeFileSync("scripts/" + reader, fs.readFileSync("scripts/" + reader, "utf8").replace(/\.\/post-page\.js(?:\?[^"\s]*)?/g, `./post-page.js?v=${readerVersion}`));
const assetVersion = digest(["styles/atlas.css", "scripts/atlas.js", "scripts/article-graphics.js", "scripts/post-page.js"].map(path => fs.readFileSync(path, "utf8")).join("\n"));
const read = (p) => JSON.parse(fs.readFileSync(p, "utf8"));
const site = read("data/site.json");
const archiveSite = read("data/archive-stories.json");
const esc = (s) =>
  String(s ?? "").replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        c
      ],
  );
const arrow = '<span aria-hidden="true">↗</span>';
const link = (href, text, cls = "text-link") =>
  `<a class="${cls}" href="${esc(href)}">${text} ${arrow}</a>`;
const homeLink = (id, home) =>
  home
    ? `#${id}`
    : {
        projects: "/projects.html",
        experience: "/work.html",
        work: "/work.html",
        research: "/research-notes.html",
        about: "/index.html#about",
        writing: "/writing.html",
      }[id] || `/index.html#${id}`;
function header(home = false) {
  return `<a class="skip-link" href="#main">Skip to content</a><header class="atlas-header"><div class="container header-inner"><a class="wordmark" href="/index.html" aria-label="Ved Panse, home">Ved Panse</a><nav id="site-navigation" aria-label="Main navigation"><a href="${homeLink("projects", home)}">Projects</a><a href="${homeLink("experience", home)}">Experience</a><a href="${homeLink("research", home)}">Research</a><a href="${homeLink("about", home)}">About</a><a href="${homeLink("writing", home)}">Writing</a><a href="${esc(site.resume)}">Résumé ${arrow}</a></nav><button class="menu-toggle" type="button" aria-controls="site-navigation" aria-expanded="false" data-menu-toggle>Menu <span aria-hidden="true">+</span></button></div></header>`;
}
function footer() {
  return `<footer class="atlas-footer" data-site-footer><div class="container"><div class="footer-top"><h2>Get in touch.</h2><p>Email me about work, research, or a project.</p></div><div class="footer-bottom"><a class="wordmark" href="/index.html">Ved Panse</a><nav aria-label="Contact links">${link("mailto:" + site.email, "Email")}${link("https://github.com/VedPanse", "GitHub")}${link("https://www.linkedin.com/in/vedpanse/", "LinkedIn")}${link(site.resume, "Résumé")}</nav><span class="copyright">© 2026</span></div></div></footer>`;
}
function head(title, description = site.description) {
  return `<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover"><title>${esc(title)} | Ved Panse</title><meta name="description" content="${esc(description)}"><meta name="theme-color" content="#fcfcfa"><meta name="page-type" content="software"><meta name="site-kind" content="software"><meta property="og:type" content="website"><meta property="og:title" content="${esc(title)} | Ved Panse"><meta property="og:description" content="${esc(description)}"><meta property="og:image" content="https://vedpanse.com/assets/share.png"><meta name="twitter:card" content="summary_large_image"><link rel="icon" href="/assets/design/favicon.png"><link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link href="https://fonts.googleapis.com/css2?family=Newsreader:opsz,wght@6..72,400;6..72,500;6..72,600&family=Geist+Mono:wght@400;500&display=swap" rel="stylesheet"><link rel="stylesheet" href="/styles/atlas.css?v=${assetVersion}">`;
}
function page(
  title,
  body,
  { home = false, description = site.description, bodyClass = "" } = {},
) {
  return `<!doctype html><html lang="en" data-type="software"><head>${head(title, description)}</head><body class="${bodyClass}">${header(home)}<main id="main">${body}</main>${footer()}<script type="module" src="/scripts/atlas.js?v=${assetVersion}"></script></body></html>`;
}
const projectUrl = (p) =>
  `/${p.kind === "experience" ? "experience" : "projects"}/${p.slug}.html`;
const researchUrl = (p) => `/research/${p.slug}.html`;
const tag = (s) => `<p class="eyebrow">${esc(s)}</p>`;
const mainProjects = site.projects;
const mainExperience = site.experience;
const allRecords = [...site.projects, ...site.experience];
const stackLabel = (p) =>
  `<p class="eyebrow stack-label">${esc(p.stack?.length ? p.stack.join(" · ") : p.advisor || p.category)}</p>`;
const personalText = `<p>I grew up in Aurangabad, India. I study Mathematics–Computer Science and Data Science at the University of California and expect to graduate in June 2027.</p><p>My work focuses on embedded systems, distributed execution, and AI accelerator runtimes. I’m interested in how scheduling and data movement affect performance when compute, memory, and latency are constrained.</p>`;
const interestsText = `<p>${esc(site.interests)}</p>`;
const writingSummaries = {
  "where-from-where-to":
    "My interests in infrastructure, AI, graphics, and hardware.",
  "ibm-7094": "Running ELIZA on an IBM 7094 simulator.",
  "the-big-room":
    "A trip to Washington after placing first in the U.S. Cybersecurity Challenge.",
};
const blogs = read("data/blogs/feed.json");
function articleRow(item, base = "blog") {
  return `<a class="article-row" href="/${base}.html?post=${esc(item.slug)}"><div>${tag(item.kind || "Writing")}<h3>${esc(item.title)}</h3></div><p>${esc(writingSummaries[item.slug] || item.excerpt)}</p><span class="row-arrow" aria-hidden="true">↗</span></a>`;
}
function researchRows() {
  return site.research
    .map(
      (p, i) =>
        `<article class="research-row"><div>${tag(p.category)}<h3><a href="${researchUrl(p)}">${esc(p.name)}</a></h3><p class="meta">${esc(p.advisor)}</p></div><div><h4>${esc(p.heading)}</h4><p>${esc(p.summary)}</p>${p.finding ? `<p class="research-finding">${esc(p.finding)}</p>` : ""}${link(researchUrl(p), "Read about " + esc(p.name))}</div></article>`,
    )
    .join("");
}
function chapters(records, group, research = false) {
  return records
    .map(
      (p) =>
        `<article class="work-chapter ${research ? "research-chapter" : ""}" id="${p.slug}" data-chapter="${p.slug}"><div class="chapter-copy">${stackLabel(p)}<h3>${esc(p.name)}</h3>${p.kind === "experience" ? `<p class="experience-role">${esc(p.category)}<br><span>${esc(p.period)}</span></p>` : ""}<h4>${esc(p.heading)}</h4>${p.paragraphs.map((t) => `<p>${esc(t)}</p>`).join("")}${p.finding ? `<p class="research-finding">${esc(p.finding)}</p>` : ""}${p.detail ? `<p class="project-detail">${esc(p.detail)}</p>` : ""}${link(research ? researchUrl(p) : projectUrl(p), "Read about " + esc(p.name))}</div><div class="chapter-figure">${diagram(p.scene, group + "-static-" + p.slug)}</div></article>`,
    )
    .join("");
}
function storyBlock(records, group, research = false) {
  return `<div class="story-layout"><div class="chapter-list">${chapters(records, group, research)}</div><div class="story-stage" aria-hidden="true"><div class="stage-drawings">${records.map((p, i) => `<div class="story-scene ${i === 0 ? "is-active" : ""}" data-scene="${p.slug}">${diagram(p.scene, group + "-stage-" + p.slug)}</div>`).join("")}</div></div></div>`;
}
function moreBand(name, href, items) {
  return `<aside class="section-more blue-section" aria-label="More ${name.toLowerCase()}"><div class="container"><div class="more-items">${items.map(([title, detail, url]) => `<a href="${esc(url)}"><h3>${esc(title)} ${arrow}</h3><p>${esc(detail)}</p></a>`).join("")}</div><div class="more-heading">${link(href, "All " + name, "more-all")}</div></div></aside>`;
}
const awards = `<div class="home-awards"><h3>Selected distinctions.</h3><dl>${[
  ["U.S. Cybersecurity Challenge", "1st place · 2024"],
  ["Kotlin Multiplatform Contest", "4th internationally · 2025"],
  ["ICPC Southern California Regional", "7th of 60 teams · 2026"],
  ["University of California Integration Bee", "2nd place"]
].map(([name, result]) => `<div><dt>${name}</dt><dd>${result}</dd></div>`).join("")}</dl></div>`;
const projectBand = moreBand("projects", "/projects.html", [
  ["Huddle", "Bluetooth collaboration · Kotlin Multiplatform", "/projects/huddle.html"],
  ["Project archive", "Editors, languages, and other software experiments.", "/projects.html"]
]);
const experienceBand = moreBand("experience", "/work.html", [
  ["Spuddie", "Long-term memory for an AI companion.", "/experience/spuddie.html"],
  ["Findability Sciences", "Outlier detection and data validation for ML pipelines.", "/experience/findability-sciences.html"],
  ["Venture Shares", "Frontend engineering for market analytics.", "/experience/venture-shares.html"]
]);
const researchBand = moreBand("research", "/research-notes.html", [
  ["Affordance learning", "Notes on learning which actions an environment allows.", "/research.html?post=affordance-learning"],
  ["Body schema", "Internal models for embodied agents.", "/research.html?post=embodied-ai-schema"]
]);
const writingBand = moreBand("writing", "/writing.html", [
  ["Competitive programming", "Kotlin, puzzles, and Advent of Code.", "/blog.html?post=competitive-coding"],
  ["Cricket", "A tournament I still remember.", "/blog.html?post=cricket"],
  ["My own UI language", "An early attempt at multiplatform UI.", "/blog.html?post=dsl-failing"]
]);
const homepage = `<section class="atlas-hero" id="top"><div class="container"><div class="hero-grid"><div class="hero-copy">${tag("Systems engineering")}<h1>Ved Panse.</h1><h2>Heavy software.<br>Limited compute.</h2><p class="hero-intro">${esc(site.intro)}</p><p class="hero-meta">Mathematics–Computer Science + Data Science<br>University of California · Class of 2027</p></div><div class="hero-figure" data-animated-graphic>${diagram("portrait", "hero")}</div></div></div></section>
<section class="about-section page-section" id="about"><span id="icon-columns"></span><div class="container"><div class="about-grid"><div><h2>About me.</h2><div class="about-figure" data-animated-graphic>${diagram("personal", "about")}</div></div><div class="about-copy">${personalText}<p>I’m currently building BHive and Shardwise and working on agent monitoring with Prof. Babak Salimi.</p>${interestsText}${link(site.resume, "View résumé")}</div></div>${awards}</div></section>
<section class="work-story page-section" id="projects" data-scroll-story><div class="container"><div class="section-heading"><h2>Projects.</h2></div>${storyBlock(mainProjects, "projects")}</div></section>${projectBand}
<section class="experience-section page-section" id="experience" data-scroll-story><span id="work"></span><div class="container"><div class="section-heading experience-heading"><h2>Experience.</h2></div>${storyBlock(mainExperience, "experience")}</div></section>${experienceBand}
<section class="research-section page-section" id="research" data-scroll-story><div class="container"><div class="section-heading"><h2>Research.</h2><div class="research-introduction"><p>I study how agents use context to assess behavior and recover when their actions stop making progress.</p><p>My work spans history selection for safety monitors and navigation evaluation for embodied agents. I build the evaluation infrastructure, test specific interventions, and report what the experiments support—including negative results.</p></div></div>${storyBlock(site.research, "research", true)}</div></section>${researchBand}
<section class="writing-section page-section" id="writing"><span id="blogs"></span><div class="container"><div class="writing-heading writing-heading-grid"><div><h2>Writing.</h2><p>Things I build, read, and get carried away with.</p></div><div class="writing-figure" data-animated-graphic>${diagram("writing", "writing-home")}</div></div>${["where-from-where-to", "ibm-7094", "the-big-room"].map((slug) => articleRow(blogs.find((p) => p.slug === slug))).join("")}</div></section>${writingBand}`;
fs.writeFileSync(
  "index.html",
  page("Ved Panse — Systems engineering", homepage, {
    home: true,
    bodyClass: "home-page",
  }),
);
function detailPage(p, research = false) {
  let d = research
    ? p.slug === "deeptrace"
      ? "evidence"
      : "navigation"
    : p.scene;
  let url = research
    ? "/research-notes.html"
    : p.kind === "experience"
      ? "/work.html"
      : "/projects.html";
  const visuals = p.visuals || [{ title: p.heading, scene: p.scene, explanation: p.summary, facts: [] }];
  let body = `<div class="detail-layout container" data-detail-story data-record-kind="${research ? "research" : p.kind || "project"}"><div class="detail-narrative"><section class="detail-hero"><a class="back-link" href="${url}">← ${research ? "Research" : p.kind === "experience" ? "Experience" : "All projects"}</a>${stackLabel(p)}<h1>${esc(p.name)}</h1>${p.kind === "experience" ? `<p class="experience-role">${esc(p.category)}</p>` : ""}<p class="detail-subtitle">${esc(p.heading)}</p><p class="detail-meta">${esc(p.period)}${p.advisor ? "<br>" + esc(p.advisor) : ""}</p></section><section class="detail-intro"><p>${esc(p.summary)}</p></section><div class="detail-chapters">${p.chapters.map((ch, i) => `<section class="detail-chapter" data-detail-chapter data-visual="${ch.visual ?? Math.min(visuals.length - 1, Math.floor(i * visuals.length / p.chapters.length))}"><h2>${esc(ch.title)}</h2><div>${(Array.isArray(ch.text) ? ch.text : [ch.text]).map(text => `<p>${esc(text)}</p>`).join("")}${ch.boot ? '<ol class="boot-chain"><li>TF-A</li><li>U-Boot</li><li>Bao</li><li>Guest</li></ol>' : ""}</div></section>`).join("")}</div></div><aside class="detail-visual" aria-label="${esc(p.name)} illustrated explanation">${visuals.map((v,i)=>`<figure class="detail-visual-frame" data-detail-frame="${i}" ${i ? "hidden" : ""}><h2>${esc(v.title)}</h2>${diagram(v.scene, "technical-" + p.slug + "-" + i)}<figcaption>${esc(v.explanation)}</figcaption><dl class="visual-facts">${v.facts.map(([name,value])=>`<div><dt>${esc(name)}</dt><dd>${esc(value)}</dd></div>`).join("")}</dl></figure>`).join("")}</aside></div><section class="detail-close container">${p.url ? link(p.url, /youtu/.test(p.url) ? "Watch the demo" : "View the repository") : link(url, research ? "More research" : p.kind === "experience" ? "All experience" : "More projects")}<a class="text-link" href="/index.html">Back to home ↑</a></section>`;
  return page(p.name, body, {
    description: p.summary,
    bodyClass: "detail-page",
  });
}
fs.mkdirSync("experience", { recursive: true });
for (const p of site.projects)
  fs.writeFileSync("projects/" + p.slug + ".html", detailPage(p));
for (const p of archiveSite.projects)
  fs.writeFileSync("projects/" + p.slug + ".html", detailPage(p));
for (const p of archiveSite.experience)
  fs.writeFileSync("experience/" + p.slug + ".html", detailPage(p));
for (const p of site.experience) {
  const output = detailPage(p);
  fs.writeFileSync("experience/" + p.slug + ".html", output);
  // Keep old bookmarks working; their content and navigation now identify experience.
  fs.writeFileSync(
    "projects/" + p.slug + ".html",
    output.replace(
      "</head>",
      `<link rel="canonical" href="https://vedpanse.com/experience/${p.slug}.html"></head>`,
    ),
  );
}
for (const p of site.research)
  fs.writeFileSync("research/" + p.slug + ".html", detailPage(p, true));
const featured = site.projects
  .map(
    (p) =>
      `<article class="work-list-row"><div>${stackLabel(p)}<h2><a href="${projectUrl(p)}">${esc(p.name)}</a></h2><p class="meta">${esc(p.period)}</p></div><p>${esc(p.summary)}</p><a class="row-arrow" href="${projectUrl(p)}" aria-label="Read about ${esc(p.name)}">${arrow}</a></article>`,
  )
  .join("");
const archived = read("data/projects.json").projects.filter(
  (p) => !allRecords.some((s) => s.name.toLowerCase() === p.name.toLowerCase()),
);
const workpage = `<section class="page-title container"><h1>Projects.</h1><p>Software I’m building and projects I’ve completed.</p></section><section class="container work-list">${featured}</section><section class="archive-section container"><h2>More projects.</h2><div class="project-archive">${archived.map((p) => `<article><h3><a href="/projects/${archiveSite.projects.find(record => record.name === p.name).slug}.html">${esc(p.name)}</a></h3><p>${esc(p.description.replace(/^is /, "").replace(/^./, (c) => c.toUpperCase()))}</p><p class="meta">${esc(p.stack.slice(0, 4).join(" / "))}</p>${link("/projects/" + archiveSite.projects.find(record => record.name === p.name).slug + ".html", "Read about " + esc(p.name))}</article>`).join("")}</div></section>`;
fs.writeFileSync("projects.html", page("Projects", workpage));
const experienceRows = site.experience
  .map(
    (p) =>
      `<article class="work-list-row"><div>${stackLabel(p)}<h2><a href="${projectUrl(p)}">${esc(p.name)}</a></h2><p class="experience-role">${esc(p.category)}</p><p class="meta">${esc(p.period)}</p></div><p>${esc(p.summary)}</p><a class="row-arrow" href="${projectUrl(p)}" aria-label="Read about ${esc(p.name)}">${arrow}</a></article>`,
  )
  .join("");
const earlierDescriptions = {
  Spuddie: "Built a long-term memory system for an AI companion.",
  "Findability Sciences":
    "Built outlier detection and data validation for ML training pipelines.",
  "Venture Shares":
    "Led frontend work on real-time market analytics dashboards.",
};
const earlierWork = read("data/work.json").filter(
  (p) => !site.experience.some((e) => e.name === p.title),
);
fs.writeFileSync(
  "work.html",
  page(
    "Experience",
    `<section class="page-title container"><h1>Experience.</h1><p>Engineering roles and internships.</p></section><section class="container work-list">${experienceRows}</section><section class="container archive-section"><h2>Earlier experience.</h2>${earlierWork.map((p) => `<article class="work-list-row"><h3><a href="/experience/${archiveSite.experience.find(record => record.name === p.title).slug}.html">${esc(p.title)}</a></h3><p>${esc(earlierDescriptions[p.title] || p.description)}</p>${link("/experience/" + archiveSite.experience.find(record => record.name === p.title).slug + ".html", "Read about " + esc(p.title))}</article>`).join("")}</section>`,
  ),
);
const notes = read("data/research/feed.json");
fs.writeFileSync(
  "research-notes.html",
  page(
    "Research",
    `<section class="page-title container"><h1>Research.</h1><p>Agent monitoring and embodied-agent navigation.</p></section><section class="container standalone-research">${researchRows()}</section><section class="container archive-section"><h2>Research notes.</h2><p class="archive-intro">Working notes on agents, navigation, and tool use.</p>${notes.map((p) => articleRow(p, "research")).join("")}</section>`,
  ),
);
fs.writeFileSync(
  "writing.html",
  page(
    "Writing",
    `<section class="page-title container"><h1>Writing.</h1><p>Build logs and personal notes.</p></section><section class="container writing-index">${[
      ...blogs,
    ]
      .reverse()
      .map((p) => articleRow(p))
      .join("")}</section>`,
  ),
);
fs.writeFileSync(
  "about.html",
  page(
    "About",
    `<section class="page-title container"><h1>About me.</h1></section><section class="container about-grid standalone-about"><div class="about-figure" data-animated-graphic>${diagram("personal", "about-page")}</div><div class="about-copy">${personalText}${interestsText}${link(site.resume, "View résumé")}</div></section><section class="container">${awards}</section>`,
  ),
);
// Retain the established article URLs and Markdown readers while replacing their surrounding shell.
for (const [file, label, script] of [
  ["blog.html", "Writing", "blog-post.js"],
  ["research.html", "Research note", "research-post.js"],
  ["work-blog.html", "Work", "work-blog-post.js"],
]) {
  const body = `<section class="reader-layout container"><a class="back-link" href="/${file === "research.html" ? "research-notes.html" : file === "work-blog.html" ? "work.html" : "writing.html"}">← ${label}</a><header class="reader-header"><p class="reader-meta"><span data-blog-date></span><span data-blog-label></span></p><h1 data-blog-title></h1><p class="reader-dek" data-blog-excerpt></p><p class="reader-author" data-blog-author></p></header><article class="reader-content blog-content" data-blog-content></article><nav class="reader-pagination" data-blog-pagination aria-label="Article navigation" hidden></nav><noscript><p>This article reader needs JavaScript to load its Markdown file. You can browse <a href="/data/${file === "research.html" ? "research" : file === "work-blog.html" ? "work-blogs" : "blogs"}/index.json">the source index</a>.</p></noscript></section>`;
  fs.writeFileSync(
    file,
    page(label, body, { bodyClass: "atlas-reader" }).replace(
      "</body>",
      `<script type="module" src="/scripts/${script}?v=${assetVersion}"></script></body>`,
    ),
  );
}
fs.writeFileSync(
  "404.html",
  page(
    "Page not found",
    `<section class="page-title container not-found">${tag("404")}<h1>This page<br>isn’t here.</h1><p>The link may have changed. You can head back to the homepage or browse the writing.</p><div class="not-found-links">${link("/index.html", "Back to home")}${link("/writing.html", "Browse writing")}</div></section>`,
  ),
);
console.log(
  "Built local pages for projects, experience, research, About, writing, and article readers.",
);

const secureBody = `<section class="reader-layout container"><section class="secure-gate" data-secure-gate aria-label="Unlock encrypted post"><p class="eyebrow">Encrypted post</p><h1>Enter password.</h1><p class="secure-context"><span data-secure-blog-vault></span> / <span data-secure-blog-post></span></p><form class="secure-form" data-secure-form><label for="secure-password">Password</label><input id="secure-password" data-secure-password type="password" autocomplete="current-password" required><button data-secure-submit type="submit">Unlock post</button></form><p role="status" data-secure-status hidden></p></section><section data-secure-article hidden><header class="reader-header"><p class="reader-meta"><span data-blog-date></span><span data-blog-label></span></p><h1 data-blog-title></h1><p class="reader-dek" data-blog-excerpt></p><p class="reader-author" data-blog-author></p></header><article class="reader-content blog-content" data-blog-content></article></section></section>`;
fs.writeFileSync(
  "secure-blog.html",
  page("Encrypted post", secureBody, { bodyClass: "atlas-reader" })
    .replace(
      "</head>",
      '<meta name="robots" content="noindex, nofollow"></head>',
    )
    .replace(
      "</body>",
      '<script type="module" src="/scripts/secure-blog-post.js?v=secure-blogs"></script></body>',
    ),
);
