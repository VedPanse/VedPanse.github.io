import fs from "node:fs";
import path from "node:path";
import assert from "node:assert/strict";
import vm from "node:vm";
import { chapterState } from "./atlas-motion.mjs";
const files = [
  ...fs.readdirSync(".").filter((f) => f.endsWith(".html")),
  ...["projects", "experience", "research"].flatMap((dir) =>
    fs
      .readdirSync(dir)
      .filter((f) => f.endsWith(".html"))
      .map((f) => `${dir}/${f}`),
  ),
];
let count = 0;
for (const file of files) {
  const html = fs.readFileSync(file, "utf8");
  const ids = [...html.matchAll(/\bid="([^"]+)"/g)].map((m) => m[1]);
  assert.equal(ids.length, new Set(ids).size, `${file}: duplicate IDs`);
  assert.ok(
    !/\bUCSD\b|UC\s+San\s+Diego|University of California,?\s+San Diego/i.test(
      html,
    ),
    `${file}: unwanted campus reference`,
  );
  for (const match of html.matchAll(/\b(?:href|src)="([^"]+)"/g)) {
    const ref = match[1].replaceAll("&amp;", "&");
    if (/^(?:https?:|mailto:|data:)/.test(ref)) continue;
    const url = new URL(ref, `http://local/${file}`);
    let target =
      decodeURIComponent(url.pathname).replace(/^\//, "") || "index.html";
    if (fs.existsSync(target) && fs.statSync(target).isDirectory())
      target = path.join(target, "index.html");
    assert.ok(fs.existsSync(target), `${file}: missing ${ref}`);
    if (url.hash) {
      const destination = fs.readFileSync(target, "utf8");
      assert.ok(
        destination.includes(`id="${url.hash.slice(1)}"`),
        `${file}: missing ${ref}`,
      );
    }
    const post = url.searchParams.get("post");
    if (post) {
      const dir = {
        "blog.html": "blogs",
        "work-blog.html": "work-blogs",
        "research.html": "research",
      }[path.basename(target)];
      if (dir)
        assert.ok(
          fs.existsSync(`data/${dir}/${post}.md`),
          `${file}: missing article ${ref}`,
        );
    }
    count++;
  }
}
console.log(
  `PASS: ${files.length} pages, ${count} local links/resources/article routes, unique IDs, and institution wording.`,
);
const site = JSON.parse(fs.readFileSync("data/site.json", "utf8"));
assert.deepEqual(
  site.projects.map((p) => p.slug),
  ["bhive", "shardwise", "daemon"],
);
assert.deepEqual(
  site.experience.map((p) => p.slug),
  ["apple", "falcon-eye"],
);
const home = fs.readFileSync("index.html", "utf8");
const archiveRecords = JSON.parse(fs.readFileSync('data/archive-stories.json', 'utf8'));
for (const [kind, records] of Object.entries(archiveRecords)) {
  for (const record of records) {
    const directory = kind === 'experience' ? 'experience' : 'projects';
    const html = fs.readFileSync(`${directory}/${record.slug}.html`, 'utf8');
    assert.ok(html.includes('data-detail-story'), `${record.slug}: missing archive scroll story`);
    assert.equal((html.match(/data-detail-frame=/g) || []).length, 3);
    assert.ok(!html.includes('Conceptual illustration: Workloads, a finite memory grid'), `${record.slug}: generic fallback diagram`);
  }
}

assert.ok(!home.includes('data-story-beat='), 'Homepage should retain concise descriptions');
for (const [dir, names] of [['projects', ['bhive', 'shardwise', 'daemon']], ['experience', ['apple', 'falcon-eye']], ['research', ['deeptrace', 'simworld']]]) {
  for (const name of names) {
    const detail = fs.readFileSync(`${dir}/${name}.html`, 'utf8');
    assert.ok(detail.includes('data-detail-story'), `${name}: missing long-form scroll story`);
    assert.equal((detail.match(/data-detail-frame=/g) || []).length, 3, `${name}: missing explanatory stages`);
  }
}

const projectSection = home.match(
  /<section[^>]*id="projects"[^>]*>([\s\S]*?)<\/section>/,
)[1];
assert.ok(
  !/Apple|Falcon Eye/.test(projectSection),
  "Experience mixed into project index",
);
assert.ok(home.includes('id="experience"'));
assert.ok(home.indexOf('id="about"') < home.indexOf('id="projects"'));
assert.equal((home.match(/class="section-more blue-section"/g) || []).length, 4);
assert.ok(home.includes('class="hero-figure" data-animated-graphic'));
assert.ok(home.includes('data-evidence-stage="2"'));

assert.ok(!/Scroll to follow the work|01 \/ BHive|01 \/ AI/i.test(home));
assert.equal((home.match(/data-scroll-story/g) || []).length, 3);
for (const p of site.projects)
  assert.ok(
    home.includes(p.stack.join(" · ")) ||
      home.includes(p.stack.join(" · ").replaceAll("&", "&amp;")),
  );
for (const slug of ["apple", "falcon-eye"])
  assert.ok(
    fs
      .readFileSync("experience/" + slug + ".html", "utf8")
      .includes('data-record-kind="experience"'),
  );
assert.ok(
  !home.includes("Currently building") && !home.includes("Previously at Apple"),
);
assert.ok(home.includes('id="daemon" data-chapter="daemon"'));
assert.ok(home.includes('data-scene="daemon"'));
assert.ok(home.includes("data-robot-gripper"));
console.log(
  "PASS: projects and experience are separated; stacks replace decorative labels; three independent scroll sections render.",
);
const viewport = 900;
const rectsAt = (scroll) =>
  [0, 900, 1800, 2700].map((top) => ({ top: top - scroll, height: 900 }));
const indices = [-300, 200, 1000, 1900, 2800].map(
  (y) => chapterState(rectsAt(y), viewport).index,
);
assert.deepEqual(indices, [0, 0, 1, 2, 3]);
assert.deepEqual(
  [...[-300, 200, 1000, 1900, 2800]]
    .reverse()
    .map((y) => chapterState(rectsAt(y), viewport).index),
  [...indices].reverse(),
);
assert.equal(chapterState(rectsAt(-2000), viewport).progress, 0);
assert.equal(chapterState(rectsAt(5000), viewport).progress, 1);
assert.equal(chapterState([], viewport), null);
console.log(
  "PASS: scroll scene selection advances, reverses, and clamps at both ends.",
);
// Test the menu's state and focus behavior without coupling to layout values.
const state = { expanded: "false", open: false, focused: false };
const handlers = {};
const menu = {
  getAttribute: () => state.expanded,
  setAttribute: (_, v) => (state.expanded = v),
  addEventListener: (k, f) => (handlers["menu:" + k] = f),
  focus: () => (state.focused = true),
};
const navigation = {
  classList: {
    remove: () => (state.open = false),
    toggle: (_, v) => (state.open = v),
  },
  addEventListener: (k, f) => (handlers["nav:" + k] = f),
};
let code = fs
  .readFileSync("scripts/atlas.js", "utf8")
  .replace(/^import .*?;\n/s, "");
vm.runInNewContext(code, {
  clamp: (v) => Math.max(0, Math.min(1, v)),
  chapterState,
  document: {
    querySelector: (s) =>
      s === "[data-menu-toggle]"
        ? menu
        : s === "#site-navigation"
          ? navigation
          : null,
    querySelectorAll: () => [],
    addEventListener: (k, f) => (handlers[k] = f),
    documentElement: { dataset: {} },
  },
  matchMedia: () => ({ addEventListener: () => {} }),
  WeakMap,
});
handlers["menu:click"]();
assert.equal(state.expanded, "true");
assert.equal(state.open, true);
handlers.keydown({ key: "Escape" });
assert.equal(state.open, false);
assert.equal(state.focused, true);
handlers["menu:click"]();
handlers["nav:click"]({ target: { closest: () => true } });
assert.equal(state.expanded, "false");
handlers["menu:click"]();
handlers.pointerdown({ target: { closest: () => null } });
assert.equal(state.expanded, "false");
console.log(
  "PASS: menu opens, closes after navigation/outside click, and Escape restores focus.",
);
for (const file of [
  "data/site.json",
  "data/content.json",
  "data/projects.json",
  "data/blogs/feed.json",
  "data/research/feed.json",
])
  JSON.parse(fs.readFileSync(file, "utf8"));
console.log("PASS: content JSON parses.");
