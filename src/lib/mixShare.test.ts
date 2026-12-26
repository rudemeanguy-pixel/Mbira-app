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
  state.ngoma = { on: false, volume: 0.35, voice: "low_high", pattern: "soft_pulse", pocketMs: 0 };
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
check("default payload is versioned", defaultWire.v === 2);
check("default payload omits factory fields", Object.keys(defaultWire).length === 1);
check("default payload stays tiny", defaultPayload.length < 16);
check("current factory song is Nhemamusasa 3", defaults.slots[0].song === "nhemamusasa3" && defaults.slots[1].enabled === true);
const sharedSongMix = defaultMixShareState();
sharedSongMix.slots = sharedSongMix.slots.map((slot) => ({ ...slot, song: "shumba" }));
const sharedSongPayload = encodeMixShare(sharedSongMix);
check("a shared song writes one mix-level song field", wireJson(sharedSongPayload).s === "shumba" && wireJson(sharedSongPayload).k == null);
check("a shared song link stays short", sharedSongPayload.length < 40);
same("a shared song round-trips on every slot", decodeMixShare(sharedSongPayload).state.slots.map((slot) => slot.song), sharedSongMix.slots.map((slot) => slot.song));
same("default decodes to factory mix", decodeMixShare(defaultPayload).state, defaults);
check("default decode is ok", decodeMixShare(defaultPayload).ok === true);

const custom = customMix();
const customPayload = encodeMixShare(custom);
const decodedCustom = decodeMixShare(customPayload);
same("round-trip M1–M6, hosho, groove, and pitch", decodedCustom.state, custom);
check("custom decode is ok", decodedCustom.ok === true);
check("custom link is shorter than the pretty state", customPayload.length < JSON.stringify(custom).length);
check("custom link keeps the version", wireJson(customPayload).v === 2);
check("custom link keeps the title", wireJson(customPayload).t === custom.title);
check("custom link records timbila and hosho", customPayload.length > 20 && wireJson(customPayload).h != null && wireJson(customPayload).k != null);

const partial = decodeMixShare(encodeMixShare({ bpm: 132, slots: [{ song: "shumba" }, { enabled: true }, { enabled: true, voice: "timbila" }] }));
check("partial link is accepted", partial.ok === true);
check("partial bpm is kept", partial.state.bpm === 132);
check("partial M1 song is kept and other M1 fields stay factory", partial.state.slots[0].song === "shumba" && partial.state.slots[0].voice === "real_mbira" && partial.state.slots[0].tuning === "gandanga");
check("partial M2 stays at the factory interlock level", partial.state.slots[1].enabled === true && partial.state.slots[1].volume === 60);
check("partial M3 timbila is enabled", partial.state.slots[2].enabled === true && partial.state.slots[2].voice === "timbila");
check("partial M5–M6 stay off", partial.state.slots[4].enabled === false && partial.state.slots[5].enabled === false);
check("partial title is empty", partial.title === "");

const illegalSong = decodeMixShare(encodeMixShare({ slots: [{ song: "not-a-song", voice: "timbila", volume: 9999 }] }));
check("unknown song falls back without failing the link", illegalSong.ok === true && illegalSong.state.slots[0].song === "nhemamusasa3");
check("unknown values still keep the valid voice", illegalSong.state.slots[0].voice === "timbila");
check("volume is clamped", illegalSong.state.slots[0].volume === 400);

const bpmOnly = decodeMixShare(encodeMixShare({ bpm: 999, referenceHz: 400, hosho: { pattern: "nope", volume: -5 } }));
check("bpm and pitch clamp", bpmOnly.ok && bpmOnly.state.bpm === 200 && bpmOnly.state.referenceHz === 428);
const tenth = decodeMixShare(encodeMixShare({ bpm: 112.4 }));
check("share links keep 0.1 BPM precision", tenth.ok && tenth.state.bpm === 112.4);
check("default payload omits Go Low High", wireJson(defaultPayload).gl == null);
const lowHigh = defaultMixShareState();
lowHigh.goLowHigh = -40;
lowHigh.registerBaseline = lowHigh.slots.map((slot) => slot.offset);
const lowHighBack = decodeMixShare(encodeMixShare(lowHigh));
check("Go Low High round-trips when not centered", lowHighBack.state.goLowHigh === -40);
check("older links decode Go Low High as 0", decodeMixShare(defaultPayload).state.goLowHigh === 0);
const legacyHigh = decodeMixShare(encodeMixShare({ variation: { highLines: true, style: "high", highPlayers: 3 } }));
check("older High Lines links still decode", legacyHigh.ok && legacyHigh.state.variation.highLines === true && legacyHigh.state.variation.style === "high");
check("older High Lines links keep the player stepper", legacyHigh.state.variation.highPlayers === 3);
check("older links still decode a closed Variations disclosure", decodeMixShare(defaultPayload).state.variationOpen === false);
check("bad hosho pattern falls back and volume clamps", bpmOnly.state.hosho.pattern === "classic" && bpmOnly.state.hosho.volume === 0);

function bytesOf(json: string): string {
  return btoa(json).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

check("empty payload fails soft", decodeMixShare("").ok === false && decodeMixShare("   ").ok === false);
check("garbage payload fails soft", decodeMixShare("@@@").ok === false && decodeMixShare("!!!!").ok === false);
check("non-object json fails soft", decodeMixShare(bytesOf("[]")).ok === false && decodeMixShare(bytesOf("null")).ok === false);
check("future version fails soft", decodeMixShare(bytesOf(JSON.stringify({ v: 3, b: 140 }))).ok === false);
const legacyFactoryWire = bytesOf(JSON.stringify({ v: 1 }));
const legacyFactoryDecoded = decodeMixShare(legacyFactoryWire);
check("legacy v1 factory link still opens Mbavarira", legacyFactoryDecoded.ok === true && legacyFactoryDecoded.state.slots[0].song === "mbavarira" && legacyFactoryDecoded.state.slots[1].enabled === false);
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


// v5.3: M7-M10; later expansion: M11-M13
check("default mix has 13 slots", defaults.slots.length === 13);
check("default M7-M13 are off", defaults.slots.slice(6).every((s) => !s.enabled));
check("default voices are Mbira With Buzzer", defaults.slots.every((s) => s.voice === "real_mbira"));
const sixOnly = customMix();
const sixPayload = encodeMixShare(sixOnly);
check("six-mbira mix writes no M7-M13 slot data", ["7", "8", "9", "10", "11", "12", "13"].every((k) => !(wireJson(sixPayload).k && (wireJson(sixPayload).k as Record<string, unknown>)[k])));
const oldSixWire = bytesOf(JSON.stringify({ v: 1, k: { "1": { s: "karigamombe" }, "2": { a: true, g: 85 }, "5": { a: true, u: "gandanga", r: "A" }, "6": { a: true, u: "gandanga", r: "A" } }, va: { l: true } }));
const oldSix = decodeMixShare(oldSixWire);
check("old six-slot link decodes", oldSix.ok === true);
check("old six-slot link keeps M2 and M5/M6 on", oldSix.state.slots[1].volume === 85 && oldSix.state.slots[4].enabled && oldSix.state.slots[5].enabled && oldSix.state.slots[4].tuning === "gandanga");
check("old six-slot link leaves M7-M13 off at defaults", oldSix.state.slots.slice(6).every((s) => !s.enabled && s.song === "mbavarira"));
const ten = defaultMixShareState();
ten.focus = 9;
for (let i = 6; i < 10; i++) ten.slots[i] = { ...ten.slots[i], enabled: true };
ten.slots[8] = { ...ten.slots[8], volume: 55, pan: -0.3 };
const tenBack = decodeMixShare(encodeMixShare(ten));
same("M7-M10 round-trip through a share link", tenBack.state, ten);
check("focus on M9 survives", tenBack.state.focus === 9);
check("old ten-slot link leaves M11-M13 off", tenBack.state.slots.slice(10).every((s) => !s.enabled));
const thirteen = defaultMixShareState();
thirteen.focus = 13;
for (let i = 6; i < 13; i++) thirteen.slots[i] = { ...thirteen.slots[i], enabled: true };
thirteen.slots[12] = { ...thirteen.slots[12], volume: 58, pan: -0.14, part: "solo", offset: 1 };
const thirteenBack = decodeMixShare(encodeMixShare(thirteen));
same("M11-M13 round-trip through a share link", thirteenBack.state, thirteen);
check("focus on M13 survives", thirteenBack.state.focus === 13);
check("full 13-slot share link stays under the payload cap", encodeMixShare(thirteen).length < 12000);
const allOn = defaultMixShareState();
allOn.slots = allOn.slots.map((slot) => ({ ...slot, enabled: true }));
const allOnPayload = encodeMixShare(allOn);
check("enabling every board writes a compact on-mask", wireJson(allOnPayload).on === 8191 && wireJson(allOnPayload).k == null);
check("enabling every board stays a short share payload", allOnPayload.length < 24);
same("all-on mask round-trips", decodeMixShare(allOnPayload).state.slots.map((slot) => slot.enabled), allOn.slots.map((slot) => slot.enabled));
const chemuThirteen = defaultMixShareState();
chemuThirteen.focus = 13;
chemuThirteen.slots[0] = { ...chemuThirteen.slots[0], song: "chemutengure", tuning: "nyamaropa", root: "Bb" };
for (let i = 1; i < 13; i++) {
  chemuThirteen.slots[i] = {
    ...chemuThirteen.slots[i],
    enabled: true,
    song: "chemutengure",
    linked: true,
    volume: chemuThirteen.slots[i].volume > 0 ? chemuThirteen.slots[i].volume : 85,
  };
}
const chemuThirteenBack = decodeMixShare(encodeMixShare(chemuThirteen));
same("chemutengure 13-slot mix round-trips with ngoma omitted", chemuThirteenBack.state, chemuThirteen);
check("chemutengure 13-slot default mix omits ng", wireJson(encodeMixShare(chemuThirteen)).ng == null);
chemuThirteen.ngoma = { on: true, volume: 0.35, voice: "low_high", pattern: "soft_pulse", pocketMs: 0 };
const chemuNgomaBack = decodeMixShare(encodeMixShare(chemuThirteen));
same("chemutengure 13-slot mix round-trips with ngoma on", chemuNgomaBack.state, chemuThirteen);
check("chemutengure 13-slot ngoma-on mix writes ng", wireJson(encodeMixShare(chemuThirteen)).ng != null);

const shifted = defaultMixShareState();
shifted.slots[0] = { ...shifted.slots[0], root: "C" };
shifted.slots[1] = { ...shifted.slots[1], root: "C" };
shifted.slots[4] = { ...shifted.slots[4], root: "Bb" };
shifted.slots[5] = { ...shifted.slots[5], root: "Bb" };
const shiftedBack = decodeMixShare(encodeMixShare(shifted));
same("shifted orchestra roots round-trip through a share link", shiftedBack.state, shifted);
check("old factory link still opens on Root A", decodeMixShare(defaultPayload).state.slots[0].root === "A");
check("unknown share fields stay ignored", decodeMixShare(bytesOf(JSON.stringify({ v: 1, rk: "C" }))).ok === true);

check("default payload omits ngoma", wireJson(defaultPayload).ng == null);
check("custom mix with ngoma off still omits ng", wireJson(customPayload).ng == null);
const legacyFactory = legacyFactoryWire;
const legacyDecoded = decodeMixShare(legacyFactory);
check("legacy factory link decodes ngoma off", legacyDecoded.ok === true && legacyDecoded.state.ngoma.on === false);
check("legacy factory link still decodes the old Mbavarira mix", legacyDecoded.ok === true && legacyDecoded.state.slots[0].song === "mbavarira");
const legacyCustom = customPayload;
const legacyCustomDecoded = decodeMixShare(legacyCustom);
check("legacy custom link still round-trips through decode", legacyCustomDecoded.ok === true && decodeMixShare(encodeMixShare(legacyCustomDecoded.state)).ok === true);
const oldHoshoWire = bytesOf(JSON.stringify({ v: 1, h: { o: true, g: 55, p: "driving", z: false } }));
const oldHoshoDecoded = decodeMixShare(oldHoshoWire);
check("legacy hosho-only link still opens", oldHoshoDecoded.ok === true && oldHoshoDecoded.state.hosho.on === true);
check("legacy hosho-only link leaves ngoma off", oldHoshoDecoded.state.ngoma.on === false);
check("legacy hosho-only link still keeps Hosho on", oldHoshoDecoded.state.hosho.on === true && oldHoshoDecoded.state.hosho.volume === 55);

const ngomaOn = defaultMixShareState();
ngomaOn.ngoma = { on: true, volume: 0.35, voice: "low_high", pattern: "soft_pulse", pocketMs: 0 };
const ngomaPayload = encodeMixShare(ngomaOn);
check("ngoma-on link writes ng", wireJson(ngomaPayload).ng != null);
const ngomaBack = decodeMixShare(ngomaPayload);
same("ngoma-on round-trip", ngomaBack.state.ngoma, ngomaOn.ngoma);
const ngomaCustom = defaultMixShareState();
ngomaCustom.ngoma = { on: true, volume: 0.42, voice: "low", pattern: "soft_pulse", pocketMs: 12 };
same("custom ngoma round-trip", decodeMixShare(encodeMixShare(ngomaCustom)).state.ngoma, ngomaCustom.ngoma);

if (failed > 0) {
  throw new Error(`${failed} mixShare test${failed === 1 ? "" : "s"} failed`);
}
console.log("mixShare tests passed");
