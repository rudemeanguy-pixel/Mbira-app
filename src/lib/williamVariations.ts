/**
 * William's live Mixing Station variations (24 Dec 2026, preview-v5.7).
 *
 * The screenshots are a vocabulary for controlled one-step mutations, not a
 * fixed script. Curated session presets stay optional. The star path is
 * `applyControlledRandomStep`: one musical change per click, with M1 kept as
 * the harmonic and volume anchor. Mix Undo reverses each click.
 */

import { planRoles, rolesForCycle, type HighLineSetting } from "../audio/orchestraRoles.ts";
import {
  decodeMixShare,
  encodeMixShare,
  sanitizeMixShareState,
  sanitizeTitle,
  type MixShareState,
  type MixSlotShare,
  type MixVariationShare,
} from "./mixShare.ts";
import { semitoneDelta, transposeRoot } from "./orchestraRoot.ts";

export const WILLIAM_SNAPSHOTS_STORAGE_KEY = "mbira-app.williamSnapshots.v1";
export const MIX_SLOT_COUNT = 13;
const MAX_SNAPSHOTS = 12;
const MAX_TITLE_CHARS = 80;
const WITH_BUZZ = "real_mbira";

const PANS = [0, 0.3, -0.38, -0.08, 0.5, 0.12, -0.5, 0.4, -0.24, 0.22, -0.62, 0.56, -0.14] as const;
const DEFAULT_VOLS = [100, 60, 80, 75, 75, 72, 70, 70, 68, 66, 64, 62, 60] as const;
const DEFAULT_PARTS = [
  "kushaura",
  "kutsinhira",
  "duriro",
  "dongonda",
  "high_counter",
  "bass_interlock",
  "kushaura",
  "kutsinhira",
  "duriro",
  "dongonda",
  "high_counter",
  "bass_interlock",
  "solo",
] as const;
const DEFAULT_OFFSETS = [0, 0, 0, 0, 1, -1, 0, 0, 0, 0, 1, -1, 1] as const;
const DEFAULT_TUNINGS = [
  "gandanga",
  "gandanga",
  "gandanga",
  "gandanga",
  "nyamaropa",
  "dongonda",
  "gandanga",
  "gandanga",
  "gandanga",
  "gandanga",
  "nyamaropa",
  "dongonda",
  "gandanga",
] as const;
const DEFAULT_ROOTS = ["A", "A", "A", "A", "C", "C", "A", "A", "A", "A", "C", "C", "A"] as const;

const NHE = "nhemamusasa";
const NHE2 = "nhemamusasa2";
const NHE3 = "nhemamusasa3";
const YEPASI = "nhemamusasayepasi";
const NYAMUSANGO = "nyamamusango";
const CHAKWI_SONG = "chakwi";
const MBAVARIRA = "mbavarira";
const GANDANGA = "gandanga";
const NYAMAROPA = "nyamaropa";
const DONGONDA = "dongonda";
const KATSANZAIRA = "katsanzaira";
const NEMAKONDE = "nemakonde";
const CHAKWI_TUNING = "chakwi";

const RELATED_SONG_VOCAB = [NHE, NHE2, NHE3, YEPASI, NYAMUSANGO, CHAKWI_SONG, MBAVARIRA] as const;

const WILLIAM_KEY_SHIFTS: ReadonlyArray<{ tuning: string; root: string }> = [
  { tuning: GANDANGA, root: "A" },
  { tuning: KATSANZAIRA, root: "G" },
  { tuning: NYAMAROPA, root: "C" },
  { tuning: DONGONDA, root: "C" },
  { tuning: CHAKWI_TUNING, root: "G" },
  { tuning: NEMAKONDE, root: "A" },
  { tuning: NYAMAROPA, root: "G" },
];

const ROOT_MIDI: Record<string, number> = {
  C: 48,
  "C#": 49,
  D: 50,
  Eb: 51,
  E: 40,
  F: 41,
  "F#": 42,
  G: 43,
  "G#": 44,
  A: 45,
  Bb: 46,
  B: 47,
};

const TUNING_SEMITONES: Record<string, readonly number[]> = {
  nyamaropa: [0, 2, 4, 5, 7, 9, 10],
  magaya: [0, 2, 4, 5, 7, 9, 10],
  dambatsoko: [0, 2, 4, 5, 7, 9, 11],
  mahororo: [0, 2, 4, 5, 7, 9, 11],
  gandanga: [0, 1, 3, 5, 7, 8, 10],
  gandanga_mahealani: [0, 1, 3, 5, 7, 8, 10],
  nemakonde: [0, 1, 3, 5, 7, 8, 10],
  bass_nemakonde: [0, 1, 3, 5, 7, 8, 10],
  katsanzaira: [0, 2, 3, 5, 7, 9, 10],
  mazingizi: [0, 2, 3, 5, 7, 9, 10],
  dongonda: [0, 2, 4, 5, 7, 9, 10],
  saungweme: [0, 2, 4, 5, 7, 9, 10],
  nhemamusasa: [0, 2, 4, 5, 7, 9, 10],
  nyunganyunga: [0, 2, 4, 5, 7, 9, 10],
  chakwi: [0, 2, 3, 5, 7, 9, 10],
  bangiza: [0, 1, 3, 5, 7, 8, 10],
  nyabango: [0, 2, 4, 6, 7, 9, 11],
  taireva: [0, 2, 4, 5, 7, 9, 10],
};

const SONG_PROGRESSIONS: Record<string, readonly number[]> = {
  nyamaropa: [1, 3, 5, 1, 3, 6, 1, 4, 6, 2, 4, 6],
  karigamombe: [1, 3, 5, 1, 3, 6, 1, 4, 6, 2, 4, 6],
  mahororo: [1, 3, 5, 1, 3, 6, 1, 4, 6, 2, 4, 6],
  chakwi: [2, 4, 6, 2, 4, 7, 2, 5, 7, 3, 5, 7],
  taireva: [3, 5, 7, 3, 5, 1, 3, 6, 1, 4, 6, 1],
  nhemamusasa: [4, 6, 1, 4, 6, 2, 4, 7, 2, 5, 7, 2],
  nyamamusango: [5, 7, 2, 5, 7, 3, 5, 1, 3, 6, 1, 3],
  bukatiende: [6, 1, 3, 6, 1, 4, 6, 2, 4, 7, 2, 4],
  bangiza: [7, 2, 4, 7, 2, 5, 7, 3, 5, 1, 3, 5],
  shumba: [2, 3, 5, 1, 3, 6, 1, 4, 6, 2, 4, 7],
  marenje: [6, 1, 3, 6, 1, 4, 6, 2, 4, 7, 2, 4],
  dande: [6, 1, 3, 6, 1, 4, 6, 2, 4, 7, 2, 4],
  mbavarira: [2, 4, 6, 2, 4, 7, 2, 5, 7, 3, 5, 7],
  chaminuka: [1, 3, 5, 1, 3, 6, 1, 4, 6, 2, 4, 6],
  nhemamusasa2: [4, 6, 1, 4, 6, 2, 4, 7, 2, 5, 7, 2],
  nhemamusasa3: [4, 6, 1, 4, 6, 2, 4, 7, 2, 5, 7, 2],
  mbavarira_mahealani: [2, 4, 6, 2, 4, 7, 2, 5, 7, 3, 5, 7],
  chipembere: [1, 3, 5, 1, 3, 6, 1, 4, 6, 2, 4, 6],
  nhimutimu: [1, 3, 5, 1, 3, 6, 1, 4, 6, 2, 4, 6],
  karimugomba: [3, 5, 7, 3, 5, 1, 3, 6, 1, 4, 6, 1],
  shumbayemukwasha: [3, 5, 7, 3, 5, 1, 3, 6, 1, 4, 6, 1],
  guruswa: [3, 5, 7, 3, 5, 1, 3, 6, 1, 4, 6, 1],
  nhemamusasayepasi: [5, 7, 2, 5, 7, 3, 5, 1, 3, 6, 1, 3],
  chemutengure: [1, 3, 4, 3, 1, 3, 5, 3, 1, 3, 4, 3],
};

export type WilliamPresetId =
  | "session-4"
  | "session-6"
  | "session-8"
  | "session-10"
  | "session-cross"
  | "session-mbavarira"
  | "session-all10"
  | "ensemble-13";

export interface WilliamPreset {
  id: WilliamPresetId;
  title: string;
  capturedAt: string;
  summary: string;
  inferred: string[];
  state: MixShareState;
}

export interface WilliamSnapshot {
  id: string;
  title: string;
  payload: string;
  savedAt: number;
}

export type OneButtonActionId =
  | "rotate-parts"
  | "flip-register"
  | "related-song"
  | "shift-key"
  | "toggle-mute"
  | "nudge-volume"
  | "add-voice"
  | "swap-roles"
  | "vary-instrument"
  | "full-13";

export interface MixMutationOptions {
  varyInstruments?: boolean;
}

/** Verified Sound-selector IDs from Playable Mbira. */
export const MIX_INSTRUMENT_VOICES = [
  "real_mbira",
  "mbira_clean",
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

export const MIX_INSTRUMENT_LABELS: Record<(typeof MIX_INSTRUMENT_VOICES)[number], string> = {
  real_mbira: "Mbira (With Buzzer)",
  mbira_clean: "Mbira (No Buzzer)",
  timbila: "Chopi Timbila",
  mbira: "Shona Mbira (Classic Synth)",
  marimba: "Zimbabwean Marimba",
  balafon: "Balafon",
  kora: "Kora / Ngoni Harp",
  guitar: "Sungura / Acoustic Guitar",
  rhodes: "Rhodes Electric Piano",
  synth: "Warm Analog Synth",
  steelpan: "Steelpan / Crystal Bell",
};

export interface OneButtonAction {
  id: OneButtonActionId;
  label: string;
  detail: string;
}

export interface OneButtonResult {
  state: MixShareState;
  action: OneButtonAction;
}

export type MixRng = () => number;

function cloneMix(state: MixShareState): MixShareState {
  return sanitizeMixShareState(JSON.parse(JSON.stringify(state)));
}

function slot(
  partial: Partial<MixSlotShare> & Pick<MixSlotShare, "song" | "tuning" | "root" | "part">,
  index: number
): MixSlotShare {
  return {
    enabled: partial.enabled ?? false,
    song: partial.song,
    linked: partial.linked ?? false,
    tuning: partial.tuning,
    root: partial.root,
    voice: WITH_BUZZ,
    volume: partial.volume ?? DEFAULT_VOLS[index],
    pan: partial.pan ?? PANS[index],
    part: partial.part,
    offset: partial.offset ?? 0,
  };
}

function idleSlot(index: number, song: string): MixSlotShare {
  return slot(
    {
      enabled: false,
      song,
      linked: true,
      tuning: DEFAULT_TUNINGS[index],
      root: DEFAULT_ROOTS[index],
      volume: DEFAULT_VOLS[index],
      part: DEFAULT_PARTS[index],
      offset: DEFAULT_OFFSETS[index],
    },
    index
  );
}

function padSlots(slots: MixSlotShare[], song: string): MixSlotShare[] {
  const out = slots.slice(0, MIX_SLOT_COUNT);
  while (out.length < MIX_SLOT_COUNT) out.push(idleSlot(out.length, song));
  return out;
}

function sessionBase(slots: MixSlotShare[], song: string): MixShareState {
  return sanitizeMixShareState({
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
    dualBoards: false,
    soloVol: 300,
    focus: 1,
    variationOpen: false,
    referenceHz: 440,
    variation: { style: "core", bass: 0, high: 0, density: 50, every: 2, evolve: false, highLines: false, highPlayers: "auto" },
    hosho: { on: false, volume: 0, pattern: "classic", buzz: true },
    slots: padSlots(slots, song),
  });
}

function withBuzzer(state: MixShareState): MixShareState {
  const next = cloneMix(state);
  next.buzz = true;
  for (const item of next.slots) item.voice = WITH_BUZZ;
  return sanitizeMixShareState(next);
}

/** 6:51 PM — 4 mbiras, Nhemamusasa 3, M4 already at +1 oct. */
function presetSession4(): MixShareState {
  return sessionBase(
    [
      slot({ enabled: true, song: NHE3, linked: true, tuning: GANDANGA, root: "A", volume: 100, part: "kushaura" }, 0),
      slot({ enabled: true, song: NHE3, linked: true, tuning: GANDANGA, root: "A", volume: 60, part: "kutsinhira" }, 1),
      slot({ enabled: true, song: NHE3, linked: true, tuning: GANDANGA, root: "A", volume: 80, part: "duriro", offset: 0 }, 2),
      slot({ enabled: true, song: NHE3, linked: true, tuning: GANDANGA, root: "A", volume: 75, part: "dongonda", offset: 1 }, 3),
    ],
    NHE3
  );
}

/** 6:52 PM — 6 mbiras, M2 90%, M3–M6 at −1 oct, C Chakwi pair. */
function presetSession6(): MixShareState {
  return sessionBase(
    [
      slot({ enabled: true, song: NHE3, linked: true, tuning: GANDANGA, root: "A", volume: 100, part: "kushaura" }, 0),
      slot({ enabled: true, song: NHE3, linked: true, tuning: GANDANGA, root: "A", volume: 90, part: "kutsinhira" }, 1),
      slot({ enabled: true, song: NHE3, linked: true, tuning: GANDANGA, root: "A", volume: 80, part: "duriro", offset: -1 }, 2),
      slot({ enabled: true, song: NHE3, linked: true, tuning: GANDANGA, root: "A", volume: 75, part: "dongonda", offset: -1 }, 3),
      slot({ enabled: true, song: CHAKWI_SONG, linked: false, tuning: NYAMAROPA, root: "C", volume: 75, part: "high_counter", offset: -1 }, 4),
      slot({ enabled: true, song: CHAKWI_SONG, linked: false, tuning: DONGONDA, root: "C", volume: 90, part: "bass_interlock", offset: -1 }, 5),
    ],
    NHE3
  );
}

/** 6:55 PM — 8 mbiras, M1/M2 roles swapped, Nhemamusasa 2, twin +1 oct solos. */
function presetSession8(): MixShareState {
  return sessionBase(
    [
      slot({ enabled: true, song: NHE2, linked: true, tuning: GANDANGA, root: "A", volume: 100, part: "kutsinhira" }, 0),
      slot({ enabled: true, song: NHE2, linked: true, tuning: GANDANGA, root: "A", volume: 90, part: "kushaura" }, 1),
      slot({ enabled: true, song: NHE2, linked: true, tuning: GANDANGA, root: "A", volume: 80, part: "dongonda", offset: 0 }, 2),
      slot({ enabled: true, song: NHE2, linked: true, tuning: GANDANGA, root: "A", volume: 75, part: "dongonda", offset: 0 }, 3),
      slot({ enabled: true, song: CHAKWI_SONG, linked: false, tuning: NYAMAROPA, root: "C", volume: 0, part: "high_counter", offset: -1 }, 4),
      slot({ enabled: true, song: CHAKWI_SONG, linked: false, tuning: DONGONDA, root: "C", volume: 90, part: "bass_interlock", offset: -1 }, 5),
      slot({ enabled: true, song: NHE2, linked: true, tuning: GANDANGA, root: "A", volume: 70, part: "solo", offset: 1 }, 6),
      slot({ enabled: true, song: NHE2, linked: true, tuning: GANDANGA, root: "A", volume: 70, part: "solo", offset: 1 }, 7),
    ],
    NHE2
  );
}

/** 7:03 PM — 10 mbiras. */
function presetSession10(): MixShareState {
  return sessionBase(
    [
      slot({ enabled: true, song: NHE3, linked: true, tuning: GANDANGA, root: "A", volume: 100, part: "duriro" }, 0),
      slot({ enabled: true, song: NYAMUSANGO, linked: false, tuning: KATSANZAIRA, root: "G", volume: 90, part: "kushaura" }, 1),
      slot({ enabled: true, song: NHE3, linked: true, tuning: GANDANGA, root: "A", volume: 80, part: "dongonda", offset: 1 }, 2),
      slot({ enabled: true, song: NHE3, linked: true, tuning: GANDANGA, root: "A", volume: 75, part: "dongonda", offset: -1 }, 3),
      slot({ enabled: true, song: CHAKWI_SONG, linked: false, tuning: NYAMAROPA, root: "C", volume: 0, part: "high_counter", offset: -1 }, 4),
      slot({ enabled: true, song: CHAKWI_SONG, linked: false, tuning: DONGONDA, root: "C", volume: 90, part: "bass_interlock", offset: 1 }, 5),
      slot({ enabled: true, song: NHE3, linked: true, tuning: GANDANGA, root: "A", volume: 70, part: "solo", offset: 1 }, 6),
      slot({ enabled: true, song: NHE3, linked: true, tuning: GANDANGA, root: "A", volume: 70, part: "solo", offset: 1 }, 7),
      slot({ enabled: true, song: NHE3, linked: true, tuning: GANDANGA, root: "A", volume: 68, part: "dongonda", offset: 0 }, 8),
      slot({ enabled: true, song: NHE3, linked: true, tuning: GANDANGA, root: "A", volume: 66, part: "kutsinhira", offset: 0 }, 9),
    ],
    NHE3
  );
}

/** 7:05 PM — M8 cross-key high line; M9/M10 drop to −1 oct Duriro. */
function presetSessionCross(): MixShareState {
  const state = presetSession10();
  state.slots[7] = slot(
    { enabled: true, song: NYAMUSANGO, linked: false, tuning: KATSANZAIRA, root: "G", volume: 70, part: "high_counter", offset: 1 },
    7
  );
  state.slots[8] = slot(
    { enabled: true, song: NHE3, linked: false, tuning: NEMAKONDE, root: "A", volume: 68, part: "duriro", offset: -1 },
    8
  );
  state.slots[9] = slot(
    { enabled: true, song: NHE3, linked: true, tuning: GANDANGA, root: "A", volume: 66, part: "duriro", offset: -1 },
    9
  );
  return withBuzzer(state);
}

/** 7:07 PM — M4/M5 Standard; M5/M6 switch to Mbavarira; M6 at −1 oct. */
function presetSessionMbavarira(): MixShareState {
  const state = presetSessionCross();
  state.slots[3].offset = 0;
  state.slots[4] = slot(
    { enabled: true, song: MBAVARIRA, linked: false, tuning: NYAMAROPA, root: "C", volume: 0, part: "high_counter", offset: 0 },
    4
  );
  state.slots[5] = slot(
    { enabled: true, song: MBAVARIRA, linked: false, tuning: DONGONDA, root: "C", volume: 90, part: "bass_interlock", offset: -1 },
    5
  );
  return withBuzzer(state);
}

/** 7:10 PM — all 10 on; Yepasi on M2; non-adjacent part rotation. */
function presetSessionAll10(): MixShareState {
  return sessionBase(
    [
      slot({ enabled: true, song: NHE3, linked: true, tuning: GANDANGA, root: "A", volume: 100, part: "duriro" }, 0),
      slot({ enabled: true, song: YEPASI, linked: false, tuning: KATSANZAIRA, root: "G", volume: 85, part: "kutsinhira" }, 1),
      slot({ enabled: true, song: NHE3, linked: true, tuning: GANDANGA, root: "A", volume: 80, part: "kutsinhira", offset: -1 }, 2),
      slot({ enabled: true, song: NHE3, linked: true, tuning: GANDANGA, root: "A", volume: 75, part: "kushaura", offset: 1 }, 3),
      slot({ enabled: true, song: MBAVARIRA, linked: false, tuning: NYAMAROPA, root: "C", volume: 75, part: "high_counter", offset: -1 }, 4),
      slot({ enabled: true, song: NYAMUSANGO, linked: false, tuning: CHAKWI_TUNING, root: "G", volume: 90, part: "bass_interlock", offset: 0 }, 5),
      slot({ enabled: true, song: NHE3, linked: true, tuning: GANDANGA, root: "A", volume: 70, part: "bass_interlock", offset: 1 }, 6),
      slot({ enabled: true, song: NYAMUSANGO, linked: false, tuning: KATSANZAIRA, root: "G", volume: 70, part: "solo", offset: 1 }, 7),
      slot({ enabled: true, song: NHE3, linked: false, tuning: NEMAKONDE, root: "A", volume: 68, part: "duriro", offset: -1 }, 8),
      slot({ enabled: true, song: NHE3, linked: true, tuning: GANDANGA, root: "A", volume: 66, part: "duriro", offset: -1 }, 9),
    ],
    NHE3
  );
}

/** Full 13-piece ensemble on the factory Nhemamusasa 3 / Gandanga A core. */
export function fullThirteenEnsembleState(from?: MixShareState): MixShareState {
  const base = from ? cloneMix(from) : presetSession4();
  const m1 = base.slots[0];
  base.slots[0] = {
    ...m1,
    enabled: true,
    volume: Math.max(80, m1.volume || 100),
    voice: WITH_BUZZ,
  };
  for (let i = 1; i < MIX_SLOT_COUNT; i++) {
    const current = base.slots[i];
    const song = current.linked ? m1.song : current.song || m1.song;
    base.slots[i] = slot(
      {
        enabled: true,
        song,
        linked: current.linked || i >= 10,
        tuning: current.enabled ? current.tuning : DEFAULT_TUNINGS[i] === GANDANGA ? m1.tuning : DEFAULT_TUNINGS[i],
        root: current.enabled ? current.root : DEFAULT_TUNINGS[i] === GANDANGA ? m1.root : transposeRoot(DEFAULT_ROOTS[i], semitoneDelta("A", m1.root)),
        volume: current.volume > 0 ? current.volume : DEFAULT_VOLS[i],
        part: current.enabled ? current.part : DEFAULT_PARTS[i],
        offset: current.enabled ? current.offset : DEFAULT_OFFSETS[i],
        pan: current.pan,
      },
      i
    );
    if (!current.enabled) {
      if (DEFAULT_TUNINGS[i] !== GANDANGA) {
        const companion = lockingSongFor(m1.song, m1.tuning, m1.root, DEFAULT_TUNINGS[i], DEFAULT_ROOTS[i], current.song);
        if (companion) {
          base.slots[i].song = companion;
          base.slots[i].linked = companion === m1.song;
        }
      } else {
        base.slots[i].song = m1.song;
        base.slots[i].linked = true;
        base.slots[i].tuning = m1.tuning;
        base.slots[i].root = m1.root;
      }
    }
  }
  base.buzz = true;
  return harmonizeMix(base);
}

export const WILLIAM_PRESETS: readonly WilliamPreset[] = [
  {
    id: "session-4",
    title: "4 mbiras · Nhemamusasa 3",
    capturedAt: "6:51 PM",
    summary: "Factory-like core with M4 already at +1 oct.",
    inferred: ["M3/M4 song dropdowns truncated to “Nhe”; kept linked nhemamusasa3 to match M1."],
    state: presetSession4(),
  },
  {
    id: "session-6",
    title: "6 mbiras · Chakwi C pair",
    capturedAt: "6:52 PM",
    summary: "M2 at 90%, core dropped an octave, M5/M6 added on C.",
    inferred: ["M5 tuning “Nya” is nyamaropa; song “Cha” is chakwi.", "M6 tuning “Dor” is dongonda; song “Cha” is chakwi."],
    state: presetSession6(),
  },
  {
    id: "session-8",
    title: "8 mbiras · swapped leads",
    capturedAt: "6:55 PM",
    summary: "M1/M2 roles swapped on Nhemamusasa 2; M5 muted; twin +1 oct solos.",
    inferred: ["M3/M4/M7/M8 “Nhe” kept linked to M1 nhemamusasa2."],
    state: presetSession8(),
  },
  {
    id: "session-10",
    title: "10 mbiras · Katsanzaira M2",
    capturedAt: "7:03 PM",
    summary: "M1 on Duriro, M2 cross-song Nyamamusango, full M1–M10 orchestra.",
    inferred: [
      "M3/M4 “Nhe” kept as linked nhemamusasa3.",
      "M7–M10 dropdowns were below the 7:03 frame. Parts come from the visible headers.",
    ],
    state: presetSession10(),
  },
  {
    id: "session-cross",
    title: "10 mbiras · M8 Katsanzaira",
    capturedAt: "7:05 PM",
    summary: "M8 flips to G Katsanzaira high counter-line; M9/M10 drop to Duriro.",
    inferred: ["M8 song “Nya” on Katsanzaira G is nyamamusango.", "M9 tuning “Nem” is nemakonde."],
    state: presetSessionCross(),
  },
  {
    id: "session-mbavarira",
    title: "10 mbiras · Mbavarira C pair",
    capturedAt: "7:07 PM",
    summary: "M4 and M5 return to Standard; M5/M6 play Mbavarira on C.",
    inferred: ["M5/M6 song “Mba” is mbavarira."],
    state: presetSessionMbavarira(),
  },
  {
    id: "session-all10",
    title: "All 10 On · Yepasi & Role Rotation",
    capturedAt: "7:10 PM",
    summary: "All 10 mbiras on. M2 plays Nhemamusasa Yepasi; M3/M4/M7/M8 rotate parts across non-adjacent voices.",
    inferred: [
      "M2 song is fully visible as Nhemamusasa Yepasi.",
      "M5 song “Mba” is mbavarira.",
      "M6 tuning “Ch” with song “Nya” is chakwi G playing nyamamusango.",
      "M8 song “Nya” on Katsanzaira G is nyamamusango.",
    ],
    state: presetSessionAll10(),
  },
  {
    id: "ensemble-13",
    title: "Full 13-piece ensemble",
    capturedAt: "preset",
    summary: "M1–M13 on, With Buzzer, second high line / bass interlock / +1 oct solo on M11–M13.",
    inferred: [],
    state: fullThirteenEnsembleState(presetSession4()),
  },
];

export function williamPresetById(id: string): WilliamPreset | undefined {
  return WILLIAM_PRESETS.find((preset) => preset.id === id);
}

export function cloneWilliamPresetState(id: WilliamPresetId): MixShareState {
  const preset = williamPresetById(id);
  return cloneMix(preset ? preset.state : WILLIAM_PRESETS[0].state);
}

function pitchClasses(tuning: string, root: string): Set<number> {
  const semis = TUNING_SEMITONES[tuning];
  const base = ROOT_MIDI[root] ?? 43;
  if (!semis) return new Set();
  return new Set(semis.map((s) => (((base + s) % 12) + 12) % 12));
}

function samePitchSet(a: Set<number>, b: Set<number>): boolean {
  if (a.size !== b.size || a.size === 0) return false;
  for (const x of a) if (!b.has(x)) return false;
  return true;
}

function chordRoots(song: string, tuning: string, root: string): number[] {
  const prog = SONG_PROGRESSIONS[song];
  const semis = TUNING_SEMITONES[tuning];
  const base = ROOT_MIDI[root] ?? 43;
  if (!prog || !semis) return [];
  return prog.map((chord) => (((base + semis[chord - 1]) % 12) + 12) % 12);
}

export function songsHarmonicallyMatch(
  s1: string,
  t1: string,
  r1: string,
  s2: string,
  t2: string,
  r2: string
): boolean {
  if ((s1 === "chemutengure") !== (s2 === "chemutengure")) return false;
  if (!samePitchSet(pitchClasses(t1, r1), pitchClasses(t2, r2))) return false;
  const c1 = chordRoots(s1, t1, r1);
  const c2 = chordRoots(s2, t2, r2);
  if (c1.length === 0 || c1.length !== c2.length) return false;
  for (let i = 0; i < c1.length; i++) if (c1[i] !== c2[i]) return false;
  return true;
}

function harmonizeSlot(state: MixShareState, index: number): void {
  if (index <= 0) return;
  const m1 = state.slots[0];
  const target = state.slots[index];
  const song = target.linked ? m1.song : target.song;
  if (songsHarmonicallyMatch(m1.song, m1.tuning, m1.root, song, target.tuning, target.root)) return;
  const locked = lockingSongFor(m1.song, m1.tuning, m1.root, target.tuning, target.root, song);
  if (locked) {
    target.song = locked;
    target.linked = locked === m1.song && target.tuning === m1.tuning && target.root === m1.root;
    return;
  }
  target.tuning = m1.tuning;
  target.root = m1.root;
  target.song = m1.song;
  target.linked = true;
}

function harmonizeMix(state: MixShareState): MixShareState {
  for (let i = 1; i < state.slots.length; i++) {
    if (state.slots[i].enabled && state.slots[i].volume > 0) harmonizeSlot(state, i);
  }
  return sanitizeMixShareState(state);
}

function lockingSongFor(
  s1: string,
  t1: string,
  r1: string,
  tP: string,
  rP: string,
  preferred?: string
): string | null {
  const vocab = RELATED_SONG_VOCAB.filter((song) => songsHarmonicallyMatch(s1, t1, r1, song, tP, rP));
  if (preferred && vocab.includes(preferred as (typeof RELATED_SONG_VOCAB)[number])) return preferred;
  if (vocab.length > 0) return vocab[0];
  const any = Object.keys(SONG_PROGRESSIONS).find((song) => songsHarmonicallyMatch(s1, t1, r1, song, tP, rP));
  return any ?? null;
}

function audible(slotState: MixSlotShare): boolean {
  return slotState.enabled && slotState.volume > 0;
}

function audibleCount(state: MixShareState): number {
  return state.slots.filter(audible).length;
}

function enabledIndexes(state: MixShareState, from = 0): number[] {
  const out: number[] = [];
  for (let i = from; i < state.slots.length; i++) if (state.slots[i].enabled) out.push(i);
  return out;
}

function pickIndex(length: number, rng: MixRng): number {
  if (length <= 0) return 0;
  return Math.min(length - 1, Math.floor(rng() * length));
}

function pickOne<T>(items: readonly T[], rng: MixRng): T {
  return items[pickIndex(items.length, rng)];
}

function nextOctave(offset: number, rng: MixRng): number {
  const options = [-1, 0, 1].filter((value) => value !== offset);
  return pickOne(options, rng);
}

function octaveLabel(offset: number): string {
  if (offset === 1) return "+1 oct";
  if (offset === -1) return "−1 oct";
  return "Standard";
}

function keepCoreAnchors(state: MixShareState, varyInstruments = false): MixShareState {
  const m1 = state.slots[0];
  m1.enabled = true;
  m1.linked = true;
  m1.voice = WITH_BUZZ;
  if (m1.volume < 80) m1.volume = 100;
  state.slots[1].voice = WITH_BUZZ;
  if (!varyInstruments) {
    for (const item of state.slots) item.voice = WITH_BUZZ;
  }
  if (audibleCount(state) < 2) {
    state.slots[1].enabled = true;
    if (state.slots[1].volume <= 0) state.slots[1].volume = 60;
  }
  return sanitizeMixShareState(state);
}

export function restorePureMbiraVoices(state: MixShareState): MixShareState {
  const next = cloneMix(state);
  next.buzz = true;
  for (const item of next.slots) item.voice = WITH_BUZZ;
  return sanitizeMixShareState(next);
}

export const ONE_BUTTON_ACTIONS: readonly OneButtonAction[] = [
  { id: "rotate-parts", label: "Rotate parts", detail: "Swap parts across two non-adjacent mbiras." },
  { id: "flip-register", label: "Flip register", detail: "Move one M3–M13 voice among −1 oct, Standard, and +1 oct." },
  { id: "related-song", label: "Related song", detail: "Swap one secondary voice to a harmony-locked song variant." },
  { id: "shift-key", label: "Shift key", detail: "Move one secondary voice to a related tuning on the same root note." },
  { id: "toggle-mute", label: "Mute / unmute", detail: "Mute or restore one secondary voice." },
  { id: "nudge-volume", label: "Nudge volume", detail: "Raise or lower one secondary voice by a small step." },
  { id: "add-voice", label: "Add a voice", detail: "Turn on the next missing mbira toward M13." },
  { id: "swap-roles", label: "Swap M1/M2 roles", detail: "Exchange the Kushaura and Kutsinhira parts on M1 and M2." },
  { id: "vary-instrument", label: "Vary instrument", detail: "Swap one secondary voice to another existing Sound selector instrument." },
];

export const TARGETED_ACTIONS: readonly OneButtonAction[] = [
  ...ONE_BUTTON_ACTIONS,
  { id: "full-13", label: "Full 13-piece ensemble", detail: "Turn on M1–M13 with With Buzzer defaults for any missing voices." },
];

export function oneButtonActions(varyInstruments = false): readonly OneButtonAction[] {
  return varyInstruments ? ONE_BUTTON_ACTIONS : ONE_BUTTON_ACTIONS.filter((action) => action.id !== "vary-instrument");
}

function canRotateParts(state: MixShareState): boolean {
  const on = enabledIndexes(state);
  for (let i = 0; i < on.length; i++) {
    for (let j = i + 1; j < on.length; j++) {
      if (Math.abs(on[i] - on[j]) >= 2 && state.slots[on[i]].part !== state.slots[on[j]].part) return true;
    }
  }
  return false;
}

function canFlipRegister(state: MixShareState): boolean {
  return state.slots.some((item, index) => index >= 2 && item.enabled);
}

function relatedSongChoices(state: MixShareState, index: number): string[] {
  const m1 = state.slots[0];
  const target = state.slots[index];
  const current = target.linked ? m1.song : target.song;
  return RELATED_SONG_VOCAB.filter(
    (song) => song !== current && songsHarmonicallyMatch(m1.song, m1.tuning, m1.root, song, target.tuning, target.root)
  );
}

function canRelatedSong(state: MixShareState): boolean {
  return enabledIndexes(state, 1).some((index) => relatedSongChoices(state, index).length > 0);
}

function keyShiftChoices(state: MixShareState, index: number): Array<{ tuning: string; root: string; song: string }> {
  const m1 = state.slots[0];
  const target = state.slots[index];
  const out: Array<{ tuning: string; root: string; song: string }> = [];
  const tunings = new Set<string>([...WILLIAM_KEY_SHIFTS.map((shift) => shift.tuning), target.tuning, m1.tuning]);
  for (const tuning of tunings) {
    if (tuning === target.tuning) continue;
    const song = lockingSongFor(m1.song, m1.tuning, m1.root, tuning, target.root);
    if (song) out.push({ tuning, root: target.root, song });
  }
  return out;
}

function canShiftKey(state: MixShareState): boolean {
  return enabledIndexes(state, 1).some((index) => keyShiftChoices(state, index).length > 0);
}

function canToggleMute(state: MixShareState): boolean {
  return enabledIndexes(state, 1).length > 0;
}

function nudgedVolume(volume: number, delta: number): number {
  const next = Math.max(40, Math.min(100, volume + delta));
  if (next !== volume) return next;
  return Math.max(40, Math.min(100, volume - delta));
}

function canNudgeVolume(state: MixShareState): boolean {
  return state.slots.some((item, index) => index >= 1 && audible(item) && nudgedVolume(item.volume, 5) !== item.volume);
}

function canAddVoice(state: MixShareState): boolean {
  return state.slots.some((item, index) => index >= 2 && !item.enabled);
}

function canVaryInstrument(state: MixShareState): boolean {
  return state.slots.some((item, index) => index >= 2 && item.enabled);
}

function applyVaryInstrument(state: MixShareState, rng: MixRng): OneButtonAction {
  const choices = enabledIndexes(state, 2);
  const index = pickOne(choices, rng);
  const current = state.slots[index].voice;
  const options = MIX_INSTRUMENT_VOICES.filter((voice) => voice !== current);
  const next = pickOne(options, rng);
  state.slots[index].voice = next;
  return {
    id: "vary-instrument",
    label: "Vary instrument",
    detail: `M${index + 1} sound → ${MIX_INSTRUMENT_LABELS[next]}`,
  };
}

export function canApplyOneButton(state: MixShareState, id: OneButtonActionId, options: MixMutationOptions = {}): boolean {
  if (id === "vary-instrument") return options.varyInstruments === true && canVaryInstrument(state);
  if (id === "rotate-parts") return canRotateParts(state);
  if (id === "flip-register") return canFlipRegister(state);
  if (id === "related-song") return canRelatedSong(state);
  if (id === "shift-key") return canShiftKey(state);
  if (id === "toggle-mute") return canToggleMute(state);
  if (id === "nudge-volume") return canNudgeVolume(state);
  if (id === "add-voice") return canAddVoice(state);
  if (id === "swap-roles") return state.slots[0].part !== state.slots[1].part;
  if (id === "full-13") return state.slots.some((item) => !item.enabled || item.volume <= 0);
  return false;
}

function applyRotateParts(state: MixShareState, rng: MixRng): OneButtonAction {
  const on = enabledIndexes(state);
  const pairs: Array<[number, number]> = [];
  for (let i = 0; i < on.length; i++) {
    for (let j = i + 1; j < on.length; j++) {
      if (Math.abs(on[i] - on[j]) >= 2 && state.slots[on[i]].part !== state.slots[on[j]].part) {
        pairs.push([on[i], on[j]]);
      }
    }
  }
  const [a, b] = pickOne(pairs, rng);
  const partA = state.slots[a].part;
  state.slots[a].part = state.slots[b].part;
  state.slots[b].part = partA;
  return {
    id: "rotate-parts",
    label: "Rotate parts",
    detail: `M${a + 1} ↔ M${b + 1} parts`,
  };
}

function applyFlipRegister(state: MixShareState, rng: MixRng): OneButtonAction {
  const choices = enabledIndexes(state, 2);
  const index = pickOne(choices, rng);
  const next = nextOctave(state.slots[index].offset, rng);
  state.slots[index].offset = next;
  return {
    id: "flip-register",
    label: "Flip register",
    detail: `M${index + 1} → ${octaveLabel(next)}`,
  };
}

function applyRelatedSong(state: MixShareState, rng: MixRng): OneButtonAction {
  const choices = enabledIndexes(state, 1).filter((index) => relatedSongChoices(state, index).length > 0);
  const index = pickOne(choices, rng);
  const song = pickOne(relatedSongChoices(state, index), rng);
  const m1 = state.slots[0];
  state.slots[index].song = song;
  state.slots[index].linked = song === m1.song && state.slots[index].tuning === m1.tuning && state.slots[index].root === m1.root;
  return {
    id: "related-song",
    label: "Related song",
    detail: `M${index + 1} song → ${song}`,
  };
}

function applyShiftKey(state: MixShareState, rng: MixRng): OneButtonAction {
  const choices = enabledIndexes(state, 1).filter((index) => keyShiftChoices(state, index).length > 0);
  const index = pickOne(choices, rng);
  const shift = pickOne(keyShiftChoices(state, index), rng);
  const m1 = state.slots[0];
  state.slots[index].tuning = shift.tuning;
  state.slots[index].root = state.slots[index].root;
  state.slots[index].song = shift.song;
  state.slots[index].linked = shift.song === m1.song && shift.tuning === m1.tuning && state.slots[index].root === m1.root;
  return {
    id: "shift-key",
    label: "Shift key",
    detail: `M${index + 1} → ${state.slots[index].root} ${shift.tuning}`,
  };
}

const CORE_VARIATION: MixVariationShare = {
  style: "core",
  bass: 0,
  high: 0,
  density: 50,
  every: 2,
  evolve: false,
  highLines: false,
  highPlayers: "auto",
};

/** Keep High Lines, flavor mixer, hosho, and other live session fields when a template mix is applied. */
export function preserveLiveSession(next: MixShareState, live: MixShareState): MixShareState {
  const out = cloneMix(next);
  out.variation = { ...live.variation };
  out.variationOpen = live.variationOpen;
  out.hosho = { ...live.hosho };
  out.ngoma = { ...live.ngoma };
  out.clarity = live.clarity;
  out.showLabels = live.showLabels;
  out.octaveColors = live.octaveColors;
  out.dualBoards = live.dualBoards;
  out.soloVol = live.soloVol;
  out.focus = live.focus;
  out.referenceHz = live.referenceHz;
  out.traditionalCents = live.traditionalCents;
  out.extraBass = live.extraBass;
  out.loudness = live.loudness;
  out.buzz = live.buzz;
  out.mode = live.mode;
  out.partMode = live.partMode;
  out.stage = live.stage;
  out.phrase = live.phrase;
  out.goLowHigh = live.goLowHigh ?? 0;
  if (live.registerBaseline && (live.goLowHigh ?? 0) !== 0) out.registerBaseline = [...live.registerBaseline];
  else delete out.registerBaseline;
  return sanitizeMixShareState(out);
}

export function lockLiveAnchor(state: MixShareState, live: MixShareState): MixShareState {
  const next = cloneMix(state);
  const anchor = live.slots[0];
  next.slots[0].song = anchor.song;
  next.slots[0].tuning = anchor.tuning;
  next.slots[0].root = anchor.root;
  next.slots[0].linked = true;
  next.bpm = live.bpm;
  next.layout = live.layout;
  return sanitizeMixShareState(next);
}

/** Keep the live M1 song/tuning/root and transpose a template mix onto that root. */
export function rebaseMixOntoLiveAnchor(template: MixShareState, live: MixShareState): MixShareState {
  const next = cloneMix(template);
  const fromRoot = next.slots[0].root;
  const toRoot = live.slots[0].root;
  const delta = semitoneDelta(fromRoot, toRoot);
  if (delta !== 0) {
    for (const slot of next.slots) slot.root = transposeRoot(slot.root, delta);
  }
  next.slots[0].song = live.slots[0].song;
  next.slots[0].tuning = live.slots[0].tuning;
  next.slots[0].root = live.slots[0].root;
  next.slots[0].voice = live.slots[0].voice;
  next.slots[0].linked = true;
  next.bpm = live.bpm;
  next.layout = live.layout;
  for (let i = 1; i < next.slots.length; i++) {
    if (next.slots[i].linked) {
      next.slots[i].song = live.slots[0].song;
      next.slots[i].tuning = live.slots[0].tuning;
      next.slots[i].root = live.slots[0].root;
    }
  }
  return preserveLiveSession(lockLiveAnchor(harmonizeMix(next), live), live);
}

export function applyVariationOnLiveMix(
  live: MixShareState,
  variation: number,
  circleSize: number,
  options: MixMutationOptions = {}
): MixShareState {
  const size = clampCircleSize(circleSize);
  return applyCoordinatedHighCap(
    rebaseMixOntoLiveAnchor(applyCircleSize(buildVariationState(variation, size), size, options), live)
  );
}

function applyToggleMute(state: MixShareState, rng: MixRng): OneButtonAction {
  const choices = enabledIndexes(state, 1);
  const audibleSecondary = choices.filter((index) => audible(state.slots[index]));
  const mutedSecondary = choices.filter((index) => state.slots[index].volume <= 0);
  const preferMute = audibleCount(state) > 2 && audibleSecondary.length > 0 && rng() < 0.55;
  const pool = preferMute ? audibleSecondary : mutedSecondary.length > 0 ? mutedSecondary : audibleSecondary;
  const index = pickOne(pool.length > 0 ? pool : choices, rng);
  const target = state.slots[index];
  if (target.volume > 0) {
    target.volume = 0;
    return { id: "toggle-mute", label: "Mute / unmute", detail: `M${index + 1} muted` };
  }
  target.volume = DEFAULT_VOLS[index] || 70;
  target.enabled = true;
  return { id: "toggle-mute", label: "Mute / unmute", detail: `M${index + 1} restored` };
}

function applyNudgeVolume(state: MixShareState, rng: MixRng): OneButtonAction {
  const choices = state.slots
    .map((_, index) => index)
    .filter((index) => index >= 1 && audible(state.slots[index]) && nudgedVolume(state.slots[index].volume, 5) !== state.slots[index].volume);
  const index = pickOne(choices, rng);
  const delta = rng() < 0.5 ? -5 : 5;
  const applied = nudgedVolume(state.slots[index].volume, delta);
  state.slots[index].volume = applied;
  return {
    id: "nudge-volume",
    label: "Nudge volume",
    detail: `M${index + 1} volume → ${applied}%`,
  };
}

function applyAddVoice(state: MixShareState): OneButtonAction {
  const next = state.slots.findIndex((item, index) => index >= 2 && !item.enabled);
  const index = next >= 0 ? next : 2;
  const m1 = state.slots[0];
  const current = state.slots[index];
  current.enabled = true;
  current.voice = WITH_BUZZ;
  if (current.volume <= 0) current.volume = DEFAULT_VOLS[index];
  if (!current.part) current.part = DEFAULT_PARTS[index];
  if (current.linked) {
    current.song = m1.song;
  } else {
    const locked = lockingSongFor(m1.song, m1.tuning, m1.root, current.tuning, current.root, current.song);
    if (locked) current.song = locked;
  }
  harmonizeSlot(state, index);
  return {
    id: "add-voice",
    label: "Add a voice",
    detail: `M${index + 1} on`,
  };
}

function applySwapRoles(state: MixShareState): OneButtonAction {
  const part1 = state.slots[0].part;
  state.slots[0].part = state.slots[1].part;
  state.slots[1].part = part1;
  return { id: "swap-roles", label: "Swap M1/M2 roles", detail: "M1 ↔ M2 parts" };
}

function applyAction(state: MixShareState, id: OneButtonActionId, rng: MixRng): OneButtonAction {
  if (id === "rotate-parts") return applyRotateParts(state, rng);
  if (id === "flip-register") return applyFlipRegister(state, rng);
  if (id === "related-song") return applyRelatedSong(state, rng);
  if (id === "shift-key") return applyShiftKey(state, rng);
  if (id === "toggle-mute") return applyToggleMute(state, rng);
  if (id === "nudge-volume") return applyNudgeVolume(state, rng);
  if (id === "add-voice") return applyAddVoice(state);
  if (id === "swap-roles") return applySwapRoles(state);
  if (id === "vary-instrument") return applyVaryInstrument(state, rng);
  const filled = fullThirteenEnsembleState(state);
  state.slots = filled.slots;
  state.buzz = true;
  return { id: "full-13", label: "Full 13-piece ensemble", detail: "M1–M13 on" };
}

export function applyTargetedMutation(
  input: MixShareState,
  id: OneButtonActionId,
  rng: MixRng = Math.random,
  options: MixMutationOptions = {}
): OneButtonResult {
  const before = cloneMix(input);
  if (!canApplyOneButton(before, id, options) && id !== "full-13") {
    return applyControlledRandomStep(before, rng, options);
  }
  const state = cloneMix(before);
  const action = applyAction(state, id, rng);
  return { state: lockLiveAnchor(keepCoreAnchors(state, options.varyInstruments === true), before), action };
}

export function applyControlledRandomStep(
  input: MixShareState,
  rng: MixRng = Math.random,
  options: MixMutationOptions = {}
): OneButtonResult {
  const before = cloneMix(input);
  const actions = oneButtonActions(options.varyInstruments === true);
  const available = actions.filter((action) => canApplyOneButton(before, action.id, options));
  const pool = available.length > 0 ? available : actions.filter((action) => action.id === "nudge-volume" || action.id === "add-voice");
  const order = [...pool];
  for (let i = order.length - 1; i > 0; i--) {
    const j = pickIndex(i + 1, rng);
    const tmp = order[i];
    order[i] = order[j];
    order[j] = tmp;
  }
  for (const candidate of order) {
    const state = cloneMix(before);
    const action = applyAction(state, candidate.id, rng);
    const next = lockLiveAnchor(keepCoreAnchors(state, options.varyInstruments === true), before);
    if (!mixesEqual(before, next)) return { state: next, action };
  }
  const fallback = cloneMix(before);
  const action = applyAddVoice(fallback);
  return { state: lockLiveAnchor(keepCoreAnchors(fallback, options.varyInstruments === true), before), action };
}

export function mixesEqual(a: MixShareState, b: MixShareState): boolean {
  return encodeMixShare({ ...a, title: "", referenceHz: 440 }) === encodeMixShare({ ...b, title: "", referenceHz: 440 });
}

export function mulberry32(seed: number): MixRng {
  let t = seed >>> 0;
  return () => {
    t += 0x6d2b79f5;
    let r = Math.imul(t ^ (t >>> 15), 1 | t);
    r ^= r + Math.imul(r ^ (r >>> 7), 61 | r);
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

function storage(): Storage | null {
  try {
    if (typeof localStorage === "undefined") return null;
    return localStorage;
  } catch {
    return null;
  }
}

export function parseWilliamSnapshots(raw: unknown): WilliamSnapshot[] {
  if (!Array.isArray(raw)) return [];
  const out: WilliamSnapshot[] = [];
  for (const item of raw) {
    if (!item || typeof item !== "object") continue;
    const rec = item as Record<string, unknown>;
    const payload = typeof rec.payload === "string" ? rec.payload : "";
    if (!payload || decodeMixShare(payload).ok !== true) continue;
    const title = sanitizeTitle(rec.title) || "Live snapshot";
    const id = typeof rec.id === "string" && rec.id.trim() ? rec.id.trim().slice(0, 80) : `snap-${out.length}`;
    const savedAt = typeof rec.savedAt === "number" && Number.isFinite(rec.savedAt) ? rec.savedAt : 0;
    out.push({ id, title, payload, savedAt });
  }
  return out.slice(0, MAX_SNAPSHOTS);
}

export function loadWilliamSnapshots(): WilliamSnapshot[] {
  const store = storage();
  if (!store) return [];
  try {
    const raw = store.getItem(WILLIAM_SNAPSHOTS_STORAGE_KEY);
    if (!raw) return [];
    return parseWilliamSnapshots(JSON.parse(raw));
  } catch {
    return [];
  }
}

function writeWilliamSnapshots(snapshots: WilliamSnapshot[]): WilliamSnapshot[] {
  const next = snapshots.slice(0, MAX_SNAPSHOTS);
  const store = storage();
  if (!store) return next;
  try {
    store.setItem(WILLIAM_SNAPSHOTS_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Private mode / quota: keep the in-memory list for this session.
  }
  return next;
}

export function saveWilliamSnapshot(title: string, state: MixShareState): WilliamSnapshot[] {
  const payload = encodeMixShare({ ...state, title: sanitizeTitle(title) || "Live snapshot" });
  const decoded = decodeMixShare(payload);
  if (!decoded.ok) return loadWilliamSnapshots();
  const snap: WilliamSnapshot = {
    id: typeof crypto !== "undefined" && typeof crypto.randomUUID === "function" ? crypto.randomUUID() : `snap-${Date.now()}`,
    title: sanitizeTitle(title) || "Live snapshot",
    payload,
    savedAt: Date.now(),
  };
  return writeWilliamSnapshots([snap, ...loadWilliamSnapshots().filter((item) => item.payload !== payload)]);
}

export function deleteWilliamSnapshot(id: string): WilliamSnapshot[] {
  return writeWilliamSnapshots(loadWilliamSnapshots().filter((item) => item.id !== id));
}

export function snapshotState(snapshot: WilliamSnapshot): MixShareState {
  return decodeMixShare(snapshot.payload).state;
}

export function williamDisclosureBadge(lastAction: string | null, snapshotCount: number): string {
  const extra = snapshotCount > 0 ? ` · ${snapshotCount} saved` : "";
  return `${lastAction ?? "One step at a time"}${extra}`;
}

export function clampCircleSize(value: number): number {
  if (!Number.isFinite(value)) return 4;
  return Math.max(1, Math.min(MIX_SLOT_COUNT, Math.round(value)));
}

export function clampVariationIndex(value: number): number {
  if (!Number.isFinite(value)) return 1;
  return Math.max(1, Math.min(100, Math.round(value)));
}

export function clampFlow(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(100, Math.round(value)));
}

export function variationBand(index: number): "anchor" | "siblings" | "roles" | "cross" {
  const v = clampVariationIndex(index);
  if (v <= 20) return "anchor";
  if (v <= 50) return "siblings";
  if (v <= 75) return "roles";
  return "cross";
}

export function variationBandLabel(index: number): string {
  const band = variationBand(index);
  if (band === "anchor") return "Nhemamusasa 3 anchor";
  if (band === "siblings") return "Sibling songs & octaves";
  if (band === "roles") return "Role rotation & contrast";
  return "Cross-tuning weave";
}

function octaveCycle(seed: number): number {
  const cycle = [-1, 0, 1];
  return cycle[((seed % 3) + 3) % 3];
}

function siblingSong(index: number): string {
  const songs = [NHE3, NHE, NHE2];
  return songs[(index - 21) % songs.length];
}

function weavePartner(index: number): { tuning: string; root: string; song: string } {
  const options = [
    { tuning: KATSANZAIRA, root: "G", song: YEPASI },
    { tuning: KATSANZAIRA, root: "G", song: NYAMUSANGO },
    { tuning: NYAMAROPA, root: "C", song: CHAKWI_SONG },
    { tuning: NYAMAROPA, root: "C", song: MBAVARIRA },
    { tuning: DONGONDA, root: "C", song: CHAKWI_SONG },
    { tuning: DONGONDA, root: "C", song: MBAVARIRA },
    { tuning: CHAKWI_TUNING, root: "G", song: NYAMUSANGO },
    { tuning: CHAKWI_TUNING, root: "G", song: YEPASI },
    { tuning: NEMAKONDE, root: "A", song: NHE3 },
  ];
  return options[(index - 76) % options.length];
}

function lockOrKeep(m1Song: string, tuning: string, root: string, preferred: string): string {
  return lockingSongFor(m1Song, GANDANGA, "A", tuning, root, preferred) ?? preferred;
}

/** Deterministic harmonious mix for variation 1–100 at a given circle size. */
export function buildVariationState(variation: number, circleSize: number): MixShareState {
  const v = clampVariationIndex(variation);
  const size = clampCircleSize(circleSize);
  const band = variationBand(v);
  const m1Song = band === "siblings" && v >= 28 ? siblingSong(v) : NHE3;
  const slots: MixSlotShare[] = [];

  for (let i = 0; i < MIX_SLOT_COUNT; i++) {
    let song: string = m1Song;
    let linked = true;
    let tuning: string = i < 4 || (i >= 6 && i <= 9) || i === 12 ? GANDANGA : DEFAULT_TUNINGS[i];
    let root: string = tuning === GANDANGA ? "A" : DEFAULT_ROOTS[i];
    let part: string = DEFAULT_PARTS[i];
    let offset: number = band === "anchor" ? (i === 3 && v >= 11 ? 1 : 0) : DEFAULT_OFFSETS[i];
    let volume: number = DEFAULT_VOLS[i];

    if (band === "anchor") {
      if (v >= 15 && i === 2) offset = -1;
      if (v >= 18 && i >= 1) volume = Math.max(50, DEFAULT_VOLS[i] - ((v - 17) % 3) * 5);
    } else if (band === "siblings") {
      song = i === 0 ? m1Song : siblingSong(v + i);
      offset = i >= 2 ? octaveCycle(v + i) : 0;
      if (v >= 36 && i === 1) {
        tuning = KATSANZAIRA;
        root = "G";
        song = YEPASI;
        linked = false;
        part = "kutsinhira";
      }
    } else if (band === "roles") {
      const rotate = (v - 51) % 4;
      if (rotate === 1 && (i === 0 || i === 1)) part = i === 0 ? "kutsinhira" : "kushaura";
      if (rotate === 2 && (i === 2 || i === 3)) part = i === 2 ? "kutsinhira" : "kushaura";
      if (rotate === 3 && (i === 6 || i === 7)) part = i === 6 ? "bass_interlock" : "solo";
      if (i === 8 || i === 9) {
        part = "duriro";
        offset = -1;
      }
      if (i >= 2) offset = i === 8 || i === 9 ? -1 : octaveCycle(v + i);
      if (v % 3 === 0 && i === 4) volume = 0;
      if (i >= 1) volume = volume === 0 ? 0 : Math.max(45, DEFAULT_VOLS[i] - ((v + i) % 4) * 5);
    } else {
      const partner = weavePartner(v + i);
      if (i === 0) {
        song = NHE3;
        part = v >= 90 ? "duriro" : "kushaura";
      } else if (i === 1 || i === 7 || i === 10) {
        tuning = partner.tuning;
        root = partner.root;
        song = lockOrKeep(NHE3, tuning, root, partner.song);
        linked = false;
        part = i === 7 ? "solo" : i === 10 ? "high_counter" : "kutsinhira";
        offset = i === 7 || i === 10 ? 1 : 0;
      } else if (i === 4 || i === 5 || i === 11) {
        const weave = weavePartner(v + i + 3);
        tuning = weave.tuning;
        root = weave.root;
        song = lockOrKeep(NHE3, tuning, root, weave.song);
        linked = false;
        offset = i === 5 || i === 11 ? -1 : octaveCycle(v);
      } else if (i === 8) {
        tuning = NEMAKONDE;
        root = "A";
        song = NHE3;
        linked = false;
        part = "duriro";
        offset = -1;
      } else {
        song = siblingSong(21 + ((v + i) % 30));
        offset = octaveCycle(v + i);
      }
    }

    if (tuning !== GANDANGA || root !== "A" || song !== m1Song) {
      const locked = lockingSongFor(NHE3, GANDANGA, "A", tuning, root, song);
      if (locked) song = locked;
      linked = song === m1Song && tuning === GANDANGA && root === "A";
    }

    slots.push(
      slot(
        {
          enabled: true,
          song: i === 0 ? m1Song : song,
          linked: i === 0 ? true : linked,
          tuning: i === 0 ? GANDANGA : tuning,
          root: i === 0 ? "A" : root,
          volume: i === 0 ? 100 : volume,
          part: i === 0 && band !== "roles" ? (band === "cross" && v >= 90 ? "duriro" : "kushaura") : part,
          offset: i < 2 ? 0 : offset,
        },
        i
      )
    );
  }

  return harmonizeMix(applyCircleSize(sessionBase(slots, m1Song), size));
}

export function applyCircleSize(state: MixShareState, circleSize: number, options: MixMutationOptions = {}): MixShareState {
  const size = clampCircleSize(circleSize);
  const next = cloneMix(state);
  const vary = options.varyInstruments === true;
  next.slots[0].enabled = true;
  next.slots[0].voice = WITH_BUZZ;
  if (next.slots[0].volume < 80) next.slots[0].volume = 100;
  if (size === 1) {
    next.slots[1].volume = 0;
    next.slots[1].enabled = false;
  } else {
    next.slots[1].enabled = true;
    next.slots[1].voice = WITH_BUZZ;
    if (next.slots[1].volume <= 0) next.slots[1].volume = DEFAULT_VOLS[1];
  }
  for (let i = 2; i < MIX_SLOT_COUNT; i++) {
    next.slots[i].enabled = i < size;
    if (!vary) next.slots[i].voice = WITH_BUZZ;
    else if (!next.slots[i].voice) next.slots[i].voice = WITH_BUZZ;
    if (next.slots[i].enabled && next.slots[i].volume <= 0 && !(variationBandSafeMute(next, i))) {
      next.slots[i].volume = DEFAULT_VOLS[i];
    }
  }
  next.buzz = true;
  return applyCoordinatedHighCap(harmonizeMix(next));
}

function variationBandSafeMute(state: MixShareState, index: number): boolean {
  return state.slots[index].volume <= 0;
}

export function circleSizeFromState(state: MixShareState): number {
  if (state.slots[1].volume <= 0 && state.slots.slice(2).every((item) => !item.enabled)) return 1;
  let size = 2;
  for (let i = 2; i < MIX_SLOT_COUNT; i++) {
    if (state.slots[i].enabled) size = i + 1;
  }
  return clampCircleSize(size);
}

export type GoneWithThemBand = "still" | "breathing" | "full-bira" | "gone-with-them";

export function goneWithThemBand(flow: number): GoneWithThemBand {
  const f = clampFlow(flow);
  if (f <= 0) return "still";
  if (f <= 33) return "breathing";
  if (f <= 66) return "full-bira";
  return "gone-with-them";
}

export function goneWithThemBandLabel(flow: number): string {
  const band = goneWithThemBand(flow);
  if (band === "still") return "Still";
  if (band === "breathing") return "Breathing";
  if (band === "full-bira") return "Full Bira";
  return "Gone With Them";
}

export function goneWithThemBandHint(flow: number): string {
  const band = goneWithThemBand(flow);
  if (band === "still") return "Still · manual mixing";
  if (band === "breathing") return "Breathing · slow drift";
  if (band === "full-bira") return "Full Bira · lively circle";
  return "Gone With Them · trance flow";
}

export const HIGH_LINES_DWELL_MULTIPLIER = 2.5;

export interface GoneWithThemTimingOptions {
  highLines?: boolean;
  bassSpeak?: boolean;
  hold?: boolean;
}

export function goneWithThemIntervalMs(flow: number, bpm: number, options: GoneWithThemTimingOptions = {}): number {
  if (options.hold) return 0;
  const f = clampFlow(flow);
  if (f <= 0) return 0;
  const beatMs = 60000 / Math.max(40, Math.min(200, bpm || 105));
  const barMs = beatMs * 4;
  const band = goneWithThemBand(f);
  let bars = 8;
  if (band === "breathing") {
    const t = (f - 1) / 32;
    bars = 16 - 8 * t;
  } else if (band === "full-bira") {
    const t = (f - 34) / 32;
    bars = 12 - 4 * t;
  } else {
    const t = (f - 67) / 33;
    bars = 12 + 12 * t;
  }
  const ms = Math.max(Math.round(barMs * 8), Math.round(barMs * bars));
  if (options.highLines || options.bassSpeak) {
    const stretched = Math.round(ms * HIGH_LINES_DWELL_MULTIPLIER);
    const minHold = Math.max(Math.round(barMs * 8), ms * 2);
    return Math.min(Math.round(ms * 3), Math.max(stretched, minHold));
  }
  return ms;
}

export function goneWithThemHopAllowed(
  options: GoneWithThemTimingOptions & { msSinceVariationEnter?: number; minDwellMs?: number } = {}
): boolean {
  if (options.hold) return false;
  if (options.highLines || options.bassSpeak) {
    const dwell = options.minDwellMs ?? 0;
    const elapsed = options.msSinceVariationEnter ?? dwell;
    if (elapsed < dwell) return false;
  }
  return true;
}

function driftIdsForBand(band: GoneWithThemBand, varyInstruments: boolean): OneButtonActionId[] {
  if (band === "breathing") return ["nudge-volume", "toggle-mute", "flip-register"];
  if (band === "full-bira") {
    const ids: OneButtonActionId[] = ["rotate-parts", "swap-roles", "flip-register", "related-song", "nudge-volume"];
    if (varyInstruments) ids.push("vary-instrument");
    return ids;
  }
  const ids: OneButtonActionId[] = ["nudge-volume", "swap-roles", "flip-register", "toggle-mute", "rotate-parts", "related-song"];
  if (varyInstruments) ids.push("vary-instrument");
  return ids;
}

function keepCorePair(next: MixShareState, live: MixShareState): MixShareState {
  next.slots[0] = { ...live.slots[0] };
  next.slots[1] = { ...live.slots[1] };
  return next;
}

function applyAdventurousGoneWithThemWeave(
  input: MixShareState,
  variation: number,
  circleSize: number,
  rng: MixRng,
  options: MixMutationOptions & GoneWithThemTimingOptions & { msSinceVariationEnter?: number; minDwellMs?: number }
): OneButtonResult & { variation: number } {
  const size = clampCircleSize(circleSize);
  const current = clampVariationIndex(variation);
  let nextVar = current;
  let woven = cloneMix(input);
  let action: OneButtonAction = { id: "rotate-parts", label: "Gone With Them", detail: "Weave" };
  if (goneWithThemHopAllowed(options) && rng() < 0.4) {
    const delta = rng() < 0.5 ? -1 : 1;
    const hop = rng() < 0.35 ? 2 : 1;
    nextVar = clampVariationIndex(current + delta * hop);
    if (nextVar === current) nextVar = clampVariationIndex(current - delta * hop);
    if (nextVar !== current) {
      woven = applyVariationOnLiveMix(input, nextVar, size, options);
      action = { id: "related-song", label: "Gone With Them", detail: `Variation ${nextVar}` };
    }
  }
  if (nextVar === current) {
    const live = applyCircleSize(input, size, options);
    const driftIds = driftIdsForBand("gone-with-them", options.varyInstruments === true);
    const steps = 2 + Math.floor(rng() * 3);
    let last = live;
    for (let i = 0; i < steps; i++) {
      const available = driftIds.filter((id) => canApplyOneButton(last, id, options));
      const id = available.length > 0 ? pickOne(available, rng) : "nudge-volume";
      const mutated = applyTargetedMutation(last, id, rng, options);
      last = mutated.state;
      action = { ...mutated.action, label: "Gone With Them" };
    }
    woven = last;
  }
  const anchored = applyCoordinatedHighCap(lockLiveAnchor(keepCorePair(woven, input), input));
  return { state: anchored, action, variation: nextVar };
}

export function applyGoneWithThemStep(
  input: MixShareState,
  variation: number,
  circleSize: number,
  rng: MixRng = Math.random,
  options: MixMutationOptions & GoneWithThemTimingOptions & { msSinceVariationEnter?: number; minDwellMs?: number } = {},
  flow = 100
): OneButtonResult & { variation: number } {
  const size = clampCircleSize(circleSize);
  const current = clampVariationIndex(variation);
  const band = goneWithThemBand(flow);
  if (options.hold) {
    return {
      state: lockLiveAnchor(input, input),
      action: { id: "nudge-volume", label: "Hold Groove", detail: "Holding" },
      variation: current,
    };
  }
  if (band === "still") {
    return {
      state: lockLiveAnchor(applyCircleSize(input, size, options), input),
      action: { id: "nudge-volume", label: "Gone With Them", detail: "Still" },
      variation: current,
    };
  }
  if (band === "gone-with-them") {
    return applyAdventurousGoneWithThemWeave(input, current, size, rng, options);
  }
  const hopChance = band === "breathing" ? 0 : 0.25;
  if (goneWithThemHopAllowed(options) && rng() < hopChance) {
    const delta = rng() < 0.5 ? -1 : 1;
    let nextVar = clampVariationIndex(current + delta);
    if (nextVar === current) nextVar = clampVariationIndex(current - delta);
    if (nextVar !== current) {
      return {
        state: applyVariationOnLiveMix(input, nextVar, size, options),
        action: { id: "related-song", label: goneWithThemBandLabel(flow), detail: `Variation ${nextVar}` },
        variation: nextVar,
      };
    }
  }
  const live = applyCircleSize(input, size, options);
  const driftIds = driftIdsForBand(band, options.varyInstruments === true);
  if (band === "breathing" && rng() >= 0.18) {
    const gentle = driftIds.filter((id) => id !== "flip-register");
    const availableGentle = gentle.filter((id) => canApplyOneButton(live, id, options));
    const id = availableGentle.length > 0 ? pickOne(availableGentle, rng) : "nudge-volume";
    const mutated = applyTargetedMutation(live, id, rng, options);
    return {
      state: lockLiveAnchor(applyCircleSize(mutated.state, size, options), input),
      action: { ...mutated.action, label: goneWithThemBandLabel(flow) },
      variation: current,
    };
  }
  const available = driftIds.filter((id) => canApplyOneButton(live, id, options));
  const id = available.length > 0 ? pickOne(available, rng) : "nudge-volume";
  const mutated = applyTargetedMutation(live, id, rng, options);
  return {
    state: lockLiveAnchor(applyCircleSize(mutated.state, size, options), input),
    action: { ...mutated.action, label: goneWithThemBandLabel(flow) },
    variation: current,
  };
}

export function clampGoLowHigh(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.max(-100, Math.min(100, Math.round(value)));
}

export function registerOffsetsFromState(state: MixShareState): number[] {
  return state.slots.map((slot) => Math.max(-1, Math.min(1, Math.round(slot.offset))));
}

export function goLowHighHint(amount: number): string {
  const value = clampGoLowHigh(amount);
  if (value === 0) return "Balanced registers";
  if (value < 0) return `Go Low · ${value}`;
  return `Go High · +${value}`;
}

function clampRegister(offset: number): number {
  if (!Number.isFinite(offset)) return 0;
  return Math.max(-1, Math.min(1, Math.round(offset)));
}

function audibleSlotCount(state: MixShareState): number {
  return state.slots.filter((slot) => slot.enabled && slot.volume > 0).length;
}

function highLineCap(amount: number, audible: number, highLines = false): number {
  if (audible < 6) return MIX_SLOT_COUNT;
  if (highLines || amount >= 67) return 3;
  return 2;
}

export function lowRegisterCap(audible: number): number {
  if (audible < 6) return audible <= 2 ? 1 : 2;
  return audible >= 9 ? 3 : 2;
}

function bassSpeakScore(part: string): number {
  if (part === "dongonda") return 40;
  if (part === "bass_interlock") return 30;
  if (part === "kutsinhira") return 20;
  return 5;
}

export function plannedBassSlots(state: MixShareState): number[] {
  const audible = audibleSlotCount(state);
  const cap = lowRegisterCap(audible);
  return state.slots
    .map((slot, index) => ({ slot, index }))
    .filter(({ slot, index }) => index >= 2 && slot.enabled && slot.volume > 0)
    .sort((a, b) => bassSpeakScore(b.slot.part) - bassSpeakScore(a.slot.part) || a.index - b.index)
    .slice(0, cap)
    .map(({ index }) => index + 1);
}

export function capLowRegisters(state: MixShareState): MixShareState {
  const next = cloneMix(state);
  const allowed = new Set(plannedBassSlots(next));
  const cap = lowRegisterCap(audibleSlotCount(next));
  const lows = next.slots
    .map((slot, index) => ({ slot, index }))
    .filter(({ slot, index }) => index >= 2 && slot.enabled && slot.volume > 0 && slot.offset === -1)
    .sort((a, b) => {
      const aAllowed = allowed.has(a.index + 1) ? 1 : 0;
      const bAllowed = allowed.has(b.index + 1) ? 1 : 0;
      return bAllowed - aAllowed || bassSpeakScore(b.slot.part) - bassSpeakScore(a.slot.part) || a.index - b.index;
    });
  for (let i = cap; i < lows.length; i++) next.slots[lows[i].index].offset = 0;
  for (const item of lows.slice(0, cap)) {
    if (!allowed.has(item.index + 1) && lows.length > cap) next.slots[item.index].offset = 0;
  }
  const remaining = next.slots.filter((slot, index) => index >= 2 && slot.enabled && slot.volume > 0 && slot.offset === -1);
  if (remaining.length > cap) {
    const extras = next.slots
      .map((slot, index) => ({ slot, index }))
      .filter(({ slot, index }) => index >= 2 && slot.enabled && slot.volume > 0 && slot.offset === -1)
      .sort((a, b) => bassSpeakScore(b.slot.part) - bassSpeakScore(a.slot.part) || a.index - b.index);
    for (let i = cap; i < extras.length; i++) next.slots[extras[i].index].offset = 0;
  }
  next.slots[0].offset = clampRegister(state.slots[0].offset);
  next.slots[1].offset = clampRegister(state.slots[1].offset);
  return sanitizeMixShareState(next);
}

function mixHighPlayers(state: MixShareState): HighLineSetting {
  const raw = state.variation.highPlayers;
  return raw === 1 || raw === 2 || raw === 3 || raw === 4 ? raw : "auto";
}

export function audibleMixSlots(state: MixShareState): Array<{ slot: number; part: string }> {
  return state.slots
    .map((slot, index) => ({ slot: index + 1, part: slot.part, on: slot.enabled && slot.volume > 0 }))
    .filter((item) => item.on)
    .map(({ slot, part }) => ({ slot, part }));
}

/** Planned High Lines players for the current mix. Groups of 1–5 keep every audible mbira. */
export function plannedHighLineSlots(state: MixShareState, cycle = 0): number[] {
  const audible = audibleMixSlots(state);
  if (!state.variation.highLines || audible.length === 0) return [];
  if (audible.length < 6) return audible.map((item) => item.slot);
  const plan = planRoles(
    audible,
    mixHighPlayers(state),
    state.variation.bass > 0 || state.variation.style === "bass",
    true
  );
  const roles = rolesForCycle(
    plan,
    cycle,
    audible.map((item) => item.slot)
  );
  return audible.map((item) => item.slot).filter((slot) => roles[slot] === "high");
}

export function highOccupancySlots(state: MixShareState, cycle = 0): number[] {
  const highLines = new Set(plannedHighLineSlots(state, cycle));
  const out = new Set<number>(highLines);
  state.slots.forEach((slot, index) => {
    if (slot.enabled && slot.volume > 0 && slot.offset === 1) out.add(index + 1);
  });
  return [...out].sort((a, b) => a - b);
}

/**
 * One shared cap for High Lines and Go High: with 6+ audible voices, at most 2–3
 * take the high line and/or +1 oct. High Lines players are the preferred +1 oct voices.
 */
export function applyCoordinatedHighCap(state: MixShareState, cycle = 0): MixShareState {
  const next = cloneMix(state);
  const audible = audibleSlotCount(next);
  if (audible < 6) return sanitizeMixShareState(next);
  const amount = clampGoLowHigh(next.goLowHigh ?? 0);
  const cap = highLineCap(amount, audible, next.variation.highLines);
  if (next.variation.highLines) {
    const allowed = new Set(plannedHighLineSlots(next, cycle));
    for (let i = 0; i < next.slots.length; i++) {
      if (next.slots[i].offset === 1 && !allowed.has(i + 1)) next.slots[i].offset = 0;
    }
  }
  const highs = next.slots
    .map((slot, index) => ({ slot, index }))
    .filter(({ slot }) => slot.enabled && slot.volume > 0 && slot.offset === 1)
    .sort((a, b) => liftScore(b.slot.part, 1) - liftScore(a.slot.part, 1) || a.index - b.index);
  for (let i = cap; i < highs.length; i++) next.slots[highs[i].index].offset = 0;
  return sanitizeMixShareState(next);
}

function liftScore(part: string, offset: number): number {
  if (part === "high_counter" || part === "solo") return 30 + offset;
  if (part === "kushaura" || part === "duriro") return 20 + offset;
  if (part === "kutsinhira") return 10 + offset;
  return offset;
}

function lowerScore(part: string, offset: number): number {
  if (offset === 1) return 40;
  if (part === "high_counter" || part === "solo") return 25;
  if (part === "kushaura" || part === "duriro") return 15;
  return 5 - offset;
}

export function capHighRegisters(state: MixShareState, amount = 100): MixShareState {
  const next = cloneMix(state);
  next.goLowHigh = clampGoLowHigh(amount);
  next.slots[0].offset = clampRegister(state.slots[0].offset);
  return applyCoordinatedHighCap(next);
}

/** Shift M3–M13 registers from a natural baseline. M1 stays the harmonic anchor. */
export function applyGoLowHigh(input: MixShareState, amount: number, baseline?: readonly number[]): MixShareState {
  const value = clampGoLowHigh(amount);
  const next = cloneMix(input);
  const base = next.slots.map((slot, index) => clampRegister(baseline?.[index] ?? slot.offset));
  next.slots[0].offset = base[0];
  next.slots[1].offset = base[1];
  for (let i = 2; i < next.slots.length; i++) next.slots[i].offset = base[i];
  next.goLowHigh = value;
  if (value === 0) {
    delete next.registerBaseline;
    return applyCoordinatedHighCap(sanitizeMixShareState(next));
  }
  next.registerBaseline = [...base];

  const secondaries = next.slots
    .map((slot, index) => ({ slot, index }))
    .filter(({ slot, index }) => index >= 2 && slot.enabled);

  if (value < 0) {
    const t = -value / 100;
    const ordered = [...secondaries].sort(
      (a, b) => lowerScore(b.slot.part, base[b.index]) - lowerScore(a.slot.part, base[a.index]) || a.index - b.index
    );
    const totalSteps = ordered.reduce((sum, item) => sum + (base[item.index] - -1), 0);
    let steps = Math.round(t * totalSteps);
    while (steps > 0) {
      let moved = false;
      for (const item of ordered) {
        if (steps <= 0) break;
        if (next.slots[item.index].offset > -1) {
          next.slots[item.index].offset -= 1;
          steps -= 1;
          moved = true;
        }
      }
      if (!moved) break;
    }
    next.slots[0].offset = base[0];
    next.slots[1].offset = base[1];
    return applyCoordinatedHighCap(capLowRegisters(next));
  } else {
    const t = value / 100;
    const ordered = [...secondaries].sort(
      (a, b) => liftScore(b.slot.part, base[b.index]) - liftScore(a.slot.part, base[a.index]) || a.index - b.index
    );
    const totalSteps = ordered.reduce((sum, item) => sum + (1 - base[item.index]), 0);
    let steps = Math.round(t * totalSteps);
    while (steps > 0) {
      let moved = false;
      for (const item of ordered) {
        if (steps <= 0) break;
        if (next.slots[item.index].offset < 1) {
          next.slots[item.index].offset += 1;
          steps -= 1;
          moved = true;
        }
      }
      if (!moved) break;
    }
    if (next.variation.highLines && audibleSlotCount(next) >= 6) {
      const allowed = new Set(plannedHighLineSlots(next));
      for (let i = 2; i < next.slots.length; i++) {
        if (next.slots[i].enabled && next.slots[i].volume > 0 && allowed.has(i + 1) && next.slots[i].offset < 1) {
          next.slots[i].offset = 1;
        }
      }
    }
    return capHighRegisters(next, value);
  }
}

export function coreCircleSize(state: MixShareState): number {
  if (state.slots[1].volume <= 0 && state.slots.slice(2).every((item) => !item.enabled) && circleSizeFromState(state) === 1) {
    return 1;
  }
  if (!state.slots[1].enabled || state.slots[1].volume <= 0) return 1;
  return 2;
}

/** Keep the live song/tuning/root/BPM/layout/M1–M2 voices and restore the core pair. */
export function returnToCoreMix(state: MixShareState): MixShareState {
  const next = cloneMix(state);
  const solo = coreCircleSize(state) === 1;
  const m1 = next.slots[0];
  m1.enabled = true;
  m1.linked = true;
  m1.offset = 0;
  m1.part = "kushaura";
  if (m1.volume < 80) m1.volume = 100;

  const m2 = next.slots[1];
  if (solo) {
    m2.enabled = false;
    m2.volume = 0;
    m2.offset = 0;
  } else {
    m2.enabled = true;
    m2.linked = true;
    m2.song = m1.song;
    m2.tuning = m1.tuning;
    m2.root = m1.root;
    m2.offset = 0;
    m2.part = "kutsinhira";
    if (m2.volume <= 0) m2.volume = DEFAULT_VOLS[1];
  }

  for (let i = 2; i < MIX_SLOT_COUNT; i++) {
    next.slots[i].enabled = false;
    next.slots[i].offset = 0;
    next.slots[i].linked = true;
    next.slots[i].song = m1.song;
    next.slots[i].tuning = m1.tuning;
    next.slots[i].root = m1.root;
  }

  next.goLowHigh = 0;
  delete next.registerBaseline;
  next.variation = { ...CORE_VARIATION };
  next.bpm = state.bpm;
  next.layout = state.layout;
  next.slots[0].song = state.slots[0].song;
  next.slots[0].tuning = state.slots[0].tuning;
  next.slots[0].root = state.slots[0].root;
  return lockLiveAnchor(sanitizeMixShareState(next), state);
}

export function mixIsHarmonious(state: MixShareState): boolean {
  const m1 = state.slots[0];
  return state.slots.every((item, index) => {
    if (index === 0 || !item.enabled || item.volume <= 0) return true;
    const song = item.linked ? m1.song : item.song;
    return songsHarmonicallyMatch(m1.song, m1.tuning, m1.root, song, item.tuning, item.root);
  });
}

export { MAX_TITLE_CHARS };
