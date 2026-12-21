import {
  Page,
  Section,
  Select,
  Toggle,
  Text,
  useGrokTheme,
  useState,
  useRef,
  useEffect,
  useCallback,
  useMemo,
  type ChangeEvent,
  type PointerEvent,
  type SyntheticEvent,
} from "grok/canvas";
import { resumeAudioContext, unlockAudioContext, unlockAudioFromGesture } from "../lib/audioGate";
import { getReferenceHz, scaleConcertHz, useReferenceHz } from "../lib/referencePitch";
import { PercentSlider } from "../components/PercentSlider";
import {
  asBoolean,
  asEnum,
  asId,
  asNumber,
  asRecord,
  clearInstrumentState,
  loadInstrumentState,
  useDebouncedInstrumentPersist,
} from "../lib/instrumentStorage";

// ============================================================================
// AUTHENTIC MATEPE / MADHEBHE / HERA TUNINGS & KEY LAYOUT
// Reference: sympathetic-resonances.org/default/help/matepe (Pitch+Octaves.4)
// ============================================================================

interface TuningDef {
  id: string;
  label: string;
  defaultRoot: string;
  cents: [number, number, number, number, number, number, number];
  etSemitones: [number, number, number, number, number, number, number];
  note: string;
}

const ROOT_MIDI: Record<string, number> = {
  C: 48,
  "C#": 49,
  D: 50,
  Eb: 51,
  E: 52,
  F: 41,
  "F#": 42,
  G: 43,
  "G#": 44,
  A: 45,
  Bb: 46,
  B: 47,
};

const ROOT_OPTIONS = [
  { value: "D", label: "D (Classic Matepe)" },
  { value: "C", label: "C (Saini Madera / Deep)" },
  { value: "Eb", label: "Eb (Chaka Chawasarira)" },
  { value: "E", label: "E (Kamwaza Hera)" },
  { value: "F", label: "F (Low Bass)" },
  { value: "G", label: "G (Nyamaropa Match)" },
  { value: "A", label: "A" },
  { value: "Bb", label: "Bb" },
  { value: "B", label: "B" },
  { value: "C#", label: "C#" },
  { value: "F#", label: "F#" },
  { value: "G#", label: "G#" },
];

// Scale degrees 0..6 correspond to Pitch.4 degrees 1..7 (where 4, is lowest key)
const TUNINGS: TuningDef[] = [
  {
    id: "matepe_tracey",
    label: "Matepe / Hera (Traditional Tracey cents)",
    defaultRoot: "D",
    cents: [0, 170, 345, 515, 695, 865, 1030],
    etSemitones: [0, 2, 4, 5, 7, 9, 10],
    note: "Classic Andrew Tracey (1970) Matepe tuning: resonant fourths/fifths with warm neutral 3rds and 7ths.",
  },
  {
    id: "sena_equi",
    label: "Sena / Korekore (Equiheptatonic 7-EDO)",
    defaultRoot: "C",
    cents: [0, 171, 343, 514, 686, 857, 1029],
    etSemitones: [0, 2, 4, 5, 7, 9, 10],
    note: "Near-equal 7-step tuning heard on Zambezi Valley and rural Mozambique matepe.",
  },
  {
    id: "hera_kamwaza",
    label: "Hera (James Kamwaza Bright)",
    defaultRoot: "E",
    cents: [0, 178, 352, 510, 698, 872, 1035],
    etSemitones: [0, 2, 4, 5, 7, 9, 10],
    note: "Brighter Korekore Hera tuning associated with master builder James Kamwaza.",
  },
  {
    id: "nyamaropa_match",
    label: "Nyamaropa-Aligned (Mixolydian Cross-Jam)",
    defaultRoot: "G",
    cents: [0, 162, 343, 516, 684, 852, 1030],
    etSemitones: [0, 2, 4, 5, 7, 9, 10],
    note: "Matches Mbira Dzavadzimu Nyamaropa cents for cross-instrument jamming.",
  },
  {
    id: "western_mixo",
    label: "Western Mixolydian (12-TET)",
    defaultRoot: "D",
    cents: [0, 200, 400, 500, 700, 900, 1000],
    etSemitones: [0, 2, 4, 5, 7, 9, 10],
    note: "Standard 12-tone equal temperament for playing with Western instruments.",
  },
];

type ManualId = "B" | "L" | "LI" | "RT" | "RI";
type LayoutMode = "matepe26" | "hera29";

interface KeySpec {
  id: string;
  label: string;
  manual: ManualId;
  degree: number;
  octave: number;
  x: number;
  yTop: number;
  length: number;
  width: number;
  heraOnly?: boolean;
  hotkey?: string;
}

// 29-key Hera / 26-key Matepe physical layout across 5 playing areas:
// Left side:
//   LI (Left Index, upper-left corner plucked UP): LI6, LI7, LI1, LI2, LI3
//   L  (Left Upper Thumb, staggered mid-left):     L5_lo, L1, L4, L5, L6
//   B  (Left Lower Bass Thumb, bottom-left):       B4, B6, B7, B2, B3
// Right side:
//   RI (Right Index, upper-right plucked UP):      RI6, RI7, RI1, RI2, RI3, RI4, RI5
//   RT (Right Thumb, lower-right manual):          RT6, RT7, RT1, RT2, RT3, RT4, RT5
const ALL_KEYS: KeySpec[] = [
  // --- B: Bottom Left Thumb Bass Manual (5 keys: 4,, 6,, 7,, 2, 3) ---
  { id: "B4",    label: "B4,",  manual: "B",  degree: 3, octave: -1, x: 94,  yTop: 186, length: 214, width: 32, hotkey: "z" },
  { id: "B6",    label: "B6,",  manual: "B",  degree: 5, octave: -1, x: 170, yTop: 186, length: 204, width: 32, hotkey: "x" },
  { id: "B7",    label: "B7,",  manual: "B",  degree: 6, octave: -1, x: 246, yTop: 186, length: 194, width: 32, hotkey: "c" },
  { id: "B2",    label: "B2",   manual: "B",  degree: 1, octave: 0,  x: 322, yTop: 186, length: 184, width: 32, hotkey: "v" },
  { id: "B3",    label: "B3",   manual: "B",  degree: 2, octave: 0,  x: 398, yTop: 186, length: 174, width: 32, hotkey: "b" },

  // --- L: Top Left Thumb Manual (5 keys: 5,, 1, 4, 5, 6) staggered cleanly between B keys ---
  { id: "L5_lo", label: "L5,",  manual: "L",  degree: 4, octave: -1, x: 132, yTop: 138, length: 162, width: 30, hotkey: "a" },
  { id: "L1",    label: "L1",   manual: "L",  degree: 0, octave: 0,  x: 208, yTop: 138, length: 152, width: 30, hotkey: "s" },
  { id: "L4",    label: "L4",   manual: "L",  degree: 3, octave: 0,  x: 284, yTop: 138, length: 144, width: 30, hotkey: "d" },
  { id: "L5",    label: "L5",   manual: "L",  degree: 4, octave: 0,  x: 360, yTop: 138, length: 136, width: 30, hotkey: "f" },
  { id: "L6",    label: "L6",   manual: "L",  degree: 5, octave: 0,  x: 436, yTop: 138, length: 128, width: 30, hotkey: "g" },

  // --- LI: Left Index Finger Manual (5 keys: 6, 7, 1', 2', 3') upper-left fanned row ---
  { id: "LI6",   label: "LI6",  manual: "LI", degree: 5, octave: 0,  x: 110, yTop: 42,  length: 92,  width: 28, hotkey: "q" },
  { id: "LI7",   label: "LI7",  manual: "LI", degree: 6, octave: 0,  x: 180, yTop: 42,  length: 88,  width: 28, hotkey: "w" },
  { id: "LI1",   label: "LI1'", manual: "LI", degree: 0, octave: 1,  x: 250, yTop: 42,  length: 84,  width: 28, hotkey: "e" },
  { id: "LI2",   label: "LI2'", manual: "LI", degree: 1, octave: 1,  x: 320, yTop: 42,  length: 80,  width: 28, hotkey: "r" },
  { id: "LI3",   label: "LI3'", manual: "LI", degree: 2, octave: 1,  x: 390, yTop: 42,  length: 76,  width: 28, hotkey: "t", heraOnly: true },

  // --- RT: Right Thumb Lower Manual (7 keys: 6, 7, 1', 2', 3', 4', 5') ---
  { id: "RT6",   label: "RT6",  manual: "RT", degree: 5, octave: 0,  x: 518, yTop: 176, length: 190, width: 30, hotkey: "n" },
  { id: "RT7",   label: "RT7",  manual: "RT", degree: 6, octave: 0,  x: 576, yTop: 176, length: 182, width: 30, hotkey: "m" },
  { id: "RT1",   label: "RT1'", manual: "RT", degree: 0, octave: 1,  x: 634, yTop: 176, length: 174, width: 30, hotkey: "," },
  { id: "RT2",   label: "RT2'", manual: "RT", degree: 1, octave: 1,  x: 692, yTop: 176, length: 166, width: 30, hotkey: "." },
  { id: "RT3",   label: "RT3'", manual: "RT", degree: 2, octave: 1,  x: 750, yTop: 176, length: 158, width: 30, hotkey: "/" },
  { id: "RT4",   label: "RT4'", manual: "RT", degree: 3, octave: 1,  x: 808, yTop: 176, length: 150, width: 30, hotkey: "h" },
  { id: "RT5",   label: "RT5'", manual: "RT", degree: 4, octave: 1,  x: 866, yTop: 176, length: 142, width: 30, hotkey: "j" },

  // --- RI: Right Index Upper Manual (7 keys: 6', 7', 1'', 2'', 3'', 4'', 5'') ---
  { id: "RI6",   label: "RI6'",  manual: "RI", degree: 5, octave: 1, x: 528, yTop: 44,  length: 118, width: 28, hotkey: "y" },
  { id: "RI7",   label: "RI7'",  manual: "RI", degree: 6, octave: 1, x: 586, yTop: 44,  length: 112, width: 28, hotkey: "u" },
  { id: "RI1",   label: "RI1''", manual: "RI", degree: 0, octave: 2, x: 644, yTop: 44,  length: 106, width: 28, hotkey: "i" },
  { id: "RI2",   label: "RI2''", manual: "RI", degree: 1, octave: 2, x: 702, yTop: 44,  length: 100, width: 28, hotkey: "o" },
  { id: "RI3",   label: "RI3''", manual: "RI", degree: 2, octave: 2, x: 760, yTop: 44,  length: 94,  width: 28, hotkey: "p" },
  { id: "RI4",   label: "RI4''", manual: "RI", degree: 3, octave: 2, x: 818, yTop: 44,  length: 88,  width: 28, hotkey: "[", heraOnly: true },
  { id: "RI5",   label: "RI5''", manual: "RI", degree: 4, octave: 2, x: 876, yTop: 44,  length: 82,  width: 28, hotkey: "]", heraOnly: true },
];

const NOTE_NAMES = ["C", "C#", "D", "Eb", "E", "F", "F#", "G", "G#", "A", "Bb", "B"];

function computeFrequency(
  tuning: TuningDef,
  rootName: string,
  degree: number,
  octave: number,
  useTraditionalCents: boolean
): { freq: number; noteName: string } {
  const rootMidi = ROOT_MIDI[rootName] ?? 50;
  const rootFreq = 440 * Math.pow(2, (rootMidi - 69) / 12);
  const centsVal = useTraditionalCents
    ? tuning.cents[degree]
    : tuning.etSemitones[degree] * 100;
  const totalCents = centsVal + octave * 1200;
  const concertFreq = rootFreq * Math.pow(2, totalCents / 1200);
  const freq = scaleConcertHz(concertFreq);
  const nearestMidi = Math.round(69 + 12 * Math.log2(concertFreq / 440));
  const pc = ((nearestMidi % 12) + 12) % 12;
  const oct = Math.floor(nearestMidi / 12) - 1;
  return { freq, noteName: NOTE_NAMES[pc] + String(oct) };
}

// ============================================================================
// AUTHENTIC 48-PULSE (4 x 12/8) TRADITIONAL MATEPE REPERTOIRE
// Interlocking 4-finger parts: B/L bass + LI left-index + RT right-thumb + RI right-index
// ============================================================================

type SongId = "siti" | "msengu" | "kuzanga" | "marenje";

interface SongStep {
  keyIds: string[];
  phrase: number;
}

interface MatepeSong {
  id: SongId;
  label: string;
  origin: string;
  defaultBpm: number;
  summary: string;
  kushaura: string[][];
  kutsinhira: string[][];
}

const MATEPE_SONGS: Record<SongId, MatepeSong> = {
  siti: {
    id: "siti",
    label: "Siti (Classic Matepe Standard)",
    origin: "Korekore / Sena · Andrew Tracey 1970",
    defaultBpm: 118,
    summary: "Iconic 48-pulse Matepe classic with driving B4-L1-LI1 four-finger interlock and soaring RI1-RI3 high line.",
    kushaura: [
      ["B4", "RI1"], ["RT1"], ["LI1"], ["L1", "RI2"], ["RT2"], ["LI6"],
      ["B6", "RI1"], ["RT6"], ["LI1"], ["L4", "RI3"], ["RT4"], ["LI7"],
      ["L5_lo", "RI2"], ["RT2"], ["LI2"], ["B2", "RI1"], ["RT1"], ["LI6"],
      ["B7", "RI7"], ["RT7"], ["LI7"], ["L5", "RI2"], ["RT5"], ["LI1"],
      ["B6", "RI1"], ["RT1"], ["LI1"], ["B3", "RI3"], ["RT3"], ["LI2"],
      ["L1", "RI1"], ["RT6"], ["LI6"], ["L6", "RI2"], ["RT2"], ["LI1"],
      ["B4", "RI6"], ["RT4"], ["LI6"], ["L5_lo", "RI2"], ["RT5"], ["LI7"],
      ["L1", "RI1"], ["RT1"], ["LI1"], ["L4", "RI2"], ["RT3"], ["LI6"],
    ],
    kutsinhira: [
      ["L1"], ["B4", "RI2"], ["RT3"], ["LI1"], ["L4", "RI1"], ["RT1"],
      ["L6"], ["B6", "RI6"], ["RT2"], ["LI2"], ["L1", "RI2"], ["RT4"],
      ["B2"], ["L5_lo", "RI1"], ["RT5"], ["LI7"], ["L5", "RI2"], ["RT2"],
      ["L4"], ["B7", "RI1"], ["RT1"], ["LI1"], ["B2", "RI3"], ["RT3"],
      ["B3"], ["B6", "RI2"], ["RT6"], ["LI6"], ["L6", "RI1"], ["RT1"],
      ["L5"], ["L1", "RI3"], ["RT2"], ["LI1"], ["L4", "RI2"], ["RT4"],
      ["L5_lo"], ["B4", "RI1"], ["RT1"], ["LI7"], ["L1", "RI6"], ["RT5"],
      ["B6"], ["L1", "RI2"], ["RT2"], ["LI2"], ["B3", "RI1"], ["RT6"],
    ],
  },
  msengu: {
    id: "msengu",
    label: "Msengu (Korekore Classic)",
    origin: "Northeastern Zimbabwe · Traditional",
    defaultBpm: 112,
    summary: "Descending left-thumb L6-L5-L4-L1 cascades over deep B4/B6/B7 bass and shimmering 3-against-2 right-index patterns.",
    kushaura: [
      ["B6", "RI6"], ["RT1"], ["LI1"], ["L6", "RI1"], ["RT3"], ["LI6"],
      ["L5", "RI2"], ["RT2"], ["LI7"], ["B4", "RI6"], ["RT4"], ["LI1"],
      ["L4", "RI1"], ["RT1"], ["LI6"], ["B7", "RI7"], ["RT7"], ["LI7"],
      ["L1", "RI2"], ["RT2"], ["LI1"], ["B2", "RI1"], ["RT3"], ["LI2"],
      ["B6", "RI2"], ["RT6"], ["LI6"], ["L5", "RI1"], ["RT5"], ["LI1"],
      ["B3", "RI3"], ["RT3"], ["LI2"], ["L1", "RI1"], ["RT1"], ["LI6"],
      ["B4", "RI6"], ["RT4"], ["LI6"], ["L5_lo", "RI7"], ["RT2"], ["LI7"],
      ["B7", "RI1"], ["RT1"], ["LI1"], ["L4", "RI2"], ["RT6"], ["LI6"],
    ],
    kutsinhira: [
      ["L6"], ["B6", "RI1"], ["RT2"], ["LI6"], ["L5", "RI6"], ["RT1"],
      ["B4"], ["L4", "RI2"], ["RT4"], ["LI1"], ["L1", "RI1"], ["RT3"],
      ["B7"], ["L5", "RI1"], ["RT7"], ["LI7"], ["B2", "RI2"], ["RT2"],
      ["L1"], ["B3", "RI3"], ["RT1"], ["LI1"], ["L6", "RI1"], ["RT6"],
      ["L5"], ["B6", "RI1"], ["RT3"], ["LI2"], ["B3", "RI2"], ["RT1"],
      ["L4"], ["L1", "RI6"], ["RT2"], ["LI6"], ["L5_lo", "RI1"], ["RT5"],
      ["L1"], ["B4", "RI2"], ["RT1"], ["LI7"], ["B7", "RI6"], ["RT4"],
      ["L6"], ["L4", "RI1"], ["RT3"], ["LI1"], ["B6", "RI2"], ["RT2"],
    ],
  },
  kuzanga: {
    id: "kuzanga",
    label: "Kuzanga (Joyous Hera Dance)",
    origin: "Hera / Matepe Tradition",
    defaultBpm: 124,
    summary: "Propulsive dance groove pairing a bouncy B6-L1-B2-L4 ostinato with rapid RT/RI high interlocking.",
    kushaura: [
      ["B6", "RI1"], ["RT6"], ["LI6"], ["L1", "RI2"], ["RT1"], ["LI1"],
      ["B2", "RI1"], ["RT2"], ["LI2"], ["L4", "RI3"], ["RT4"], ["LI1"],
      ["L5", "RI2"], ["RT5"], ["LI1"], ["B7", "RI1"], ["RT7"], ["LI7"],
      ["L1", "RI1"], ["RT1"], ["LI6"], ["B3", "RI2"], ["RT3"], ["LI2"],
      ["B4", "RI6"], ["RT4"], ["LI6"], ["L6", "RI1"], ["RT6"], ["LI1"],
      ["B2", "RI2"], ["RT2"], ["LI2"], ["L5", "RI3"], ["RT5"], ["LI1"],
      ["L5_lo", "RI7"], ["RT1"], ["LI7"], ["B6", "RI1"], ["RT6"], ["LI6"],
      ["L1", "RI2"], ["RT3"], ["LI1"], ["L4", "RI1"], ["RT2"], ["LI6"],
    ],
    kutsinhira: [
      ["L1"], ["B6", "RI2"], ["RT1"], ["LI1"], ["B2", "RI1"], ["RT6"],
      ["L4"], ["L5", "RI3"], ["RT2"], ["LI6"], ["L1", "RI2"], ["RT4"],
      ["B7"], ["L4", "RI1"], ["RT5"], ["LI7"], ["L6", "RI2"], ["RT1"],
      ["B3"], ["L1", "RI2"], ["RT7"], ["LI2"], ["B6", "RI1"], ["RT3"],
      ["L6"], ["B4", "RI1"], ["RT4"], ["LI1"], ["L5", "RI2"], ["RT2"],
      ["B2"], ["L1", "RI3"], ["RT6"], ["LI6"], ["L4", "RI1"], ["RT5"],
      ["B6"], ["L5_lo", "RI1"], ["RT2"], ["LI7"], ["L1", "RI2"], ["RT1"],
      ["L4"], ["B7", "RI6"], ["RT3"], ["LI1"], ["B3", "RI1"], ["RT6"],
    ],
  },
  marenje: {
    id: "marenje",
    label: "Marenje (Deep Ceremonial)",
    origin: "Korekore Spirit Ceremony",
    defaultBpm: 102,
    summary: "Hypnotic ceremonial cycle anchored by low B4, and L5, drone bass beneath crystalline LI/RI upper harmonics.",
    kushaura: [
      ["B4", "RI6"], ["RT4"], ["LI6"], ["L5_lo", "RI1"], ["RT1"], ["LI1"],
      ["B4", "RI2"], ["RT2"], ["LI6"], ["L1", "RI1"], ["RT6"], ["LI7"],
      ["B6", "RI1"], ["RT6"], ["LI1"], ["L4", "RI2"], ["RT4"], ["LI2"],
      ["B7", "RI7"], ["RT7"], ["LI7"], ["L5", "RI1"], ["RT5"], ["LI1"],
      ["B4", "RI2"], ["RT1"], ["LI1"], ["B2", "RI3"], ["RT2"], ["LI2"],
      ["L5_lo", "RI1"], ["RT5"], ["LI6"], ["L6", "RI2"], ["RT6"], ["LI1"],
      ["B6", "RI6"], ["RT3"], ["LI6"], ["B3", "RI1"], ["RT1"], ["LI2"],
      ["L1", "RI2"], ["RT4"], ["LI1"], ["L4", "RI6"], ["RT2"], ["LI7"],
    ],
    kutsinhira: [
      ["L5_lo"], ["B4", "RI1"], ["RT1"], ["LI1"], ["L1", "RI6"], ["RT4"],
      ["L4"], ["B4", "RI2"], ["RT6"], ["LI6"], ["B6", "RI1"], ["RT2"],
      ["L6"], ["B6", "RI2"], ["RT4"], ["LI2"], ["B7", "RI1"], ["RT7"],
      ["L5"], ["L1", "RI7"], ["RT5"], ["LI1"], ["B2", "RI2"], ["RT1"],
      ["B2"], ["B4", "RI1"], ["RT2"], ["LI6"], ["L5_lo", "RI3"], ["RT5"],
      ["L1"], ["L6", "RI2"], ["RT6"], ["LI1"], ["L4", "RI1"], ["RT3"],
      ["B3"], ["B6", "RI1"], ["RT1"], ["LI7"], ["L1", "RI6"], ["RT4"],
      ["L4"], ["L5_lo", "RI2"], ["RT2"], ["LI1"], ["B4", "RI1"], ["RT6"],
    ],
  },
};

const SONG_OPTIONS = Object.values(MATEPE_SONGS).map((s) => ({
  value: s.id,
  label: s.label,
}));

function buildSongSteps(
  songId: SongId,
  part: "kushaura" | "kutsinhira",
  phraseFilter: number
): SongStep[] {
  const song = MATEPE_SONGS[songId];
  const raw = part === "kutsinhira" ? song.kutsinhira : song.kushaura;
  const start = phraseFilter > 0 ? (phraseFilter - 1) * 12 : 0;
  const slice = phraseFilter > 0 ? raw.slice(start, start + 12) : raw;
  return slice.map((keyIds, i) => ({
    keyIds,
    phrase: Math.floor((start + i) / 12) + 1,
  }));
}

// ============================================================================
// CRISP REALISTIC AUDIO ENGINE
// Voices: Matepe (Steel + Deze), Chopi Timbila, Classic Mbira, Warm Analog Synth
// Short natural pluck decay (~0.32-0.50s ring, 5ms nail click — no long drone!)
// Gapless Web Audio + tiled HTML5 <audio> WAV backup for loud iOS playback
// ============================================================================

type VoiceId = "matepe_deze" | "timbila" | "classic_mbira" | "analog_synth";

const VOICE_OPTIONS: Array<{ value: VoiceId; label: string }> = [
  { value: "matepe_deze", label: "Matepe (Authentic Steel + Deze)" },
  { value: "timbila", label: "Chopi Timbila (Wooden Xylophone + Buzz)" },
  { value: "classic_mbira", label: "Classic Mbira" },
  { value: "analog_synth", label: "Warm Analog Synth" },
];

function synthesizeSample(
  voice: VoiceId,
  freq: number,
  t: number,
  buzz: boolean
): number {
  const twoPi = Math.PI * 2;
  const isBass = freq < 230;
  const isMid = freq >= 230 && freq < 440;
  const noteDur = isBass ? 0.50 : isMid ? 0.40 : 0.32;
  if (t >= noteDur) return 0;

  const tailFade = t > noteDur - 0.035 ? Math.max(0, (noteDur - t) / 0.035) : 1;
  const attack = t < 0.0025 ? t / 0.0025 : 1;
  let sample = 0;

  if (voice === "matepe_deze") {
    const nailClick =
      t < 0.005
        ? (1 - t / 0.005) *
          (0.58 * Math.sin(twoPi * 3650 * t) + 0.42 * (Math.random() * 2 - 1)) *
          0.48
        : 0;
    const bend = 1 + 0.0045 * Math.exp(-t * 62);
    const f = freq * bend;
    const eFund = Math.exp(-t * (isBass ? 5.6 : isMid ? 7.4 : 9.4));
    const eOct = Math.exp(-t * (isBass ? 8.2 : 11.5));
    const eBar2 = Math.exp(-t * 22.0);
    const eBar3 = Math.exp(-t * 42.0);
    const dezeBody =
      (isBass ? 0.25 : 0.12) * Math.exp(-t * 24.0) * Math.sin(twoPi * 195 * t);
    sample =
      (isBass ? 0.80 : 0.86) * eFund * Math.sin(twoPi * f * t) +
      (isBass ? 0.44 : 0.24) * eOct * Math.sin(twoPi * f * 2.003 * t) +
      0.19 * eBar2 * Math.sin(twoPi * f * 2.756 * t) +
      0.11 * eBar3 * Math.sin(twoPi * f * 5.404 * t) +
      0.06 * eBar3 * Math.sin(twoPi * f * 6.267 * t) +
      dezeBody +
      nailClick;
    if (buzz && t < 0.22) {
      const rattleMod = 0.5 + 0.5 * Math.sin(twoPi * (isBass ? 58 : 86) * t);
      const rattleEnv = Math.exp(-t * (isBass ? 22 : 30)) * (isBass ? 0.28 : 0.18);
      sample += rattleEnv * rattleMod * (Math.random() * 2 - 1);
    }
  } else if (voice === "timbila") {
    const mallet =
      t < 0.008
        ? (1 - t / 0.008) *
          (0.65 * Math.sin(twoPi * 1150 * t) + 0.35 * (Math.random() * 2 - 1)) *
          0.42
        : 0;
    const eFund = Math.exp(-t * (isBass ? 6.2 : isMid ? 8.2 : 10.6));
    const eOvertone = Math.exp(-t * 18.0);
    const eWood = Math.exp(-t * 32.0);
    sample =
      0.90 * eFund * Math.sin(twoPi * freq * t) +
      0.26 * eOvertone * Math.sin(twoPi * freq * 2.98 * t) +
      0.16 * eWood * Math.sin(twoPi * freq * 3.96 * t) +
      (isBass ? 0.22 * eFund * Math.sin(twoPi * freq * 2.0 * t) : 0) +
      mallet;
    if (buzz && t < 0.26) {
      const mirliton = Math.sin(twoPi * freq * 2 * t) * 0.5 + 0.5;
      const buzzEnv = Math.exp(-t * (isBass ? 14 : 20)) * (isBass ? 0.30 : 0.20);
      sample += buzzEnv * (0.55 * mirliton + 0.45 * (Math.random() * 2 - 1));
    }
  } else if (voice === "classic_mbira") {
    const click = t < 0.004 ? (1 - t / 0.004) * (Math.random() * 2 - 1) * 0.32 : 0;
    const e1 = Math.exp(-t * (isBass ? 5.8 : isMid ? 7.8 : 9.8));
    const e2 = Math.exp(-t * 12.5);
    const e3 = Math.exp(-t * 28.0);
    sample =
      0.78 * e1 * Math.sin(twoPi * freq * t) +
      (isBass ? 0.48 : 0.30) * e2 * Math.sin(twoPi * freq * 2 * t) +
      0.20 * e3 * Math.sin(twoPi * freq * 3 * t) +
      0.15 * e3 * Math.sin(twoPi * freq * 2.756 * t) +
      click;
    if (buzz && t < 0.18) {
      sample += Math.exp(-t * 26) * 0.18 * (Math.random() * 2 - 1);
    }
  } else {
    const eAmp = Math.exp(-t * (isBass ? 6.0 : isMid ? 8.0 : 10.0));
    const bright = Math.exp(-t * 24.0);
    const p1 = (freq * t) % 1;
    const p2 = (freq * 1.0045 * t) % 1;
    const saw1 = 2 * p1 - 1;
    const saw2 = 2 * p2 - 1;
    const warmSine = Math.sin(twoPi * freq * t);
    const sub = isBass ? 0.25 * Math.sin(twoPi * freq * 0.5 * t) : 0;
    sample =
      eAmp *
      (0.68 * warmSine +
        0.34 * bright * (0.5 * saw1 + 0.5 * saw2) +
        0.18 * bright * Math.sin(twoPi * freq * 2 * t) +
        sub);
  }

  return sample * attack * tailFade;
}

function encodeWavBlobUrl(pcm: Float32Array, sampleRate: number, repeats: number = 1): string {
  const totalSamples = pcm.length * repeats;
  const buffer = new ArrayBuffer(44 + totalSamples * 2);
  const view = new DataView(buffer);
  const writeStr = (offset: number, str: string) => {
    for (let i = 0; i < str.length; i++) view.setUint8(offset + i, str.charCodeAt(i));
  };
  writeStr(0, "RIFF");
  view.setUint32(4, 36 + totalSamples * 2, true);
  writeStr(8, "WAVE");
  writeStr(12, "fmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeStr(36, "data");
  view.setUint32(40, totalSamples * 2, true);

  for (let r = 0; r < repeats; r++) {
    const baseByte = 44 + r * pcm.length * 2;
    for (let i = 0; i < pcm.length; i++) {
      const clamped = Math.max(-1, Math.min(1, pcm[i]));
      view.setInt16(baseByte + i * 2, Math.round(clamped * 32767), true);
    }
  }
  return URL.createObjectURL(new Blob([buffer], { type: "audio/wav" }));
}

function buildKeyWav(
  voice: VoiceId,
  freq: number,
  buzz: boolean,
  volPct: number
): { url: string; pcm: Float32Array; sampleRate: number } {
  const sampleRate = 22050;
  const isBass = freq < 230;
  const duration = isBass ? 0.52 : freq < 440 ? 0.42 : 0.34;
  const numSamples = Math.floor(sampleRate * duration);
  const pcm = new Float32Array(numSamples);
  const drive = Math.max(0.05, (volPct / 100) * 0.95);
  let peak = 0.0001;
  for (let i = 0; i < numSamples; i++) {
    const t = i / sampleRate;
    const raw = synthesizeSample(voice, freq, t, buzz);
    const shaped = Math.tanh(raw * drive);
    pcm[i] = shaped;
    const a = Math.abs(shaped);
    if (a > peak) peak = a;
  }
  const ceiling = Math.min(0.99, 0.25 + (volPct / 400) * 0.74);
  const norm = peak > 0.01 ? ceiling / peak : 1;
  for (let i = 0; i < numSamples; i++) {
    pcm[i] = Math.max(-1, Math.min(1, pcm[i] * norm));
  }
  return { url: encodeWavBlobUrl(pcm, sampleRate, 1), pcm, sampleRate };
}

function buildHoshoWavUrl(accent: boolean): string {
  const sampleRate = 22050;
  const duration = accent ? 0.11 : 0.065;
  const numSamples = Math.floor(sampleRate * duration);
  const pcm = new Float32Array(numSamples);
  let prev = 0;
  for (let i = 0; i < numSamples; i++) {
    const t = i / sampleRate;
    const attack = t < 0.006 ? t / 0.006 : 1;
    const env = Math.exp(-t * (accent ? 26 : 42));
    const n = Math.random() * 2 - 1;
    const hp = n - 0.72 * prev;
    prev = n;
    pcm[i] = Math.max(-1, Math.min(1, hp * attack * env * (accent ? 0.65 : 0.34)));
  }
  return encodeWavBlobUrl(pcm, sampleRate, 1);
}

function buildGrooveLoopWav(params: {
  kushauraSteps: SongStep[];
  kutsinhiraSteps: SongStep[];
  tuning1: TuningDef;
  root1: string;
  voice1: VoiceId;
  m1Level: number;
  tuning2: TuningDef;
  root2: string;
  voice2: VoiceId;
  m2Level: number;
  hoshoLevel: number;
  bpm: number;
  buzz: boolean;
  traditionalCents: boolean;
  masterVolPct: number;
}): { url: string; pcm: Float32Array; sampleRate: number; stepSec: number; totalSec: number } {
  const sampleRate = 22050;
  const stepSec = 60 / (params.bpm * 3);
  const count = Math.max(1, params.kushauraSteps.length);
  const totalSec = Math.max(0.5, count * stepSec);
  const totalSamples = Math.max(1, Math.round(totalSec * sampleRate));
  const mix = new Float32Array(totalSamples);
  const maxNoteSamples = Math.min(totalSamples, Math.floor(sampleRate * 0.52));

  const renderTrack = (
    steps: SongStep[],
    tuning: TuningDef,
    root: string,
    voice: VoiceId,
    level: number,
    detuneCents: number
  ) => {
    if (level <= 0.01 || steps.length === 0) return;
    const detuneRatio = Math.pow(2, detuneCents / 1200);
    for (let sIdx = 0; sIdx < steps.length; sIdx++) {
      const startSample = Math.floor(sIdx * stepSec * sampleRate) % totalSamples;
      for (const kid of steps[sIdx].keyIds) {
        const spec = ALL_KEYS.find((k) => k.id === kid);
        if (!spec) continue;
        const { freq: baseFreq } = computeFrequency(
          tuning,
          root,
          spec.degree,
          spec.octave,
          params.traditionalCents
        );
        const freq = baseFreq * detuneRatio;
        const isBass = freq < 230;
        const gain = (isBass ? 0.86 : 0.64) * level;
        for (let i = 0; i < maxNoteSamples; i++) {
          const t = i / sampleRate;
          const s = synthesizeSample(voice, freq, t, params.buzz);
          if (s === 0 && t > 0.31) break;
          const pos = (startSample + i) % totalSamples;
          mix[pos] += s * gain;
        }
      }
    }
  };

  renderTrack(params.kushauraSteps, params.tuning1, params.root1, params.voice1, params.m1Level, 0);
  renderTrack(params.kutsinhiraSteps, params.tuning2, params.root2, params.voice2, params.m2Level, 3.5);

  if (params.hoshoLevel > 0.01) {
    for (let sIdx = 0; sIdx < count; sIdx++) {
      const startSample = Math.floor(sIdx * stepSec * sampleRate) % totalSamples;
      const isAccent = sIdx % 3 === 0;
      const hSamples = Math.min(totalSamples, Math.floor(sampleRate * (isAccent ? 0.095 : 0.055)));
      let prev = 0;
      for (let i = 0; i < hSamples; i++) {
        const env = Math.exp(-i / (isAccent ? 620 : 340));
        const n = Math.random() * 2 - 1;
        const hp = n - 0.72 * prev;
        prev = n;
        const pos = (startSample + i) % totalSamples;
        mix[pos] += hp * env * (isAccent ? 0.34 : 0.16) * params.hoshoLevel;
      }
    }
  }

  const drive = Math.max(0.15, (params.masterVolPct / 100) * 0.85);
  let peak = 0.0001;
  for (let i = 0; i < totalSamples; i++) {
    const shaped = Math.tanh(mix[i] * drive);
    mix[i] = shaped;
    const a = Math.abs(shaped);
    if (a > peak) peak = a;
  }
  const ceiling = params.masterVolPct <= 1 ? 0 : Math.min(0.99, 0.25 + (params.masterVolPct / 400) * 0.74);
  const norm = peak > 0.001 ? ceiling / peak : 1;
  for (let i = 0; i < totalSamples; i++) {
    mix[i] = Math.max(-1, Math.min(1, mix[i] * norm));
  }

  const repeats = totalSec < 20 ? 6 : 3;
  return {
    url: encodeWavBlobUrl(mix, sampleRate, repeats),
    pcm: mix,
    sampleRate,
    stepSec,
    totalSec,
  };
}

// ============================================================================
// SLIDING ON/OFF TOGGLE SWITCH COMPONENT
// ============================================================================

function SlideSwitch(props: {
  checked: boolean;
  onChange: (next: boolean) => void;
  accentColor: string;
  label: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={props.checked}
      aria-label={props.label}
      onClick={() => props.onChange(!props.checked)}
      style={{
        position: "relative",
        width: 46,
        height: 26,
        borderRadius: 999,
        border: "none",
        background: props.checked ? props.accentColor : "rgba(128,128,128,0.38)",
        cursor: "pointer",
        padding: 0,
        transition: "background 0.16s ease",
        flexShrink: 0,
      }}
    >
      <span
        style={{
          position: "absolute",
          top: 3,
          left: props.checked ? 23 : 3,
          width: 20,
          height: 20,
          borderRadius: "50%",
          background: "#FFFFFF",
          boxShadow: "0 1px 3px rgba(0,0,0,0.35)",
          transition: "left 0.16s ease",
        }}
      />
    </button>
  );
}

// ============================================================================
// MAIN PLAYABLE MATEPE MBIRA COMPONENT
// ============================================================================

interface MatepePersisted {
  appMode: "player" | "teacher";
  masterVol: number;
  layoutMode: LayoutMode;
  tuningId: string;
  rootPitch: string;
  voice1: VoiceId;
  traditionalCents: boolean;
  buzzOn: boolean;
  showNoteNames: boolean;
  songId: SongId;
  phraseFilter: number;
  bpm: number;
  m1On: boolean;
  m1Vol: number;
  m2On: boolean;
  m2Vol: number;
  hoshoOn: boolean;
  hoshoVol: number;
  voice2: VoiceId;
  tuning2Id: string;
  rootPitch2: string;
}

const MATEPE_FACTORY: MatepePersisted = {
  appMode: "player",
  masterVol: 300,
  layoutMode: "matepe26",
  tuningId: "matepe_tracey",
  rootPitch: "D",
  voice1: "matepe_deze",
  traditionalCents: true,
  buzzOn: true,
  showNoteNames: true,
  songId: "siti",
  phraseFilter: 0,
  bpm: 118,
  m1On: true,
  m1Vol: 100,
  m2On: true,
  m2Vol: 85,
  hoshoOn: true,
  hoshoVol: 70,
  voice2: "matepe_deze",
  tuning2Id: "matepe_tracey",
  rootPitch2: "D",
};

const MATEPE_TUNING_IDS = TUNINGS.map((t) => t.id);
const MATEPE_ROOTS = ROOT_OPTIONS.map((r) => r.value);
const MATEPE_SONG_IDS = Object.keys(MATEPE_SONGS);
const MATEPE_VOICES: VoiceId[] = ["matepe_deze", "timbila", "classic_mbira", "analog_synth"];

function sanitizeMatepeState(raw: unknown): MatepePersisted {
  const rec = asRecord(raw);
  if (!rec) return { ...MATEPE_FACTORY };
  return {
    appMode: asEnum(rec.appMode, ["player", "teacher"] as const, MATEPE_FACTORY.appMode),
    masterVol: asNumber(rec.masterVol, MATEPE_FACTORY.masterVol, 0, 400),
    layoutMode: asEnum(rec.layoutMode, ["matepe26", "hera29"] as const, MATEPE_FACTORY.layoutMode),
    tuningId: asId(rec.tuningId, MATEPE_TUNING_IDS, MATEPE_FACTORY.tuningId),
    rootPitch: asId(rec.rootPitch, MATEPE_ROOTS, MATEPE_FACTORY.rootPitch),
    voice1: asEnum(rec.voice1, MATEPE_VOICES, MATEPE_FACTORY.voice1),
    traditionalCents: asBoolean(rec.traditionalCents, MATEPE_FACTORY.traditionalCents),
    buzzOn: asBoolean(rec.buzzOn, MATEPE_FACTORY.buzzOn),
    showNoteNames: asBoolean(rec.showNoteNames, MATEPE_FACTORY.showNoteNames),
    songId: asId(rec.songId, MATEPE_SONG_IDS, MATEPE_FACTORY.songId) as SongId,
    phraseFilter: asNumber(rec.phraseFilter, MATEPE_FACTORY.phraseFilter, 0, 8),
    bpm: asNumber(rec.bpm, MATEPE_FACTORY.bpm, 40, 200),
    m1On: asBoolean(rec.m1On, MATEPE_FACTORY.m1On),
    m1Vol: asNumber(rec.m1Vol, MATEPE_FACTORY.m1Vol, 0, 400),
    m2On: asBoolean(rec.m2On, MATEPE_FACTORY.m2On),
    m2Vol: asNumber(rec.m2Vol, MATEPE_FACTORY.m2Vol, 0, 400),
    hoshoOn: asBoolean(rec.hoshoOn, MATEPE_FACTORY.hoshoOn),
    hoshoVol: asNumber(rec.hoshoVol, MATEPE_FACTORY.hoshoVol, 0, 400),
    voice2: asEnum(rec.voice2, MATEPE_VOICES, MATEPE_FACTORY.voice2),
    tuning2Id: asId(rec.tuning2Id, MATEPE_TUNING_IDS, MATEPE_FACTORY.tuning2Id),
    rootPitch2: asId(rec.rootPitch2, MATEPE_ROOTS, MATEPE_FACTORY.rootPitch2),
  };
}

export default function PlayableMatepeMbira() {
  const theme = useGrokTheme();
  const referenceHz = useReferenceHz();
  const [boot] = useState<MatepePersisted>(() => loadInstrumentState("matepe", { ...MATEPE_FACTORY }, sanitizeMatepeState));

  const [appMode, setAppMode] = useState<"player" | "teacher">(boot.appMode);
  const [sidewaysMode, setSidewaysMode] = useState<boolean>(false);
  const [masterVol, setMasterVol] = useState<number>(boot.masterVol);

  const [layoutMode, setLayoutMode] = useState<LayoutMode>(boot.layoutMode);
  const [tuningId, setTuningId] = useState<string>(boot.tuningId);
  const [rootPitch, setRootPitch] = useState<string>(boot.rootPitch);
  const [voice1, setVoice1] = useState<VoiceId>(boot.voice1);
  const [traditionalCents, setTraditionalCents] = useState<boolean>(boot.traditionalCents);
  const [buzzOn, setBuzzOn] = useState<boolean>(boot.buzzOn);
  const [showNoteNames, setShowNoteNames] = useState<boolean>(boot.showNoteNames);

  const [songId, setSongId] = useState<SongId>(boot.songId);
  const [phraseFilter, setPhraseFilter] = useState<number>(boot.phraseFilter);
  const [bpm, setBpm] = useState<number>(boot.bpm);
  const [m1On, setM1On] = useState<boolean>(boot.m1On);
  const [m1Vol, setM1Vol] = useState<number>(boot.m1Vol);
  const [m2On, setM2On] = useState<boolean>(boot.m2On);
  const [m2Vol, setM2Vol] = useState<number>(boot.m2Vol);
  const [hoshoOn, setHoshoOn] = useState<boolean>(boot.hoshoOn);
  const [hoshoVol, setHoshoVol] = useState<number>(boot.hoshoVol);
  const [voice2, setVoice2] = useState<VoiceId>(boot.voice2);
  const [tuning2Id, setTuning2Id] = useState<string>(boot.tuning2Id);
  const [rootPitch2, setRootPitch2] = useState<string>(boot.rootPitch2);

  const [groovePlaying, setGroovePlaying] = useState<boolean>(false);
  const [hoshoSoloOn, setHoshoSoloOn] = useState<boolean>(false);
  const [currentPulse, setCurrentPulse] = useState<number>(-1);
  const [lastPlayed, setLastPlayed] = useState<string>("Tap any tine to play");
  const [pressedKeys, setPressedKeys] = useState<Record<string, number>>({});
  const [m1LitKeys, setM1LitKeys] = useState<Record<string, boolean>>({});
  const [m2LitKeys, setM2LitKeys] = useState<Record<string, boolean>>({});

  const audioCtxRef = useRef<AudioContext | null>(null);
  const playSessionRef = useRef(0);
  const keyCacheRef = useRef<Map<string, { url: string; pcm: Float32Array; sampleRate: number }>>(new Map());
  const loopAudioElRef = useRef<HTMLAudioElement | null>(null);
  const webLoopSrcRef = useRef<AudioBufferSourceNode | null>(null);
  const loopMetaRef = useRef<{
    url: string;
    pcm: Float32Array;
    sampleRate: number;
    stepSec: number;
    totalSec: number;
    count: number;
  } | null>(null);
  const loopClockRef = useRef<{ startTime: number; usingWebAudio: boolean } | null>(null);
  const rafRef = useRef<number | null>(null);
  const hoshoTimerRef = useRef<number | null>(null);
  const hoshoUrlsRef = useRef<{ accent?: string; soft?: string }>({});
  const lastTouchTimeRef = useRef<number>(0);

  const tuning1 = useMemo(
    () => TUNINGS.find((t) => t.id === tuningId) ?? TUNINGS[0],
    [tuningId]
  );
  const tuning2 = useMemo(
    () => TUNINGS.find((t) => t.id === tuning2Id) ?? TUNINGS[0],
    [tuning2Id]
  );
  const visibleKeys = useMemo(
    () => (layoutMode === "hera29" ? ALL_KEYS : ALL_KEYS.filter((k) => !k.heraOnly)),
    [layoutMode]
  );
  const song = MATEPE_SONGS[songId];

  const kushauraSteps = useMemo(
    () => buildSongSteps(songId, "kushaura", phraseFilter),
    [songId, phraseFilter]
  );
  const kutsinhiraSteps = useMemo(
    () => buildSongSteps(songId, "kutsinhira", phraseFilter),
    [songId, phraseFilter]
  );

  const keyPitchMap = useMemo(() => {
    const map: Record<string, { freq: number; noteName: string }> = {};
    for (const k of ALL_KEYS) {
      map[k.id] = computeFrequency(tuning1, rootPitch, k.degree, k.octave, traditionalCents);
    }
    return map;
  }, [tuning1, rootPitch, traditionalCents, referenceHz]);

  const ensureAudioCtx = useCallback((): AudioContext | null => {
    if (typeof window === "undefined") return null;
    if (!audioCtxRef.current) {
      const Ctx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Ctx) return null;
      audioCtxRef.current = new Ctx();
    }
    if (audioCtxRef.current.state === "suspended" || (audioCtxRef.current.state as string) === "interrupted") {
      void resumeAudioContext(audioCtxRef.current);
    }
    return audioCtxRef.current;
  }, []);

  const playKey = useCallback(
    (keySpec: KeySpec) => {
      if (masterVol <= 0) return;
      const pitch = keyPitchMap[keySpec.id];
      if (!pitch) return;

      const volBucket = Math.round(masterVol / 10) * 10;
      const cacheKey =
        "r" + getReferenceHz().toFixed(1) + "-" + voice1 + "-" + pitch.freq.toFixed(2) + "-" + (buzzOn ? "1" : "0") + "-" + String(volBucket);
      let cached = keyCacheRef.current.get(cacheKey);
      if (!cached) {
        if (keyCacheRef.current.size > 160) {
          for (const entry of keyCacheRef.current.values()) {
            URL.revokeObjectURL(entry.url);
          }
          keyCacheRef.current.clear();
        }
        cached = buildKeyWav(voice1, pitch.freq, buzzOn, masterVol);
        keyCacheRef.current.set(cacheKey, cached);
      }

      let playedViaWebAudio = false;
      const ctx = ensureAudioCtx();
      if (ctx && ctx.state === "running") {
        try {
          const buf = ctx.createBuffer(1, cached.pcm.length, cached.sampleRate);
          buf.getChannelData(0).set(cached.pcm);
          const src = ctx.createBufferSource();
          src.buffer = buf;
          const gain = ctx.createGain();
          gain.gain.value = Math.min(1.8, (masterVol / 100) * 0.55);
          src.connect(gain);
          gain.connect(ctx.destination);
          src.start();
          playedViaWebAudio = true;
        } catch {
          playedViaWebAudio = false;
        }
      }

      if (!playedViaWebAudio) {
        try {
          const a = new Audio(cached.url);
          a.volume = Math.min(1, masterVol / 100);
          a.play().catch(() => {});
        } catch {
          // ignore
        }
      }

      const now = Date.now();
      setPressedKeys((prev) => ({ ...prev, [keySpec.id]: now }));
      setLastPlayed(keySpec.label + " · " + pitch.noteName + " (" + String(Math.round(pitch.freq)) + " Hz)");
      window.setTimeout(() => {
        setPressedKeys((prev) => {
          if (prev[keySpec.id] !== now) return prev;
          const next = { ...prev };
          delete next[keySpec.id];
          return next;
        });
      }, 240);
    },
    [masterVol, keyPitchMap, voice1, buzzOn, ensureAudioCtx, referenceHz]
  );

  useEffect(() => {
    for (const entry of keyCacheRef.current.values()) {
      URL.revokeObjectURL(entry.url);
    }
    keyCacheRef.current.clear();
  }, [referenceHz]);

  const stopGroove = useCallback(() => {
    playSessionRef.current += 1;
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (webLoopSrcRef.current) {
      try {
        webLoopSrcRef.current.stop();
        webLoopSrcRef.current.disconnect();
      } catch {
        // ignore
      }
      webLoopSrcRef.current = null;
    }
    if (loopAudioElRef.current) {
      try {
        loopAudioElRef.current.pause();
        loopAudioElRef.current.currentTime = 0;
      } catch {
        // ignore
      }
    }
    loopClockRef.current = null;
    setGroovePlaying(false);
    setCurrentPulse(-1);
    setM1LitKeys({});
    setM2LitKeys({});
  }, []);

  const startGroove = useCallback(() => {
    stopGroove();

    const loopData = buildGrooveLoopWav({
      kushauraSteps,
      kutsinhiraSteps,
      tuning1,
      root1: rootPitch,
      voice1,
      m1Level: m1On ? m1Vol / 100 : 0,
      tuning2,
      root2: rootPitch2,
      voice2,
      m2Level: m2On ? m2Vol / 100 : 0,
      hoshoLevel: hoshoOn ? hoshoVol / 100 : 0,
      bpm,
      buzz: buzzOn,
      traditionalCents,
      masterVolPct: masterVol,
    });

    if (loopMetaRef.current?.url) {
      URL.revokeObjectURL(loopMetaRef.current.url);
    }
    loopMetaRef.current = {
      ...loopData,
      count: kushauraSteps.length,
    };

    const ctx = ensureAudioCtx();
    void unlockAudioFromGesture(ctx);
    const playSession = playSessionRef.current;

    const startHtmlLoop = () => {
      if (playSession !== playSessionRef.current) return;
      const audioEl = loopAudioElRef.current;
      if (!audioEl) return;
      audioEl.src = loopData.url;
      audioEl.loop = true;
      audioEl.volume = Math.min(1, masterVol / 100);
      audioEl.play().catch(() => {});
      loopClockRef.current = { startTime: performance.now() / 1000, usingWebAudio: false };
    };

    const startWebLoop = (): boolean => {
      if (!ctx || ctx.state !== "running" || playSession !== playSessionRef.current) return false;
      try {
        const buf = ctx.createBuffer(1, loopData.pcm.length, loopData.sampleRate);
        buf.getChannelData(0).set(loopData.pcm);
        const src = ctx.createBufferSource();
        src.buffer = buf;
        src.loop = true;
        const gain = ctx.createGain();
        gain.gain.value = Math.min(1.6, Math.max(0.1, (masterVol / 100) * 0.52));
        src.connect(gain);
        gain.connect(ctx.destination);
        src.start(0);
        webLoopSrcRef.current = src;
        loopClockRef.current = { startTime: ctx.currentTime, usingWebAudio: true };
        return true;
      } catch {
        return false;
      }
    };

    const audioEl = loopAudioElRef.current;
    if (audioEl) {
      audioEl.src = loopData.url;
      audioEl.loop = true;
      audioEl.volume = Math.min(1, masterVol / 100);
    }

    if (ctx && ctx.state === "running" && startWebLoop()) {
      // started immediately
    } else if (ctx) {
      void unlockAudioContext(ctx).then((ok) => {
        if (playSession !== playSessionRef.current) return;
        if (ok && startWebLoop()) return;
        startHtmlLoop();
      });
    } else {
      startHtmlLoop();
    }

    setGroovePlaying(true);

    let lastPulse = -1;
    const tick = () => {
      const meta = loopMetaRef.current;
      const clk = loopClockRef.current;
      if (!meta || !clk) return;

      let elapsed = 0;
      if (clk.usingWebAudio && audioCtxRef.current && audioCtxRef.current.state === "running") {
        elapsed = audioCtxRef.current.currentTime - clk.startTime;
      } else if (loopAudioElRef.current && !loopAudioElRef.current.paused) {
        elapsed = loopAudioElRef.current.currentTime;
      } else {
        elapsed = performance.now() / 1000 - clk.startTime;
      }

      const cyclePos = ((elapsed % meta.totalSec) + meta.totalSec) % meta.totalSec;
      const pulseIdx = Math.floor(cyclePos / meta.stepSec) % meta.count;

      if (pulseIdx !== lastPulse) {
        lastPulse = pulseIdx;
        setCurrentPulse(pulseIdx);
        const lit1: Record<string, boolean> = {};
        if (m1On && m1Vol > 0 && kushauraSteps[pulseIdx]) {
          for (const k of kushauraSteps[pulseIdx].keyIds) lit1[k] = true;
        }
        const lit2: Record<string, boolean> = {};
        if (m2On && m2Vol > 0 && kutsinhiraSteps[pulseIdx]) {
          for (const k of kutsinhiraSteps[pulseIdx].keyIds) lit2[k] = true;
        }
        setM1LitKeys(lit1);
        setM2LitKeys(lit2);
      }

      rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
  }, [
    stopGroove,
    kushauraSteps,
    kutsinhiraSteps,
    tuning1,
    rootPitch,
    voice1,
    m1On,
    m1Vol,
    tuning2,
    rootPitch2,
    voice2,
    m2On,
    m2Vol,
    hoshoOn,
    hoshoVol,
    bpm,
    buzzOn,
    traditionalCents,
    masterVol,
    ensureAudioCtx,
  ]);

  const groovePlayingRef = useRef<boolean>(false);
  groovePlayingRef.current = groovePlaying;
  useEffect(() => {
    if (!groovePlayingRef.current) return;
    const id = window.setTimeout(() => {
      if (groovePlayingRef.current) startGroove();
    }, 120);
    return () => window.clearTimeout(id);
  }, [
    songId,
    phraseFilter,
    bpm,
    m1On,
    m1Vol,
    m2On,
    m2Vol,
    hoshoOn,
    hoshoVol,
    voice1,
    voice2,
    tuningId,
    rootPitch,
    tuning2Id,
    rootPitch2,
    buzzOn,
    traditionalCents,
    masterVol,
    startGroove,
    referenceHz,
  ]);

  useEffect(() => {
    if (!hoshoSoloOn || groovePlaying) {
      if (hoshoTimerRef.current !== null) {
        window.clearInterval(hoshoTimerRef.current);
        hoshoTimerRef.current = null;
      }
      return;
    }
    if (!hoshoUrlsRef.current.accent) {
      hoshoUrlsRef.current = {
        accent: buildHoshoWavUrl(true),
        soft: buildHoshoWavUrl(false),
      };
    }
    let step = 0;
    const intervalMs = Math.max(85, Math.round((60 / (bpm * 3)) * 1000));
    const fire = () => {
      const isAccent = step % 3 === 0;
      const url = isAccent ? hoshoUrlsRef.current.accent : hoshoUrlsRef.current.soft;
      if (url && masterVol > 0) {
        try {
          const a = new Audio(url);
          a.volume = Math.min(1, (masterVol / 100) * 0.5);
          a.play().catch(() => {});
        } catch {
          // ignore
        }
      }
      setCurrentPulse(step % 6);
      step = (step + 1) % 6;
    };
    fire();
    hoshoTimerRef.current = window.setInterval(fire, intervalMs);
    return () => {
      if (hoshoTimerRef.current !== null) {
        window.clearInterval(hoshoTimerRef.current);
        hoshoTimerRef.current = null;
      }
      setCurrentPulse(-1);
    };
  }, [hoshoSoloOn, groovePlaying, bpm, masterVol]);

  useEffect(() => {
    const onKeyDown = (e: globalThis.KeyboardEvent) => {
      if (e.repeat || e.metaKey || e.ctrlKey || e.altKey) return;
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === "INPUT" || tag === "SELECT" || tag === "TEXTAREA") return;
      const lower = e.key.toLowerCase();
      const match = visibleKeys.find((k) => k.hotkey === lower);
      if (match) {
        e.preventDefault();
        playKey(match);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [visibleKeys, playKey]);

  useEffect(() => {
    return () => {
      stopGroove();
      if (loopMetaRef.current?.url) URL.revokeObjectURL(loopMetaRef.current.url);
      for (const entry of keyCacheRef.current.values()) URL.revokeObjectURL(entry.url);
      if (hoshoUrlsRef.current.accent) URL.revokeObjectURL(hoshoUrlsRef.current.accent);
      if (hoshoUrlsRef.current.soft) URL.revokeObjectURL(hoshoUrlsRef.current.soft);
    };
  }, [stopGroove]);

  useDebouncedInstrumentPersist("matepe", {
    appMode,
    masterVol,
    layoutMode,
    tuningId,
    rootPitch,
    voice1,
    traditionalCents,
    buzzOn,
    showNoteNames,
    songId,
    phraseFilter,
    bpm,
    m1On,
    m1Vol,
    m2On,
    m2Vol,
    hoshoOn,
    hoshoVol,
    voice2,
    tuning2Id,
    rootPitch2,
  } satisfies MatepePersisted);

  const handleFactoryReset = useCallback(() => {
    stopGroove();
    clearInstrumentState("matepe");
    setHoshoSoloOn(false);
    setAppMode("player");
    setSidewaysMode(false);
    setMasterVol(300);
    setLayoutMode("matepe26");
    setTuningId("matepe_tracey");
    setRootPitch("D");
    setVoice1("matepe_deze");
    setTraditionalCents(true);
    setBuzzOn(true);
    setShowNoteNames(true);
    setSongId("siti");
    setPhraseFilter(0);
    setBpm(118);
    setM1On(true);
    setM1Vol(100);
    setM2On(true);
    setM2Vol(85);
    setHoshoOn(true);
    setHoshoVol(70);
    setVoice2("matepe_deze");
    setTuning2Id("matepe_tracey");
    setRootPitch2("D");
    setLastPlayed("Factory Reset complete · Tap any tine to play");
  }, [stopGroove]);

  const handleKeyTouchStart = useCallback(
    (e: SyntheticEvent<SVGGElement>, keySpec: KeySpec) => {
      e.preventDefault();
      e.stopPropagation();
      lastTouchTimeRef.current = Date.now();
      playKey(keySpec);
    },
    [playKey]
  );

  const handleKeyPointerDown = useCallback(
    (e: PointerEvent<SVGGElement>, keySpec: KeySpec) => {
      if (Date.now() - lastTouchTimeRef.current < 350) return;
      e.preventDefault();
      e.stopPropagation();
      playKey(keySpec);
    },
    [playKey]
  );

  const manualColors: Record<ManualId, { fill: string; stroke: string; badge: string }> = {
    B:  { fill: "#B45309", stroke: "#F59E0B", badge: "B · Left Bass" },
    L:  { fill: "#D97706", stroke: "#FBBF24", badge: "L · Left Thumb" },
    LI: { fill: "#0F766E", stroke: "#2DD4BF", badge: "LI · Left Index ↑" },
    RT: { fill: "#92400E", stroke: "#FDBA74", badge: "RT · Right Thumb" },
    RI: { fill: "#0369A1", stroke: "#38BDF8", badge: "RI · Right Index ↑" },
  };

  const renderBoardSvg = (compact: boolean) => (
    <div
      style={{
        width: "100%",
        userSelect: "none",
        WebkitUserSelect: "none",
        touchAction: "none",
      }}
    >
      <svg
        viewBox="0 0 960 430"
        style={{
          width: "100%",
          height: "auto",
          maxHeight: compact ? "82vh" : "560px",
          display: "block",
          touchAction: "none",
          userSelect: "none",
        }}
      >
        <defs>
          <linearGradient id="mupepeWood" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#5C3419" />
            <stop offset="50%" stopColor="#422410" />
            <stop offset="100%" stopColor="#2B1609" />
          </linearGradient>
          <linearGradient id="steelTine" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#E2E8F0" />
            <stop offset="45%" stopColor="#CBD5E1" />
            <stop offset="100%" stopColor="#94A3B8" />
          </linearGradient>
          <linearGradient id="steelPressed" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#FEF08A" />
            <stop offset="100%" stopColor="#F59E0B" />
          </linearGradient>
          <linearGradient id="steelM1" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#FDE68A" />
            <stop offset="100%" stopColor="#D97706" />
          </linearGradient>
          <linearGradient id="steelM2" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#A5F3FC" />
            <stop offset="100%" stopColor="#0891B2" />
          </linearGradient>
        </defs>

        <g style={{ pointerEvents: "none" }}>
          <rect
            x="24"
            y="14"
            width="912"
            height="402"
            rx="34"
            fill="url(#mupepeWood)"
            stroke="#7C4A26"
            strokeWidth="4"
          />
          <rect
            x="42"
            y="30"
            width="876"
            height="370"
            rx="24"
            fill="none"
            stroke="rgba(255,215,160,0.14)"
            strokeWidth="2"
          />
          <rect x="64" y="28" width="832" height="10" rx="5" fill="#2A1408" opacity="0.85" />
          <rect x="52" y="152" width="856" height="14" rx="7" fill="#78716C" opacity="0.55" />
          <rect x="52" y="155" width="856" height="4" rx="2" fill="#E7E5E4" opacity="0.45" />
          <circle cx="478" cy="368" r="24" fill="#1A0C04" stroke="#78350F" strokeWidth="3" />
          <line x1="454" y1="368" x2="502" y2="368" stroke="#A8A29E" strokeWidth="3" />
          {buzzOn && (
            <g>
              <circle cx="468" cy="368" r="5" fill="none" stroke="#FCD34D" strokeWidth="2" />
              <circle cx="478" cy="368" r="5" fill="none" stroke="#FCD34D" strokeWidth="2" />
              <circle cx="488" cy="368" r="5" fill="none" stroke="#FCD34D" strokeWidth="2" />
            </g>
          )}
          <text x="64" y="128" fill="rgba(45,212,191,0.75)" fontSize="11" fontWeight="700">
            LI · LEFT INDEX (UP)
          </text>
          <text x="64" y="176" fill="rgba(251,191,36,0.78)" fontSize="11" fontWeight="700">
            L · LEFT UPPER THUMB
          </text>
          <text x="64" y="408" fill="rgba(245,158,11,0.85)" fontSize="11" fontWeight="700">
            B · LEFT BASS THUMB
          </text>
          <text x="896" y="172" textAnchor="end" fill="rgba(56,189,248,0.82)" fontSize="11" fontWeight="700">
            RI · RIGHT INDEX (UP)
          </text>
          <text x="896" y="408" textAnchor="end" fill="rgba(253,186,116,0.85)" fontSize="11" fontWeight="700">
            RT · RIGHT THUMB
          </text>
        </g>

        {visibleKeys.map((k) => {
          const isPressed = Boolean(pressedKeys[k.id]);
          const isM1 = Boolean(m1LitKeys[k.id]);
          const isM2 = Boolean(m2LitKeys[k.id]);
          const pitch = keyPitchMap[k.id];
          const mc = manualColors[k.manual];

          const fillUrl = isPressed
            ? "url(#steelPressed)"
            : isM1 && isM2
              ? "url(#steelPressed)"
              : isM1
                ? "url(#steelM1)"
                : isM2
                  ? "url(#steelM2)"
                  : "url(#steelTine)";

          const xLeft = k.x - k.width / 2;
          const tipY = k.yTop + k.length;
          const textColor = isPressed || isM1 || isM2 ? "#1C1917" : "#0F172A";

          return (
            <g
              key={k.id}
              onTouchStart={(e: SyntheticEvent<SVGGElement>) => handleKeyTouchStart(e, k)}
              onPointerDown={(e: PointerEvent<SVGGElement>) => handleKeyPointerDown(e, k)}
              style={{ cursor: "pointer", touchAction: "none", userSelect: "none" }}
            >
              <rect
                x={xLeft - 5}
                y={k.yTop - 6}
                width={k.width + 10}
                height={k.length + 12}
                rx="10"
                fill="transparent"
              />
              <rect
                x={xLeft + 2}
                y={k.yTop + 3}
                width={k.width}
                height={k.length}
                rx={k.width * 0.42}
                fill="rgba(0,0,0,0.42)"
              />
              <rect
                x={xLeft}
                y={isPressed ? k.yTop + 2 : k.yTop}
                width={k.width}
                height={k.length}
                rx={k.width * 0.42}
                fill={fillUrl}
                stroke={isPressed ? "#FEF08A" : mc.stroke}
                strokeWidth={isPressed || isM1 || isM2 ? 2.5 : 1.4}
              />
              <circle
                cx={k.x}
                cy={k.yTop + 12}
                r="4"
                fill={mc.fill}
                style={{ pointerEvents: "none" }}
              />
              <text
                x={k.x}
                y={tipY - (showNoteNames ? 22 : 12)}
                textAnchor="middle"
                fill={textColor}
                fontSize={k.width <= 28 ? "10" : "11"}
                fontWeight="800"
                style={{ pointerEvents: "none" }}
              >
                {k.label}
              </text>
              {showNoteNames && pitch && (
                <text
                  x={k.x}
                  y={tipY - 8}
                  textAnchor="middle"
                  fill={isPressed || isM1 || isM2 ? "#292524" : "#334155"}
                  fontSize="9.5"
                  fontWeight="700"
                  style={{ pointerEvents: "none" }}
                >
                  {pitch.noteName}
                </text>
              )}
            </g>
          );
        })}
      </svg>
    </div>
  );

  if (sidewaysMode) {
    return (
      <div
        style={{
          position: "fixed",
          inset: 0,
          zIndex: 9999,
          background: "#1A0F08",
          color: "#F8FAFC",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "10px 14px",
          touchAction: "none",
          userSelect: "none",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 10,
            flexWrap: "wrap",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
            <strong style={{ fontSize: 15 }}>
              Matepe Mbira ({layoutMode === "hera29" ? "29-Key Hera" : "26-Key Matepe"})
            </strong>
            <span style={{ fontSize: 12, color: "#CBD5E1" }}>
              {tuning1.label.split("(")[0].trim()} · Root {rootPitch} · {lastPlayed}
            </span>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <button
              type="button"
              onClick={() => setMasterVol((v) => Math.max(0, v - 25))}
              style={{
                padding: "6px 11px",
                borderRadius: 8,
                border: "1px solid #475569",
                background: "#29180D",
                color: "#F8FAFC",
                fontWeight: 800,
                cursor: "pointer",
              }}
            >
              −
            </button>
            <span style={{ fontSize: 13, fontWeight: 700, minWidth: 46, textAlign: "center" }}>
              {masterVol}%
            </span>
            <button
              type="button"
              onClick={() => setMasterVol((v) => Math.min(400, v + 25))}
              style={{
                padding: "6px 11px",
                borderRadius: 8,
                border: "1px solid #475569",
                background: "#29180D",
                color: "#F8FAFC",
                fontWeight: 800,
                cursor: "pointer",
              }}
            >
              +
            </button>
            <button
              type="button"
              onClick={() => (groovePlaying ? stopGroove() : startGroove())}
              style={{
                padding: "6px 12px",
                borderRadius: 8,
                border: "none",
                background: groovePlaying ? "#EF4444" : "#0891B2",
                color: "#FFFFFF",
                fontWeight: 800,
                fontSize: 13,
                cursor: "pointer",
              }}
            >
              {groovePlaying ? "Stop Groove" : "Play " + song.label.split("(")[0].trim()}
            </button>
            <button
              type="button"
              onClick={() => setSidewaysMode(false)}
              style={{
                padding: "6px 14px",
                borderRadius: 8,
                border: "1px solid #94A3B8",
                background: "#334155",
                color: "#FFFFFF",
                fontWeight: 800,
                fontSize: 13,
                cursor: "pointer",
              }}
            >
              Exit Full Screen
            </button>
          </div>
        </div>
        <div style={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center" }}>
          {renderBoardSvg(true)}
        </div>
        <audio ref={loopAudioElRef} playsInline style={{ display: "none" }} />
      </div>
    );
  }

  return (
    <Page
      title="Playable Matepe Mbira"
      summary="Authentic Shona / Sena / Korekore Matepe (Madhebhe / Hera) with 5-manual layout, Chopi Timbila & steel-deze voices, and gapless 12/8 interlocking groove mixer."
      width="wide"
    >
      <audio ref={loopAudioElRef} playsInline style={{ display: "none" }} />

      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          flexWrap: "wrap",
          gap: 10,
          marginBottom: 12,
        }}
      >
        <div style={{ display: "inline-flex", gap: 6, flexWrap: "wrap" }}>
          <button
            type="button"
            onClick={() => setAppMode("player")}
            style={{
              padding: "8px 16px",
              borderRadius: 9,
              border: appMode === "player" ? "2px solid #D97706" : "1px solid " + theme.border.strong,
              background: appMode === "player" ? "#B45309" : theme.bg.subtle,
              color: appMode === "player" ? "#FFFFFF" : theme.text.primary,
              fontSize: 14,
              fontWeight: 800,
              cursor: "pointer",
            }}
          >
            Solo Player Mode
          </button>
          <button
            type="button"
            onClick={() => setAppMode("teacher")}
            style={{
              padding: "8px 16px",
              borderRadius: 9,
              border: appMode === "teacher" ? "2px solid #06B6D4" : "1px solid " + theme.border.strong,
              background: appMode === "teacher" ? "#0891B2" : theme.bg.subtle,
              color: appMode === "teacher" ? "#FFFFFF" : theme.text.primary,
              fontSize: 14,
              fontWeight: 800,
              cursor: "pointer",
            }}
          >
            Teacher &amp; Mixing Station
          </button>
        </div>

        <div style={{ display: "inline-flex", gap: 6, flexWrap: "wrap" }}>
          <button
            type="button"
            onClick={handleFactoryReset}
            style={{
              padding: "8px 14px",
              borderRadius: 9,
              border: "1px solid #EF4444",
              background: "rgba(239, 68, 68, 0.14)",
              color: "#EF4444",
              fontSize: 13,
              fontWeight: 800,
              cursor: "pointer",
            }}
          >
            Factory Reset
          </button>
          <button
            type="button"
            onClick={() => setSidewaysMode(true)}
            style={{
              padding: "8px 14px",
              borderRadius: 9,
              border: "1px solid " + theme.border.strong,
              background: theme.bg.subtle,
              color: theme.text.primary,
              fontSize: 13,
              fontWeight: 700,
              cursor: "pointer",
            }}
          >
            Play Sideways (Full Screen)
          </button>
        </div>
      </div>

      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 10,
          padding: "10px 14px",
          borderRadius: 10,
          background: theme.bg.elevated,
          border: "1px solid " + theme.border.subtle,
          marginBottom: 14,
        }}
      >
        <span style={{ fontSize: 13, fontWeight: 700, color: theme.text.primary, minWidth: 60 }}>
          Volume
        </span>
        <button
          type="button"
          onClick={() => setMasterVol((v) => Math.max(0, v - 25))}
          style={{
            width: 34,
            height: 32,
            borderRadius: 8,
            border: "1px solid " + theme.border.strong,
            background: theme.bg.subtle,
            color: theme.text.primary,
            fontSize: 18,
            fontWeight: 800,
            cursor: "pointer",
            lineHeight: 1,
          }}
        >
          −
        </button>
        <PercentSlider
          aria-label="Volume"
          min={0}
          max={400}
          step={5}
          value={masterVol}
          onChange={setMasterVol}
          accentColor="#D97706"
          height={88}
        />
        <button
          type="button"
          onClick={() => setMasterVol((v) => Math.min(400, v + 25))}
          style={{
            width: 34,
            height: 32,
            borderRadius: 8,
            border: "1px solid " + theme.border.strong,
            background: theme.bg.subtle,
            color: theme.text.primary,
            fontSize: 18,
            fontWeight: 800,
            cursor: "pointer",
            lineHeight: 1,
          }}
        >
          +
        </button>
        <span
          style={{
            fontSize: 13,
            fontWeight: 800,
            color: theme.text.primary,
            minWidth: 48,
            textAlign: "right",
          }}
        >
          {masterVol}%
        </span>
      </div>

      <Section
        heading={
          appMode === "player"
            ? "Solo Matepe (" + (layoutMode === "hera29" ? "29-Key Hera" : "26-Key Matepe") + ")"
            : "Matepe Teacher & Mixing Station"
        }
        caption={tuning1.label + " · Root " + rootPitch + " · " + lastPlayed}
      >
        {appMode === "player" && (
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(175px, 1fr))",
              gap: 10,
              alignItems: "end",
              marginBottom: 14,
              padding: "12px",
              borderRadius: 10,
              background: theme.bg.elevated,
              border: "1px solid " + theme.border.subtle,
            }}
          >
            <Select
              label="Instrument Sound"
              value={voice1}
              options={VOICE_OPTIONS}
              onChange={(val: string) => setVoice1(val as VoiceId)}
            />
            <Select
              label="Tuning"
              value={tuningId}
              options={TUNINGS.map((t) => ({ value: t.id, label: t.label }))}
              onChange={(val: string) => {
                setTuningId(val);
                const found = TUNINGS.find((t) => t.id === val);
                if (found) setRootPitch(found.defaultRoot);
              }}
            />
            <Select
              label="Root Pitch (1)"
              value={rootPitch}
              options={ROOT_OPTIONS}
              onChange={(val: string) => setRootPitch(val)}
            />
            <Select
              label="Key Layout"
              value={layoutMode}
              options={[
                { value: "matepe26", label: "26-Key Matepe (Kadori)" },
                { value: "hera29", label: "29-Key Hera (Kamwaza)" },
              ]}
              onChange={(val: string) => setLayoutMode(val as LayoutMode)}
            />
            <div style={{ display: "flex", gap: 14, flexWrap: "wrap", paddingBottom: 4 }}>
              <Toggle label="Masarima Buzz" value={buzzOn} onChange={setBuzzOn} />
              <Toggle label="Note Names" value={showNoteNames} onChange={setShowNoteNames} />
              <Toggle label="6/8 Hosho" value={hoshoSoloOn} onChange={setHoshoSoloOn} />
            </div>
          </div>
        )}

        {appMode === "teacher" && (
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              gap: 12,
              marginBottom: 14,
              padding: "14px",
              borderRadius: 12,
              background: theme.bg.elevated,
              border: "1px solid " + theme.border.subtle,
            }}
          >
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(175px, 1fr))",
                gap: 10,
                alignItems: "end",
              }}
            >
              <div>
                <button
                  type="button"
                  onClick={() => (groovePlaying ? stopGroove() : startGroove())}
                  style={{
                    width: "100%",
                    padding: "11px 16px",
                    borderRadius: 10,
                    border: "none",
                    background: groovePlaying ? "#EF4444" : "#0891B2",
                    color: "#FFFFFF",
                    fontSize: 15,
                    fontWeight: 800,
                    cursor: "pointer",
                  }}
                >
                  {groovePlaying ? "Stop Groove" : "Play Gapless Loop"}
                </button>
              </div>
              <Select
                label="Traditional Matepe Song"
                value={songId}
                options={SONG_OPTIONS}
                onChange={(val: string) => {
                  const id = val as SongId;
                  setSongId(id);
                  setBpm(MATEPE_SONGS[id].defaultBpm);
                }}
              />
              <Select
                label="Cycle / Phrase"
                value={String(phraseFilter)}
                options={[
                  { value: "0", label: "Full 48-Pulse Cycle (4 × 12/8)" },
                  { value: "1", label: "Phrase 1 (Pulses 1–12)" },
                  { value: "2", label: "Phrase 2 (Pulses 13–24)" },
                  { value: "3", label: "Phrase 3 (Pulses 25–36)" },
                  { value: "4", label: "Phrase 4 (Pulses 37–48)" },
                ]}
                onChange={(val: string) => setPhraseFilter(Number(val))}
              />
              <div>
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    fontSize: 12,
                    fontWeight: 700,
                    color: theme.text.secondary,
                    marginBottom: 4,
                  }}
                >
                  <span>Tempo (BPM)</span>
                  <span style={{ color: theme.text.primary }}>{bpm} BPM</span>
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                  <button
                    type="button"
                    onClick={() => setBpm((b) => Math.max(60, b - 4))}
                    style={{
                      width: 30,
                      height: 28,
                      borderRadius: 6,
                      border: "1px solid " + theme.border.strong,
                      background: theme.bg.subtle,
                      color: theme.text.primary,
                      fontWeight: 800,
                      cursor: "pointer",
                    }}
                  >
                    −
                  </button>
                  <input
                    type="range"
                    min={60}
                    max={180}
                    step={2}
                    value={bpm}
                    onChange={(e: ChangeEvent<HTMLInputElement>) => setBpm(Number(e.target.value))}
                    style={{ flex: 1, accentColor: "#0891B2", cursor: "pointer" }}
                  />
                  <button
                    type="button"
                    onClick={() => setBpm((b) => Math.min(180, b + 4))}
                    style={{
                      width: 30,
                      height: 28,
                      borderRadius: 6,
                      border: "1px solid " + theme.border.strong,
                      background: theme.bg.subtle,
                      color: theme.text.primary,
                      fontWeight: 800,
                      cursor: "pointer",
                    }}
                  >
                    +
                  </button>
                </div>
              </div>
            </div>

            <div style={{ fontSize: 12.5, color: theme.text.secondary }}>
              <strong>{song.origin}:</strong> {song.summary}
            </div>

            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(230px, 1fr))",
                gap: 10,
              }}
            >
              <div
                style={{
                  padding: "10px 12px",
                  borderRadius: 10,
                  background: theme.bg.subtle,
                  border: "1px solid " + (m1On ? "#D97706" : theme.border.subtle),
                  display: "flex",
                  flexDirection: "column",
                  gap: 8,
                }}
              >
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
                  <span style={{ fontSize: 13.5, fontWeight: 800, color: theme.text.primary }}>
                    M1 · Kushaura (Lead)
                  </span>
                  <SlideSwitch checked={m1On} onChange={setM1On} accentColor="#D97706" label="Toggle M1 Kushaura" />
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <PercentSlider
                    aria-label="M1 Kushaura volume"
                    min={0}
                    max={100}
                    value={m1Vol}
                    disabled={!m1On}
                    onChange={setM1Vol}
                    accentColor="#D97706"
                  />
                  <span style={{ fontSize: 12, fontWeight: 700, minWidth: 36, textAlign: "right" }}>
                    {m1On ? String(m1Vol) + "%" : "OFF"}
                  </span>
                </div>
                <Select
                  label="M1 Sound"
                  value={voice1}
                  options={VOICE_OPTIONS}
                  onChange={(val: string) => setVoice1(val as VoiceId)}
                />
              </div>

              <div
                style={{
                  padding: "10px 12px",
                  borderRadius: 10,
                  background: theme.bg.subtle,
                  border: "1px solid " + (m2On ? "#0891B2" : theme.border.subtle),
                  display: "flex",
                  flexDirection: "column",
                  gap: 8,
                }}
              >
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
                  <span style={{ fontSize: 13.5, fontWeight: 800, color: theme.text.primary }}>
                    M2 · Kutsinhira (Interlock)
                  </span>
                  <SlideSwitch checked={m2On} onChange={setM2On} accentColor="#0891B2" label="Toggle M2 Kutsinhira" />
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <PercentSlider
                    aria-label="M2 Kutsinhira volume"
                    min={0}
                    max={100}
                    value={m2Vol}
                    disabled={!m2On}
                    onChange={setM2Vol}
                    accentColor="#0891B2"
                  />
                  <span style={{ fontSize: 12, fontWeight: 700, minWidth: 36, textAlign: "right" }}>
                    {m2On ? String(m2Vol) + "%" : "OFF"}
                  </span>
                </div>
                <Select
                  label="M2 Sound"
                  value={voice2}
                  options={VOICE_OPTIONS}
                  onChange={(val: string) => setVoice2(val as VoiceId)}
                />
              </div>

              <div
                style={{
                  padding: "10px 12px",
                  borderRadius: 10,
                  background: theme.bg.subtle,
                  border: "1px solid " + (hoshoOn ? "#10B981" : theme.border.subtle),
                  display: "flex",
                  flexDirection: "column",
                  gap: 8,
                }}
              >
                <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
                  <span style={{ fontSize: 13.5, fontWeight: 800, color: theme.text.primary }}>
                    Hosho · 6/8 Shaker
                  </span>
                  <SlideSwitch checked={hoshoOn} onChange={setHoshoOn} accentColor="#10B981" label="Toggle Hosho Shaker" />
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <PercentSlider
                    aria-label="Hosho volume"
                    min={0}
                    max={100}
                    value={hoshoVol}
                    disabled={!hoshoOn}
                    onChange={setHoshoVol}
                    accentColor="#10B981"
                  />
                  <span style={{ fontSize: 12, fontWeight: 700, minWidth: 36, textAlign: "right" }}>
                    {hoshoOn ? String(hoshoVol) + "%" : "OFF"}
                  </span>
                </div>
                <div style={{ display: "flex", gap: 12, flexWrap: "wrap", paddingTop: 4 }}>
                  <Toggle label="Buzz" value={buzzOn} onChange={setBuzzOn} />
                  <Toggle label="Traditional Cents" value={traditionalCents} onChange={setTraditionalCents} />
                </div>
              </div>
            </div>

            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(170px, 1fr))",
                gap: 10,
              }}
            >
              <Select
                label="M1 Tuning"
                value={tuningId}
                options={TUNINGS.map((t) => ({ value: t.id, label: t.label }))}
                onChange={(val: string) => setTuningId(val)}
              />
              <Select
                label="M1 Root"
                value={rootPitch}
                options={ROOT_OPTIONS}
                onChange={(val: string) => setRootPitch(val)}
              />
              <Select
                label="M2 Tuning"
                value={tuning2Id}
                options={TUNINGS.map((t) => ({ value: t.id, label: t.label }))}
                onChange={(val: string) => setTuning2Id(val)}
              />
              <Select
                label="M2 Root"
                value={rootPitch2}
                options={ROOT_OPTIONS}
                onChange={(val: string) => setRootPitch2(val)}
              />
            </div>

            {currentPulse >= 0 && (
              <div style={{ display: "flex", alignItems: "center", gap: 4, flexWrap: "wrap" }}>
                <span style={{ fontSize: 11.5, fontWeight: 700, color: theme.text.secondary, marginRight: 6 }}>
                  12/8 Pulse:
                </span>
                {Array.from({ length: 12 }).map((_, i) => {
                  const active = currentPulse % 12 === i;
                  const accent = i % 3 === 0;
                  return (
                    <span
                      key={i}
                      style={{
                        width: accent ? 16 : 12,
                        height: accent ? 16 : 12,
                        borderRadius: "50%",
                        background: active
                          ? "#F59E0B"
                          : accent
                            ? theme.border.strong
                            : theme.border.subtle,
                        display: "inline-block",
                      }}
                    />
                  );
                })}
                <span style={{ fontSize: 11.5, color: theme.text.secondary, marginLeft: 8 }}>
                  Phrase {Math.floor(currentPulse / 12) + 1} · Step {(currentPulse % 12) + 1}/12
                </span>
              </div>
            )}
          </div>
        )}

        {renderBoardSvg(false)}

        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            gap: 12,
            marginTop: 10,
            fontSize: 12,
            color: theme.text.secondary,
          }}
        >
          {(["B", "L", "LI", "RT", "RI"] as ManualId[]).map((m) => (
            <span key={m} style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
              <span
                style={{
                  width: 10,
                  height: 10,
                  borderRadius: "50%",
                  background: manualColors[m].stroke,
                  display: "inline-block",
                }}
              />
              {manualColors[m].badge}
            </span>
          ))}
        </div>
      </Section>

      <Section heading="Authentic Matepe / Hera Key Layout (Pitch+Octaves.4)">
        <Text>
          Modeled directly on the sympathetic-resonances.org Matepe / Madhebhe / Hera standard: five playing areas played with four fingers — left thumb on the deep bass B manual (4,, 6,, 7,, 2, 3) and upper-left L manual (5,, 1, 4, 5, 6), left index plucking upward on LI (6, 7, 1', 2', 3'), right thumb on RT (6, 7, 1'-5'), and right index plucking upward on RI (6', 7', 1''-5''). Switch freely between the 26-key Kadori Matepe and the extended 29-key James Kamwaza Hera.
        </Text>
      </Section>
    </Page>
  );
}
