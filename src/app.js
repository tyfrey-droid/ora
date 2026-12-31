/* Ora — morning coffee & prayer. Everything runs offline. */
(() => {
"use strict";

const C = window.ORA_CONTENT;
const VERSION = window.ORA_VERSION || "dev";
const KEY = "ora.v1";
// Carry settings over from the app's earlier name.
try { if (!localStorage.getItem(KEY) && localStorage.getItem("matins.v1")) localStorage.setItem(KEY, localStorage.getItem("matins.v1")); } catch {}

/* ---------------- state ---------------- */
const DEFAULTS = {
  mode: "ritual",            // ritual | quick
  method: "mocca",
  theme: "auto",             // auto | dark | light
  chime: true,
  show: { verse: true, quote: true, prayer: true, bene: true },
  ratio: { mocca: 18, pour: 16, aero: 15, press: 15 },
  amount: { mocca: 8, pour: 350, aero: 150, press: 500, moka: 3 },
  aeroStyle: "shot",
  basis: { mocca: "water", pour: "water", aero: "water", press: "water" },   // start from water or from coffee
  dose: { mocca: 55, pour: 22, aero: 10, aeroShot: 15, press: 33 },       // shot | cup  (Flow Control cap)
  unit: { mocca: "g", pour: "g", aero: "g", press: "g", moka: "g" },
  tbspG: 5, scoopG: 9.5, moccaCupMl: 125, aeroScoopG: 11.5,
  own: [],                   // {id, kind:'quote'|'prayer', t, a}
  kept: []                   // {id, kind, t, a, s, ref, at}
};
let S = load();
if (![1, 3, 6].includes(S.amount.moka)) S.amount.moka = 3;
S.amount.aero = Math.min(250, Math.max(100, S.amount.aero));
function load() {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) || "{}");
    return deepMerge(structuredClone(DEFAULTS), raw);
  } catch { return structuredClone(DEFAULTS); }
}
function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch {} }
function deepMerge(a, b) {
  for (const k in b) {
    if (b[k] && typeof b[k] === "object" && !Array.isArray(b[k]) && a[k] && typeof a[k] === "object") deepMerge(a[k], b[k]);
    else a[k] = b[k];
  }
  return a;
}

/* ---------------- helpers ---------------- */
const $ = (s, el = document) => el.querySelector(s);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const half = n => {
  const r = Math.round(n * 2) / 2;
  const w = Math.floor(r);
  return r % 1 ? (w ? w + "½" : "½") : String(w);
};
const fmtInt = n => Math.round(n).toLocaleString("en-US");
const tenth = n => Math.round(n * 10) / 10;
const fmtG = n => String(tenth(n));          // 32.6, 33
const mmss = s => { s = Math.max(0, Math.round(s)); return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0"); };
const flOz = ml => ml / 29.5735;
const usCups = ml => ml / 236.6;
const temp = f => `${f} °F (${Math.round((f - 32) * 5 / 9)} °C)`;

// AeroPress chamber marks: approximate water (g) that reaches each spot with about one scoop of coffee in.
const AERO_MARKS = [[55, "the middle of the 1 circle"], [65, "the top of the 1 circle"], [100, "the bottom of the 2 circle"], [110, "the middle of the 2 circle"], [120, "the top of the 2 circle"],
  [155, "the bottom of the 3 circle"], [170, "the middle of the 3 circle"], [180, "the top of the 3 circle"], [205, "halfway between the 3 and 4"], [230, "the 4 circle"]];
function aeroMark(w) {
  let best = AERO_MARKS[0];
  for (const m of AERO_MARKS) if (Math.abs(m[0] - w) < Math.abs(best[0] - w)) best = m;
  return "to about " + best[1];
}
function aeroScoops(g) {
  const n = g / S.aeroScoopG;
  const w = Math.floor(n), f = n - w;
  if (n < 0.6) return ["½", "level scoop"];
  if (n < 0.85) return ["1", "scant scoop"];
  if (n < 1) return ["1", "level scoop"];
  if (f < 0.1) return [String(w), w === 1 ? "level scoop" : "level scoops"];
  if (f <= 0.35) return [String(w), w === 1 ? "heaping scoop" : "heaping scoops"];
  if (f < 0.85) return [w + "½", "level scoops"];
  return [String(w + 1), "level scoops"];
}

/* ---------------- calendar & seasons ---------------- */
function easter(y) {
  const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4,
    f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30,
    i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451),
    month = Math.floor((h + l - 7 * m + 114) / 31), day = ((h + l - 7 * m + 114) % 31) + 1;
  return new Date(y, month - 1, day);
}
const dayMs = 864e5;
const atMidnight = d => new Date(d.getFullYear(), d.getMonth(), d.getDate());
const addDays = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
const same = (a, b) => a.getTime() === b.getTime();
function season(d) {
  d = atMidnight(d);
  const y = d.getFullYear(), E = easter(y);
  const ash = addDays(E, -46), palm = addDays(E, -7), pent = addDays(E, 49);
  const xmas = new Date(y, 11, 25);
  const adv1 = addDays(xmas, -((xmas.getDay() || 7) + 21));
  const key = same(d, E) ? "easterday" : same(d, ash) ? "ashwed" : same(d, palm) ? "palm" :
    same(d, addDays(E, -2)) ? "goodfri" : same(d, pent) ? "pentecost" : null;
  let name = "", tag = null;
  if ((d.getMonth() === 11 && d.getDate() >= 25) || (d.getMonth() === 0 && d.getDate() <= 5)) { name = "Christmastide"; tag = "christmas"; }
  else if (d.getMonth() === 0 && d.getDate() === 6) { name = "The Epiphany"; tag = "christmas"; }
  else if (d >= adv1 && d < xmas) { name = "Advent"; tag = "advent"; }
  else if (d >= ash && d < palm) { name = "Lent"; tag = "lent"; }
  else if (d >= palm && d < E) { name = "Holy Week"; tag = "lent"; }
  else if (d >= E && d <= pent) { name = "Eastertide"; tag = "easter"; }
  const named = { easterday: "Easter Day", ashwed: "Ash Wednesday", palm: "Palm Sunday", goodfri: "Good Friday", pentecost: "Pentecost" };
  if (key) name = named[key];
  if (same(d, xmas)) name = "Christmas Day";
  return { name, tag, key };
}
const MOVEABLE = { ashwed: "Joel 2:12-13", palm: "Zechariah 9:9", goodfri: "John 19:30", easterday: "Matthew 28:5-6", pentecost: "Acts 2:2-4" };
function dayOfYear(d) { return Math.round((atMidnight(d) - new Date(d.getFullYear(), 0, 1)) / dayMs); }

function today() {
  const d = new Date();
  const mmdd = String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
  const sea = season(d);
  let verse = C.verses.find(v => v.d === mmdd) || C.verses[0];
  if (sea.key && MOVEABLE[sea.key]) verse = C.verses.find(v => v.ref === MOVEABLE[sea.key]) || verse;
  const n = dayOfYear(d), y = d.getFullYear();
  const sunday = d.getDay() === 0, wed = d.getDay() === 3;
  const ownQ = S.own.filter(o => o.kind === "quote"), ownP = S.own.filter(o => o.kind === "prayer");
  const pickFrom = (pool, own, salt, seasonal) => {
    if (seasonal) return seasonal;
    const base = pool.filter(x => !x.season);
    // Your own readings come round every third day.
    if (own.length && (n + salt) % 3 === 0) return own[Math.floor((n + y) / 3) % own.length];
    return base[(n * salt + y * 7) % base.length];
  };
  const sp = sea.tag && (sunday || sea.key || sea.name === "Christmas Day") ? C.prayers.find(p => p.season === sea.tag) : null;
  const sq = sea.tag && wed ? C.quotes.find(q => q.season === sea.tag) : null;
  const B = C.benedictions;
  let bi = (n * 5 + y) % B.length;
  if (B[bi].ref === verse.ref) bi = (bi + 1) % B.length;
  return {
    date: d, season: sea,
    verse, bene: B[bi],
    quote: pickFrom(C.quotes, ownQ, 7, sq),
    prayer: pickFrom(C.prayers, ownP, 11, sp)
  };
}

/* ---------------- brew methods ---------------- */
const METHODS = {
  mocca: {
    name: "Moccamaster", hint: "Daily",
    units: ["g", "tbsp", "scoop"],
    amount: { min: 2, max: 10, step: 1, label: n => `${n} cups`, sub: n => `Fill to the ${n} line` , presets: [[4, "4 cups"], [6, "6"], [8, "8"], [10, "Full pot"]] },
    water: s => s.amount.mocca * S.moccaCupMl,
    grind: "Medium, like coarse sand",
    temp: null,
    prep: v => [
      `Fill the tank to ${v.lineText} with cold, fresh water.`,
      `Fold a #4 paper filter along its seams and set it in the basket.`,
      `Grind ${v.doseText} and level the bed.`,
      `Make sure the drip-stop is open, then switch on.`
    ],
    stages: v => {
      const brew = 90 + v.line * 27;
      return [
        { label: "Blooming", note: "Water is reaching the grounds. Let them wet through.", dur: 40 },
        { label: "Stir once", note: "Give the grounds one gentle stir so they brew evenly.", dur: 20 },
        { label: "Brewing", note: "Leave it be. Let the carafe fill.", dur: brew - 60 },
        { label: "Last drips", note: "When the basket stops dripping, swirl the carafe and pour.", dur: 30 }
      ];
    }
  },
  pour: {
    name: "Pour over", hint: "1 : 16",
    units: ["g", "tbsp"],
    amount: { min: 150, max: 800, step: 10, label: n => `${n} g water`, sub: n => `${half(usCups(n))} cups, ${Math.round(flOz(n))} fl oz`, presets: [[250, "Cup"], [350, "Mug"], [500, "Large"], [700, "Two mugs"]] },
    water: s => s.amount.pour,
    grind: "Medium-fine, like table salt",
    temp: 205,
    prep: v => [
      `Heat water to ${temp(205)}. Just off the boil works.`,
      `Rinse the paper filter with hot water and warm the vessel. Pour that water out.`,
      `Add ${v.doseText}, shake it level, and zero the scale.`
    ],
    stages: v => {
      const bloom = Math.max(30, Math.round(v.coffee * 2 / 5) * 5);
      const mid = Math.round(v.water * 0.6 / 10) * 10;
      const draw = v.water > 500 ? 135 : 105;
      return [
        { label: "Bloom", note: `Pour ${bloom} g to wet every ground. Swirl gently.`, mark: `${bloom} g`, dur: 45 },
        { label: "First pour", note: `Pour slowly in small circles up to ${mid} g.`, mark: `to ${mid} g`, dur: 30 },
        { label: "Second pour", note: `Continue up to ${v.water} g. Keep it gentle.`, mark: `to ${v.water} g`, dur: 30 },
        { label: "Drawdown", note: "Let it drain through. Give the cone one small swirl to flatten the bed.", dur: draw }
      ];
    }
  },
  aero: {
    name: "AeroPress", hint: "Shot or small cup",
    units: ["g", "tbsp", "ascoop"],
    // Flow Control cap: the valve holds the water until you press, so brew upright.
    shot: { coffee: 15, water: 50 },   // AeroPress's own Flow Control espresso-style recipe
    amount: { min: 100, max: 250, step: 10, label: n => `${n} g water`, sub: n => `${Math.round(flOz(n))} fl oz`, presets: [[120, "Small"], [150, "Cup"], [200, "Mug"]] },
    water: s => s.aeroStyle === "shot" ? METHODS.aero.shot.water : s.amount.aero,
    get grind() { return S.aeroStyle === "shot" ? "Fine, a little coarser than espresso" : "Medium-fine, like table salt"; },
    get temp() { return S.aeroStyle === "shot" ? 210 : 195; },
    prep: v => S.aeroStyle === "shot" ? [
      `Bring water just to the boil, about ${temp(210)}.`,
      `Put a paper filter in the Flow Control cap and twist it on very tightly. Set the chamber on a small cup.`,
      `Add ${v.doseText} and shake it level.`
    ] : [
      `Heat water to ${temp(195)}. Just off the boil is fine for light roasts.`,
      `Put a paper filter in the Flow Control cap and twist it on tightly. Brew right side up; the valve holds the water.`,
      `Add ${v.doseText} and shake it level.`
    ],
    stages: v => S.aeroStyle === "shot" ? [
      { label: "Pour", note: `Pour ${v.water} g, to the middle of the 1 circle.`, dur: 10 },
      { label: "Stir hard", note: "Stir vigorously, about 20 times.", dur: 15 },
      { label: "Steep", note: "Let it sit.", dur: 60 },
      { label: "Press", note: "Slow, steady pressure all the way to the coffee bed. If it sticks, pause; don’t force it. Add about 100 ml hot water for an Americano.", dur: 30 }
    ] : [
      { label: "Pour", note: `Pour all ${v.water} g, ${aeroMark(v.water)}.`, dur: 10 },
      { label: "Stir", note: "Stir gently three times to wet every ground.", dur: 10 },
      { label: "Steep", note: "Leave it. The cap won’t drip.", dur: 70 },
      { label: "Swirl", note: "Give it a gentle swirl, then set the plunger in.", dur: 20 },
      { label: "Press", note: "Press slowly. Stop when you hear the hiss.", dur: 30 }
    ]
  },
  press: {
    name: "French press", hint: "Camping",
    units: ["g", "tbsp"],
    amount: { min: 250, max: 1000, step: 50, label: n => `${n} ml water`, sub: n => `${half(usCups(n))} cups, ${Math.round(flOz(n))} fl oz`, presets: [[350, "Small"], [500, "Medium"], [1000, "Large (8 cup)"]] },
    water: s => s.amount.press,
    grind: "Coarse, like breadcrumbs",
    temp: 200,
    prep: v => [
      `Bring water to a boil, then let it rest 30 seconds (about ${temp(200)}).`,
      `Warm the press with a splash of hot water and pour it out.`,
      `Add ${v.doseText}.`
    ],
    stages: v => [
      { label: "Pour", note: `Pour all ${v.water} ml, wetting every ground.`, dur: 20 },
      { label: "Steep", note: "Lid on, plunger up. Leave it.", dur: 220 },
      { label: "Break and press", note: "Stir the crust, scoop off the foam, then press gently. Pour it all out so it doesn’t over-steep.", dur: 30 }
    ]
  },
  moka: {
    name: "Bialetti", hint: "Moka pot",
    units: ["g", "tbsp"],
    fixed: { 1: [60, 7], 3: [150, 16], 6: [300, 30] },   // Moka Express: water to the valve, coffee to fill the basket
    amount: { min: 1, max: 6, step: null, choices: [1, 3, 6], label: n => `${n}-cup`, sub: () => "", presets: [] },
    water: s => METHODS.moka.fixed[s.amount.moka][0],
    grind: "Fine, but coarser than espresso",
    temp: null,
    prep: v => [
      `Fill the base with hot water to just below the valve (about ${v.water} ml).`,
      `Fill the basket with coffee (about ${v.doseText}). Level it with a finger. Don’t tamp.`,
      `Wipe the rim, then screw the top on firmly with a towel. It will be hot.`,
      `Set on medium-low heat with the lid open.`
    ],
    stages: () => [
      { label: "Heating", note: "Lid open. Listen and watch.", dur: 240 },
      { label: "Watch the flow", note: "When the stream turns pale and starts to sputter, take it off the heat and cool the base under cold water.", dur: 60 }
    ]
  }
};
const ORDER = ["mocca", "pour", "aero", "press", "moka"];
const DOSE = { mocca: [15, 80], pour: [8, 50], aero: [6, 20], aeroShot: [10, 22], press: [15, 70] };

const waterUnit = id => id === "pour" || id === "aero" ? "g" : "ml";
function calc(id) {
  const m = METHODS[id];
  const shot = id === "aero" && S.aeroStyle === "shot";
  const byCoffee = !m.fixed && S.basis[id] === "coffee";
  const dkey = shot ? "aeroShot" : id;
  let water, coffee;
  if (m.fixed) { water = m.water(S); coffee = m.fixed[S.amount.moka][1]; }
  else if (byCoffee) { coffee = S.dose[dkey]; water = Math.round(shot ? coffee * m.shot.water / m.shot.coffee : coffee * S.ratio[id]); }
  else { water = m.water(S); coffee = shot ? m.shot.coffee : water / S.ratio[id]; }
  const line = id === "mocca" ? water / S.moccaCupMl : 0;
  const lineText = id === "mocca" ? (byCoffee ? `about the ${half(line)} line` : `the ${S.amount.mocca} line`) : "";
  const unit = m.units.includes(S.unit[id]) ? S.unit[id] : "g";
  const tb = coffee / S.tbspG, sc = coffee / S.scoopG;
  const show = {
    g: [fmtInt(coffee), "g"],
    tbsp: [half(tb), half(tb) === "1" ? "tbsp" : "tbsp"],
    scoop: [half(sc), half(sc) === "1" ? "scoop" : "scoops"],
    ascoop: aeroScoops(coffee)
  };
  const doseText = byCoffee ? `${fmtG(coffee)} g of coffee` : unit === "g" ? `${fmtInt(coffee)} g of coffee` :
    unit === "tbsp" ? `${half(tb)} tablespoons of coffee` :
    unit === "ascoop" ? `${show.ascoop[0]} ${show.ascoop[1]} of coffee (AeroPress scoop)` : `${half(sc)} level scoops of coffee`;
  const alts = m.units.filter(u => u !== unit).map(u => `${show[u][0]} ${show[u][1]}`);
  return { id, m, water, coffee, unit, show, doseText, alts, amount: S.amount[id], byCoffee, dkey, shot, line, lineText, tb };
}

/* ---------------- icons ---------------- */
const ICON = {
  gear: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><circle cx="12" cy="12" r="3.2"/><path d="M12 2.8v2.4M12 18.8v2.4M21.2 12h-2.4M5.2 12H2.8M18.5 5.5l-1.7 1.7M7.2 16.8l-1.7 1.7M18.5 18.5l-1.7-1.7M7.2 7.2 5.5 5.5"/></svg>',
  back: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5 8 12l7 7"/></svg>',
  close: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18"/></svg>',
  keep: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"><path d="M7 3.5h10v17l-5-4-5 4z"/></svg>',
  kept: '<svg viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"><path d="M7 3.5h10v17l-5-4-5 4z"/></svg>'
};

/* ---------------- theme ---------------- */
const mq = matchMedia("(prefers-color-scheme: dark)");
function applyTheme() {
  const dark = S.theme === "dark" || (S.theme === "auto" && mq.matches);
  document.documentElement.dataset.theme = dark ? "dark" : "light";
  const meta = $('meta[name="theme-color"]');
  if (meta) meta.content = dark ? "#1A1F2B" : "#E4E0D7";
}
mq.addEventListener?.("change", applyTheme);

/* ---------------- chime ---------------- */
let actx = null;
function unlockAudio() {
  try {
    actx = actx || new (window.AudioContext || window.webkitAudioContext)();
    if (actx.state === "suspended") actx.resume();
  } catch {}
}
function chime(strong) {
  if (!S.chime || !actx) return;
  const t = actx.currentTime;
  const partials = [[523.25, .22], [1046.5, .08], [1567.98, .04], [784, .05]];
  partials.forEach(([f, g], i) => {
    const o = actx.createOscillator(), a = actx.createGain();
    o.type = "sine"; o.frequency.value = f;
    a.gain.setValueAtTime(0.0001, t);
    a.gain.exponentialRampToValueAtTime(g * (strong ? 1.4 : 1), t + 0.02);
    a.gain.exponentialRampToValueAtTime(0.0001, t + 2.6 - i * 0.3);
    o.connect(a).connect(actx.destination); o.start(t); o.stop(t + 2.8);
  });
}

/* ---------------- wake lock ---------------- */
let wake = null;
async function holdScreen(on) {
  try {
    if (on && "wakeLock" in navigator && !wake) { wake = await navigator.wakeLock.request("screen"); wake.addEventListener("release", () => (wake = null)); }
    if (!on && wake) { await wake.release(); wake = null; }
  } catch {}
}
document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible" && T && T.running) holdScreen(true); });

/* ---------------- timer ---------------- */
let T = null;           // {id, stages, total, startedAt, offset, running, idx, done}
let tickId = null;
function newTimer(id) {
  const v = calc(id);
  let at = 0;
  const stages = v.m.stages(v).map(s => { const o = { ...s, at }; at += s.dur; return o; });
  T = { id, stages, total: at, startedAt: 0, offset: 0, running: false, idx: 0, done: false };
}
const elapsed = () => !T ? 0 : T.offset + (T.running ? (Date.now() - T.startedAt) / 1000 : 0);
function startPause() {
  unlockAudio();
  if (!T) return;
  if (T.done) { newTimer(T.id); }
  if (T.running) { T.offset = elapsed(); T.running = false; holdScreen(false); }
  else { T.startedAt = Date.now(); T.running = true; holdScreen(true); if (T.offset === 0) chime(false); }
  tick(); paintTimerControls();
  clearInterval(tickId); tickId = setInterval(tick, 250);
}
function resetTimer() { if (!T) return; newTimer(T.id); holdScreen(false); tick(); paintTimerControls(); }
function tick() {
  if (!T) return;
  const e = Math.min(elapsed(), T.total);
  let idx = T.stages.findIndex(s => e < s.at + s.dur);
  if (idx === -1) idx = T.stages.length - 1;
  if (idx !== T.idx && T.running) chime(false);
  T.idx = idx;
  if (e >= T.total && T.running) {
    T.running = false; T.done = true; T.offset = T.total; holdScreen(false); chime(true);
    clearInterval(tickId); paintTimerControls();
  }
  const st = T.stages[idx];
  if (!$("#clock")) return;
  const started = T.running || T.offset > 0;
  $("#t-time").textContent = T.done ? "Ready" : started ? mmss(e) : "Start";
  $("#t-sub").textContent = T.done ? "again?" : started && !T.running ? "paused" : mmss(T.total);
  $("#t-stage").textContent = T.done ? "Pour and enjoy" : started ? st.label : "";
  $("#t-note").textContent = T.done ? "The brew is finished." : started ? st.note : "Tap the circle if you’d like a timer.";
  $("#t-arc").style.strokeDashoffset = 100 - e / T.total * 100;
  $("#t-dot").style.transform = `rotate(${e / T.total * 360}deg)`;
  document.querySelectorAll("#clock .lbl").forEach((g, i) => {
    g.classList.toggle("now", started && i === idx && !T.done);
    g.classList.toggle("done", i < idx || T.done);
  });
}
function paintTimerControls() {
  const b = $("#t-go"); if (!b || !T) return;
  b.setAttribute("aria-label", T.done ? "Run the timer again" : T.running ? "Pause timer" : T.offset ? "Resume timer" : "Start timer");
  $("#t-reset").hidden = !(T.running || T.offset > 0);
}

/* ---------------- views ---------------- */
let lastKey = "";
let view = null;        // ritual: opening|method|measure|brew|amen ; quick: quick|qtimer
let sheet = null;       // null|settings
const RITUAL = ["opening", "method", "measure", "brew", "amen"];
function firstRitualView() { return S.show.verse ? "opening" : "method"; }

function header(opts = {}) {
  const t = opts.t || today();
  const back = opts.back ? `<button class="iconbtn" data-action="back" aria-label="Back">${ICON.back}</button>` : "";
  return `<div class="bar">
    <div style="display:flex;align-items:center;gap:.25rem">${back}
      <div class="modes" role="group" aria-label="Mode">
        <button data-action="mode" data-v="ritual" aria-pressed="${S.mode === "ritual"}">Ritual</button>
        <button data-action="mode" data-v="quick" aria-pressed="${S.mode === "quick"}">Quick</button>
      </div></div>
    <button class="iconbtn" data-action="settings" aria-label="Settings">${ICON.gear}</button>
  </div>`;
}
function dateLine(t) {
  const d = t.date.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" });
  return `<p class="date">${esc(d)}</p>${t.season.name ? `<p class="season">${esc(t.season.name)}</p>` : ""}`;
}
function dock(inner) { return `<div class="dock"><div class="in">${inner}</div></div>`; }
function isKept(kind, t) { return S.kept.some(k => k.kind === kind && k.t === t); }
function keepBtn(kind, item) {
  const on = isKept(kind, item.t);
  return `<button class="keep" data-action="keep" data-kind="${kind}" aria-pressed="${on}">${on ? ICON.kept : ICON.keep}<span>${on ? "Kept" : "Keep"}</span></button>`;
}

/* Weighed coffee: drag the ruler, or tap the number and type. */
const TICK = 8;         // px per 0.1 g; matches .ruler in the CSS
const waterWhere = v => v.id === "mocca" ? `Fill to ${v.lineText} on the tank` : v.id === "aero" ? `Fill ${aeroMark(v.water)}` :
  `${Math.round(flOz(v.water))} fl oz, ${half(usCups(v.water))} cups`;
const coffeeFact = v => `${fmtG(v.coffee)} g, about ${half(v.tb)} tbsp`;
function clampDose(dkey, n) { const [lo, hi] = DOSE[dkey]; return tenth(Math.min(hi, Math.max(lo, n))); }
function doseControl(v) {
  const [lo, hi] = DOSE[v.dkey];
  let nums = "";
  for (let g = lo; g <= hi; g++) nums += `<span style="left:${(g - lo) * 10 * TICK}px">${g}</span>`;
  return `<p class="rubric" style="margin:1.5rem 0 0"><label for="dose-in">Coffee on the scale</label></p>
    <div class="amount" style="margin-top:.25rem">
      <button class="step" data-action="dose" data-d="-0.1" aria-label="0.1 grams less">−</button>
      <div class="weigh"><input id="dose-in" type="text" inputmode="decimal" enterkeyhint="done" autocomplete="off" maxlength="5" value="${v.coffee.toFixed(1)}"><span aria-hidden="true">g</span></div>
      <button class="step" data-action="dose" data-d="0.1" aria-label="0.1 grams more">+</button></div>
    <div class="rulerbox" aria-hidden="true"><div class="ruler" id="ruler" tabindex="-1"><div class="pad" style="width:calc(100% + ${(hi - lo) * 10 * TICK}px)">
      <div class="ticks" style="left:calc(50% - ${(hi - lo) * 5 * TICK}px);width:${(hi - lo) * 10 * TICK + 1}px">${nums}</div></div></div></div>
    <p class="soft small" style="margin:.4rem 0 0;text-align:center">Drag to set, or tap the number to type.</p>`;
}
// Updates the numbers in place, so the ruler keeps gliding under the finger.
function setDose(n, from) {
  const { dkey } = calc(S.method), val = clampDose(dkey, n);
  if (val !== S.dose[dkey]) { S.dose[dkey] = val; T = null; save(); }
  const v = calc(S.method), inp = $("#dose-in"), ruler = $("#ruler");
  if (!inp) return;
  if (from !== "typing") inp.value = val.toFixed(1);
  if (from !== "ruler") ruler.scrollLeft = Math.round((val - DOSE[dkey][0]) * 10) * TICK;
  $("#w-num").textContent = fmtInt(v.water);
  $("#w-where").textContent = waterWhere(v);
  $("#f-coffee").textContent = coffeeFact(v);
}
function wireRuler() {
  const ruler = $("#ruler"), inp = $("#dose-in"); if (!ruler) return;
  const { dkey } = calc(S.method), lo = DOSE[dkey][0];
  ruler.scrollLeft = Math.round((S.dose[dkey] - lo) * 10) * TICK;
  ruler.addEventListener("scroll", () => {
    const n = clampDose(dkey, lo + Math.round(ruler.scrollLeft / TICK) / 10);
    if (n !== S.dose[dkey] && document.activeElement !== inp) setDose(n, "ruler");
  }, { passive: true });
  ruler.addEventListener("pointerdown", () => inp.blur());
  const typed = () => parseFloat(inp.value.replace(",", "."));
  inp.addEventListener("focus", () => setTimeout(() => inp.select(), 0));
  inp.addEventListener("keydown", e => { if (e.key === "Enter") inp.blur(); });
  inp.addEventListener("input", () => { const n = typed(); if (n >= lo && n <= DOSE[dkey][1]) setDose(n, "typing"); });
  inp.addEventListener("blur", () => {
    const n = typed(), [a, b] = DOSE[dkey];
    if (n < a || n > b) toast(`Between ${a} and ${b} g for this brewer.`);
    setDose(isNaN(n) ? S.dose[dkey] : n);
  });
}

function measureBlock(id) {
  const v = calc(id), m = v.m, a = m.amount;
  const aeroShot = v.shot;
  const segBtn = (act, val, on, label) => `<button data-action="${act}" data-v="${val}" aria-pressed="${on}">${label}</button>`;
  const styleSeg = id === "aero" ? `<div class="seg" role="group" aria-label="AeroPress style">${segBtn("aerostyle", "shot", aeroShot, "Shot")}${segBtn("aerostyle", "cup", !aeroShot, "Cup")}</div>` : "";
  const basisSeg = !m.fixed ? `<div class="seg" role="group" aria-label="Start from">${segBtn("basis", "water", !v.byCoffee, id === "mocca" ? "Cups" : aeroShot ? "Recipe" : "Water")}${segBtn("basis", "coffee", v.byCoffee, "My coffee")}</div>` : "";
  const toggles = styleSeg || basisSeg ? `<div class="toggles">${styleSeg}${basisSeg}</div>` : "";
  let amountCtl;
  if (v.byCoffee) {
    amountCtl = doseControl(v);
  } else if (aeroShot) {
    amountCtl = `<div class="amount"><div class="val" style="text-align:left"><strong>Single shot</strong><span>Espresso-style, using AeroPress’s own Flow Control cap recipe.</span></div></div>`;
  } else if (a.choices) {
    amountCtl = `<p class="rubric" style="margin:1.5rem 0 0">Pot size</p><div class="chips" role="group" aria-label="Pot size" style="margin-top:.5rem">${a.choices.map(c => `<button data-action="setamt" data-v="${c}" aria-pressed="${S.amount[id] === c}">${a.label(c)}</button>`).join("")}</div>
      <p class="soft small" style="margin:.6rem 0 0">Not sure? A 3-cup stands about 6 in tall, a 6-cup about 8½ in.</p>`;
  } else {
    amountCtl = `<div class="amount">
        <button class="step" data-action="amt" data-d="-1" aria-label="Less">−</button>
        <div class="val" aria-live="polite"><strong>${esc(a.label(v.amount))}</strong><span>${esc(a.sub(v.amount))}</span></div>
        <button class="step" data-action="amt" data-d="1" aria-label="More">+</button>
      </div>
      <div class="presets">${a.presets.map(([n, l]) => `<button data-action="setamt" data-v="${n}">${esc(l)}</button>`).join("")}</div>`;
  }
  let output;
  if (v.byCoffee) {
    output = `<div class="dose">
      <p class="rubric">Water</p>
      <p class="big" aria-live="polite"><span id="w-num">${fmtInt(v.water)}</span><small>${waterUnit(id)}</small></p>
      <p class="alts" id="w-where">${esc(waterWhere(v))}</p></div>`;
  } else {
    const [num, u] = v.show[v.unit];
    const unitSeg = `<div class="seg" role="group" aria-label="Measure coffee by">${m.units.map(u2 =>
      segBtn("unit", u2, v.unit === u2, u2 === "g" ? "Grams" : u2 === "tbsp" ? "Tbsp" : "Scoops")).join("")}</div>`;
    output = `<div class="dose">
      <p class="rubric">Coffee</p>
      <p class="big" aria-live="polite">${esc(num)}<small>${esc(u)}</small></p>
      <p class="alts">${v.alts.length ? "or about " + esc(v.alts.join(", or ")) : ""}</p>
      ${unitSeg}</div>`;
  }
  const noScale = id === "aero" && !v.byCoffee ? `<dt>No scale</dt><dd>${esc(`${v.show.ascoop[0]} ${v.show.ascoop[1]}. Water ${aeroMark(v.water)}.`)}</dd>` : "";
  const firstRow = v.byCoffee
    ? `<dt>Coffee</dt><dd id="f-coffee">${coffeeFact(v)}</dd>`
    : `<dt>Water</dt><dd>${esc(id === "mocca" ? `${v.amount} cups on the tank (${fmtInt(v.water)} ml)`
      : id === "moka" ? `To just below the valve (about ${v.water} ml)`
      : id === "aero" ? `${v.water} g, ${aeroMark(v.water)}`
      : `${fmtInt(v.water)} ${waterUnit(id)}`)}</dd>`;
  const ratioRow = m.fixed ? `<dt>Coffee</dt><dd>Fill the basket level, about ${v.coffee} g</dd>` :
    aeroShot ? `<dt>Ratio</dt><dd>About 1 : 3, set by the recipe</dd>` :
    `<dt>Ratio</dt><dd><span class="ratio"><button data-action="ratio" data-d="-0.5" aria-label="Stronger">−</button><span>1 : ${S.ratio[id]}</span><button data-action="ratio" data-d="0.5" aria-label="Weaker">+</button></span></dd>`;
  return `${toggles}${amountCtl}${output}
    <dl class="facts">
      ${firstRow}
      ${ratioRow}
      ${noScale}
      <dt>Grind</dt><dd>${esc(m.grind)}</dd>
      ${m.temp ? `<dt>Heat</dt><dd>${esc(temp(m.temp))}</dd>` : ""}
    </dl>`;
}

// A small ring that fills clockwise, with a mark where each step begins.
function timerBlock() {
  if (!T || T.id !== S.method) newTimer(S.method);
  const cx = 170, cy = 95, R = 56;
  const pt = (sec, rad) => { const a = sec / T.total * 2 * Math.PI; return [cx + rad * Math.sin(a), cy - rad * Math.cos(a)]; };
  const xy = p => p.map(n => n.toFixed(1));
  const ticks = T.stages.map(s => { const [x1, y1] = xy(pt(s.at, R - 6)), [x2, y2] = xy(pt(s.at, R + 6)); return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"/>`; }).join("");
  const labels = T.stages.map(s => {
    const [x, y] = pt(s.at + s.dur / 2, R + 15), side = (x - cx) / R;
    const anchor = y > cy && Math.abs(side) < .3 ? "middle" : side > 0 ? "start" : "end";
    return `<text class="lbl" x="${x.toFixed(1)}" y="${(y + 4).toFixed(1)}" text-anchor="${anchor}">${esc(s.label)}${s.mark ? `<tspan x="${x.toFixed(1)}" dy="16">${esc(s.mark)}</tspan>` : ""}</text>`;
  }).join("");
  return `<div class="clock" id="clock">
      <div class="ring">
        <svg viewBox="0 0 340 190" aria-hidden="true">
          <circle class="base" cx="${cx}" cy="${cy}" r="${R}"/>
          <circle class="arc" id="t-arc" cx="${cx}" cy="${cy}" r="${R}" pathLength="100" transform="rotate(-90 ${cx} ${cy})"/>
          <g class="marks">${ticks}</g>
          <circle class="dot" id="t-dot" cx="${cx}" cy="${cy - R}" r="5"/>
          ${labels}
        </svg>
        <button id="t-go" data-action="timer"><span id="t-time"></span><small id="t-sub"></small></button>
      </div>
      <p class="stage" id="t-stage"></p>
      <p class="note" id="t-note"></p>
      <button class="textbtn" id="t-reset" data-action="reset" hidden>Restart timer</button>
    </div>`;
}
// Water first, coffee second, timer if you want it.
function brewBlock(id) {
  const v = calc(id), [num, u] = v.show[v.unit];
  const coffee = v.byCoffee ? `${fmtG(v.coffee)} g` : `${num} ${u}`;
  const byLine = id === "mocca" && !v.byCoffee;
  const where = id === "mocca" ? `<p class="alts">Fill to ${esc(v.lineText)}${byLine ? ` (${fmtInt(v.water)} ml)` : ""}</p>` : id === "aero" ? `<p class="alts">${esc(aeroMark(v.water).replace(/^to/, "Fill to"))}</p>` : id === "moka" ? `<p class="alts">To just below the valve</p>` : "";
  return `<p class="date">${esc(v.m.name)}</p>
    <div class="pourto"><p class="rubric">Water</p>
      <h1 class="big">${byLine ? v.amount : fmtInt(v.water)}<small>${byLine ? "cups" : waterUnit(id)}</small></h1>${where}
      <p class="with"><b>${esc(coffee)}</b> coffee</p></div>
    ${timerBlock()}`;
}

const howto = id => { const v = calc(id); return `<details class="howto"><summary>How to brew</summary>
  <ol class="steps">${v.m.prep(v).map(s => `<li>${esc(s)}</li>`).join("")}</ol></details>`; };
const prayerBlock = t => `<div class="block"><p class="reading illum">${esc(t.prayer.t)}</p>
  <p class="cite">${esc(t.prayer.s || t.prayer.a || "")}</p>${keepBtn("prayer", t.prayer)}</div>`;

function render() {
  applyTheme();
  const root = $("#app");
  const t = today();
  let html = "";

  if (S.mode === "quick") {
    if (view !== "qtimer") view = "quick";
    if (view === "quick") {
      html = `<div class="screen">${header({ t })}
        <div class="chips" role="group" aria-label="Brew method">${ORDER.map(id => `<button data-action="method" data-v="${id}" aria-pressed="${S.method === id}">${METHODS[id].name}</button>`).join("")}</div>
        ${measureBlock(S.method)}
      </div>${dock(`<button class="primary" data-action="qtimer">Brew</button>`)}`;
    } else {
      html = `<div class="screen">${header({ t, back: true })}
        ${brewBlock(S.method)}
        ${howto(S.method)}
      </div>${dock(`<button class="primary" data-action="back">Done</button>`)}`;
    }
  } else {
    if (!RITUAL.includes(view)) view = firstRitualView();
    const back = view !== firstRitualView();
    switch (view) {
      case "opening":
        html = `<div class="screen dawn">${header({ t })}${dateLine(t)}
          <div class="block first"><p class="reading illum">${esc(t.verse.t)}</p>
          <p class="cite"><b>${esc(t.verse.ref)}</b></p>${keepBtn("verse", t.verse)}</div></div>
          ${dock(`<button class="primary" data-action="next">Begin</button>`)}`;
        break;
      case "method":
        html = `<div class="screen">${header({ t, back })}${S.show.verse ? "" : dateLine(t)}
          <h1 style="margin-top:${S.show.verse ? 0 : 1.5}rem">How are you brewing?</h1>
          <ul class="methods">${ORDER.map(id => `<li><button data-action="pick" data-v="${id}" aria-current="${S.method === id}">
            <span class="name">${METHODS[id].name}</span><span class="hint">${esc(id === "aero" ? (S.aeroStyle === "shot" ? "Shot" : "Cup, 1 : " + S.ratio.aero) : S.ratio[id] && id !== "mocca" ? "1 : " + S.ratio[id] : METHODS[id].hint)}</span></button></li>`).join("")}</ul>
          </div>`;
        break;
      case "measure":
        html = `<div class="screen">${header({ t, back })}<h1>${esc(METHODS[S.method].name)}</h1>${measureBlock(S.method)}</div>
          ${dock(`<button class="primary" data-action="next">Brew</button>`)}`;
        break;
      case "brew": {
        html = `<div class="screen">${header({ t, back })}${brewBlock(S.method)}
          ${S.show.prayer ? `<hr class="rule">${prayerBlock(t)}` : ""}${howto(S.method)}</div>
          ${dock(`<button class="primary" data-action="next">Continue</button>`)}`;
        break;
      }
      case "amen": {
        // One short reading to end on: a blessing one day, a quotation the next.
        const kinds = ["bene", "quote"].filter(k => S.show[k]), kind = kinds[dayOfYear(t.date) % kinds.length], x = t[kind];
        const b = kind ? `<div class="block bene"><p class="reading${kind === "bene" ? " illum" : ""}">${esc(x.t)}</p>
          <p class="cite"><b>${esc(x.ref || x.a || "")}</b>${x.s ? ", " + esc(x.s) : ""}</p>${keepBtn(kind, x)}</div><hr class="rule">` : "";
        html = `<div class="screen dawn">${header({ t, back })}${b}
          <div class="versicle${b ? " after" : ""}"><p class="v">Go in peace.</p></div></div>
          ${dock(`<button class="secondary" data-action="restart">Start over</button><button class="primary" data-action="mode" data-v="quick">Quick mode</button>`)}`;
        break;
      }
    }
  }
  root.innerHTML = html;
  const key = S.mode + ":" + view;
  if (key !== lastKey) { root.querySelector(".screen")?.classList.add("enter"); lastKey = key; }
  wireRuler();
  if ($("#clock")) { tick(); paintTimerControls(); }
  if (sheet) renderSheet();
}

/* ---------------- settings sheet ---------------- */
function renderSheet() {
  let el = $("#sheet");
  if (!el) { el = document.createElement("div"); el.id = "sheet"; el.className = "sheet"; el.setAttribute("role", "dialog"); el.setAttribute("aria-label", "Settings"); document.body.appendChild(el); }
  const sw = (key, label, sub) => `<div class="row"><label for="sw-${key}">${label}${sub ? `<span class="sub">${sub}</span>` : ""}</label>
    <input class="switch" type="checkbox" id="sw-${key}" data-set="${key}" ${getPath(key) ? "checked" : ""}></div>`;
  const num = (key, label, sub, step) => `<div class="row"><label for="n-${key}">${label}${sub ? `<span class="sub">${sub}</span>` : ""}</label>
    <input class="num" type="number" inputmode="decimal" step="${step}" id="n-${key}" data-num="${key}" value="${getPath(key)}"></div>`;
  const kept = S.kept.length ? S.kept.slice().reverse().map(k => `<div class="kept-item"><p>${esc(k.t)}</p>
      <p class="cite">${esc(k.ref || k.a || k.s || "")}</p><button class="textbtn" data-action="unkeep" data-id="${k.id}">Remove</button></div>`).join("")
    : `<p class="soft small">Tap Keep under a reading and it will be saved here.</p>`;
  const own = S.own.map(o => `<div class="kept-item"><p>${esc(o.t)}</p><p class="cite">${esc(o.a || "")} (${o.kind})</p>
      <button class="textbtn" data-action="delown" data-id="${o.id}">Delete</button></div>`).join("");
  el.innerHTML = `<div class="app">
    <div class="bar"><h2>Settings</h2><button class="iconbtn" data-action="closesheet" aria-label="Close">${ICON.close}</button></div>

    <div class="group"><h3>Ritual readings</h3>
      ${sw("show.verse", "Scripture", "On the opening page")}
      ${sw("show.quote", "Quotation", "To close, every other day")}
      ${sw("show.prayer", "Prayer", "On the brew page")}
      ${sw("show.bene", "Blessing", "Scripture to close, every other day")}
    </div>

    <div class="group"><h3>Appearance and sound</h3>
      <div class="row"><span>Theme</span><div class="seg" style="margin:0" role="group" aria-label="Theme">
        ${["auto", "dark", "light"].map(x => `<button data-action="theme" data-v="${x}" aria-pressed="${S.theme === x}">${x === "auto" ? "Auto" : x === "dark" ? "Dark" : "Light"}</button>`).join("")}</div></div>
      ${sw("chime", "Chime between steps", "Keep your ringer on to hear it")}
    </div>

    <div class="group"><h3>Ratios (water to coffee)</h3>
      ${num("ratio.mocca", "Moccamaster", "Moccamaster suggests about 1 : 18", 0.5)}
      ${num("ratio.pour", "Pour over", "", 0.5)}
      ${num("ratio.aero", "AeroPress cup", "The shot is fixed at 15 g to 50 g", 0.5)}
      ${num("ratio.press", "French press", "", 0.5)}
    </div>

    <div class="group"><h3>Measures</h3>
      ${num("tbspG", "Grams in a tablespoon", "Ground coffee, level", 0.1)}
      ${num("scoopG", "Grams in a Moccamaster scoop", "The brown 2 tbsp scoop, level", 0.1)}
      ${num("moccaCupMl", "Moccamaster cup (ml)", "The tank lines are 125 ml each", 1)}
      ${num("aeroScoopG", "Grams in an AeroPress scoop", "Level. A heaping scoop is about 14–15 g", 0.1)}
    </div>

    <div class="group"><h3>Kept readings</h3>${kept}</div>

    <div class="group"><h3>Your own readings</h3>
      <p class="soft small" style="margin:0 0 .75rem">Add favorites (Lewis, Bonhoeffer, a line from Sunday). They come round every few days.</p>
      ${own}
      <div style="display:grid;gap:.6rem;margin-top:.75rem">
        <textarea id="own-t" placeholder="Text"></textarea>
        <input class="field" id="own-a" placeholder="Who said it, or where it’s from">
        <div style="display:flex;gap:.6rem;align-items:center">
          <div class="seg" style="margin:0" role="group" aria-label="Kind"><button data-action="ownkind" data-v="quote" aria-pressed="${ownKind === "quote"}">Quotation</button><button data-action="ownkind" data-v="prayer" aria-pressed="${ownKind === "prayer"}">Prayer</button></div>
          <button class="primary" data-action="addown" style="flex:1">Add</button>
        </div>
      </div>
    </div>

    <div class="group about"><h3>About</h3>
      <p>Scripture is from the World English Bible (public domain), with “the LORD” for the divine name. Quotations and prayers are in the public domain, including the Book of Common Prayer (1928 and 1979).</p>
      <p>Moccamaster measures are from the manufacturer: 125 ml per tank line, and about 55 g of coffee per liter. A level scoop is about 9 to 10 g.</p>
      <p>AeroPress: the shot follows AeroPress’s own Flow Control cap recipe (15 g, 50 g water just off the boil, 20 stirs, 1 minute). A level AeroPress scoop is 11.5 g. Chamber marks are approximate, measured with about one scoop of coffee in.</p>
      <p>Bialetti Moka Express: a 3-cup takes about 150 ml of water and 15–17 g of coffee; a 6-cup about double.</p>
      <p>This app works offline. When you’re online, it updates on its own.</p>
      <p>Version ${esc(VERSION)}</p>
      <button class="textbtn" data-action="resetall">Reset all settings</button>
    </div>
  </div>`;
}
let ownKind = "quote";
function getPath(p) { return p.split(".").reduce((o, k) => o?.[k], S); }
function setPath(p, v) { const ks = p.split("."); const last = ks.pop(); ks.reduce((o, k) => o[k], S)[last] = v; }

/* ---------------- actions ---------------- */
function toast(msg) {
  const el = document.createElement("div"); el.className = "toast"; el.textContent = msg; document.body.appendChild(el);
  setTimeout(() => el.remove(), 1600);
}
function go(v) { view = v; render(); window.scrollTo({ top: 0 }); }
function nextView() {
  const i = RITUAL.indexOf(view); go(RITUAL[Math.min(i + 1, RITUAL.length - 1)]);
}
function prevView() {
  if (S.mode === "quick") { go("quick"); return; }
  const i = RITUAL.indexOf(view); let p = RITUAL[Math.max(0, i - 1)];
  if (p === "opening" && !S.show.verse) p = "method";
  go(p);
}

document.addEventListener("click", e => {
  const b = e.target.closest("[data-action]"); if (!b) return;
  const a = b.dataset.action, v = b.dataset.v;
  unlockAudio();
  switch (a) {
    case "next": nextView(); break;
    case "back": prevView(); break;
    case "restart": T = null; go(firstRitualView()); break;
    case "mode": S.mode = v; save(); view = v === "quick" ? "quick" : (view === "amen" ? firstRitualView() : view); render(); break;
    case "pick": S.method = v; save(); go("measure"); break;
    case "method": S.method = v; save(); T = null; render(); break;
    case "amt": {
      const m = METHODS[S.method].amount; const n = S.amount[S.method] + Number(b.dataset.d) * m.step;
      S.amount[S.method] = Math.min(m.max, Math.max(m.min, n)); save(); T = null; render(); break;
    }
    case "setamt": S.amount[S.method] = Number(v); save(); T = null; render(); break;
    case "unit": S.unit[S.method] = v; save(); render(); break;
    case "aerostyle": S.aeroStyle = v; save(); T = null; render(); break;
    case "basis": {
      const c = calc(S.method), id = S.method, m = METHODS[id];
      if (v === "coffee") S.dose[c.dkey] = clampDose(c.dkey, c.coffee);
      else if (!c.shot) {
        const a = m.amount, raw = id === "mocca" ? c.water / S.moccaCupMl : c.water;
        S.amount[id] = Math.min(a.max, Math.max(a.min, Math.round(raw / a.step) * a.step));
      }
      S.basis[id] = v; save(); T = null; render(); break;
    }
    case "dose": setDose(S.dose[calc(S.method).dkey] + Number(b.dataset.d)); break;
    case "ratio": S.ratio[S.method] = Math.min(25, Math.max(8, S.ratio[S.method] + Number(b.dataset.d))); save(); T = null; render(); break;
    case "qtimer": newTimer(S.method); go("qtimer"); break;
    case "timer": startPause(); break;
    case "reset": resetTimer(); break;
    case "keep": {
      const t = today(); const item = t[b.dataset.kind];
      const i = S.kept.findIndex(k => k.kind === b.dataset.kind && k.t === item.t);
      if (i >= 0) S.kept.splice(i, 1);
      else S.kept.push({ id: Date.now().toString(36), kind: b.dataset.kind, t: item.t, a: item.a, s: item.s, ref: item.ref, at: new Date().toISOString() });
      save(); b.outerHTML = keepBtn(b.dataset.kind, item); if (i < 0) toast("Kept. Find it in Settings."); break;
    }
    case "settings": sheet = "settings"; renderSheet(); break;
    case "closesheet": sheet = null; $("#sheet")?.remove(); render(); break;
    case "theme": S.theme = v; save(); applyTheme(); renderSheet(); break;
    case "unkeep": S.kept = S.kept.filter(k => k.id !== b.dataset.id); save(); renderSheet(); break;
    case "ownkind": ownKind = v; renderSheet(); break;
    case "addown": {
      const t = $("#own-t").value.trim(), au = $("#own-a").value.trim();
      if (!t) { toast("Type the reading first."); break; }
      S.own.push({ id: Date.now().toString(36), kind: ownKind, t, a: au }); save(); renderSheet(); toast("Added."); break;
    }
    case "delown": S.own = S.own.filter(o => o.id !== b.dataset.id); save(); renderSheet(); break;
    case "resetall": if (confirmReset()) { S = structuredClone(DEFAULTS); save(); sheet = null; $("#sheet")?.remove(); T = null; view = null; render(); } break;
  }
});
let resetArmed = 0;
function confirmReset() {
  if (Date.now() - resetArmed < 4000) return true;
  resetArmed = Date.now(); toast("Tap again to reset everything."); return false;
}
document.addEventListener("change", e => {
  const el = e.target;
  if (el.dataset.set) { setPath(el.dataset.set, el.checked); save(); if (el.dataset.set.startsWith("show.")) view = null; }
  if (el.dataset.num) {
    const n = parseFloat(el.value);
    if (!isNaN(n) && n > 0) { setPath(el.dataset.num, n); save(); T = null; }
    else el.value = getPath(el.dataset.num);
  }
});

/* ---------------- boot ---------------- */
applyTheme();
view = S.mode === "quick" ? "quick" : firstRitualView();
render();
// Re-render at midnight-ish so the readings roll over if the app stays open.
let lastDay = new Date().toDateString();
setInterval(() => { const d = new Date().toDateString(); if (d !== lastDay && !(T && T.running)) { lastDay = d; render(); } }, 60000);

if ("serviceWorker" in navigator && location.protocol === "https:") {
  navigator.serviceWorker.register("sw.js").catch(() => {});
}
})();
