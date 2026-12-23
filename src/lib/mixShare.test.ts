import {
  buildShareUrl,
  decodeMixShare,
  defaultMixShareState,
  deleteSavedBeat,
  encodeMixShare,
  extractMixPayload,
  loadSavedBeats,
  readMixPayloadFromLocation,
  saveBeat,
  urlWithInstrument,
  type MixShareState,
} from "./mixShare.ts";

let failed = 0;

function check(name: string, cond: boolean): void {
  if (!cond) {
    failed += 1;
    console.error(`FAIL ${name}`);
  } else {
    console.log(`ok ${name}`);
  }
}

function same(name: string, actual: unknown, expected: unknown): void {
  const a = JSON.stringify(actual);
  const b = JSON.stringify(expected);
  if (a !== b) {
    failed += 1;
    console.error(`FAIL ${name}\n  actual   ${a}\n  expected ${b}`);
  } else {
    console.log(`ok ${name}`);
  }
}

function wireJson(payload: string): Record<string, unknown> {
  const padded = payload.replace(/-/g, "+").replace(/_/g, "/");
  const pad = padded.length % 4 === 0 ? "" : "=".repeat(4 - (padded.length % 4));
  const binary = atob(padded + pad);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return JSON.parse(new TextDecoder().decode(bytes)) as Record<string, unknown>;
}

function customMix(): MixShareState {
  const state = defaultMixShareState();
  state.title = "Midnight Mbavarira Groove";
  state.bpm = 128;
  state.mode = "teacher";
  state.partMode = "kutsinhira";
  state.stage = "both";
  state.phrase = 2;
  state.traditionalCents = true;
  state.layout = "9";
  state.extraBass = "on";
  state.loudness = "loud";
  state.buzz = true;
  state.clarity = 80;
  state.showLabels = false;
  state.octaveColors = false;
  state.dualBoards = true;
  state.soloVol = 200;
  state.focus = 4;
  state.variationOpen = true;
  state.referenceHz = 432;
  state.variation = { style: "dense", bass: 40, high: 20, density: 70, every: 4, evolve: true, highLines: true };
  state.hosho = { on: true, volume: 55, pattern: "driving", buzz: false };
  state.slots[0] = {
    enabled: true,
    song: "nyamaropa",
    linked: true,
    tuning: "nyamaropa",
    root: "G",
    voice: "timbila",
    volume: 90,
    pan: -0.2,
    part: "solo",
    offset: 0,
  };
  state.slots[1] = {
    enabled: true,
    song: "nhemamusasa",
    linked: false,
    tuning: "gandanga",
    root: "A",
    voice: "marimba",
    volume: 85,
    pan: 0.45,
    part: "kutsinhira",
    offset: 0,
  };
  state.slots[2] = {
    enabled: true,
    song: "taireva",
    linked: false,
    tuning: "dambatsoko",
    root: "E",
    voice: "timbila",
    volume: 60,
    pan: -0.5,
    part: "duriro",
    offset: 1,
  };
  state.slots[3] = {
    enabled: true,
    song: "mbavarira",
    linked: true,
    tuning: "dongonda",
    root: "G",
    voice: "guitar",
    volume: 40,
    pan: 0.1,
    part: "dongonda",
    offset: -1,
  };
  state.slots[4] = {
    enabled: true,
    song: "shumba",
    linked: false,
    tuning: "nemakonde",
    root: "F",
    voice: "balafon",
    volume: 50,
    pan: 0.7,
    part: "high_counter",
    offset: 0,
  };
  state.slots[5] = {
    enabled: true,
    song: "chakwi",
    linked: false,
    tuning: "katsanzaira",
    root: "Eb",
    voice: "kora",
    volume: 35,
    pan: -0.15,
    part: "bass_interlock",
    offset: 0,
  };
  return state;
}

const defaults = defaultMixShareState();
const defaultPayload = encodeMixShare(defaults);
const defaultWire = wireJson(defaultPayload);
check("default payload is versioned", defaultWire.v === 1);
check("default payload omits factory fields", Object.keys(defaultWire).length === 1);
check("default payload stays tiny", defaultPayload.length < 16);
same("default decodes to factory mix", decodeMixShare(defaultPayload).state, defaults);
check("default decode is ok", decodeMixShare(defaultPayload).ok === true);

const custom = customMix();
const customPayload = encodeMixShare(custom);
const decodedCustom = decodeMixShare(customPayload);
same("round-trip M1–M6, hosho, groove, and pitch", decodedCustom.state, custom);
check("custom decode is ok", decodedCustom.ok === true);
check("custom link is shorter than the pretty state", customPayload.length < JSON.stringify(custom).length);
check("custom link keeps the version", wireJson(customPayload).v === 1);
check("custom link keeps the title", wireJson(customPayload).t === custom.title);
check("custom link records timbila and hosho", customPayload.length > 20 && wireJson(customPayload).h != null && wireJson(customPayload).k != null);

const partial = decodeMixShare(encodeMixShare({ bpm: 132, slots: [{ song: "shumba" }, { enabled: true }, { enabled: true, voice: "timbila" }] }));
check("partial link is accepted", partial.ok === true);
check("partial bpm is kept", partial.state.bpm === 132);
check("partial M1 song is kept and other M1 fields stay factory", partial.state.slots[0].song === "shumba" && partial.state.slots[0].voice === "mbira_clean" && partial.state.slots[0].tuning === "gandanga");
check("partial M2 opens at the standard interlock level", partial.state.slots[1].enabled === true && partial.state.slots[1].volume === 85);
check("partial M3 timbila is enabled", partial.state.slots[2].enabled === true && partial.state.slots[2].voice === "timbila");
check("partial M4–M6 stay off", partial.state.slots[3].enabled === false && partial.state.slots[5].enabled === false);
check("partial title is empty", partial.title === "");

const illegalSong = decodeMixShare(encodeMixShare({ slots: [{ song: "not-a-song", voice: "timbila", volume: 9999 }] }));
check("unknown song falls back without failing the link", illegalSong.ok === true && illegalSong.state.slots[0].song === "mbavarira");
check("unknown values still keep the valid voice", illegalSong.state.slots[0].voice === "timbila");
check("volume is clamped", illegalSong.state.slots[0].volume === 400);

const bpmOnly = decodeMixShare(encodeMixShare({ bpm: 999, referenceHz: 400, hosho: { pattern: "nope", volume: -5 } }));
check("bpm and pitch clamp", bpmOnly.ok && bpmOnly.state.bpm === 200 && bpmOnly.state.referenceHz === 428);
check("bad hosho pattern falls back and volume clamps", bpmOnly.state.hosho.pattern === "classic" && bpmOnly.state.hosho.volume === 0);

function bytesOf(json: string): string {
  return btoa(json).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

check("empty payload fails soft", decodeMixShare("").ok === false && decodeMixShare("   ").ok === false);
check("garbage payload fails soft", decodeMixShare("@@@").ok === false && decodeMixShare("!!!!").ok === false);
check("non-object json fails soft", decodeMixShare(bytesOf("[]")).ok === false && decodeMixShare(bytesOf("null")).ok === false);
check("future version fails soft", decodeMixShare(bytesOf(JSON.stringify({ v: 2, b: 140 }))).ok === false);
check("truncated json fails soft", decodeMixShare(defaultPayload.slice(0, 4)).ok === false);
const failedState = decodeMixShare("not a link");
same("failed decode returns the factory mix", failedState.state, defaults);
check("failed decode has no title", failedState.title === "");

const hostile = decodeMixShare(bytesOf(JSON.stringify({ v: 1, t: "  Bad\u0000Title  ", b: "128", k: { "9": { a: true }, "3": { a: "yes", v: "timbila" } } })));
check("string bpm and extra slot are tolerated", hostile.ok === true && hostile.state.bpm === 128);
check("title is cleaned", hostile.title === "Bad Title");
check("non-boolean enabled does not add M3", hostile.state.slots[2].enabled === false && hostile.state.slots[2].voice === "timbila");

const searchUrl = "https://mbira.example/Mbira-app/?mix=abc123#njari";
const hashUrl = "https://mbira.example/Mbira-app/#mbira?mix=abc123";
check("search mix is read", readMixPayloadFromLocation(new URL(searchUrl)) === "abc123");
check("hash mix is read", readMixPayloadFromLocation(new URL(hashUrl)) === "abc123");
check(
  "hash sync keeps the mix and can retarget the instrument",
  urlWithInstrument(hashUrl, "njari") === "/Mbira-app/?mix=abc123#njari"
);
check(
  "search mix survives an instrument change",
  urlWithInstrument(searchUrl, "mbira") === "/Mbira-app/?mix=abc123#mbira"
);
check("bare app url only gains a hash", urlWithInstrument("https://mbira.example/Mbira-app/", "mbira") === "/Mbira-app/#mbira");

const shared = buildShareUrl(customPayload, "https://mbira.example/Mbira-app/#njari?mix=old");
const sharedUrl = new URL(shared);
check("share url points at mbira", sharedUrl.hash === "#mbira");
check("share url replaces any previous mix", sharedUrl.searchParams.get("mix") === customPayload);
check("pasted search link extracts", extractMixPayload(shared) === customPayload);
check("pasted hash link extracts", extractMixPayload(`https://mbira.example/Mbira-app/#mbira?mix=${customPayload}`) === customPayload);
check("raw token extracts", extractMixPayload(customPayload) === customPayload);
check("blank paste extracts nothing", extractMixPayload("  ") === null);

const memory = new Map<string, string>();
Object.defineProperty(globalThis, "localStorage", {
  configurable: true,
  value: {
    getItem: (key: string) => memory.get(key) ?? null,
    setItem: (key: string, value: string) => {
      memory.set(key, value);
    },
    removeItem: (key: string) => {
      memory.delete(key);
    },
  },
});

const saved = saveBeat("Midnight Mbavarira Groove", customPayload);
check("save stores one beat", saved.length === 1 && saved[0].title === "Midnight Mbavarira Groove");
check("saved beat reloads", loadSavedBeats()[0]?.payload === customPayload);
const removed = deleteSavedBeat(saved[0].id);
check("delete removes the beat", removed.length === 0 && loadSavedBeats().length === 0);
check("invalid beat is not stored", saveBeat("nope", "@@@").length === 0);


// v5.3: M7-M10
check("default mix has 10 slots", defaults.slots.length === 10);
check("default M7-M10 are off", defaults.slots.slice(6).every((s) => !s.enabled));
const sixOnly = customMix();
const sixPayload = encodeMixShare(sixOnly);
check("six-mbira mix writes no M7-M10 slot data", ["7", "8", "9", "10"].every((k) => !(wireJson(sixPayload).k && (wireJson(sixPayload).k as Record<string, unknown>)[k])));
const oldSixWire = bytesOf(JSON.stringify({ v: 1, k: { "1": { s: "karigamombe" }, "2": { a: true, g: 85 }, "5": { a: true, u: "gandanga", r: "A" }, "6": { a: true, u: "gandanga", r: "A" } }, va: { l: true } }));
const oldSix = decodeMixShare(oldSixWire);
check("old six-slot link decodes", oldSix.ok === true);
check("old six-slot link keeps M2 and M5/M6 on", oldSix.state.slots[1].volume === 85 && oldSix.state.slots[4].enabled && oldSix.state.slots[5].enabled && oldSix.state.slots[4].tuning === "gandanga");
check("old six-slot link leaves M7-M10 off at defaults", oldSix.state.slots.slice(6).every((s, i) => !s.enabled && JSON.stringify(s) === JSON.stringify(defaults.slots[6 + i])));
const ten = defaultMixShareState();
ten.focus = 9;
for (let i = 6; i < 10; i++) ten.slots[i] = { ...ten.slots[i], enabled: true };
ten.slots[8] = { ...ten.slots[8], volume: 55, pan: -0.3 };
const tenBack = decodeMixShare(encodeMixShare(ten));
same("M7-M10 round-trip through a share link", tenBack.state, ten);
check("focus on M9 survives", tenBack.state.focus === 9);

const mareh = defaultMixShareState();
mareh.slots[0] = { ...mareh.slots[0], song: "marehwarehwa_style", tuning: "nyamaropa", root: "D" };
mareh.slots[1] = { ...mareh.slots[1], song: "marehwarehwa_style", tuning: "nyamaropa", root: "D" };
mareh.bpm = 178;
mareh.traditionalCents = true;
const marehBack = decodeMixShare(encodeMixShare(mareh));
same("Marehwarehwa mix round-trips through a share link", marehBack.state, mareh);
check("Marehwarehwa share keeps Nyamaropa D", marehBack.state.slots[0].song === "marehwarehwa_style" && marehBack.state.slots[0].root === "D");

const mawu = defaultMixShareState();
mawu.slots[0] = { ...mawu.slots[0], song: "mawungira_enharira", tuning: "gandanga", root: "G" };
mawu.slots[1] = { ...mawu.slots[1], song: "mawungira_enharira", tuning: "gandanga", root: "G" };
mawu.bpm = 189;
mawu.traditionalCents = true;
const mawuBack = decodeMixShare(encodeMixShare(mawu));
same("Mawungira mix round-trips through a share link", mawuBack.state, mawu);

const unknownSong = decodeMixShare(bytesOf(JSON.stringify({ v: 1, k: { "1": { s: "not-a-song" } } })));
check("unknown share song falls back to Mbavarira", unknownSong.ok === true && unknownSong.state.slots[0].song === "mbavarira");
const nhemamusasaShare = defaultMixShareState();
nhemamusasaShare.slots[0] = { ...nhemamusasaShare.slots[0], song: "nhemamusasa" };
nhemamusasaShare.slots[1] = { ...nhemamusasaShare.slots[1], song: "nhemamusasa" };
const nhemamusasaBack = decodeMixShare(encodeMixShare(nhemamusasaShare));
check("Nhemamusasa share keeps the song and has no guitar field", nhemamusasaBack.state.slots[0].song === "nhemamusasa" && !("guitars" in (wireJson(encodeMixShare(nhemamusasaShare)) as Record<string, unknown>)));

if (failed > 0) {
  throw new Error(`${failed} mixShare test${failed === 1 ? "" : "s"} failed`);
}
console.log("mixShare tests passed");
