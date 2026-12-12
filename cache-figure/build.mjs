// Fig: how a cache works — a reading bench with a small near rack (cache, 4 lines, LRU)
// and a far tray of 16 tiles (main memory) reached by a shuttle on a lead screw.
// Build: node build.mjs [--light]
import { writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const SKILL = "/root/.claude/plugins/synced/1a899500-df89-460b-a2f1-5b84b4053f3a_987573be-6ed3-497c-b0a6-6e05197a3242/anatomy/skills/anatomy";
const k = await import(`${SKILL}/kit/iso-kit.mjs`);
const G = await import(`${SKILL}/kit/lathe.mjs`);
const { kitScript } = await import(`${SKILL}/scripts/inline-kit.mjs`);

const HERE = dirname(fileURLToPath(import.meta.url));
const theme = process.argv.includes("--light") ? "light" : "dark";

// ---------- truth: the model ----------
const HIT_NS = 1;     // an L1/L2-class cache hit: about a nanosecond
const MISS_NS = 100;  // a trip to DRAM main memory: about 100 ns
const LINES = 4;      // cache lines in this toy cache
const KEYS = "ABCDEFGHIJKLMNOP".split(""); // 16 blocks in main memory

// ---------- world layout (x, y on the floor, z up) ----------
const WIDTH = 640, HEIGHT = 350;
const PLATE = { x: -182, y: -60, w: 366, d: 120, r: 8 };
const PLATE_H = 12, FOOT_H = 5;

const CPU = { x: -170, y: -30, w: 36, d: 60, r: 3 };
const CPU_H = 24;
const LAMP = [-152, -12];

const RACK = { x: -124, y: -46, w: 40, d: 92, r: 3 };
const RACK_H = 10;
const TILE_W = 18, TILE_D = 15, TILE_H = 4;
const SLOT_X = -120;                              // slot tile x
const SLOT_Y = [-41, -19, 3, 25];                 // slot tile y
const PIP_X = [-97.5, -92.5, -87.5];                  // LRU age pips on the rack top

const RAIL_FROM = -82, RAIL_TO = 82;
const RAIL_Y = [-13, 9];
const SCREW_Z = 5.2, SCREW_R = 1.7;
const SHUTTLE = { x: -14, y: -17, w: 28, d: 34, r: 2.5 };
const SH_Z0 = 6.4, SH_Z1 = 12.4;
const HOME = -64, FAR = 62;                       // shuttle travel along x

const MOTOR = { x: 84, y: -12, w: 16, d: 24, r: 2 };
const MOTOR_H = 18;

const RAM = { x: 106, y: -48, w: 70, d: 96, r: 4 };
const RAM_H = 8;
const RAM_TW = 13, RAM_TD = 18;
const ramTile = (i) => ({ x: RAM.x + 4 + (i % 4) * 16, y: RAM.y + 5 + Math.floor(i / 4) * 22, w: RAM_TW, d: RAM_TD, r: 1 });

const DIAL = [-146, 44];
const DIAL_R = 12, DIAL_Z = 24, DIAL_H = 5;
const DIAL_TOP = DIAL_Z + DIAL_H;
const DIAL_FROM = -Math.PI * 5 / 6, DIAL_SPAN = Math.PI * 5 / 3; // 0..100 ns over 300°

const P = k.fitProjection(
  [...k.boxCorners(PLATE, -PLATE_H - FOOT_H, 0), [CPU.x, CPU.y, CPU_H + 4], [DIAL[0], DIAL[1], DIAL_TOP + 2], [RAM.x + RAM.w, RAM.y, RAM_H + 4]],
  WIDTH, HEIGHT, { pad: 22, azimuth: 58 },
);

const at = (p) => k.iso(p, P);
const S = (paths, style) => k.solidSvg(paths, style);
const L = (d, style) => k.lineSvg(d, style);
const D = (pts, style) => k.dotsSvg(pts, style);
const depth = (x, y) => k.depthOf([x, y, 0], P);
const byDepth = (list, xy) => [...list].sort((a, b) => depth(...xy(a)) - depth(...xy(b)));

// ---------- parts ----------
function plate() {
  const out = [`<path class="iso-halo" d="${k.haloOf(PLATE, -PLATE_H - FOOT_H, PLATE_H, P)}"/>`];
  for (const [x, y] of byDepth(k.corners(PLATE, 20), (p) => p)) {
    out.push(S(k.cylinder(x, y, 7, -PLATE_H - FOOT_H, 1.6, P, 28), { tone: "lo" }));
    out.push(S(k.cylinder(x, y, 5.4, -PLATE_H - FOOT_H + 1.6, FOOT_H - 1.6, P, 28), { tone: "mid" }));
  }
  out.push(S(k.slabOf(PLATE, -PLATE_H, PLATE_H, P, 8, 1.4), { tone: "mid", inner: L(k.sideSeam(PLATE, -5, P, 8), { tone: "faint" }) }));
  out.push(L(k.planOutline(k.insetPlan(PLATE, 5), 0, P), { tone: "lo" }));
  const screws = k.corners(PLATE, 10);
  out.push(L(screws.map(([x, y]) => k.ring(x, y, 2.2, 0, P, 16)).join(""), { tone: "lo" }));
  out.push(D(screws.map(([x, y]) => at([x, y, 0])), { size: 0.5 }));
  // distance ruler in front of the rail: distance is latency
  const strip = { x: RAIL_FROM, y: 30, w: RAIL_TO - RAIL_FROM + 20, d: 7, r: 1 };
  out.push(S(k.slabOf(strip, 0, 0.6, P, 3), { tone: "lo", crease: "none" }));
  const ticks = k.topTicks(strip.x + 4, strip.x + strip.w - 4, 4, 5, strip.y + 0.8, 0.6, [2, 3.8], P);
  out.push(L(ticks.minor, { tone: "lo" }), L(ticks.major, { tone: "mid" }));
  out.push(D([at([strip.x + 2, strip.y + 3.5, 0.6]), at([strip.x + strip.w - 2, strip.y + 3.5, 0.6])], { size: 0.45 }));
  // label plate under the processor with three rule lines
  const label = { x: -176, y: 38, w: 22, d: 14, r: 1 };
  out.push(S(k.slabOf(label, 0, 0.6, P, 3, 0.3), { tone: "lo", crease: "none" }));
  out.push(L([0, 1, 2].map((i) => k.lineOnTop([label.x + 3, label.y + 4 + i * 3], [label.x + label.w - 3 - i * 4, label.y + 4 + i * 3], 0.6, P)).join(""), { tone: "faint", free: true }));
  return out.join("");
}

function processor() {
  const out = [`<path class="iso-halo" d="${k.haloOf(k.insetPlan(CPU, -2), 0, 0.1, P)}" style="filter:blur(3px)"/>`];
  out.push(S(k.slabOf(k.insetPlan(CPU, -2), 0, 3, P, 4, 0.5), { tone: "mid" }));
  out.push(S(k.slabOf(CPU, 3, CPU_H - 3, P, 4, 0.9), { tone: "hi", crease: "lo", inner: L(k.sideSeam(CPU, 12, P, 4), { tone: "faint" }) }));
  // heat-spreader lid with a groove and corner screws
  out.push(L(k.planOutline(k.insetPlan(CPU, 4), CPU_H, P, 3), { tone: "lo" }));
  const fins = { x: CPU.x + 8, y: CPU.y + 26, w: 20, d: 26, r: 1 };
  out.push(S(k.slabOf(fins, CPU_H, 1, P, 2), { tone: "mid", crease: "lo" }));
  out.push(L([0, 1, 2, 3, 4, 5].map((i) => k.lineOnTop([fins.x, fins.y + 3 + i * 4], [fins.x + fins.w, fins.y + 3 + i * 4], CPU_H + 1, P)).join(""), { tone: "lo" }));
  out.push(D(k.corners(CPU, 2.4).map(([x, y]) => at([x, y, CPU_H])), { size: 0.45 }));
  // the request lamp: lights when a value is delivered
  out.push(S(k.cylinder(LAMP[0], LAMP[1], 5.2, CPU_H, 1.4, P, 32), { tone: "mid" }));
  out.push(`<g data-part="lamp">${S(k.cylinder(LAMP[0], LAMP[1], 3.6, CPU_H + 1.4, 1.8, P, 28), { tone: "mid" })}</g>`);
  out.push(`<g data-part="lamp-on" style="opacity:0">${S(k.cylinder(LAMP[0], LAMP[1], 3.6, CPU_H + 1.4, 1.8, P, 28), { tone: "hi", lit: true })}</g>`);
  // a short bus from processor to the rack: a ribbon of three traces on the plate
  for (const y of [-6, 0, 6]) out.push(L(k.lineOnTop([CPU.x + CPU.w + 2, y], [RACK.x, y], 0, P), { tone: "lo" }));
  return out.join("");
}

function rack() {
  const out = [`<path class="iso-halo" d="${k.haloOf(RACK, 0, 0.1, P)}" style="filter:blur(3px)"/>`];
  out.push(S(k.slabOf(RACK, 0, RACK_H, P, 4, 0.8), { tone: "mid", inner: L(k.sideSeam(RACK, 4, P, 4), { tone: "faint" }) }));
  SLOT_Y.forEach((y, i) => {
    const seat = { x: SLOT_X - 1.5, y: y - 1.5, w: TILE_W + 3, d: TILE_D + 3, r: 1.2 };
    out.push(L(k.planOutline(seat, RACK_H, P, 3), { tone: "lo" }));
    PIP_X.forEach((x, j) => {
      out.push(L(k.ring(x, y + TILE_D / 2, 1.9, RACK_H, P, 16), { tone: "faint" }));
      out.push(`<g data-pip="${i}-${j}" style="opacity:0">${D([at([x, y + TILE_D / 2, RACK_H])], { size: 1.5, tone: "hi" })}</g>`);
    });
  });
  out.push(D([at([RACK.x + 3, RACK.y + 3, RACK_H]), at([RACK.x + 3, RACK.y + RACK.d - 3, RACK_H]), at([RACK.x + RACK.w - 3, RACK.y + 3, RACK_H]), at([RACK.x + RACK.w - 3, RACK.y + RACK.d - 3, RACK_H])], { size: 0.45 }));
  return out.join("");
}

const tileSvg = (plan, z, h, letter, { lit = false, part, size = 8 } = {}) => {
  const top = z + h;
  const cx = plan.x + plan.w / 2, cy = plan.y + plan.d / 2;
  return [
    S(k.slabOf(plan, z, h, P, 3, 0.5), { tone: "hi", crease: "lo", lit }),
    `<text class="iso-face-text" data-tone="${lit ? "hi" : "mid"}" ${part ? `data-letter="${part}"` : ""} transform="${k.topMatrix([cx, cy + size * 0.36], top, P, "x")}" font-size="${size}" text-anchor="middle" style="direction:ltr">${letter}</text>`,
  ].join("");
};

function slots() {
  const out = [];
  SLOT_Y.forEach((y, i) => {
    const plan = { x: SLOT_X, y, w: TILE_W, d: TILE_D, r: 1 };
    out.push(`<g data-slot="${i}" style="opacity:0">${tileSvg(plan, RACK_H, TILE_H, "", { part: `s${i}` })}` +
      `<path class="iso-line" data-tone="lit" data-flash="s${i}" style="opacity:0;stroke-width:1" d="${k.planOutline(k.insetPlan(plan, -1.2), RACK_H, P, 3)}"/></g>`);
  });
  return out.join("");
}

const rodFrame = G.frameAlong([RAIL_FROM - 2, 0, SCREW_Z], [1, 0, 0]);
function railsBack() {
  const out = [];
  for (const y of RAIL_Y) {
    out.push(S(k.slabOf({ x: RAIL_FROM, y, w: RAIL_TO - RAIL_FROM, d: 4, r: 1 }, 0, 3, P, 3, 0.4), { tone: "mid" }));
    out.push(D([RAIL_FROM + 5, 0, RAIL_TO - 5].map((x) => at([x, y + 2, 3])), { size: 0.4 }));
  }
  // end block for the lead screw at the cache end
  out.push(S(k.slabOf({ x: RAIL_FROM - 6, y: -16, w: 5, d: 30, r: 1.2 }, 0, 9, P, 3, 0.5), { tone: "mid" }));
  out.push(D([at([RAIL_FROM - 3.5, -12, 9]), at([RAIL_FROM - 3.5, 10, 9])], { size: 0.45 }));
  // lead screw: a turned rod with thread rings
  const len = MOTOR.x - (RAIL_FROM - 2);
  out.push(S(G.disc(0, len, SCREW_R, rodFrame, P), { tone: "mid", crease: "none",
    inner: L(Array.from({ length: Math.floor(len / 2.4) }, (_, i) => G.arcOf(rodFrame, 1.2 + i * 2.4, SCREW_R, P)).join(""), { tone: "lo" }) }));
  return out.join("");
}

function motor() {
  const out = [];
  out.push(S(k.slabOf(k.insetPlan(MOTOR, -2), 0, 2.5, P, 3, 0.4), { tone: "lo" }));
  out.push(S(k.slabOf(MOTOR, 2.5, MOTOR_H - 2.5, P, 3, 0.7), { tone: "mid",
    inner: L([6, 9, 12].map((z) => k.sideSeam(MOTOR, z, P, 3)).join(""), { tone: "lo" }) }));
  out.push(L(k.planOutline(k.insetPlan(MOTOR, 3), MOTOR_H, P, 3), { tone: "faint" }));
  out.push(D(k.corners(MOTOR, 2.5).map(([x, y]) => at([x, y, MOTOR_H])), { size: 0.45 }));
  const cap = [MOTOR.x + MOTOR.w / 2, 0];
  out.push(S(k.cylinder(cap[0], cap[1], 4, MOTOR_H, 2, P, 24), { tone: "mid" }));
  out.push(L(k.knurl(cap[0], cap[1], 4, MOTOR_H, MOTOR_H + 2, 24, P), { tone: "lo" }));
  return out.join("");
}

function shuttle() {
  const out = [`<path class="iso-halo" d="${k.haloOf(k.insetPlan(SHUTTLE, 2), 3, 0.1, P)}" style="filter:blur(3px)"/>`];
  // four bushings riding the rails
  for (const [x, y] of byDepth([[-9, RAIL_Y[0] + 2], [9, RAIL_Y[0] + 2], [-9, RAIL_Y[1] + 2], [9, RAIL_Y[1] + 2]], (p) => p))
    out.push(S(k.cylinder(x, y, 3, 3, SH_Z0 - 3, P, 18), { tone: "lo" }));
  // nut block around the screw
  out.push(S(k.slabOf({ x: -5, y: -4, w: 10, d: 8, r: 1 }, 3, SH_Z0 - 3, P, 2), { tone: "mid", crease: "none" }));
  out.push(S(k.slabOf(SHUTTLE, SH_Z0, SH_Z1 - SH_Z0, P, 4, 0.7), { tone: "mid", inner: L(k.sideSeam(SHUTTLE, SH_Z0 + 2.4, P, 4), { tone: "faint" }) }));
  const bed = { x: -10, y: -9, w: 20, d: 18, r: 1.2 };
  out.push(L(k.planOutline(bed, SH_Z1, P, 3), { tone: "lo" }));
  out.push(D(k.corners(SHUTTLE, 2.4).map(([x, y]) => at([x, y, SH_Z1])), { size: 0.45 }));
  // cargo: the fetched copy, the one lit part
  out.push(`<g data-part="cargo" style="opacity:0">${tileSvg({ x: -9, y: -7.5, w: TILE_W, d: TILE_D, r: 1 }, SH_Z1, TILE_H, "", { lit: true, part: "cargo" })}</g>`);
  return out.join("");
}

function memory() {
  const out = [`<path class="iso-halo" d="${k.haloOf(RAM, 0, 0.1, P)}" style="filter:blur(3px)"/>`];
  out.push(S(k.slabOf(RAM, 0, RAM_H, P, 6, 0.9), { tone: "mid", inner: L(k.sideSeam(RAM, 3, P, 6), { tone: "faint" }) }));
  out.push(L(k.planOutline(k.insetPlan(RAM, 2), RAM_H, P, 4), { tone: "faint" }));
  const order = byDepth(KEYS.map((_, i) => i), (i) => { const t = ramTile(i); return [t.x + t.w / 2, t.y + t.d / 2]; });
  for (const i of order) {
    const plan = ramTile(i);
    out.push(`<g data-ram="${i}" style="cursor:pointer">${tileSvg(plan, RAM_H, 3, KEYS[i], { size: 7 })}` +
      `<path class="iso-line" data-tone="lit" data-flash="r${i}" style="opacity:0;stroke-width:1" d="${k.planOutline(k.insetPlan(plan, -1), RAM_H, P, 3)}"/></g>`);
  }
  // edge connector fingers along the near side of the tray
  const fingers = [];
  for (let x = RAM.x + 6; x <= RAM.x + RAM.w - 6; x += 3) fingers.push(k.lineOnTop([x, RAM.y + RAM.d - 2.6], [x, RAM.y + RAM.d - 0.8], RAM_H, P));
  out.push(L(fingers.join(""), { tone: "lo", free: true }));
  return out.join("");
}

function gauge() {
  const out = [];
  const [x, y] = DIAL;
  out.push(S(k.cylinder(x, y, 7, 0, 2, P, 28), { tone: "lo" }));
  out.push(S(k.cylinder(x, y, 2.4, 2, DIAL_Z - 2, P, 18), { tone: "mid", crease: "none" }));
  out.push(L(k.sideArc(x, y, 2.4, 10, P, 12), { tone: "lo" }));
  out.push(S(k.cylinder(x, y, DIAL_R, DIAL_Z, DIAL_H, P, 64, 0.7), { tone: "hi", crease: "lo" }));
  out.push(L(k.knurl(x, y, DIAL_R, DIAL_TOP - 2.6, DIAL_TOP, 72, P, 0.3), { tone: "lo" }));
  out.push(L(k.sideArc(x, y, DIAL_R, DIAL_TOP - 2.6, P, 40), { tone: "faint" }));
  out.push(L(k.ring(x, y, DIAL_R - 1.8, DIAL_TOP, P, 64), { tone: "lo" }));
  const ticks = k.radialTicks(x, y, DIAL_R - 1.8, 20, 5, DIAL_TOP, [1, 2.2], P, DIAL_FROM, DIAL_SPAN);
  out.push(L(ticks.minor, { tone: "lo" }), L(ticks.major, { tone: "mid" }));
  out.push(L(k.ring(x, y, 1.2, DIAL_TOP, P, 16), { tone: "mid" }));
  out.push(k.faceTextSvg(k.topMatrix([x, y + 6], DIAL_TOP, P, "x"), "ns", { size: 2.4, tone: "lo", anchor: "middle" }));
  return out.join("");
}

const needleAt = (ns) => {
  const a = DIAL_FROM + Math.min(ns, 100) / 100 * DIAL_SPAN;
  const [x, y] = DIAL;
  return k.lineOnTop([x - Math.sin(a) * 2.4, y + Math.cos(a) * 2.4], [x + Math.sin(a) * (DIAL_R - 3), y - Math.cos(a) * (DIAL_R - 3)], DIAL_TOP + 0.2, P);
};

const flyer = `<g data-part="flyer" style="opacity:0">${tileSvg({ x: -TILE_W / 2, y: -TILE_D / 2, w: TILE_W, d: TILE_D, r: 1 }, 0, TILE_H, "", { lit: true, part: "flyer" })}</g>`;

const svg = k.figureSvg({
  width: WIDTH, height: HEIGHT,
  label: "منضدة قراءة تشرح الذاكرة المؤقتة: معالج بجواره رف صغير من أربع خانات (الذاكرة المؤقتة)، وفي الطرف البعيد صينية من ست عشرة بلاطة (الذاكرة الرئيسية) يصل إليها مكوك على قضيب لولبي. الطلب الموجود في الرف يُخدم فورًا، وغير الموجود يتطلب رحلة المكوك ثم يحل محل الأقدم استخدامًا.",
  body: [
    plate(), processor(), rack(), slots(), railsBack(),
    `<g data-part="shuttle" transform="${k.translateAlong(P, [HOME, 0, 0])}">${shuttle()}</g>`,
    motor(), memory(), gauge(),
    `<path data-part="needle" class="iso-line" data-tone="lit" data-free="start" d="${needleAt(0)}" style="stroke-width:1"/>`,
    flyer,
  ],
});

// ---------- live ----------
const live = `
const P = ${JSON.stringify(P)};
const KEYS = ${JSON.stringify(KEYS)};
const HIT_NS = ${HIT_NS}, MISS_NS = ${MISS_NS}, LINES = ${LINES};
const HOME = ${HOME}, FAR = ${FAR}, SH_Z1 = ${SH_Z1};
const SLOT = { x: ${SLOT_X + TILE_W / 2}, y: ${JSON.stringify(SLOT_Y.map((y) => y + TILE_D / 2))}, z: ${RACK_H} };
const DIAL = ${JSON.stringify(DIAL)}, DIAL_R = ${DIAL_R}, DIAL_TOP = ${DIAL_TOP}, DIAL_FROM = ${DIAL_FROM}, DIAL_SPAN = ${DIAL_SPAN};
const needleAt = ${needleAt.toString().replace("k.lineOnTop", "lineOnTop")};
const stage = document.querySelector(".iso-stage");
const svg = stage.querySelector("svg");
const $ = (s) => svg.querySelector(s);
const shuttle = $('[data-part="shuttle"]'), cargo = $('[data-part="cargo"]'), flyer = $('[data-part="flyer"]');
const needle = $('[data-part="needle"]'), lampOn = $('[data-part="lamp-on"]');
const readout = document.querySelector("[data-readout]");
const still = matchMedia("(prefers-reduced-motion: reduce)");
const ease = (t) => t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
const clamp01 = (t) => Math.max(0, Math.min(1, t));

// cache state: slot -> key, and recency (0 = most recent)
const lines = Array(LINES).fill(null), age = Array(LINES).fill(0);
let hits = 0, total = 0;
const setLetter = (name, key) => { const t = svg.querySelector('[data-letter="' + name + '"]'); if (t) t.textContent = key || ""; };
const setPips = () => lines.forEach((key, i) => [0, 1, 2].forEach((j) => { $('[data-pip="' + i + '-' + j + '"]').style.opacity = key && age[i] > j ? 1 : 0; }));
const touch = (slot, fresh) => { const was = fresh ? Infinity : age[slot]; lines.forEach((k, i) => { if (k && i !== slot && age[i] < was) age[i]++; }); age[slot] = 0; };
const victim = () => { const free = lines.indexOf(null); if (free >= 0) return free; return age.indexOf(Math.max(...age)); };

// a request is a timeline of phases (seconds); the model above decides which one
function plan(key) {
  const slot = lines.indexOf(key);
  if (slot >= 0) return { key, hit: true, slot, ns: HIT_NS, phases: [["serve", 0.55]] };
  return { key, hit: false, slot: victim(), ns: MISS_NS, phases: [["go", 1.15], ["fetch", 0.4], ["back", 1.15], ["evict", 0.3], ["place", 0.7], ["serve", 0.4]] };
}
let job = null, queue = [], clock = 0, last = 0, frame = 0, visible = false, touring = true, tourAt = 0, idle = 0, nsShown = 0, nsTarget = 0;
const TOUR = "ABACABDAEBAFACBAGHAB".split("");
const say = (text) => { if (readout.textContent !== text) readout.textContent = text; stage.setAttribute("aria-valuetext", text); };
const rate = () => total ? Math.round(hits / total * 100) : 0;
function begin(key) {
  job = plan(key); clock = 0; nsTarget = 0;
  say("طلب " + key + " …");
  if (job.hit) svg.querySelector('[data-flash="s' + job.slot + '"]').style.opacity = 1;
  else { setLetter("cargo", key); setLetter("flyer", key); }
}
function finish() {
  total++; if (job.hit) hits++;
  if (!job.hit) { lines[job.slot] = job.key; setLetter("s" + job.slot, job.key); $('[data-slot="' + job.slot + '"]').style.opacity = 1; flyer.style.opacity = 0; }
  touch(job.slot, !job.hit); setPips();
  svg.querySelector('[data-flash="s' + job.slot + '"]').style.opacity = 0;
  say((job.hit ? "إصابة ✓ " : "إخفاق ✗ ") + job.key + " · " + job.ns + " ns · نسبة الإصابة " + rate() + "% (" + hits + "/" + total + ")");
  job = null;
}
function phaseAt(t) {
  let from = 0;
  for (const [name, len] of job.phases) { if (t < from + len) return [name, (t - from) / len]; from += len; }
  return ["end", 1];
}
const total_ = (j) => j.phases.reduce((s, p) => s + p[1], 0);
function pose() {
  let x = HOME, cargoOn = 0, lamp = 0;
  if (job) {
    const [name, u] = phaseAt(clock);
    const e = ease(clamp01(u));
    nsTarget = job.ns * clamp01(clock / total_(job));
    if (name === "go") x = HOME + (FAR - HOME) * e;
    if (name === "fetch") { x = FAR; cargoOn = e; svg.querySelector('[data-flash="r' + KEYS.indexOf(job.key) + '"]').style.opacity = 1 - Math.abs(2 * u - 1) * 0.6; }
    if (name === "back") { x = FAR + (HOME - FAR) * e; cargoOn = 1; svg.querySelector('[data-flash="r' + KEYS.indexOf(job.key) + '"]').style.opacity = 0; }
    if (name === "evict") { cargoOn = 1; if (lines[job.slot]) $('[data-slot="' + job.slot + '"]').style.opacity = 1 - e; }
    if (name === "place") {
      $('[data-slot="' + job.slot + '"]').style.opacity = 0;
      const sx = HOME, sy = 0, sz = SH_Z1, tx = SLOT.x, ty = SLOT.y[job.slot], tz = SLOT.z;
      const lift = Math.sin(Math.PI * e) * 22;
      flyer.style.opacity = 1;
      flyer.setAttribute("transform", translateAlong(P, [sx + (tx - sx) * e, sy + (ty - sy) * e, sz + (tz - sz) * e + lift]));
    }
    if (name === "serve") { lamp = Math.sin(Math.PI * clamp01(u)); }
    if (name === "end") finish();
  }
  shuttle.setAttribute("transform", translateAlong(P, [x, 0, 0]));
  cargo.style.opacity = cargoOn;
  lampOn.style.opacity = lamp;
}
function tick(now) {
  const dt = last ? Math.min((now - last) / 1000, 1 / 30) : 1 / 60;
  last = now;
  if (!job) {
    if (queue.length) begin(queue.shift());
    else if (touring) { idle += dt; if (idle > 0.9) { idle = 0; begin(TOUR[tourAt++ % TOUR.length]); } }
  }
  if (job) clock += still.matches ? 99 : dt;
  pose();
  nsShown += (nsTarget - nsShown) * (still.matches ? 1 : 1 - Math.exp(-dt / 0.12));
  needle.setAttribute("d", needleAt(nsShown));
  const busy = job || queue.length || touring || Math.abs(nsTarget - nsShown) > 0.05;
  frame = visible && busy ? requestAnimationFrame(tick) : 0;
}
const run = () => { if (!frame && visible) { last = 0; frame = requestAnimationFrame(tick); } };
let resume = 0;
const ask = (key) => { touring = false; clearTimeout(resume); resume = setTimeout(() => { touring = !still.matches; run(); }, 8000); if (queue.length < 3) queue.push(key); run(); };
svg.querySelectorAll("[data-ram]").forEach((g) => g.addEventListener("click", () => ask(KEYS[+g.dataset.ram])));
stage.addEventListener("keydown", (ev) => { const key = ev.key.toUpperCase(); if (KEYS.includes(key)) { ev.preventDefault(); ask(key); } });
new IntersectionObserver((es) => { visible = es[es.length - 1].isIntersecting; if (visible) run(); }, { rootMargin: "120px 0px" }).observe(stage);
if (still.matches) touring = false;
setPips(); pose();
`;

const body = k.plateHtml({
  fig: "شكل 1",
  title: "كيف تعمل الذاكرة المؤقتة",
  hint: "انقر بلاطة في الذاكرة الرئيسية أو اضغط A–P",
  readout: "بارد: الذاكرة المؤقتة فارغة",
  keys: [
    { mark: "lit", label: "النسخة المجلوبة: ما يتحرك عند الإخفاق" },
    { mark: "raised", label: "رف من 4 خانات قريب من المعالج (الذاكرة المؤقتة)" },
    { mark: "flat", label: "16 بلاطة بعيدة (الذاكرة الرئيسية RAM)" },
  ],
  caption:
    "اطلب حرفًا: إن كان في الرف القريب فهي «إصابة» ويُخدم خلال نحو 1 نانوثانية، والمؤشر بالكاد يتحرك. وإن لم يكن فهو «إخفاق»: يقطع المكوك القضيب كله ليجلب نسخة من الذاكرة الرئيسية (نحو 100 نانوثانية، أبطأ بمئة مرة)، ثم توضع النسخة في الرف مكان الخانة الأقدم استخدامًا (LRU)، والنقاط بجانب كل خانة تعدّ عمرها. لأن البرامج تعود إلى البيانات نفسها مرارًا (المحلية)، تصيب معظم الطلبات بعد الإخفاقات الأولى. الحركة مبطّأة للعين؛ الأرقام في المؤشر والقراءة هي الأزمنة الحقيقية التقريبية.",
  body: `<div class="iso-stage" tabindex="0" role="application" aria-label="الذاكرة المؤقتة: اضغط حرفًا من A إلى P لطلبه">${svg}</div>`,
});

const file = theme === "light" ? "cache-light.html" : "cache.html";
const html = k.pageHtml({ title: "كيف تعمل الذاكرة المؤقتة", theme, body, script: kitScript() + live })
  .replace('<html lang="en">', '<html lang="ar" dir="rtl">')
  .replace("</title>", '</title><meta name="claude:search" content="An interactive isometric figure explaining how a CPU cache works, in Arabic. A small four-slot rack beside a processor is the cache; a far tray of sixteen tiles is main memory, reached by a shuttle on a lead-screw rail. Click a tile or press A to P to request it and watch hits (about 1 ns) and misses (about 100 ns) with LRU eviction and a live hit rate.">')
  .replace("</style>", ".iso-svg{direction:ltr}.iso-plate-corner{direction:rtl}</style>");
writeFileSync(join(HERE, file), html);
console.log("wrote", file);
