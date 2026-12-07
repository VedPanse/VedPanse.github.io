import { clamp, chapterState } from "./atlas-motion.mjs";
const menu = document.querySelector("[data-menu-toggle]");
const navigation = document.querySelector("#site-navigation");
function closeMenu() {
  if (!menu || !navigation) return;
  menu.setAttribute("aria-expanded", "false");
  navigation.classList.remove("is-open");
  menu.innerHTML = 'Menu <span aria-hidden="true">+</span>';
}
if (menu && navigation) {
  menu.addEventListener("click", () => {
    const open = menu.getAttribute("aria-expanded") !== "true";
    menu.setAttribute("aria-expanded", String(open));
    navigation.classList.toggle("is-open", open);
    menu.innerHTML = open
      ? 'Close <span aria-hidden="true">−</span>'
      : 'Menu <span aria-hidden="true">+</span>';
  });
  navigation.addEventListener("click", (event) => {
    if (event.target.closest("a")) closeMenu();
  });
  document.addEventListener("keydown", (event) => {
    if (
      event.key === "Escape" &&
      menu.getAttribute("aria-expanded") === "true"
    ) {
      closeMenu();
      menu.focus();
    }
  });
  document.addEventListener("pointerdown", (event) => {
    if (
      menu.getAttribute("aria-expanded") === "true" &&
      !event.target.closest(".atlas-header")
    )
      closeMenu();
  });
  matchMedia("(min-width: 701px)").addEventListener("change", closeMenu);
}
const reduced = matchMedia("(prefers-reduced-motion: reduce)");
const wide = matchMedia("(min-width: 800px)");
const routeCache = new WeakMap();
function positionTravelers(root, progress) {
  root.querySelectorAll("[data-telescope]").forEach(tube => {
    tube.setAttribute("transform", `rotate(${reduced.matches ? 0 : Math.sin(progress * Math.PI * 2) * 4})`);
  });
  root.querySelectorAll("[data-personal-star]").forEach((star,i) => {
    star.style.opacity = reduced.matches ? "1" : String(.45 + .55 * (1 + Math.sin(progress * Math.PI * 2 + i)) / 2);
  });
  const phase = reduced.matches ? 2 : Math.min(2, Math.floor(clamp(progress) * 3));
  root.querySelectorAll("[data-diagram-phase]").forEach(group => {
    const phases = group.dataset.diagramPhase.split(",").map(Number);
    group.style.opacity = reduced.matches || phases.includes(phase) ? "1" : ".4";
  });
  root.querySelectorAll("[data-task-node]").forEach((node, i) => {
    node.style.fill = i <= Math.floor(progress * 5) ? "var(--blue)" : "var(--paper)";
  });

  const nav = root.matches?.(".diagram-navigation") ? root : root.querySelector(".diagram-navigation");
  if (nav) {
    const phase = reduced.matches ? 2 : Math.min(2, Math.floor(progress * 3));
    nav.querySelectorAll("[data-nav-step]").forEach((step, i) => {
      step.style.opacity = phase === i ? "1" : ".42";
      step.style.fontWeight = phase === i ? "500" : "400";
    });
    nav.querySelector("[data-nav-revisit]").style.opacity = phase >= 1 ? "1" : ".15";
    nav.querySelector("[data-nav-replan]").style.opacity = phase === 2 ? "1" : ".12";
    nav.querySelector("[data-nav-loop]").style.opacity = phase === 0 ? ".4" : "1";
  }

  root.querySelectorAll(".workload-cloud .iso-tile").forEach((tile, i) => {
    const amount = reduced.matches ? 0.5 : clamp(progress);
    tile.setAttribute("transform", `translate(${(2.5 - i) * amount * 6} ${amount * 20})`);
  });
  root.querySelectorAll("[data-evidence-stage]").forEach((stage, i) => {
    stage.style.opacity = reduced.matches || progress > i * 0.26 ? "1" : ".35";
  });
  root.querySelectorAll("[data-robot-arm]").forEach((arm) => {
    const turn = reduced.matches ? 6 : clamp(progress) * 12;
    arm.setAttribute("transform", `rotate(${-turn} 445 340)`);
  });
  for (const traveler of root.querySelectorAll("[data-traveler]")) {
    const baseRoute = traveler.dataset.traveler;
    const hardware = traveler.closest(".story-scene .diagram-hardware");
    const choice = Math.min(2, Math.floor(progress * 3));
    const key =
      hardware && baseRoute.endsWith("-map")
        ? baseRoute + (choice === 0 ? "-a" : choice === 2 ? "-c" : "")
        : baseRoute;
    const navigationDiagram = traveler.closest(".diagram-navigation");
    // Allocate one third of the story to each concept despite unequal route lengths.
    const navigationProgress = progress < 1 / 3
      ? progress * 3 * (650 / 1384)
      : progress < 2 / 3
        ? (650 + (progress * 3 - 1) * 501) / 1384
        : (1151 + (progress * 3 - 2) * 233) / 1384;
    const routeProgress = hardware
      ? Math.min(1, progress * 3 - choice)
      : navigationDiagram ? navigationProgress : progress;
    if (hardware)
      hardware
        .querySelectorAll("[data-processor]")
        .forEach(
          (device, i) => (device.style.opacity = i === choice ? "1" : ".58"),
        );
    let route = routeCache.get(traveler);
    if (!route || route.key !== key) {
      const path = document.getElementById(key);
      if (!path) continue;
      route = { key, path, length: path.getTotalLength() };
      routeCache.set(traveler, route);
    }
    const distance = route.length * clamp(routeProgress);
    const point = route.path.getPointAtLength(distance);
    let angle = 0;
    if (traveler.hasAttribute("data-plane")) {
      const next = route.path.getPointAtLength(
        Math.min(route.length, distance + 1),
      );
      const prev = route.path.getPointAtLength(Math.max(0, distance - 1));
      angle =
        (Math.atan2(next.y - prev.y, next.x - prev.x) * 180) / Math.PI + 90;
    }
    traveler.style.transform = "";
    traveler.setAttribute(
      "transform",
      `translate(${point.x} ${point.y}) rotate(${angle})`,
    );
    // Override the plane's no-script CSS position; SVG transform remains the source of truth.
    if (traveler.hasAttribute("data-plane"))
      traveler.style.transform = `translate(${point.x}px, ${point.y}px) rotate(${angle}deg)`;
    traveler.style.opacity = "1";
  }
}
// All diagrams have a meaningful still state, including mobile and reduced-motion views.
for (const svg of document.querySelectorAll(".atlas-diagram"))
  positionTravelers(svg, 0.48);
for (const story of document.querySelectorAll("[data-scroll-story]")) {
  const chapters = [...story.querySelectorAll("[data-chapter]")];
  const scenes = [...story.querySelectorAll("[data-scene]")];
  let active = -1,
    frame = 0,
    observing = false;
  function render() {
    frame = 0;
    if (reduced.matches || !observing) return;
    const rects = chapters.map((chapter) => chapter.getBoundingClientRect());
    const { index, progress } = chapterState(rects, innerHeight);
    if (index !== active) {
      active = index;
      scenes.forEach((scene) =>
        scene.classList.toggle(
          "is-active",
          scene.dataset.scene === chapters[index].dataset.chapter,
        ),
      );
    }
    const scene = wide.matches ? scenes.find(
      (scene) => scene.dataset.scene === chapters[index].dataset.chapter,
    ) : chapters[index].querySelector(".mobile-story-figure");
    if (!scene) return;
    const beats = [...chapters[index].querySelectorAll("[data-story-beat]")];
    let narrativeProgress = progress;
    if (beats.length) {
      const state = chapterState(beats.map(beat => beat.getBoundingClientRect()), innerHeight);
      narrativeProgress = (state.index + state.progress) / beats.length;
      beats.forEach((beat, i) => beat.classList.toggle("is-active", i === state.index));
      const caption = scene.querySelector("[data-graphic-caption]");
      if (caption) caption.textContent = beats[state.index].dataset.caption;
    }
    positionTravelers(scene, narrativeProgress);
    scene.style.setProperty("--story-progress", narrativeProgress);
    const firstTile = Math.min(4, Math.floor(narrativeProgress * 5));
    scene.querySelectorAll("[data-terrain-tile]").forEach((tile) => {
      const index = Number(tile.dataset.terrainTile);
      const top = tile.querySelector("polygon");
      top.style.fill =
        index >= firstTile && index < firstTile + 3
          ? "var(--blue)"
          : "var(--paper)";
    });
  }
  function requestRender() {
    if (!frame && observing && !document.hidden)
      frame = requestAnimationFrame(render);
  }
  function configure() {
    story.classList.toggle(
      "has-scroll-story",
      wide.matches && !reduced.matches,
    );
    active = -1;
    if (!reduced.matches) requestRender();
  }
  const observer = new IntersectionObserver(
    ([entry]) => {
      observing = entry.isIntersecting;
      requestRender();
    },
    { rootMargin: "200px" },
  );
  observer.observe(story);
  addEventListener("scroll", requestRender, { passive: true });
  addEventListener("resize", requestRender, { passive: true });
  document.addEventListener("visibilitychange", requestRender);
  wide.addEventListener("change", configure);
  reduced.addEventListener("change", configure);
  document.fonts?.ready.then(requestRender);
  configure();
}
document.documentElement.dataset.ready = "true";

// Small section illustrations follow native scrolling without pinning the text.
const graphics = [...document.querySelectorAll("[data-animated-graphic]")];
if (graphics.length) {
  const visible = new Set();
  let graphicFrame = 0;
  const strokeLengths = new WeakMap();
  function drawGraphic(root, progress) {
    if (!root.matches(".hero-figure")) positionTravelers(root, progress);
    root.querySelectorAll("[data-terminal-line]").forEach((line, i) => {
      line.style.opacity =
        reduced.matches || progress > 0.15 + i * 0.23 ? "1" : "0";
    });
    root.querySelectorAll("[data-draw-stroke]").forEach((line, i) => {
      let length = strokeLengths.get(line);
      if (length === undefined) {
        length = line.getTotalLength();
        strokeLengths.set(line, length);
      }
      const part = reduced.matches ? 1 : clamp(progress * 2 - i * 0.16);
      line.style.strokeDasharray = length;
      line.style.strokeDashoffset = length * (1 - part);
    });
  }
  function renderGraphics() {
    graphicFrame = 0;
    for (const root of visible) {
      const rect = root.getBoundingClientRect();
      const progress = reduced.matches
        ? 1
        : clamp(
            (innerHeight * 0.9 - rect.top) /
              (innerHeight * 0.55 + rect.height * 0.45),
          );
      drawGraphic(root, progress);
    }
  }
  function requestGraphics() {
    if (!graphicFrame && visible.size && !document.hidden)
      graphicFrame = requestAnimationFrame(renderGraphics);
  }
  const graphicObserver = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) visible.add(entry.target);
        else visible.delete(entry.target);
      }
      requestGraphics();
    },
    { rootMargin: "100px" },
  );
  for (const root of graphics) {
    drawGraphic(root, 1);
    graphicObserver.observe(root);
  }
  addEventListener("scroll", requestGraphics, { passive: true });
  addEventListener("resize", requestGraphics, { passive: true });
  reduced.addEventListener("change", () => {
    for (const root of graphics) drawGraphic(root, 1);
    requestGraphics();
  });
}

// The opening diagram keeps explaining the working-set cycle while it is visible.
const heroGraphic = document.querySelector(".hero-figure");
if (heroGraphic) {
  let onScreen = false, heroFrame = 0, elapsed = 0, lastTime = 0;
  const cells = [...heroGraphic.querySelectorAll(".memory-grid .iso-tile polygon")];
  function drawHero(time) {
    heroFrame = 0;
    if (!onScreen || reduced.matches || document.hidden) { lastTime = 0; return; }
    if (lastTime) elapsed += Math.min(64, time - lastTime);
    lastTime = time;
    const phase = (elapsed % 6000) / 6000;
    positionTravelers(heroGraphic, phase);
    const start = Math.floor(phase * 6);
    cells.forEach((cell, i) => {
      cell.style.fill = [start, start + 6, start + 12].includes(i) ? "var(--blue)" : "var(--paper)";
    });
    heroGraphic.querySelector(".chip").style.opacity = String(.62 + .38 * Math.sin(phase * Math.PI));
    heroFrame = requestAnimationFrame(drawHero);
  }
  function resumeHero() {
    if (!heroFrame && onScreen && !reduced.matches && !document.hidden)
      heroFrame = requestAnimationFrame(drawHero);
  }
  new IntersectionObserver(([entry]) => {
    onScreen = entry.isIntersecting;
    if (!onScreen) lastTime = 0;
    resumeHero();
  }).observe(heroGraphic);
  document.addEventListener("visibilitychange", () => { lastTime = 0; resumeHero(); });
  reduced.addEventListener("change", () => {
    if (reduced.matches) {
      positionTravelers(heroGraphic, .48);
      cells.forEach((cell, i) => cell.style.fill = [2, 8, 14].includes(i) ? "var(--blue)" : "var(--paper)");
      heroGraphic.querySelector(".chip").style.opacity = "1";
    }
    lastTime = 0;
    resumeHero();
  });
}

// A single persistent figure explains each long-form technical case study.
for (const detail of document.querySelectorAll("[data-detail-story]")) {
  const chapters = [...detail.querySelectorAll("[data-detail-chapter]")];
  const frames = [...detail.querySelectorAll("[data-detail-frame]")];
  const graphic = detail.querySelector(".detail-visual");
  let visible = false, frame = 0;
  function renderDetail() {
    frame = 0;
    if (!visible || !chapters.length) return;
    const mobile = innerWidth < 800;
    const readingLine = mobile
      ? Math.min(innerHeight * .8, graphic.getBoundingClientRect().bottom + 90)
      : innerHeight * .46;
    const rects = chapters.map(ch => ch.getBoundingClientRect());
    const state = chapterState(rects, readingLine / .46);
    const chapter = chapters[state.index];
    const visual = Number(chapter.dataset.visual);
    frames.forEach((item,i)=>{ item.hidden = i !== visual; });
    const progress = (visual + state.progress) / frames.length;
    positionTravelers(frames[visual], reduced.matches ? .8 : progress);
    frames[visual].querySelectorAll("[data-terrain-tile]").forEach((tile,i)=> {
      const start = Math.min(4, Math.floor(state.progress * 5));
      tile.querySelector("polygon").style.fill = i >= start && i < start + 3 ? "var(--blue)" : "var(--paper)";
    });
  }
  function requestDetail() { if (!frame && visible && !document.hidden) frame=requestAnimationFrame(renderDetail); }
  new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;requestDetail();},{rootMargin:"100px"}).observe(detail);
  addEventListener("scroll", requestDetail, {passive:true});
  addEventListener("resize", requestDetail, {passive:true});
  reduced.addEventListener("change", requestDetail);
  document.fonts?.ready.then(requestDetail);
}
