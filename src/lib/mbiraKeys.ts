/**
 * Mbira dzavadzimu key maps and tuning math.
 *
 * KEYS_22 stays the Berliner / standard 22-key board (L1–L7, B1–B7, R1–R8).
 * R9 is the high octave of R2 (degree 0, octave 3).
 * R10 is the high octave of R3 (degree 1, octave 3).
 * Frequencies come from the same cents / equal-temperament formula as Playable Mbira.
 */

import { scaleConcertHz } from "./referencePitch.ts";

export type MbiraManual = "left-upper" | "left-lower" | "right";

export interface KeySpec {
  id: string;
  label: string;
  manual: MbiraManual;
  degree: number;
  octave: number;
  lengthPct: number;
  shortcut: string;
}

export const MBIRA_LAYOUTS = ["9", "22", "23", "24"] as const;
export type MbiraLayout = (typeof MBIRA_LAYOUTS)[number];

export const ROOT_MIDI: Record<string, number> = {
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

const NOTE_NAMES = ["C", "C#", "D", "Eb", "E", "F", "F#", "G", "G#", "A", "Bb", "B"];

export interface MbiraTuningMath {
  id: string;
  octaveOffset: number;
  cents: readonly number[];
  etSemitones: readonly number[];
}

export const KEYS_9: KeySpec[] = [
  { id: "B1", label: "B1", manual: "left-upper", degree: 0, octave: 1, lengthPct: 86, shortcut: "Q" },
  { id: "B2", label: "B2", manual: "left-upper", degree: 2, octave: 1, lengthPct: 78, shortcut: "W" },
  { id: "L1", label: "L1", manual: "left-lower", degree: 0, octave: 0, lengthPct: 100, shortcut: "A" },
  { id: "L2", label: "L2", manual: "left-lower", degree: 3, octave: 0, lengthPct: 92, shortcut: "S" },
  { id: "L3", label: "L3", manual: "left-lower", degree: 4, octave: 0, lengthPct: 86, shortcut: "D" },
  { id: "R1", label: "R1", manual: "right", degree: 4, octave: 1, lengthPct: 82, shortcut: "J" },
  { id: "R2", label: "R2", manual: "right", degree: 5, octave: 1, lengthPct: 75, shortcut: "K" },
  { id: "R3", label: "R3", manual: "right", degree: 6, octave: 1, lengthPct: 68, shortcut: "L" },
  { id: "R4", label: "R4", manual: "right", degree: 0, octave: 2, lengthPct: 60, shortcut: ";" },
];

/** Authentic 22-key Shona Mbira Dzavadzimu layout (Berliner / standard Nyamaropa key map). */
export const KEYS_22: KeySpec[] = [
  { id: "L7", label: "L7", manual: "left-upper", degree: 1, octave: 2, lengthPct: 66, shortcut: "1" },
  { id: "L6", label: "L6", manual: "left-upper", degree: 0, octave: 2, lengthPct: 71, shortcut: "2" },
  { id: "L5", label: "L5", manual: "left-upper", degree: 6, octave: 1, lengthPct: 76, shortcut: "3" },
  { id: "L4", label: "L4", manual: "left-upper", degree: 5, octave: 1, lengthPct: 81, shortcut: "4" },
  { id: "L3", label: "L3", manual: "left-upper", degree: 3, octave: 1, lengthPct: 86, shortcut: "5" },
  { id: "L2", label: "L2", manual: "left-upper", degree: 4, octave: 1, lengthPct: 90, shortcut: "6" },
  { id: "L1", label: "L1", manual: "left-upper", degree: 0, octave: 1, lengthPct: 94, shortcut: "7" },
  { id: "B7", label: "B7", manual: "left-lower", degree: 1, octave: 1, lengthPct: 80, shortcut: "Q" },
  { id: "B6", label: "B6", manual: "left-lower", degree: 6, octave: 0, lengthPct: 85, shortcut: "W" },
  { id: "B5", label: "B5", manual: "left-lower", degree: 5, octave: 0, lengthPct: 90, shortcut: "E" },
  { id: "B4", label: "B4", manual: "left-lower", degree: 4, octave: 0, lengthPct: 94, shortcut: "R" },
  { id: "B3", label: "B3", manual: "left-lower", degree: 3, octave: 0, lengthPct: 97, shortcut: "T" },
  { id: "B2", label: "B2", manual: "left-lower", degree: 2, octave: 0, lengthPct: 99, shortcut: "A" },
  { id: "B1", label: "B1", manual: "left-lower", degree: 0, octave: 0, lengthPct: 100, shortcut: "S" },
  { id: "R1", label: "R1", manual: "right", degree: 2, octave: 1, lengthPct: 92, shortcut: "Y" },
  { id: "R2", label: "R2", manual: "right", degree: 0, octave: 2, lengthPct: 87, shortcut: "U" },
  { id: "R3", label: "R3", manual: "right", degree: 1, octave: 2, lengthPct: 82, shortcut: "I" },
  { id: "R4", label: "R4", manual: "right", degree: 2, octave: 2, lengthPct: 77, shortcut: "O" },
  { id: "R5", label: "R5", manual: "right", degree: 3, octave: 2, lengthPct: 72, shortcut: "P" },
  { id: "R6", label: "R6", manual: "right", degree: 4, octave: 2, lengthPct: 66, shortcut: "H" },
  { id: "R7", label: "R7", manual: "right", degree: 5, octave: 2, lengthPct: 61, shortcut: "J" },
  { id: "R8", label: "R8", manual: "right", degree: 6, octave: 2, lengthPct: 56, shortcut: "K" },
];

/** High octave root: exact octave above R2. Traditional 23-key boards end here. */
export const KEY_R9: KeySpec = {
  id: "R9",
  label: "R9",
  manual: "right",
  degree: 0,
  octave: 3,
  lengthPct: 51,
  shortcut: "L",
};

/** High octave 2nd: exact octave above R3. Optional 24th nhetete key. */
export const KEY_R10: KeySpec = {
  id: "R10",
  label: "R10",
  manual: "right",
  degree: 1,
  octave: 3,
  lengthPct: 46,
  shortcut: "M",
};

export const KEYS_23: KeySpec[] = [...KEYS_22, KEY_R9];
export const KEYS_24: KeySpec[] = [...KEYS_22, KEY_R9, KEY_R10];

export const EXTRA_BASS_KEY: KeySpec = {
  id: "B2x",
  label: "B2x",
  manual: "left-lower",
  degree: 1,
  octave: 0,
  lengthPct: 100,
  shortcut: "Z",
};

export const KEYS_WITH_EXTRA: KeySpec[] = [...KEYS_24, EXTRA_BASS_KEY];

export function isMbiraLayout(value: unknown): value is MbiraLayout {
  return typeof value === "string" && (MBIRA_LAYOUTS as readonly string[]).includes(value);
}

export function isTraditionalLayout(layout: string): boolean {
  return layout === "22" || layout === "23" || layout === "24";
}

/** Keep 23/24 when a lesson or song wants the traditional board; only lift 9-key to 22. */
export function traditionalLayoutOr22(layout: MbiraLayout): MbiraLayout {
  return layout === "9" ? "22" : layout;
}

export function keysForLayout(layout: MbiraLayout): KeySpec[] {
  if (layout === "9") return KEYS_9;
  if (layout === "23") return KEYS_23;
  if (layout === "24") return KEYS_24;
  return KEYS_22;
}

export function findKeySpec(id: string): KeySpec | undefined {
  return KEYS_WITH_EXTRA.find((k) => k.id === id);
}

export function computeMbiraFrequency(
  tuning: MbiraTuningMath,
  rootName: string,
  degree: number,
  octave: number,
  useTraditionalCents: boolean,
  referenceHz?: number
): { freq: number; concertFreq: number; noteName: string } {
  const rootMidi = (ROOT_MIDI[rootName] ?? 55) + tuning.octaveOffset * 12;
  const rootFreq = 440 * Math.pow(2, (rootMidi - 69) / 12);
  const measured = tuning.id === "gandanga_mahealani";
  const centsVal =
    (useTraditionalCents || measured ? tuning.cents[degree] : tuning.etSemitones[degree] * 100) +
    (measured ? 3.1 : 0);
  const totalCents = centsVal + octave * 1200;
  const concertFreq = rootFreq * Math.pow(2, totalCents / 1200);
  const freq = scaleConcertHz(concertFreq, referenceHz);
  const nearestMidi = Math.round(69 + 12 * Math.log2(concertFreq / 440));
  const pc = ((nearestMidi % 12) + 12) % 12;
  const oct = Math.floor(nearestMidi / 12) - 1;
  return { freq, concertFreq, noteName: `${NOTE_NAMES[pc]}${oct}` };
}

export function keyFrequency(
  tuning: MbiraTuningMath,
  rootName: string,
  keyId: string,
  useTraditionalCents: boolean,
  referenceHz?: number
): { freq: number; concertFreq: number; noteName: string } | null {
  const spec = findKeySpec(keyId) ?? KEYS_9.find((k) => k.id === keyId);
  if (!spec) return null;
  return computeMbiraFrequency(tuning, rootName, spec.degree, spec.octave, useTraditionalCents, referenceHz);
}
