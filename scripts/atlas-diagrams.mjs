import { archiveDiagrams, archiveTitles } from "./archive-diagrams.mjs";
const B = "#1735ff";
const number = (n) => Math.round(n * 100) / 100;
const points = (list) => list.map((p) => p.map(number).join(",")).join(" ");
function tile(x, y, w = 84, h = 42, d = 13, filled = false, cls = "") {
  return `<g class="iso-tile ${cls}"><polygon points="${points([
    [x, y],
    [x + w, y],
    [x + w + 32, y - h],
    [x + 32, y - h],
  ])}" fill="${filled ? B : "var(--diagram-paper, #fff)"}"/><path d="M${x},${y}v${d}h${w}l32,-${h}v-${d}M${x + w},${y}v${d}" fill="none"/><path d="M${x + w},${y}l32,-${h}" fill="none"/></g>`;
}
function memory(x = 160, y = 268, cols = 6, rows = 3, active = [2, 8, 10]) {
  let out = "";
  const w = 44,
    h = 22;
  for (let r = rows - 1; r >= 0; r--)
    for (let c = 0; c < cols; c++)
      out += tile(
        x + c * w + r * 32,
        y - r * h,
        w,
        h,
        10,
        active.includes(r * cols + c),
      );
  return `<g class="memory-grid">${out}</g>`;
}
function chip(x = 280, y = 410, size = 120, label = "") {
  const h = size / 2,
    s = 27;
  let pins = "";
  for (let i = 12; i < size; i += 12) {
    pins += `<path d="M${x + i},${y + 12}v13M${x + i + s},${y - h - 3}v-12M${x - 4 + i / 2},${y - i / 2 + 3}l-13,0M${x + size + s + 3 - i / 2},${y - h + i / 2 + 3}h13"/>`;
  }
  return `<g class="chip">${pins}${tile(x, y, size, h, 12)}<polygon fill="${B}" points="${points(
    [
      [x + 28, y - 8],
      [x + size - 12, y - 8],
      [x + size + 8, y - h + 12],
      [x + 48, y - h + 12],
    ],
  )}"/><path d="M${x + 14},${y - 3}l29,-${h - 8}h${size - 30}" fill="none"/>${label ? `<text x="${x + size / 2 + 16}" y="${y + 57}" text-anchor="middle">${label}</text>` : ""}</g>`;
}
function line(d, cls = "") {
  return `<path class="${cls}" d="${d}" fill="none"/>`;
}
function arrow(d) {
  return `<path d="${d}" fill="none" marker-end="url(#ARROW)"/>`;
}
function label(x, y, t, anchor = "start") {
  return `<text x="${x}" y="${y}" text-anchor="${anchor}">${t}</text>`;
}
function route(id, d) {
  return `<path id="${id}" class="flow-route" d="${d}" fill="none"/><g data-traveler="${id}" class="traveler"><rect x="-7" y="-5" width="14" height="10" fill="${B}" stroke="none"/></g>`;
}
function boxOutput() { return `<rect x="265" y="353" width="170" height="72" fill="var(--diagram-paper, #fff)"/><text x="283" y="397">Suggestion pipeline</text>`; }
function nightSky() {
  return `<g stroke="#c3caff"><path d="M315 85l42-31 49 46 58-39 45 45" stroke-dasharray="3 7"/><circle cx="450" cy="123" r="106" stroke-dasharray="2 9"/><path d="M340 123h220m-110-110v220" stroke-dasharray="2 9"/></g>${[[315,85],[357,54],[406,100],[464,61],[509,106],[265,73],[566,157],[367,162],[535,31]].map(([x,y],i)=>`<g data-personal-star="${i}" transform="translate(${x} ${y})"><path d="M-4 0h8M0-4v8"/><circle r="1.5" fill="${B}"/></g>`).join("")}<circle cx="531" cy="77" r="27" fill="var(--diagram-paper, #fff)"/><path d="M537 51q-25 29 5 50"/><circle cx="519" cy="68" r="4"/><circle cx="527" cy="88" r="3"/>`;
}
function telescope(x,y) {
  return `<g transform="translate(${x} ${y})"><path d="M0 5v30m-7 0h14M0 28l-67 132M0 28l57 132M0 28l7 132M-42 112h78"/><circle r="12" fill="var(--diagram-paper, #fff)"/><g data-telescope><path d="M-65 5L55-115 82-88-38 32z" fill="var(--diagram-paper, #fff)"/><ellipse cx="69" cy="-102" rx="20" ry="9" transform="rotate(45 69 -102)" fill="${B}"/><path d="M-58 13l22 22m-12-11-26 26-11-11 26-26M-11-46l27 27M-3-30 0-9"/><path d="M-29-25 49-103" stroke="#a2afff"/></g></g>`;
}
function openBook() {
  return `<g><path d="M75 423l70 15 71-15v61l-71 15-70-15z" fill="var(--diagram-paper, #fff)"/><path d="M145 438v61M88 442l43 10m-43 6 43 10m28-16 43-10m-43 26 43-10"/></g>`;
}
const diagrams = {
  ...archiveDiagrams,
  boot(id) {
    return `${["TF-A", "U-Boot", "Bao", "Bare-metal guest"].map((name,i)=>`<rect x="200" y="${40+i*115}" width="260" height="70" fill="var(--diagram-paper, #fff)"/>${label(330, 82+i*115, name, "middle")}${i<3?arrow(`M330 ${113+i*115}v39`):""}`).join("")}${route(id+"-boot", "M330 112V382")}${label(330, 515, "Completed execution-environment milestone", "middle")}`;
  },
  taskgraph(id) {
    return `<g>${label(70,65,"Implemented dependency scheduler")}${label(110,135,"Task A")}${label(400,135,"Task B")}<circle cx="140" cy="180" r="26"/><circle cx="430" cy="180" r="26"/>${arrow("M160 202L270 302")}${arrow("M410 202L308 302")}<circle cx="290" cy="330" r="29"/>${label(335,337,"Task C waits for A + B")}<rect x="100" y="425" width="400" height="65"/>${label(300,450,"Ready queue", "middle")}${label(300,478,"0 outstanding dependencies", "middle")}${route(id+"-dependency","M140 180L290 330V423")}</g>`;
  },
  quorum(id) {
    return `${label(70,55,"Target: durable workflow coordination")}${[100,270,440].map((x,i)=>`<rect x="${x}" y="110" width="120" height="85"/>${label(x+60,145,"Metadata", "middle")}${label(x+60,171,String.fromCharCode(65+i),"middle")}`).join("")}${line("M220 150H270M390 150H440")}${label(325,245,"2 of 3 nodes to commit", "middle")}${arrow("M325 260v66")}<rect x="110" y="345" width="430" height="130"/>${label(325,382,"Worker artifact replicas", "middle")}${label(325,420,"Inputs + outputs on worker storage", "middle")}${route(id+"-commit","M160 151H325V338")}`;
  },
  manifest(id) {
    return `<rect x="70" y="75" width="240" height="340"/>${label(93,116,"DAEMON.yml")}${line("M93 135h192")}${label(93,176,"commands:")}${label(108,211,"token")}${label(108,246,"args + types")}${label(108,281,"limits")}${label(93,337,"telemetry:")}${label(108,371,"keys · types")}${arrow("M315 235h58")}<rect x="385" y="170" width="190" height="130"/>${label(480,213,"Orchestrator", "middle")}${label(480,255,"READ_MANIFEST", "middle")}${route(id+"-manifest","M315 235H380")}${label(70,480,"Firmware → manifest + dispatcher")}`;
  },
  comparison(id) {
    return `${label(325,60,"Controlled monitoring evaluation", "middle")}<rect x="65" y="110" width="220" height="190"/><rect x="365" y="110" width="220" height="190"/>${label(175,155,"Baseline", "middle")}${label(175,205,"Agent monitor", "middle")}${label(475,155,"History selector", "middle")}${label(475,205,"+ agent monitor", "middle")}${arrow("M175 304v64h120")}${arrow("M475 304v64H355")}<rect x="140" y="405" width="370" height="75"/>${label(325,450,"No advantage observed", "middle")}${route(id+"-compare","M475 305V368H325V400")}`;
  },

  memory(id) {
    return `<g class="workload-cloud">${tile(205, 96, 65, 32, 10)}${tile(323, 74, 65, 32, 10)}${tile(428, 105, 65, 32, 10)}${tile(150, 153, 65, 32, 10)}${tile(284, 140, 65, 32, 10, true)}${tile(398, 165, 65, 32, 10)}</g>${arrow("M205 177v23q0 15 15 15h105v27")}${memory()}${arrow("M335 300v37")}${chip(272, 428, 126)}${label(42, 118, "Work")}${line("M90 113h60")}${label(42, 267, "Memory")}${line("M104 263h36")}${label(42, 420, "Compute")}${line("M111 415h131")}${route(id + "-work", "M330 159 V231 L335 276 V365")}${label(500, 480, "a finite working set", "end")}`;
  },
  hardware(id) {
    return `${tile(105, 263, 90, 44, 14, true)}${label(156, 315, "Workload", "middle")}<g data-processor="0">${chip(388, 133, 88, "Device A")}</g><g data-processor="1">${chip(388, 290, 88, "Device B")}</g><g data-processor="2">${chip(388, 447, 88, "Device C")}</g>${arrow("M230 242h50q18 0 18 -18V115h62")}${arrow("M230 242h54q14 0 14 14v12h62")}${arrow("M230 242h48q20 0 20 20v163h62")}<path id="${id}-map-a" d="M228 242 H280 Q298 242 298 224 V115 H358" stroke="none"/><path id="${id}-map-c" d="M228 242 H278 Q298 242 298 262 V425 H358" stroke="none"/>${route(id + "-map", "M228 242 H284 Q298 242 298 256 V268 H358")}${label(70, 67, "One workload")}${label(70, 91, "Different hardware")}${line("M70 111h148")}<g data-diagram-phase="1">${label(70, 530, "TF-A → U-Boot → Bao → Guest")}</g>`;
  },
  distributed(id) {
    let nodes = [
      [320, 77],
      [210, 155],
      [430, 155],
      [155, 255],
      [300, 255],
      [470, 255],
    ];
    return `${label(70, 40, "Target architecture · in development")}${line("M320 88L210 144M320 88L430 144M210 166L155 244M210 166L300 244M430 166L300 244M430 166L470 244")}${nodes.map(([x, y], i) => `<circle data-task-node="${i}" cx="${x}" cy="${y}" r="12" fill="${i === 0 ? B : "var(--diagram-paper, #fff)"}"/>`).join("")}${[120, 280, 440].map((x, i) => `<g class="worker ${i === 1 ? "worker-failed" : ""}">${tile(x, 397, 86, 39, 25)}<path d="M${x + 12} 409h24m14 0h12"/>${label(x + 48, 487, "Worker " + String.fromCharCode(65 + i), "middle")}${i === 1 ? `<path d="M${x + 32} 354l18 18m0 -18l-18 18"/>` : ""}</g>`).join("")}${arrow("M155 267v70")}${arrow("M300 267v70")}${arrow("M470 267v70")}${line("M326 424q0 37 38 37h63q36 0 36 -38", "recovery-route")}${route(id + "-recovery", "M326 424 Q326 461 364 461 H427 Q463 461 463 423")}`;
  },
  keyboard(id) {
    return `<g data-diagram-phase="0,1,2"><rect x="45" y="190" width="145" height="100"/>${label(62, 224, "Keystroke")}${label(62, 253, "Current request")}</g><g data-diagram-phase="0,2"><rect x="265" y="175" width="175" height="135"/>${label(284, 207, "On-device context")}<path d="M286 232h130m-130 22h110m-110 22h123"/></g><g data-diagram-phase="1"><path d="M105 190v-74h219v42" stroke-dasharray="5 6"/>${label(105, 85, "Superseded request")}<path d="M308 104l29 29m0-29l-29 29"/>${label(369, 123, "Cancel")}</g>${arrow("M193 240h67")}${route(id + "-request", "M193 240 H260")}<g data-diagram-phase="2"><path d="M440 245h45v144H265"/>${boxOutput()}${route(id + "-response", "M440 245 H485 V389 H435")}</g>${label(70, 476, "Prioritize · retrieve · respond")}${label(70, 510, "60–80 ms pipeline budget")}`;
  },
  terrain(id) {
    let mesh = "";
    const project = (x, y, z) => [
      85 + x * 43 + y * 19,
      365 - x * 4 - y * 20 - z,
    ];
    let heights = [];
    for (let y = 0; y < 9; y++) {
      let row = [];
      for (let x = 0; x < 10; x++) {
        let z =
          70 * Math.exp(-((x - 5) ** 2 + (y - 4) ** 2) / 7) +
          32 * Math.exp(-((x - 2) ** 2 + (y - 6) ** 2) / 3);
        row.push(z);
      }
      heights.push(row);
    }
    for (let y = 0; y < 9; y++) {
      mesh += `<polyline points="${points(heights[y].map((z, x) => project(x, y, z)))}" fill="none"/>`;
    }
    for (let x = 0; x < 10; x++) {
      mesh += `<polyline points="${points(heights.map((row, y) => project(x, y, row[x])))}" fill="none"/>`;
    }
    let tiles = "";
    for (let x = 0; x < 7; x++)
      tiles += `<g data-terrain-tile="${x}">${tile(112 + x * 57, 455 - x * 5, 43, 22, 8, x > 1 && x < 5)}</g>`;
    return `<g class="terrain-mesh">${mesh}</g><path id="${id}-flight" class="flight-route" d="M120 220 Q250 76 505 143" fill="none"/><g data-traveler="${id}-flight" data-plane class="plane"><path d="M0 -16l4 14 18 6v4L4 5l-1 12H-3L-4 5l-18 3V4l18-6z" fill="${B}" stroke="none"/></g>${tiles}${label(70, 64, "40+ GB terrain · offline")}${label(93, 506, "Current working set · 30 FPS")}`;
  },
  evidence(id) {
    return `<g data-evidence-stage="0"><rect x="40" y="85" width="170" height="100"/><path d="M60 115h125m-125 22h95m-95 22h113"/>${label(40, 65, "Agent actions")}</g><g data-evidence-stage="1"><rect x="275" y="85" width="190" height="100"/>${label(295, 120, "History selector")}${label(295, 151, "Relevant context")}</g><g data-evidence-stage="2"><rect x="275" y="300" width="190" height="105"/>${label(295, 337, "Agent monitor")}${label(295, 370, "Safety assessment")}</g>${arrow("M213 135h58")}${arrow("M370 188v108")}${route(id + "-history", "M213 135 H270")}${route(id + "-monitor", "M370 188 V296")}<g><path d="M75 305h105v99H75zM90 330h74m-74 20h57m-57 20h67"/>${label(45, 440, "Current action")}${arrow("M183 355h88")}</g>${label(275, 460, "Compare with baseline")}${label(275, 487, "Controlled ablations")}`;
  },
  navigation(id) {
    return `<g stroke="#c7ccdf"><path d="M90 140h450v285H90zM180 140v285m90-285v285m90-285v285m90-285v285M90 235h450M90 330h450"/><path d="M270 235h90v95h-90z" fill="#e6e8ef" stroke="none"/></g>${label(90, 100, "PointNav environment")}${label(297, 275, "Obstacle", "middle")}<path d="M135 377h90V187h180v95" stroke="#b3bad8" stroke-dasharray="5 6"/><path data-nav-loop d="M405 282v95h-90v-47h90v47h-90v-47h90" stroke-width="2"/><circle data-nav-revisit cx="405" cy="330" r="17" stroke-dasharray="3 4"/><path data-nav-replan d="M405 330h90V187" stroke-width="2" stroke-dasharray="6 5"/><circle cx="135" cy="377" r="6" fill="${B}"/>${label(110, 453, "Start")}<circle cx="495" cy="187" r="13"/><circle cx="495" cy="187" r="4" fill="${B}"/>${label(475, 157, "Goal")}<path id="${id}-nav" stroke="none" d="M135 377H225V187H405V377H315V330H405V377H315V330H405H495V187"/><g data-traveler="${id}-nav"><circle r="8" fill="${B}" stroke="var(--diagram-paper, #fff)" stroke-width="2"/></g><g data-nav-step="0">${label(90, 500, "Revisits")}</g><g data-nav-step="1">${label(270, 500, "Detect loop")}</g><g data-nav-step="2">${label(440, 500, "Replan")}</g>`;
  },
  robotics(id) {
    return `<g data-diagram-phase="0"><rect x="55" y="110" width="150" height="186" fill="var(--diagram-paper, #fff)"/><path d="M75 151h111M75 174h94M75 206h100M75 228h77M75 251h91"/><rect x="71" y="126" width="14" height="9" fill="${B}"/>${label(55, 327, "Capability manifest")}</g><g data-diagram-phase="1"><rect x="270" y="182" width="133" height="100" rx="3" fill="var(--diagram-paper, #fff)"/><rect x="313" y="207" width="40" height="39" fill="${B}"/><rect x="280" y="192" width="17" height="28"/><rect x="365" y="192" width="25" height="14"/><path d="M281 268h111m-103 0v-9m12 9v-9m12 9v-9m12 9v-9m12 9v-9m12 9v-9m12 9v-9m12 9v-9m12 9v-9"/><circle cx="280" cy="272" r="3"/><circle cx="393" cy="272" r="3"/>${label(270, 316, "Raspberry Pi 4B")}</g>${arrow("M208 171h24q14 0 14 14v43h20")}${route(id + "-manifest", "M208 171 H232 Q246 171 246 185 V228 H266")}${arrow("M405 230h34q18 0 18 18v55")}${route(id + "-command", "M405 230 H439 Q457 230 457 248 V304")}${label(427, 206, "TCP / Serial")}<g data-diagram-phase="2"><path d="M425 450h145v19H425z" fill="var(--diagram-paper, #fff)"/><path d="M460 450v-55l-37-53 18-14 43 57v65" fill="var(--diagram-paper, #fff)"/><circle cx="445" cy="340" r="15" fill="var(--diagram-paper, #fff)"/><g data-robot-arm><path d="M437 331l63-67 18 16-64 68" fill="var(--diagram-paper, #fff)"/><circle cx="509" cy="274" r="11" fill="var(--diagram-paper, #fff)"/><g data-robot-gripper><path d="M509 274l40 22v29m-14-14v30l9 8m19-38v30l-9 8"/><path d="M535 366l17-8 17 8-17 8zM535 366v18l17 8 17-8v-18M552 374v18" fill="${B}"/></g></g>${label(437, 501, "Device action")}</g>`;
  },
  writing(id) {
    return `<path d="M110 125l193 24 195-25v275l-195 23-193-23z" fill="var(--diagram-paper, #fff)"/><path d="M303 149v273M110 399l-13 15 206 27 208-29-13-13M97 414v15l206 27 208-29v-15" fill="none"/><path d="M140 174l132 16m-132 18l132 16m-132 18l132 16m-132 18l132 16m-132 18l132 16m-132 18l132 16M334 188l131-16m-131 50l131-16m-131 50l131-16m-131 50l131-16m-131 50l131-16m-131 50l131-16" stroke="#bdc4fa"/><path data-draw-stroke d="M140 174l132 16" stroke-width="2"/><path data-draw-stroke d="M140 208l132 16" stroke-width="2"/><path data-draw-stroke d="M140 242l132 16" stroke-width="2"/><path data-draw-stroke d="M334 188l131-16" stroke-width="2"/><path data-draw-stroke d="M334 222l131-16" stroke-width="2"/>`;
  },
  portrait(id) {
    return `${nightSky()}<path d="M54 380h342l193 65H172zM172 445v23l417-1v-22M75 388v115m490-38v38" stroke="#a2afff"/><g><path d="M76 193h225l-12 154H64z" fill="var(--diagram-paper, #fff)"/><path d="M91 211h192l-9 113H82z"/><path d="M93 233h40m-40 20h90m-90 20h63m-63 20h108M226 232h37m-39 20h35m-37 20h35"/><path d="M64 347l225 0 52 38-230 19zM111 404l230-19v11l-230 20zM167 347v26m35-26v26"/></g>${telescope(434,291)}${openBook()}${chip(287,477,85)}<g transform="translate(549 478)"><circle r="24" fill="var(--diagram-paper, #fff)"/><path d="M-11-21Q12 0 7 23M-16-18Q7 0 2 23"/></g>${route(id + "-code", "M250 280V340H335V425")}`;
  },
  personal(id) {
    return `${nightSky()}${telescope(362,315)}${openBook()}<path d="M87 500h450" stroke="#c3caff"/><path id="${id}-orbit" d="M300 125C300 20 575 20 575 125S300 230 300 125" stroke="none"/><g data-traveler="${id}-orbit"><circle r="4" fill="${B}" stroke="none"/></g>`;
  },
};
export function diagram(kind = "memory", id = "diagram") {
  const body = (diagrams[kind] || diagrams.memory)(id).replaceAll(
    "url(#ARROW)",
    `url(#${id}-arrow)`,
  );
  const titles = {
    ...archiveTitles,
    boot: "TF-A, U-Boot, Bao, and a running bare-metal guest",
    taskgraph: "Tasks A and B must complete before task C becomes ready",
    quorum: "Planned metadata quorum and separately replicated task artifacts",
    manifest: "Firmware capability manifest read by the orchestrator",
    comparison: "Controlled comparison found no advantage for the tested history selector",
    memory: "Workloads, a finite memory grid, and a processor",
    hardware: "A workload mapped to different hardware",
    distributed: "A task graph and recovery between workers",
    keyboard: "A keystroke and context retrieval",
    terrain: "An aircraft route above selectively loaded terrain tiles",
    evidence: "Selected agent history and current actions supplied to a safety monitor",
    navigation: "PointNav: repeated visits around an obstacle, loop detection from trajectory history, and a new route to the goal",
    personal: "A telescope, books, a moon, and a stylized star field",
    portrait: "A personal workbench with a terminal, processor, books, cricket ball, and telescope beneath the night sky",
    writing: "An open notebook with draft lines",
    robotics:
      "Firmware capabilities routed through a Raspberry Pi to a robot gripper",
  };
  return `<svg class="atlas-diagram diagram-${kind}" viewBox="0 0 650 550" fill="none" stroke="currentColor" stroke-width="1.25" stroke-linejoin="round" role="img" aria-labelledby="${id}-title"><title id="${id}-title">Conceptual illustration: ${titles[kind] || titles.memory}</title><defs><marker id="${id}-arrow" markerWidth="7" markerHeight="7" refX="6" refY="3" orient="auto"><path d="M1 1l5 2-5 2" fill="none" stroke="currentColor" stroke-width="1"/></marker></defs>${body}</svg>`;
}
