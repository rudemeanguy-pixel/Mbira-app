/**
 * Compact, versioned share links for a Playable Mbira mix.
 *
 * The wire format is a base64url JSON object with `v: 2` and short keys.
 * Fields that match the current factory mix (Nhemamusasa 3, Gandanga A, four
 * core mbiras, hosho ready but off) are omitted so untouched setups stay a few
 * characters long. Version 1 links still decode with the older Mbavarira factory.
 *
 * Playable Mbira's percussion buses are the hosho shaker (level, pattern, buzz)
 * and an optional synthesized ngoma layer (`ng`). Ngoma is omitted from the
 * wire when it is off or still at factory defaults, so legacy `?mix=` links
 * stay byte-identical. Chopi timbila is a per-slot voice (`timbila`), not a
 * separate track. Groove lives in the variation block; concert pitch is `hz`.
 */

export const MIX_SHARE_VERSION = 2;
export const LEGACY_MIX_SHARE_VERSION = 1;
export const SAVED_BEATS_STORAGE_KEY = "mbira-app.savedBeats.v1";
const MAX_PAYLOAD_CHARS = 12000;
const MAX_SAVED_BEATS = 24;
const MAX_TITLE_CHARS = 80;

const SONGS = [
  "bangiza",
  "nyamaropa",
  "nhemamusasa",
  "taireva",
  "mahororo",
  "karigamombe",
  "chakwi",
  "nyamamusango",
  "bukatiende",
  "shumba",
  "marenje",
  "dande",
  "mbavarira",
  "chaminuka",
  "nhemamusasa2",
  "nhemamusasa3",
  "mbavarira_mahealani",
  "chipembere",
  "nhimutimu",
  "karimugomba",
  "shumbayemukwasha",
  "guruswa",
  "nhemamusasayepasi",
  "chemutengure",
] as const;

const TUNINGS = [
  "nyamaropa",
  "magaya",
  "dambatsoko",
  "mahororo",
  "gandanga",
  "gandanga_mahealani",
  "nemakonde",
  "bass_nemakonde",
  "katsanzaira",
  "mazingizi",
  "dongonda",
  "saungweme",
  "nhemamusasa",
  "nyunganyunga",
  "chakwi",
  "bangiza",
  "nyabango",
  "taireva",
] as const;

const ROOTS = ["G", "G#", "A", "Bb", "B", "C", "C#", "D", "Eb", "E", "F", "F#"] as const;

const VOICES = [
  "mbira_clean",
  "real_mbira",
  "timbila",
  "mbira",
  "marimba",
  "balafon",
  "kora",
  "guitar",
  "rhodes",
  "synth",
  "steelpan",
] as const;

const PARTS = [
  "duriro",
  "dongonda",
  "kushaura",
  "kutsinhira",
  "bass_interlock",
  "high_counter",
  "solo",
] as const;

const VARIATION_STYLES = ["core", "bass", "high", "sync", "dense", "sparse", "auto"] as const;
const HOSHO_PATTERNS = ["classic", "driving", "cross", "halftime"] as const;
const NGOMA_VOICES = ["low", "mid", "low_high"] as const;
const NGOMA_PATTERNS = ["soft_pulse"] as const;
const MODES = ["player", "teacher"] as const;
const PART_MODES = ["kushaura", "kutsinhira"] as const;
const STAGES = ["off", "chords", "left", "right", "both"] as const;
const LAYOUTS = ["9", "22", "23", "24", "26", "28"] as const;
const BASS_PREFS = ["auto", "on", "off"] as const;
const LOUDNESS = ["normal", "loud", "max"] as const;

export interface MixVariationShare {
  style: (typeof VARIATION_STYLES)[number];
  bass: number;
  high: number;
  density: number;
  every: 1 | 2 | 4;
  evolve: boolean;
  highLines: boolean;
  /** v5.3 "High line players": absent in older links = auto. */
  highPlayers?: "auto" | 1 | 2 | 3 | 4;
}

export interface MixHoshoShare {
  on: boolean;
  volume: number;
  pattern: (typeof HOSHO_PATTERNS)[number];
  buzz: boolean;
}

/** Optional synthesized ngoma bus. Factory default is off, so legacy links omit `ng`. */
export interface MixNgomaShare {
  on: boolean;
  volume: number;
  voice: (typeof NGOMA_VOICES)[number];
  pattern: (typeof NGOMA_PATTERNS)[number];
  pocketMs: number;
}

/** One mbira in the M1–M13 mixing station. `offset` is the octave register. */
export interface MixSlotShare {
  enabled: boolean;
  song: string;
  linked: boolean;
  tuning: string;
  root: string;
  voice: string;
  volume: number;
  pan: number;
  part: string;
  offset: number;
}

export interface MixShareState {
  title: string;
  bpm: number;
  mode: (typeof MODES)[number];
  partMode: (typeof PART_MODES)[number];
  stage: (typeof STAGES)[number];
  phrase: number;
  traditionalCents: boolean;
  layout: (typeof LAYOUTS)[number];
  extraBass: (typeof BASS_PREFS)[number];
  loudness: (typeof LOUDNESS)[number];
  buzz: boolean;
  clarity: number;
  showLabels: boolean;
  octaveColors: boolean;
  dualBoards: boolean;
  soloVol: number;
  focus: 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13;
  variationOpen: boolean;
  referenceHz: number;
  variation: MixVariationShare;
  hosho: MixHoshoShare;
  ngoma: MixNgomaShare;
  /** Auto Mixer register balance. 0 is omitted from `?mix=` links. */
  goLowHigh: number;
  /** Natural M1–M13 offsets captured when Go Low · Go High leaves 0. */
  registerBaseline?: number[];
  /** M1–M13. Older links decode missing M7–M13 slots at their defaults (off). */
  slots: MixSlotShare[];
}

export const MIX_BPM_MIN = 40;
export const MIX_BPM_MAX = 200;

export const MIX_BPM_STEP = 0.1;

export function clampMixBpm(value: number): number {
  if (!Number.isFinite(value)) return 105;
  const clamped = Math.max(MIX_BPM_MIN, Math.min(MIX_BPM_MAX, value));
  return Math.round(clamped * 10) / 10;
}

export function stepMixBpm(value: number, delta: number): number {
  return clampMixBpm(clampMixBpm(value) + delta);
}

export function formatMixBpm(value: number): string {
  const bpm = clampMixBpm(value);
  return Number.isInteger(bpm) ? String(bpm) : bpm.toFixed(1);
}

export interface DecodeMixResult {
  ok: boolean;
  state: MixShareState;
  /** Same as `state.title`, kept for call sites that only need the banner label. */
  title: string;
  error?: string;
}

export interface SavedBeat {
  id: string;
  title: string;
  payload: string;
  savedAt: number;
}

const LEGACY_SLOTS: readonly MixSlotShare[] = [
  { enabled: true, song: "mbavarira", linked: true, tuning: "gandanga", root: "A", voice: "real_mbira", volume: 100, pan: 0, part: "kushaura", offset: 0 },
  { enabled: false, song: "mbavarira", linked: true, tuning: "gandanga", root: "A", voice: "real_mbira", volume: 0, pan: 0.3, part: "kutsinhira", offset: 0 },
  { enabled: false, song: "mbavarira", linked: true, tuning: "gandanga", root: "A", voice: "real_mbira", volume: 80, pan: -0.38, part: "duriro", offset: 0 },
  { enabled: false, song: "mbavarira", linked: true, tuning: "gandanga", root: "A", voice: "real_mbira", volume: 75, pan: -0.08, part: "dongonda", offset: 0 },
  { enabled: false, song: "mbavarira", linked: true, tuning: "nyamaropa", root: "G", voice: "real_mbira", volume: 75, pan: 0.5, part: "high_counter", offset: 1 },
  { enabled: false, song: "mbavarira", linked: true, tuning: "dongonda", root: "G", voice: "real_mbira", volume: 72, pan: 0.12, part: "bass_interlock", offset: -1 },
  // M7–M10 (v5.3): off by default, doubling existing core parts in Mbira 1's tuning.
  { enabled: false, song: "mbavarira", linked: true, tuning: "gandanga", root: "A", voice: "real_mbira", volume: 70, pan: -0.5, part: "kushaura", offset: 0 },
  { enabled: false, song: "mbavarira", linked: true, tuning: "gandanga", root: "A", voice: "real_mbira", volume: 70, pan: 0.4, part: "kutsinhira", offset: 0 },
  { enabled: false, song: "mbavarira", linked: true, tuning: "gandanga", root: "A", voice: "real_mbira", volume: 68, pan: -0.24, part: "duriro", offset: 0 },
  { enabled: false, song: "mbavarira", linked: true, tuning: "gandanga", root: "A", voice: "real_mbira", volume: 66, pan: 0.22, part: "dongonda", offset: 0 },
  // M11–M13: off by default. Second high line, second bass interlock, and a +1 oct solo.
  { enabled: false, song: "mbavarira", linked: true, tuning: "nyamaropa", root: "C", voice: "real_mbira", volume: 64, pan: -0.62, part: "high_counter", offset: 1 },
  { enabled: false, song: "mbavarira", linked: true, tuning: "dongonda", root: "C", voice: "real_mbira", volume: 62, pan: 0.56, part: "bass_interlock", offset: -1 },
  { enabled: false, song: "mbavarira", linked: true, tuning: "gandanga", root: "A", voice: "real_mbira", volume: 60, pan: -0.14, part: "solo", offset: 1 },
];
const DEFAULT_SLOTS: readonly MixSlotShare[] = [
  { enabled: true, song: "nhemamusasa3", linked: true, tuning: "gandanga", root: "A", voice: "real_mbira", volume: 100, pan: 0, part: "kushaura", offset: 0 },
  { enabled: true, song: "nhemamusasa3", linked: true, tuning: "gandanga", root: "A", voice: "real_mbira", volume: 60, pan: 0.3, part: "kutsinhira", offset: 0 },
  { enabled: true, song: "nhemamusasa3", linked: true, tuning: "gandanga", root: "A", voice: "real_mbira", volume: 80, pan: -0.38, part: "duriro", offset: 0 },
  { enabled: true, song: "nhemamusasa3", linked: true, tuning: "gandanga", root: "A", voice: "real_mbira", volume: 75, pan: -0.08, part: "dongonda", offset: 0 },
  { enabled: false, song: "nhemamusasa3", linked: true, tuning: "nyamaropa", root: "G", voice: "real_mbira", volume: 75, pan: 0.5, part: "high_counter", offset: 1 },
  { enabled: false, song: "nhemamusasa3", linked: true, tuning: "dongonda", root: "G", voice: "real_mbira", volume: 72, pan: 0.12, part: "bass_interlock", offset: -1 },
  { enabled: false, song: "nhemamusasa3", linked: true, tuning: "gandanga", root: "A", voice: "real_mbira", volume: 70, pan: -0.5, part: "kushaura", offset: 0 },
  { enabled: false, song: "nhemamusasa3", linked: true, tuning: "gandanga", root: "A", voice: "real_mbira", volume: 70, pan: 0.4, part: "kutsinhira", offset: 0 },
  { enabled: false, song: "nhemamusasa3", linked: true, tuning: "gandanga", root: "A", voice: "real_mbira", volume: 68, pan: -0.24, part: "duriro", offset: 0 },
  { enabled: false, song: "nhemamusasa3", linked: true, tuning: "gandanga", root: "A", voice: "real_mbira", volume: 66, pan: 0.22, part: "dongonda", offset: 0 },
  { enabled: false, song: "nhemamusasa3", linked: true, tuning: "nyamaropa", root: "C", voice: "real_mbira", volume: 64, pan: -0.62, part: "high_counter", offset: 1 },
  { enabled: false, song: "nhemamusasa3", linked: true, tuning: "dongonda", root: "C", voice: "real_mbira", volume: 62, pan: 0.56, part: "bass_interlock", offset: -1 },
  { enabled: false, song: "nhemamusasa3", linked: true, tuning: "gandanga", root: "A", voice: "real_mbira", volume: 60, pan: -0.14, part: "solo", offset: 1 },
];
const SLOT_COUNT = 13;
const SLOT_INDEXES = Array.from({ length: SLOT_COUNT }, (_, i) => i);

export function legacyDefaultMixShareState(): MixShareState {
  return {
    title: "",
    bpm: 105,
    mode: "teacher",
    partMode: "kushaura",
    stage: "chords",
    phrase: 0,
    traditionalCents: false,
    layout: "22",
    extraBass: "auto",
    loudness: "max",
    buzz: false,
    clarity: 68,
    showLabels: true,
    octaveColors: true,
    dualBoards: true,
    soloVol: 300,
    focus: 1,
    variationOpen: false,
    referenceHz: 440,
    variation: { style: "core", bass: 0, high: 0, density: 50, every: 2, evolve: false, highLines: false },
    hosho: { on: false, volume: 70, pattern: "classic", buzz: true },
    ngoma: { on: false, volume: 0.35, voice: "low_high", pattern: "soft_pulse", pocketMs: 0 },
    goLowHigh: 0,
    slots: LEGACY_SLOTS.map((slot) => ({ ...slot })),
  };
}

export function defaultMixShareState(): MixShareState {
  return {
    title: "",
    bpm: 105,
    mode: "teacher",
    partMode: "kushaura",
    stage: "both",
    phrase: 0,
    traditionalCents: false,
    layout: "22",
    extraBass: "auto",
    loudness: "max",
    buzz: true,
    clarity: 68,
    showLabels: true,
    octaveColors: true,
    dualBoards: true,
    soloVol: 300,
    focus: 1,
    variationOpen: false,
    referenceHz: 440,
    variation: { style: "core", bass: 0, high: 0, density: 50, every: 2, evolve: false, highLines: false },
    hosho: { on: false, volume: 0, pattern: "classic", buzz: true },
    ngoma: { on: false, volume: 0.35, voice: "low_high", pattern: "soft_pulse", pocketMs: 0 },
    goLowHigh: 0,
    slots: DEFAULT_SLOTS.map((slot) => ({ ...slot })),
  };
}

function sanitizeRegisterBaseline(raw: unknown): number[] | undefined {
  if (!Array.isArray(raw) || raw.length === 0) return undefined;
  const out: number[] = [];
  for (let i = 0; i < SLOT_COUNT; i++) {
    out.push(clampInt(raw[i], 0, -1, 1));
  }
  return out;
}

function asRecord(value: unknown): Record<string, unknown> | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  return value as Record<string, unknown>;
}

function clampInt(value: unknown, fallback: number, min: number, max: number): number {
  const n = typeof value === "number" ? value : typeof value === "string" && value.trim() !== "" ? Number(value) : NaN;
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, Math.round(n)));
}

function clampPan(value: unknown, fallback: number): number {
  const n = typeof value === "number" ? value : typeof value === "string" && value.trim() !== "" ? Number(value) : NaN;
  if (!Number.isFinite(n)) return fallback;
  const rounded = Math.round(Math.max(-1, Math.min(1, n)) * 100) / 100;
  return rounded;
}

function clampHz(value: unknown, fallback: number): number {
  const n = typeof value === "number" ? value : typeof value === "string" && value.trim() !== "" ? Number(value) : NaN;
  if (!Number.isFinite(n)) return fallback;
  const rounded = Math.round(n * 10) / 10;
  return Math.max(428, Math.min(448, rounded));
}

function pickEnum<T extends string>(value: unknown, allowed: readonly T[], fallback: T): T {
  return typeof value === "string" && (allowed as readonly string[]).includes(value) ? (value as T) : fallback;
}

function pickBool(value: unknown, fallback: boolean): boolean {
  return typeof value === "boolean" ? value : fallback;
}

export function sanitizeTitle(value: unknown): string {
  if (typeof value !== "string") return "";
  return value.replace(/[\u0000-\u001F\u007F]/g, " ").replace(/\s+/g, " ").trim().slice(0, MAX_TITLE_CHARS);
}

function sanitizeSlot(index: number, raw: unknown, slots: readonly MixSlotShare[] = DEFAULT_SLOTS): MixSlotShare {
  const defaults = slots[index];
  const rec = asRecord(raw);
  if (!rec) return { ...defaults };
  const has = (key: string) => rec[key] !== undefined && rec[key] !== null;
  let volume = has("volume") ? clampInt(rec.volume, defaults.volume, 0, 400) : defaults.volume;
  let enabled = has("enabled") ? rec.enabled === true : defaults.enabled;
  if (index < 2) {
    if (has("enabled") && rec.enabled === false) volume = 0;
    else if (has("enabled") && rec.enabled === true && volume <= 0) volume = index === 0 ? 100 : 85;
    enabled = volume > 0;
  }
  const everyOffset = has("offset") ? clampInt(rec.offset, defaults.offset, -1, 1) : defaults.offset;
  return {
    enabled,
    song: pickEnum(rec.song, SONGS, defaults.song),
    linked: index === 0 ? true : pickBool(rec.linked, defaults.linked),
    tuning: pickEnum(rec.tuning, TUNINGS, defaults.tuning),
    root: pickEnum(rec.root, ROOTS, defaults.root),
    voice: pickEnum(rec.voice, VOICES, defaults.voice),
    volume,
    pan: has("pan") ? clampPan(rec.pan, defaults.pan) : defaults.pan,
    part: pickEnum(rec.part, PARTS, defaults.part),
    offset: everyOffset,
  };
}

function sanitizeVariation(raw: unknown, factory: MixShareState = defaultMixShareState()): MixVariationShare {
  const defaults = factory.variation;
  const rec = asRecord(raw);
  if (!rec) return { ...defaults };
  const everyRaw = clampInt(rec.every, defaults.every, 1, 4);
  const every: 1 | 2 | 4 = everyRaw === 1 ? 1 : everyRaw === 4 ? 4 : 2;
  return {
    style: pickEnum(rec.style, VARIATION_STYLES, defaults.style),
    bass: clampInt(rec.bass, defaults.bass, 0, 100),
    high: clampInt(rec.high, defaults.high, 0, 100),
    density: clampInt(rec.density, defaults.density, 0, 100),
    every,
    evolve: pickBool(rec.evolve, defaults.evolve),
    highLines: pickBool(rec.highLines, defaults.highLines),
    ...(rec.highPlayers !== undefined ? { highPlayers: pickHighPlayers(rec.highPlayers) } : {}),
  };
}

function pickHighPlayers(raw: unknown): "auto" | 1 | 2 | 3 | 4 {
  return raw === 1 || raw === 2 || raw === 3 || raw === 4 ? raw : "auto";
}

function sanitizeHosho(raw: unknown, factory: MixShareState = defaultMixShareState()): MixHoshoShare {
  const defaults = factory.hosho;
  const rec = asRecord(raw);
  if (!rec) return { ...defaults };
  return {
    on: pickBool(rec.on, defaults.on),
    volume: clampInt(rec.volume, defaults.volume, 0, 400),
    pattern: pickEnum(rec.pattern, HOSHO_PATTERNS, defaults.pattern),
    buzz: pickBool(rec.buzz, defaults.buzz),
  };
}

function clampNgomaVolume(value: unknown, fallback: number): number {
  const n = typeof value === "number" ? value : typeof value === "string" && value.trim() !== "" ? Number(value) : NaN;
  if (!Number.isFinite(n)) return fallback;
  const unit = n > 1 ? n / 100 : n;
  return Math.round(Math.max(0, Math.min(1, unit)) * 1000) / 1000;
}

function sanitizeNgoma(raw: unknown, factory: MixShareState = defaultMixShareState()): MixNgomaShare {
  const defaults = factory.ngoma;
  const rec = asRecord(raw);
  if (!rec) return { ...defaults };
  return {
    on: pickBool(rec.on, defaults.on),
    volume: rec.volume !== undefined ? clampNgomaVolume(rec.volume, defaults.volume) : defaults.volume,
    voice: pickEnum(rec.voice, NGOMA_VOICES, defaults.voice),
    pattern: pickEnum(rec.pattern, NGOMA_PATTERNS, defaults.pattern),
    pocketMs: clampInt(rec.pocketMs, defaults.pocketMs, -15, 25),
  };
}

function ngomaIsDefault(ngoma: MixNgomaShare, factory: MixShareState = defaultMixShareState()): boolean {
  const defaults = factory.ngoma;
  return (
    ngoma.on === defaults.on &&
    ngoma.volume === defaults.volume &&
    ngoma.voice === defaults.voice &&
    ngoma.pattern === defaults.pattern &&
    ngoma.pocketMs === defaults.pocketMs
  );
}

/** Fill any missing or illegal field from the factory mix. Never throws. */
export function sanitizeMixShareState(input: unknown, defaults: MixShareState = defaultMixShareState()): MixShareState {
  const rec = asRecord(input);
  if (!rec) return defaults;
  const slotsIn = Array.isArray(rec.slots) ? rec.slots : null;
  const focus = clampInt(rec.focus, defaults.focus, 1, 13);
  return {
    title: sanitizeTitle(rec.title),
    bpm: clampMixBpm(typeof rec.bpm === "number" ? rec.bpm : typeof rec.bpm === "string" && rec.bpm.trim() !== "" ? Number(rec.bpm) : defaults.bpm),
    mode: pickEnum(rec.mode, MODES, defaults.mode),
    partMode: pickEnum(rec.partMode, PART_MODES, defaults.partMode),
    stage: pickEnum(rec.stage, STAGES, defaults.stage),
    phrase: clampInt(rec.phrase, defaults.phrase, 0, 4),
    traditionalCents: pickBool(rec.traditionalCents, defaults.traditionalCents),
    layout: pickEnum(rec.layout, LAYOUTS, defaults.layout),
    extraBass: pickEnum(rec.extraBass, BASS_PREFS, defaults.extraBass),
    loudness: pickEnum(rec.loudness, LOUDNESS, defaults.loudness),
    buzz: pickBool(rec.buzz, defaults.buzz),
    clarity: clampInt(rec.clarity, defaults.clarity, 0, 100),
    showLabels: pickBool(rec.showLabels, defaults.showLabels),
    octaveColors: pickBool(rec.octaveColors, defaults.octaveColors),
    dualBoards: pickBool(rec.dualBoards, defaults.dualBoards),
    soloVol: clampInt(rec.soloVol, defaults.soloVol, 0, 400),
    focus: (focus >= 2 && focus <= 13 ? focus : 1) as MixShareState["focus"],
    variationOpen: pickBool(rec.variationOpen, defaults.variationOpen),
    referenceHz: clampHz(rec.referenceHz, defaults.referenceHz),
    variation: sanitizeVariation(rec.variation, defaults),
    hosho: sanitizeHosho(rec.hosho, defaults),
    ngoma: sanitizeNgoma(rec.ngoma, defaults),
    goLowHigh: clampInt(rec.goLowHigh, defaults.goLowHigh, -100, 100),
    ...(() => {
      const baseline = sanitizeRegisterBaseline(rec.registerBaseline);
      const amount = clampInt(rec.goLowHigh, defaults.goLowHigh, -100, 100);
      return baseline && amount !== 0 ? { registerBaseline: baseline } : {};
    })(),
    slots: SLOT_INDEXES.map((index) => sanitizeSlot(index, slotsIn ? slotsIn[index] : undefined, defaults.slots)),
  };
}

function expandSlot(raw: unknown): Record<string, unknown> | undefined {
  const rec = asRecord(raw);
  if (!rec) return undefined;
  const out: Record<string, unknown> = {};
  if ("a" in rec) out.enabled = rec.a === true;
  if ("s" in rec) out.song = rec.s;
  if ("l" in rec) out.linked = rec.l === true;
  if ("u" in rec) out.tuning = rec.u;
  if ("r" in rec) out.root = rec.r;
  if ("v" in rec) out.voice = rec.v;
  if ("g" in rec) out.volume = rec.g;
  if ("p" in rec) out.pan = rec.p;
  if ("o" in rec) out.part = rec.o;
  if ("q" in rec) out.offset = rec.q;
  return out;
}

function expandWire(rec: Record<string, unknown>): Record<string, unknown> {
  const slots = SLOT_INDEXES.map(() => undefined as Record<string, unknown> | undefined);
  if (Array.isArray(rec.k)) {
    for (let i = 0; i < SLOT_COUNT; i++) slots[i] = expandSlot(rec.k[i]);
  } else {
    const bag = asRecord(rec.k);
    if (bag) {
      for (let i = 0; i < SLOT_COUNT; i++) slots[i] = expandSlot(bag[String(i + 1)]);
    }
  }
  if (typeof rec.s === "string") {
    for (let i = 0; i < SLOT_COUNT; i++) {
      slots[i] = { ...(slots[i] ?? {}), song: slots[i]?.song ?? rec.s };
    }
  }
  if (typeof rec.on === "number" && Number.isFinite(rec.on)) {
    const mask = rec.on >>> 0;
    for (let i = 0; i < SLOT_COUNT; i++) {
      slots[i] = { ...(slots[i] ?? {}), enabled: (mask & (1 << i)) !== 0 };
    }
  }
  const variation = asRecord(rec.va);
  const hosho = asRecord(rec.h);
  const ngoma = asRecord(rec.ng);
  return {
    title: rec.t,
    bpm: rec.b,
    mode: rec.m,
    partMode: rec.pm,
    stage: rec.st,
    phrase: rec.ph,
    traditionalCents: rec.tc,
    layout: rec.ly,
    extraBass: rec.eb,
    loudness: rec.ld,
    buzz: rec.bz,
    clarity: rec.cl,
    showLabels: rec.lb,
    octaveColors: rec.oc,
    dualBoards: rec.db,
    soloVol: rec.sv,
    focus: rec.fc,
    variationOpen: rec.vo,
    referenceHz: rec.hz,
    variation: variation
      ? {
          style: variation.s,
          bass: variation.b,
          high: variation.h,
          density: variation.d,
          every: variation.e,
          evolve: variation.v,
          highLines: variation.l,
          ...(variation.p !== undefined ? { highPlayers: pickHighPlayers(variation.p) } : {}),
        }
      : undefined,
    hosho: hosho
      ? {
          on: hosho.o,
          volume: hosho.g,
          pattern: hosho.p,
          buzz: hosho.z,
        }
      : undefined,
    ngoma: ngoma
      ? {
          on: ngoma.o,
          volume: ngoma.g,
          voice: ngoma.v,
          pattern: ngoma.p,
          pocketMs: ngoma.k,
        }
      : undefined,
    goLowHigh: rec.gl,
    registerBaseline: rec.gr,
    slots,
  };
}

function diffSlot(slot: MixSlotShare, defaults: MixSlotShare): Record<string, unknown> | null {
  const out: Record<string, unknown> = {};
  if (slot.enabled !== defaults.enabled) out.a = slot.enabled;
  if (slot.song !== defaults.song) out.s = slot.song;
  if (slot.linked !== defaults.linked) out.l = slot.linked;
  if (slot.tuning !== defaults.tuning) out.u = slot.tuning;
  if (slot.root !== defaults.root) out.r = slot.root;
  if (slot.voice !== defaults.voice) out.v = slot.voice;
  if (slot.volume !== defaults.volume) out.g = slot.volume;
  if (slot.pan !== defaults.pan) out.p = slot.pan;
  if (slot.part !== defaults.part) out.o = slot.part;
  if (slot.offset !== defaults.offset) out.q = slot.offset;
  return Object.keys(out).length > 0 ? out : null;
}

function toWire(state: MixShareState): Record<string, unknown> {
  const defaults = defaultMixShareState();
  const wire: Record<string, unknown> = { v: MIX_SHARE_VERSION };
  if (state.title) wire.t = state.title;
  if (state.bpm !== defaults.bpm) wire.b = state.bpm;
  if (state.mode !== defaults.mode) wire.m = state.mode;
  if (state.partMode !== defaults.partMode) wire.pm = state.partMode;
  if (state.stage !== defaults.stage) wire.st = state.stage;
  if (state.phrase !== defaults.phrase) wire.ph = state.phrase;
  if (state.traditionalCents !== defaults.traditionalCents) wire.tc = state.traditionalCents;
  if (state.layout !== defaults.layout) wire.ly = state.layout;
  if (state.extraBass !== defaults.extraBass) wire.eb = state.extraBass;
  if (state.loudness !== defaults.loudness) wire.ld = state.loudness;
  if (state.buzz !== defaults.buzz) wire.bz = state.buzz;
  if (state.clarity !== defaults.clarity) wire.cl = state.clarity;
  if (state.showLabels !== defaults.showLabels) wire.lb = state.showLabels;
  if (state.octaveColors !== defaults.octaveColors) wire.oc = state.octaveColors;
  if (state.dualBoards !== defaults.dualBoards) wire.db = state.dualBoards;
  if (state.soloVol !== defaults.soloVol) wire.sv = state.soloVol;
  if (state.focus !== defaults.focus) wire.fc = state.focus;
  if (state.variationOpen !== defaults.variationOpen) wire.vo = state.variationOpen;
  if (state.referenceHz !== defaults.referenceHz) wire.hz = state.referenceHz;

  const variation: Record<string, unknown> = {};
  if (state.variation.style !== defaults.variation.style) variation.s = state.variation.style;
  if (state.variation.bass !== defaults.variation.bass) variation.b = state.variation.bass;
  if (state.variation.high !== defaults.variation.high) variation.h = state.variation.high;
  if (state.variation.density !== defaults.variation.density) variation.d = state.variation.density;
  if (state.variation.every !== defaults.variation.every) variation.e = state.variation.every;
  if (state.variation.evolve !== defaults.variation.evolve) variation.v = state.variation.evolve;
  if (state.variation.highLines !== defaults.variation.highLines) variation.l = state.variation.highLines;
  if (state.variation.highPlayers !== undefined && state.variation.highPlayers !== "auto") variation.p = state.variation.highPlayers;
  if (Object.keys(variation).length > 0) wire.va = variation;

  const hosho: Record<string, unknown> = {};
  if (state.hosho.on !== defaults.hosho.on) hosho.o = state.hosho.on;
  if (state.hosho.volume !== defaults.hosho.volume) hosho.g = state.hosho.volume;
  if (state.hosho.pattern !== defaults.hosho.pattern) hosho.p = state.hosho.pattern;
  if (state.hosho.buzz !== defaults.hosho.buzz) hosho.z = state.hosho.buzz;
  if (Object.keys(hosho).length > 0) wire.h = hosho;

  if (!ngomaIsDefault(state.ngoma, defaults) && state.ngoma.on) {
    wire.ng = {
      o: state.ngoma.on,
      g: Math.round(state.ngoma.volume * 100),
      v: state.ngoma.voice,
      p: state.ngoma.pattern,
      k: state.ngoma.pocketMs,
    };
  }

  if (state.goLowHigh !== 0) {
    wire.gl = state.goLowHigh;
    if (state.registerBaseline && state.registerBaseline.length > 0) wire.gr = state.registerBaseline;
  }

  const sharedSong = state.slots.every((slot) => slot.song === state.slots[0].song) ? state.slots[0].song : null;
  if (sharedSong && sharedSong !== defaults.slots[0].song) wire.s = sharedSong;
  const enabledMask = state.slots.reduce((mask, slot, index) => (slot.enabled ? mask | (1 << index) : mask), 0);
  const defaultMask = defaults.slots.reduce((mask, slot, index) => (slot.enabled ? mask | (1 << index) : mask), 0);
  if (enabledMask !== defaultMask) wire.on = enabledMask;
  const slots: Record<string, unknown> = {};
  state.slots.forEach((slot, index) => {
    const comparable = {
      ...(sharedSong ? { ...slot, song: defaults.slots[index].song } : slot),
      enabled: defaults.slots[index].enabled,
    };
    const delta = diffSlot(comparable, defaults.slots[index]);
    if (delta) slots[String(index + 1)] = delta;
  });
  if (Object.keys(slots).length > 0) wire.k = slots;
  return wire;
}

function bytesToBase64Url(bytes: Uint8Array): string {
  let binary = "";
  for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i]);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

function base64UrlToBytes(input: string): Uint8Array | null {
  const cleaned = input.trim().replace(/-/g, "+").replace(/_/g, "/");
  if (!cleaned || !/^[A-Za-z0-9+/]*$/.test(cleaned)) return null;
  const pad = cleaned.length % 4 === 0 ? "" : "=".repeat(4 - (cleaned.length % 4));
  try {
    const binary = atob(cleaned + pad);
    const out = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) out[i] = binary.charCodeAt(i);
    return out;
  } catch {
    return null;
  }
}

export function encodeMixShare(input: unknown): string {
  const state = sanitizeMixShareState(input);
  const json = JSON.stringify(toWire(state));
  return bytesToBase64Url(new TextEncoder().encode(json));
}

function failed(error: string): DecodeMixResult {
  const state = defaultMixShareState();
  return { ok: false, state, title: "", error };
}

/** Decode a share payload. Malformed, partial, and unknown data never throw. */
export function decodeMixShare(payload: unknown): DecodeMixResult {
  if (typeof payload !== "string") return failed("missing payload");
  const trimmed = payload.trim();
  if (!trimmed || trimmed.length > MAX_PAYLOAD_CHARS) return failed("invalid payload");
  const bytes = base64UrlToBytes(trimmed);
  if (!bytes) return failed("invalid encoding");
  let parsed: unknown;
  try {
    parsed = JSON.parse(new TextDecoder().decode(bytes));
  } catch {
    return failed("invalid json");
  }
  const rec = asRecord(parsed);
  if (!rec) return failed("invalid mix");
  const version =
    rec.v == null || rec.v === LEGACY_MIX_SHARE_VERSION || rec.v === String(LEGACY_MIX_SHARE_VERSION)
      ? LEGACY_MIX_SHARE_VERSION
      : rec.v === MIX_SHARE_VERSION || rec.v === String(MIX_SHARE_VERSION)
        ? MIX_SHARE_VERSION
        : null;
  if (version == null) return failed("unsupported version");
  const defaults = version === LEGACY_MIX_SHARE_VERSION ? legacyDefaultMixShareState() : defaultMixShareState();
  const state = sanitizeMixShareState(expandWire(rec), defaults);
  return { ok: true, state, title: state.title };
}

export function readMixPayloadFromLocation(loc: { search?: string; hash?: string }): string | null {
  try {
    const search = new URLSearchParams(loc.search ?? "");
    const fromSearch = search.get("mix");
    if (fromSearch && fromSearch.trim()) return fromSearch.trim();
    const hash = (loc.hash ?? "").replace(/^#/, "");
    const queryAt = hash.indexOf("?");
    if (queryAt >= 0) {
      const fromHash = new URLSearchParams(hash.slice(queryAt + 1)).get("mix");
      if (fromHash && fromHash.trim()) return fromHash.trim();
    }
  } catch {
    return null;
  }
  return null;
}

/**
 * Keep a shared mix in the query string and put only the instrument id in the
 * hash, so App hash updates cannot drop `mix`.
 */
export function urlWithInstrument(href: string, instrumentId: string): string {
  let url: URL;
  try {
    url = new URL(href, "http://localhost");
  } catch {
    return `?mix=#${instrumentId || "mbira"}`;
  }
  const mix = readMixPayloadFromLocation({ search: url.search, hash: url.hash });
  if (mix) url.searchParams.set("mix", mix);
  const id = (instrumentId || "mbira").replace(/^#/, "").split("?")[0].trim() || "mbira";
  url.hash = id;
  return `${url.pathname}${url.search}${url.hash}`;
}

export function buildShareUrl(payload: string, href: string): string {
  let url: URL;
  try {
    url = new URL(href, "http://localhost");
  } catch {
    return `?mix=${encodeURIComponent(payload)}#mbira`;
  }
  url.searchParams.set("mix", payload);
  url.hash = "mbira";
  return url.toString();
}

/** Pull a payload out of a full URL, a hash-form URL, or a raw token. */
export function extractMixPayload(input: string): string | null {
  const text = input.trim();
  if (!text) return null;
  if (/^https?:\/\//i.test(text) || text.startsWith("?") || text.startsWith("#") || text.includes("mix=")) {
    try {
      const url = new URL(text, "http://localhost");
      return readMixPayloadFromLocation({ search: url.search, hash: url.hash });
    } catch {
      return null;
    }
  }
  if (/^[A-Za-z0-9_-]+$/.test(text) && text.length >= 4 && text.length <= MAX_PAYLOAD_CHARS) return text;
  return null;
}

export async function copyText(text: string): Promise<boolean> {
  try {
    if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fall through to the legacy path (insecure origins, denied permission).
  }
  try {
    if (typeof document === "undefined") return false;
    const area = document.createElement("textarea");
    area.value = text;
    area.setAttribute("readonly", "");
    area.style.position = "fixed";
    area.style.top = "0";
    area.style.left = "-9999px";
    document.body.appendChild(area);
    area.focus();
    area.select();
    const ok = document.execCommand("copy");
    document.body.removeChild(area);
    return ok;
  } catch {
    return false;
  }
}

function canUseNativeShare(): boolean {
  if (typeof navigator === "undefined" || typeof navigator.share !== "function") return false;
  const ua = navigator.userAgent || "";
  return /Android|iPhone|iPad|iPod|Mobile/i.test(ua);
}

export async function shareOrCopyLink(url: string, title: string): Promise<"shared" | "copied" | "aborted" | "failed"> {
  if (canUseNativeShare()) {
    try {
      await navigator.share({ title: title || "Mbira mix", text: title || "Play this mbira mix", url });
      return "shared";
    } catch (error) {
      const name = error && typeof error === "object" && "name" in error ? String((error as { name?: string }).name) : "";
      if (name === "AbortError") return "aborted";
    }
  }
  const copied = await copyText(url);
  return copied ? "copied" : "failed";
}

function storage(): Storage | null {
  try {
    if (typeof localStorage === "undefined") return null;
    return localStorage;
  } catch {
    return null;
  }
}

export function parseSavedBeats(raw: unknown): SavedBeat[] {
  if (!Array.isArray(raw)) return [];
  const beats: SavedBeat[] = [];
  for (const item of raw) {
    const rec = asRecord(item);
    if (!rec) continue;
    const payload = typeof rec.payload === "string" ? rec.payload : "";
    if (!payload || decodeMixShare(payload).ok !== true) continue;
    const title = sanitizeTitle(rec.title) || "Saved beat";
    const id = typeof rec.id === "string" && rec.id.trim() ? rec.id.trim().slice(0, 80) : `beat-${beats.length}`;
    const savedAt = typeof rec.savedAt === "number" && Number.isFinite(rec.savedAt) ? rec.savedAt : 0;
    beats.push({ id, title, payload, savedAt });
  }
  return beats.slice(0, MAX_SAVED_BEATS);
}

export function loadSavedBeats(): SavedBeat[] {
  const store = storage();
  if (!store) return [];
  try {
    const raw = store.getItem(SAVED_BEATS_STORAGE_KEY);
    if (!raw) return [];
    return parseSavedBeats(JSON.parse(raw));
  } catch {
    return [];
  }
}

function writeSavedBeats(beats: SavedBeat[]): SavedBeat[] {
  const next = beats.slice(0, MAX_SAVED_BEATS);
  const store = storage();
  if (!store) return next;
  try {
    store.setItem(SAVED_BEATS_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Private mode / quota: the in-memory list still updates for this session.
  }
  return next;
}

export function saveBeat(title: string, payload: string): SavedBeat[] {
  const decoded = decodeMixShare(payload);
  if (!decoded.ok) return loadSavedBeats();
  const beat: SavedBeat = {
    id: typeof crypto !== "undefined" && typeof crypto.randomUUID === "function" ? crypto.randomUUID() : `beat-${Date.now()}`,
    title: sanitizeTitle(title) || decoded.title || "Saved beat",
    payload,
    savedAt: Date.now(),
  };
  return writeSavedBeats([beat, ...loadSavedBeats().filter((item) => item.payload !== payload)]);
}

export function deleteSavedBeat(id: string): SavedBeat[] {
  return writeSavedBeats(loadSavedBeats().filter((item) => item.id !== id));
}
