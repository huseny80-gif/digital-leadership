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
const HIT_NS = 1;     // L1 hit: about a nanosecond (4 cycles)
const L2_NS = 4;      // L2 hit: about 4 ns (12-14 cycles)
const MISS_NS = 100;  // a trip to DRAM main memory: about 100 ns
const LINES = 4;      // L1 lines in this toy cache
const L2_LINES = 8;   // L2 lines: twice as many, further away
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

// L2: a wider rack behind the middle of the rail, 2 rows x 4 tiles
const L2 = { x: -54, y: -56, w: 76, d: 35, r: 3 };
const L2_H = 8;
const L2_TW = 14, L2_TD = 12;
const l2Tile = (i) => ({ x: L2.x + 4 + (i % 4) * 18, y: L2.y + 4 + Math.floor(i / 4) * 15, w: L2_TW, d: L2_TD, r: 1 });
const L2_STOP = L2.x + L2.w / 2;                  // shuttle x when it serves L2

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

function level2() {
  const out = [`<path class="iso-halo" d="${k.haloOf(L2, 0, 0.1, P)}" style="filter:blur(3px)"/>`];
  out.push(S(k.slabOf(L2, 0, L2_H, P, 4, 0.8), { tone: "mid", inner: L(k.sideSeam(L2, 3, P, 4), { tone: "faint" }) }));
  for (let i = 0; i < L2_LINES; i++) out.push(L(k.planOutline(k.insetPlan(l2Tile(i), -1.2), L2_H, P, 3), { tone: "lo" }));
  out.push(D(k.corners(L2, 2).map(([x, y]) => at([x, y, L2_H])), { size: 0.45 }));
  // a stop mark on the front edge where the shuttle parks to read L2
  out.push(S(k.slabOf({ x: L2_STOP - 2, y: L2.y + L2.d, w: 4, d: 2.4, r: 0.6 }, 0, L2_H - 2, P, 2), { tone: "lo" }));
  const order = byDepth([...Array(L2_LINES).keys()], (i) => { const t = l2Tile(i); return [t.x + t.w / 2, t.y + t.d / 2]; });
  for (const i of order) {
    const plan = l2Tile(i);
    out.push(`<g data-l2="${i}" style="opacity:0">${tileSvg(plan, L2_H, 3, "", { part: `l${i}`, size: 6.5 })}` +
      `<path class="iso-line" data-tone="lit" data-flash="l${i}" style="opacity:0;stroke-width:1" d="${k.planOutline(k.insetPlan(plan, -1.2), L2_H, P, 3)}"/></g>`);
  }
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
  out.push(`<g data-part="cargo" data-hue="copy" style="opacity:0">${tileSvg({ x: -9, y: -7.5, w: TILE_W, d: TILE_D, r: 1 }, SH_Z1, TILE_H, "", { lit: true, part: "cargo" })}</g>`);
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

const flyer = `<g data-part="flyer" data-hue="copy" style="opacity:0">${tileSvg({ x: -TILE_W / 2, y: -TILE_D / 2, w: TILE_W, d: TILE_D, r: 1 }, 0, TILE_H, "", { lit: true, part: "flyer" })}</g>`;

const flyer2 = `<g data-part="flyer2" data-hue="copy" style="opacity:0">${tileSvg({ x: -L2_TW / 2, y: -L2_TD / 2, w: L2_TW, d: L2_TD, r: 1 }, 0, 3, "", { lit: true, part: "flyer2", size: 6.5 })}</g>`;

const svg = k.figureSvg({
  width: WIDTH, height: HEIGHT,
  label: "منضدة قراءة تشرح الذاكرة المؤقتة: معالج بجواره رف صغير من أربع خانات (الذاكرة المؤقتة)، وفي الطرف البعيد صينية من ست عشرة بلاطة (الذاكرة الرئيسية) يصل إليها مكوك على قضيب لولبي. الطلب الموجود في الرف يُخدم فورًا، وغير الموجود يتطلب رحلة المكوك ثم يحل محل الأقدم استخدامًا.",
  body: [
    plate(), `<g data-hue="cpu">${processor()}</g>`, `<g data-hue="l1">${rack()}${slots()}</g>`, `<g data-hue="l2">${level2()}</g>`, `<g data-hue="rail">${railsBack()}</g>`,
    `<g data-part="shuttle" transform="${k.translateAlong(P, [HOME, 0, 0])}">${shuttle()}</g>`,
    `<g data-hue="rail">${motor()}</g>`, `<g data-hue="ram">${memory()}</g>`, gauge(),
    `<path data-part="needle" data-hue="copy" class="iso-line" data-tone="lit" data-free="start" d="${needleAt(0)}" style="stroke-width:1"/>`,
    flyer, flyer2,
  ],
});

// ---------- live ----------
const live = `
const P = ${JSON.stringify(P)};
const KEYS = ${JSON.stringify(KEYS)};
const HIT_NS = ${HIT_NS}, L2_NS = ${L2_NS}, MISS_NS = ${MISS_NS}, LINES = ${LINES}, L2_LINES = ${L2_LINES}, L2_STOP = ${L2_STOP};
const L2C = ${JSON.stringify(Array.from({ length: L2_LINES }, (_, i) => { const t = l2Tile(i); return [t.x + t.w / 2, t.y + t.d / 2]; }))}, L2_Z = ${L2_H};
const HOME = ${HOME}, FAR = ${FAR}, SH_Z1 = ${SH_Z1};
const SLOT = { x: ${SLOT_X + TILE_W / 2}, y: ${JSON.stringify(SLOT_Y.map((y) => y + TILE_D / 2))}, z: ${RACK_H} };
const DIAL = ${JSON.stringify(DIAL)}, DIAL_R = ${DIAL_R}, DIAL_TOP = ${DIAL_TOP}, DIAL_FROM = ${DIAL_FROM}, DIAL_SPAN = ${DIAL_SPAN};
const needleAt = ${needleAt.toString().replace("k.lineOnTop", "lineOnTop")};
const stage = document.querySelector(".iso-stage");
const svg = stage.querySelector("svg");
const $ = (s) => svg.querySelector(s);
const shuttle = $('[data-part="shuttle"]'), cargo = $('[data-part="cargo"]'), flyer = $('[data-part="flyer"]'), flyer2 = $('[data-part="flyer2"]');
const needle = $('[data-part="needle"]'), lampOn = $('[data-part="lamp-on"]');
const readout = document.querySelector("[data-readout]");
const still = matchMedia("(prefers-reduced-motion: reduce)");
const ease = (t) => t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
const clamp01 = (t) => Math.max(0, Math.min(1, t));

// two levels, each a set of lines with LRU ages (0 = most recent)
const level = (n) => ({ keys: Array(n).fill(null), age: Array(n).fill(0) });
const c1 = level(LINES), c2 = level(L2_LINES);
const count = { l1: 0, l2: 0, mem: 0 };
const setLetter = (name, key) => { const t = svg.querySelector('[data-letter="' + name + '"]'); if (t) t.textContent = key || ""; };
const setPips = () => c1.keys.forEach((key, i) => [0, 1, 2].forEach((j) => { $('[data-pip="' + i + '-' + j + '"]').style.opacity = key && c1.age[i] > j ? 1 : 0; }));
const touch = (c, slot, fresh) => { const was = fresh ? Infinity : c.age[slot]; c.keys.forEach((k, i) => { if (k && i !== slot && c.age[i] < was) c.age[i]++; }); c.age[slot] = 0; };
const victim = (c) => { const free = c.keys.indexOf(null); if (free >= 0) return free; return c.age.indexOf(Math.max(...c.age)); };
const flash = (name, v) => { const el = svg.querySelector('[data-flash="' + name + '"]'); if (el) el.style.opacity = v; };
const l1g = (i) => $('[data-slot="' + i + '"]'), l2g = (i) => $('[data-l2="' + i + '"]');

// a request is a timeline of phases (seconds); the two-level model decides which one
function plan(key) {
  const s1 = c1.keys.indexOf(key);
  if (s1 >= 0) return { key, where: "l1", s1, ns: HIT_NS, phases: [["serve", 0.55]] };
  const s2 = c2.keys.indexOf(key);
  const fill1 = [["evict1", 0.3], ["place1", 0.7], ["serve", 0.4]];
  if (s2 >= 0) return { key, where: "l2", s1: victim(c1), s2, ns: L2_NS, phases: [["go2", 0.6], ["fetch2", 0.35], ["back2", 0.6], ...fill1] };
  return { key, where: "mem", s1: victim(c1), s2: victim(c2), ns: MISS_NS,
    phases: [["go", 1.15], ["fetch", 0.4], ["toL2", 0.8], ["evict2", 0.3], ["place2", 0.6], ["back2", 0.6], ...fill1] };
}
let job = null, queue = [], clock = 0, last = 0, frame = 0, visible = false, touring = true, tourAt = 0, idle = 0, nsShown = 0, nsTarget = 0;
// a working set of 4 hot keys plus a wider ring that L2 can hold: shows all three outcomes
const TOUR = "ABACDABEAFBACGAEBFAHCBEA".split("");
const say = (text) => { if (readout.textContent !== text) readout.textContent = text; stage.setAttribute("aria-valuetext", text); };
function begin(key) {
  job = plan(key); clock = 0; nsTarget = 0;
  delete readout.dataset.where;
  say("طلب " + key + " …");
  if (job.where === "l1") flash("s" + job.s1, 1);
  else ["cargo", "flyer", "flyer2"].forEach((n) => setLetter(n, key));
}
function finish() {
  count[job.where]++;
  if (job.where !== "l1") {
    c1.keys[job.s1] = job.key; setLetter("s" + job.s1, job.key); l1g(job.s1).style.opacity = 1; flyer.style.opacity = 0;
  }
  if (job.where === "mem") touch(c2, job.s2, true);
  if (job.where === "l2") touch(c2, job.s2, false);
  touch(c1, job.s1, job.where !== "l1"); setPips();
  flash("s" + job.s1, 0);
  const total = count.l1 + count.l2 + count.mem;
  const label = { l1: "L1 ✓ ", l2: "L2 ✓ ", mem: "RAM ✗ " }[job.where];
  readout.dataset.where = job.where;
  say(label + job.key + " · " + job.ns + " ns · " + count.l1 + "/" + count.l2 + "/" + count.mem);
  job = null;
}
function phaseAt(t) {
  let from = 0;
  for (const [name, len] of job.phases) { if (t < from + len) return [name, (t - from) / len]; from += len; }
  return ["end", 1];
}
const total_ = (j) => j.phases.reduce((s, p) => s + p[1], 0);
const fly = (el, from, to, e, lift) => {
  el.style.opacity = 1;
  el.setAttribute("transform", translateAlong(P, [0, 1, 2].map((i) => from[i] + (to[i] - from[i]) * e + (i === 2 ? Math.sin(Math.PI * e) * lift : 0))));
};
function pose() {
  let x = HOME, cargoOn = 0, lamp = 0;
  if (job) {
    const [name, u] = phaseAt(clock);
    const e = ease(clamp01(u));
    nsTarget = job.ns * clamp01(clock / total_(job));
    const r = "r" + KEYS.indexOf(job.key);
    if (name === "go") x = HOME + (FAR - HOME) * e;
    if (name === "fetch") { x = FAR; cargoOn = e; flash(r, 1 - Math.abs(2 * u - 1) * 0.6); }
    if (name === "toL2") { x = FAR + (L2_STOP - FAR) * e; cargoOn = 1; flash(r, 0); }
    if (name === "evict2") { x = L2_STOP; cargoOn = 1; if (c2.keys[job.s2]) l2g(job.s2).style.opacity = 1 - e; }
    if (name === "place2") {
      x = L2_STOP; cargoOn = 1; l2g(job.s2).style.opacity = 0;
      fly(flyer2, [L2_STOP, 0, SH_Z1], [L2C[job.s2][0], L2C[job.s2][1], L2_Z], e, 14);
    }
    if (name === "go2") x = HOME + (L2_STOP - HOME) * e;
    if (name === "fetch2") { x = L2_STOP; cargoOn = e; flash("l" + job.s2, 1 - Math.abs(2 * u - 1) * 0.6); }
    if (name === "back2") {
      x = L2_STOP + (HOME - L2_STOP) * e; cargoOn = 1; flash("l" + job.s2, 0);
      if (job.where === "mem" && flyer2.style.opacity !== "0") { c2.keys[job.s2] = job.key; setLetter("l" + job.s2, job.key); l2g(job.s2).style.opacity = 1; flyer2.style.opacity = 0; }
    }
    if (name === "evict1") { cargoOn = 1; if (c1.keys[job.s1]) l1g(job.s1).style.opacity = 1 - e; }
    if (name === "place1") { l1g(job.s1).style.opacity = 0; fly(flyer, [HOME, 0, SH_Z1], [SLOT.x, SLOT.y[job.s1], SLOT.z], e, 22); }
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
  hint: "انقر بلاطة زرقاء أو اضغط A–P",
  readout: "بارد: L1 وL2 فارغان",
  keys: [
    { mark: "lit", label: "النسخة المجلوبة: ما يتحرك عند الإخفاق" },
    { mark: "raised", label: "L1: رف من 4 خانات بجوار المعالج (≈1 ns)" },
    { mark: "raised", label: "L2: رف من 8 خانات في منتصف القضيب (≈4 ns)" },
    { mark: "flat", label: "16 بلاطة بعيدة: الذاكرة الرئيسية RAM (≈100 ns)" },
  ],
  caption:
    "اطلب حرفًا. إن كان في L1 بجوار المعالج فهي إصابة تُخدم خلال نحو 1 نانوثانية. وإن لم يكن، يذهب المكوك أولًا إلى L2 في منتصف الطريق: إن وجده هناك فهي إصابة L2 (نحو 4 نانوثوانٍ) وتُنسخ البلاطة إلى L1. وإن غاب عن المستويين يقطع المكوك القضيب كله إلى الذاكرة الرئيسية (نحو 100 نانوثانية)، ويضع نسخة في L2 وهو عائد ثم أخرى في L1. القراءة أسفل الشكل تعدّ الطلبات بالترتيب L1/L2/RAM. كل مستوى يطرد الأقدم استخدامًا (LRU)، والنقاط بجانب خانات L1 تعدّ عمرها. L1 صغير وسريع، وL2 أكبر وأبطأ قليلًا، فيلتقط ما طُرد من L1 قبل أن تضطر الرحلة الطويلة. الحركة مبطّأة للعين والمسافات ليست بمقياس؛ الأرقام في المؤشر والقراءة هي الأزمنة الحقيقية التقريبية.",
  body: `<div class="iso-stage" tabindex="0" role="application" aria-label="الذاكرة المؤقتة: اضغط حرفًا من A إلى P لطلبه">${svg}</div>`,
});

// ---------- colour: one hue per level, so the eye follows the data ----------
const HUES = { cpu: "#a78bfa", l1: "#34d399", l2: "#fbbf24", ram: "#60a5fa", copy: "#fb7185", rail: "#94a3b8" };
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const mix = (a, b, t) => "#" + hex(a).map((v, i) => Math.round(v * t + hex(b)[i] * (1 - t)).toString(16).padStart(2, "0")).join("");
const DARK_BASE = "#10131a", LIGHT_BASE = "#ffffff";
function hueVars(h, light) {
  if (light) return `--anatomy-top:${mix(h, LIGHT_BASE, 0.16)};--anatomy-shade-0:${mix(h, "#d8dce4", 0.42)};--anatomy-shade-1:${mix(h, "#e2e6ec", 0.36)};--anatomy-shade-2:${mix(h, "#eceef2", 0.3)};--anatomy-shade-3:${mix(h, "#f4f5f8", 0.24)};--anatomy-face:${mix(h, LIGHT_BASE, 0.1)};--anatomy-hi:${mix(h, "#0b0d12", 0.55)};--anatomy-mid:${mix(h, "#5a6070", 0.7)};--anatomy-lo:${mix(h, "#b8bcc6", 0.55)};--anatomy-faint:${mix(h, "#dde0e6", 0.4)};--anatomy-dot:${mix(h, "#0b0d12", 0.7)};--anatomy-lit:${mix(h, "#000000", 0.75)};--anatomy-lit-top:${mix(h, LIGHT_BASE, 0.38)};--anatomy-lit-shade:${mix(h, "#ffffff", 0.6)}`;
  return `--anatomy-top:${mix(h, DARK_BASE, 0.2)};--anatomy-shade-0:${mix(h, DARK_BASE, 0.06)};--anatomy-shade-1:${mix(h, DARK_BASE, 0.09)};--anatomy-shade-2:${mix(h, DARK_BASE, 0.12)};--anatomy-shade-3:${mix(h, DARK_BASE, 0.15)};--anatomy-face:${mix(h, DARK_BASE, 0.14)};--anatomy-hi:${mix(h, "#ffffff", 0.85)};--anatomy-mid:${mix(h, DARK_BASE, 0.62)};--anatomy-lo:${mix(h, DARK_BASE, 0.36)};--anatomy-faint:${mix(h, DARK_BASE, 0.22)};--anatomy-dot:${h};--anatomy-lit:${mix(h, "#ffffff", 0.75)};--anatomy-lit-top:${mix(h, DARK_BASE, 0.45)};--anatomy-lit-shade:${mix(h, DARK_BASE, 0.3)}`;
}
const light = theme === "light";
const COLOR_CSS = [
  light
    ? `.iso[data-theme="light"]{--anatomy-page:#eef1f5;--anatomy-card:#fbfcfd;--anatomy-paper:#fbfcfd;--anatomy-top:#ffffff;--anatomy-shade-0:#d9dde5;--anatomy-shade-1:#e3e6ec;--anatomy-shade-2:#eceef2;--anatomy-shade-3:#f4f5f8}`
    : `.iso{--anatomy-page:#07090d;--anatomy-card:${DARK_BASE};--anatomy-paper:${DARK_BASE};--anatomy-top:#1a1f29;--anatomy-shade-0:#0d1016;--anatomy-shade-1:#11151c;--anatomy-shade-2:#151a22;--anatomy-shade-3:#191e27;--anatomy-mid:#5d6676;--anatomy-lo:#353c49;--anatomy-faint:#252b36;--anatomy-halo:#000}`,
  ...Object.entries(HUES).map(([name, h]) => `[data-hue="${name}"]{${hueVars(h, light)}}`),
  `.iso-plate{background:${light ? "linear-gradient(180deg,#ffffff,#f3f6fa)" : `radial-gradient(120% 90% at 50% 35%,#151b26 0%,${DARK_BASE} 70%)`}}`,
  `[data-part="needle"]{stroke:${HUES.copy}!important;stroke-width:1.3!important}`,
  `[data-hue="copy"] .iso-solid>.iso-edge{stroke:${light ? "#be123c" : "#fda4af"}}`,
  `[data-hue="copy"]{filter:drop-shadow(0 0 ${light ? 2 : 5}px ${HUES.copy}${light ? "66" : "aa"})}`,
  `[data-hue="cpu"] [data-part="lamp-on"]{filter:drop-shadow(0 0 6px ${HUES.cpu})}`,
  // legend swatches carry the level colours too
  ...["copy", "l1", "l2", "ram"].map((name, i) => `.iso-key:nth-child(${i + 1}) .iso-swatch{${hueVars(HUES[name], light)}}.iso-key:nth-child(${i + 1}) .iso-swatch path{fill:${HUES[name]};stroke:${HUES[name]}}`),
  `[data-readout][data-where="l1"]{color:${light ? "#047857" : HUES.l1}}[data-readout][data-where="l2"]{color:${light ? "#b45309" : HUES.l2}}[data-readout][data-where="mem"]{color:${light ? "#1d4ed8" : HUES.ram}}`,
  `.iso-plate-corner[data-corner="title"]{color:var(--anatomy-strong);font-weight:600}`,
].join("");

const file = theme === "light" ? "cache-light.html" : "cache.html";
const html = k.pageHtml({ title: "كيف تعمل الذاكرة المؤقتة", theme, body, script: kitScript() + live })
  .replace('<html lang="en">', '<html lang="ar" dir="rtl">')
  .replace("</title>", '</title><meta name="claude:search" content="An interactive isometric figure explaining how a CPU cache works, in Arabic. A small four-slot rack beside a processor is the cache; a far tray of sixteen tiles is main memory, with an eight-slot L2 rack midway along the shuttle lead-screw rail. Click a tile or press A to P to request it and watch hits (about 1 ns) and misses (about 100 ns) with LRU eviction and a live hit rate.">')
  .replace("</style>", ".iso-svg{direction:ltr}.iso-plate-corner{direction:rtl}" + COLOR_CSS + "</style>");
writeFileSync(join(HERE, file), html);
console.log("wrote", file);
