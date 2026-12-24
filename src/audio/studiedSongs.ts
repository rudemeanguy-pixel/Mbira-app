/**
 * Studied-song entries. These are original parts written in a style, not
 * transcriptions. They play from the main song list. "Own groove" means the
 * piece stays musically isolated when it does not jam with another song,
 * guitar part, or pairing — not a separate UI card.
 *
 * Add a later studied song by appending another StudiedSong. Do not invent
 * notes for a song that has not been studied yet.
 */

import {
  MAHORORO_CORE_LOW,
  MAHORORO_CORE_UPPER,
  MAHORORO_END_HIGH_LOW,
  MAHORORO_END_HIGH_UPPER,
  MAHORORO_MID_HIGH_LOW,
  MAHORORO_MID_HIGH_UPPER,
  MAHORORO_SEQUENCE_CLASSES,
} from "./mahororoMagaya2010Patterns.ts";

export const STUDIED_SONG_STORAGE_KEY = "mbira-app.studiedSongs.v1";

export const MBIRA_KEY_IDS = [
  "L7",
  "L6",
  "L5",
  "L4",
  "L3",
  "L2",
  "L1",
  "B7",
  "B6",
  "B5",
  "B4",
  "B3",
  "B2",
  "B1",
  "R1",
  "R2",
  "R3",
  "R4",
  "R5",
  "R6",
  "R7",
  "R8",
] as const;

export type StudiedSongCredit = {
  text: string;
  url: string;
  linkLabel: string;
};

export type StudiedSongTuningId = "nyamaropa" | "gandanga" | "mahororo" | "dambatsoko";

export type StudiedSongVariation = {
  id: string;
  label: string;
  note: string;
  kushaura: string[][];
  kutsinhira: string[][];
};

export type StudiedSong = {
  id: string;
  /** Main-library song id. */
  libraryId: string;
  title: string;
  pickLabel: string;
  honesty: string;
  credit: StudiedSongCredit;
  tuningId: StudiedSongTuningId;
  root: string;
  traditionalCents: boolean;
  bpm: number;
  kushaura: string[][];
  kutsinhira: string[][];
  hoshoPattern: "classic";
  hoshoBuzz: boolean;
  levels: { kushaura: number; kutsinhira: number; hosho: number };
  kutsinhiraOffset: number;
  kutsinhiraOctave?: number;
  placement: "box";
  partsNote?: string;
  variations?: StudiedSongVariation[];
  defaultVariationId?: string;
  sequenceClasses?: string;
  infoNote?: string;
};

const emptyPulse = (): string[] => [];

/** Clearly heard notes only. Parenthetical guesses from the study are left out. */
const MAWUNGIRA_MIDDLE: string[][] = [
  emptyPulse(),
  emptyPulse(),
  emptyPulse(),
  ["L4"],
  ["L4"],
  emptyPulse(),
  emptyPulse(),
  emptyPulse(),
  ["R5"],
  emptyPulse(),
  ["L4"],
  ["R4"],
  ["R3"],
  emptyPulse(),
  ["R5"],
  emptyPulse(),
  emptyPulse(),
  emptyPulse(),
  ["L4"],
  emptyPulse(),
  emptyPulse(),
  emptyPulse(),
  ["L4"],
  ["R4"],
  ["R2"],
  emptyPulse(),
  emptyPulse(),
  ["L2"],
  emptyPulse(),
  emptyPulse(),
  emptyPulse(),
  emptyPulse(),
  ["R5"],
  emptyPulse(),
  ["L2"],
  ["R4"],
  ["R3"],
  emptyPulse(),
  ["R5"],
  emptyPulse(),
  emptyPulse(),
  emptyPulse(),
  emptyPulse(),
  emptyPulse(),
  emptyPulse(),
  emptyPulse(),
  ["L4"],
  ["R4"],
];

const MAWUNGIRA_HIGH: string[][] = [
  emptyPulse(),
  ["R2"],
  emptyPulse(),
  emptyPulse(),
  emptyPulse(),
  emptyPulse(),
  ["R5"],
  ["R2"],
  emptyPulse(),
  emptyPulse(),
  emptyPulse(),
  emptyPulse(),
  emptyPulse(),
  ["R3"],
  emptyPulse(),
  emptyPulse(),
  ["R3"],
  emptyPulse(),
  emptyPulse(),
  ["R2"],
  emptyPulse(),
  emptyPulse(),
  emptyPulse(),
  emptyPulse(),
  emptyPulse(),
  ["R2"],
  emptyPulse(),
  emptyPulse(),
  emptyPulse(),
  ["R2"],
  ["R5"],
  ["R2"],
  emptyPulse(),
  emptyPulse(),
  emptyPulse(),
  emptyPulse(),
  emptyPulse(),
  ["R3"],
  emptyPulse(),
  emptyPulse(),
  ["R3"],
  emptyPulse(),
  emptyPulse(),
  ["R2"],
  emptyPulse(),
  emptyPulse(),
  emptyPulse(),
  emptyPulse(),
];

export const MAWUNGIRA_ENHARIRA: StudiedSong = {
  id: "mawungira-enharira-2007",
  libraryId: "mawungira_enharira",
  title: "Title unknown — Mawungira Enharira (2007, Mbira dzeNharira)",
  pickLabel: "Title unknown — Mawungira Enharira (2007, Mbira dzeNharira)",
  honesty: "Best-effort reconstruction by ear. The song title is unknown. Mawungira Enharira is the performing group, playing Mbira dzeNharira. Guessed notes from the study are left out.",
  credit: {
    text: "Best-effort reconstruction by ear of the mbira playing at the end of the 2007 video. Credit: Mawungira Enharira, the performers; Yukiko Nakamura, who uploaded the video.",
    url: "https://www.youtube.com/watch?v=S6wID8jBbGA",
    linkLabel: "Video: Mawungira Enharira",
  },
  tuningId: "gandanga",
  root: "G",
  traditionalCents: true,
  bpm: 189,
  kushaura: MAWUNGIRA_MIDDLE,
  kutsinhira: MAWUNGIRA_HIGH,
  hoshoPattern: "classic",
  hoshoBuzz: true,
  levels: { kushaura: 1, kutsinhira: 0.85, hosho: 0.72 },
  kutsinhiraOffset: 0,
  kutsinhiraOctave: 1,
  placement: "box",
};

export const MAHORORO_VARIATION_CORE = "core";
export const MAHORORO_VARIATION_MID = "mid_high";
export const MAHORORO_VARIATION_END = "end_high";
export const MAHORORO_VARIATION_SEQUENCE = "sequence";

export const MAHORORO_MAGAYA_2010: StudiedSong = {
  id: "mahororo-magaya-2010",
  libraryId: "mahororo_magaya_2010",
  title: "Mahororo (Mhuri yekwa Magaya, 2010 study)",
  pickLabel: "Mahororo (Mhuri yekwa Magaya, 2010 study)",
  honesty:
    "Best-effort ensemble audio analysis of four mbiras playing together, split by register. These are not isolated player transcriptions. kutsinhiraOffset 0 is unverified. Bb5 is above the 22-key range and is omitted. Only clearly recurring keys are included.",
  credit: {
    text: "Mhuri yekwa Magaya (recorded Mhondoro village, January 2010): Cosmas Magaya, Jenny Muchumi (aka Jane Chingodza), Mudavanhu Magaya, Kudakwashe Sikalela (mbira); Artwell Kusarurwa (hosho). Camera & editing: Melissa Cara Rigoli (dzivaproductions.com); sound mastering: Sophie Lardé; uploaded Dec 1, 2011 by Melissa Cara.",
    url: "https://www.youtube.com/watch?v=TS5ASXu44bQ",
    linkLabel: "Video: Mhuri yekwa Magaya, Mahororo",
  },
  tuningId: "mahororo",
  root: "Bb",
  traditionalCents: true,
  bpm: 175,
  kushaura: MAHORORO_CORE_UPPER,
  kutsinhira: MAHORORO_CORE_LOW,
  hoshoPattern: "classic",
  hoshoBuzz: true,
  levels: { kushaura: 1, kutsinhira: 0.9, hosho: 0.72 },
  kutsinhiraOffset: 0,
  placement: "box",
  partsNote:
    "Upper register is the kushaura voice and low register (B1–B7, L1) is the kutsinhira voice. This is a register split of the combined ensemble, not a transcription of separate players.",
  defaultVariationId: MAHORORO_VARIATION_CORE,
  sequenceClasses: MAHORORO_SEQUENCE_CLASSES,
  infoNote:
    "Median tempo 175 BPM; the live performance accelerates from about 156 to 188 BPM. V5 (cycle 22, start-of-cycle high register) is noted only and has no playable pattern. Cycle sequence plays measured classes from cycles 19–26: sparse, sparse, end high line, sparse (cycle 22 start-of-cycle mapped to sparse), mid high line, mid high line, mid high line, sparse.",
  variations: [
    {
      id: MAHORORO_VARIATION_CORE,
      label: "V1 / V2 Core / Sparse",
      note: "Sparse L cycles, 23 cycles including the 8:14.5–9:00.3 ending. 106 hits across 43 of 48 pulses.",
      kushaura: MAHORORO_CORE_UPPER,
      kutsinhira: MAHORORO_CORE_LOW,
    },
    {
      id: MAHORORO_VARIATION_MID,
      label: "V3 Mid-cycle High Line",
      note: "Mid-cycle H cycles, 31 cycles. Added high-register keys around pulses 12–35. 125 hits.",
      kushaura: MAHORORO_MID_HIGH_UPPER,
      kutsinhira: MAHORORO_MID_HIGH_LOW,
    },
    {
      id: MAHORORO_VARIATION_END,
      label: "V4 End-of-cycle High Line",
      note: "End-of-cycle E cycles, 7 cycles. Added high-register keys in pulses 37–48. 120 hits. Medium-low confidence.",
      kushaura: MAHORORO_END_HIGH_UPPER,
      kutsinhira: MAHORORO_END_HIGH_LOW,
    },
  ],
};

/** Studied songs that play from the main song list. */
export const STUDIED_SONGS: StudiedSong[] = [MAWUNGIRA_ENHARIRA, MAHORORO_MAGAYA_2010];

export function studiedSongById(id: string): StudiedSong | undefined {
  return STUDIED_SONGS.find((s) => s.id === id);
}

export function studiedSongByLibraryId(libraryId: string): StudiedSong | undefined {
  return STUDIED_SONGS.find((s) => s.libraryId === libraryId);
}

export function libraryBpmForSong(songId: string): number | null {
  return studiedSongByLibraryId(songId)?.bpm ?? null;
}

export function studiedVariationById(song: StudiedSong, variationId: string | undefined): StudiedSongVariation | undefined {
  if (!song.variations || song.variations.length === 0) return undefined;
  return song.variations.find((v) => v.id === variationId) ?? song.variations.find((v) => v.id === song.defaultVariationId) ?? song.variations[0];
}

function variationForClass(song: StudiedSong, klass: string): StudiedSongVariation | undefined {
  if (klass === "H") return studiedVariationById(song, MAHORORO_VARIATION_MID);
  if (klass === "E") return studiedVariationById(song, MAHORORO_VARIATION_END);
  return studiedVariationById(song, MAHORORO_VARIATION_CORE);
}

export function studiedSongPlaybackParts(
  song: StudiedSong,
  variationId?: string
): { kushaura: string[][]; kutsinhira: string[][]; variationId: string | null } {
  if (variationId === MAHORORO_VARIATION_SEQUENCE && song.sequenceClasses && song.variations) {
    const kushaura: string[][] = [];
    const kutsinhira: string[][] = [];
    for (const klass of song.sequenceClasses) {
      const variation = variationForClass(song, klass);
      if (!variation) continue;
      kushaura.push(...variation.kushaura);
      kutsinhira.push(...variation.kutsinhira);
    }
    if (kushaura.length > 0) {
      return { kushaura, kutsinhira, variationId: MAHORORO_VARIATION_SEQUENCE };
    }
  }
  const variation = studiedVariationById(song, variationId);
  if (variation) {
    return { kushaura: variation.kushaura, kutsinhira: variation.kutsinhira, variationId: variation.id };
  }
  return { kushaura: song.kushaura, kutsinhira: song.kutsinhira, variationId: song.defaultVariationId ?? null };
}

let mahororoLibraryVariationId = MAHORORO_VARIATION_CORE;

export function getMahororoLibraryVariationId(): string {
  return mahororoLibraryVariationId;
}

export function setMahororoLibraryVariationId(variationId: string): void {
  mahororoLibraryVariationId = variationId;
}

export function mahororoLibraryParts(): { kushaura: string[][]; kutsinhira: string[][] } {
  const parts = studiedSongPlaybackParts(MAHORORO_MAGAYA_2010, getMahororoLibraryVariationId());
  return { kushaura: parts.kushaura, kutsinhira: parts.kutsinhira };
}

export type StudiedSongStore = {
  selectedId: string;
  variationId?: string;
};

export function factoryStudiedSongStore(): StudiedSongStore {
  return { selectedId: MAWUNGIRA_ENHARIRA.id, variationId: MAHORORO_VARIATION_CORE };
}

function normalizeVariationId(song: StudiedSong | undefined, variationId: unknown): string | undefined {
  if (!song?.variations || song.variations.length === 0) return undefined;
  if (variationId === MAHORORO_VARIATION_SEQUENCE && song.sequenceClasses) return MAHORORO_VARIATION_SEQUENCE;
  if (typeof variationId === "string" && song.variations.some((v) => v.id === variationId)) return variationId;
  return song.defaultVariationId ?? song.variations[0].id;
}

export function loadStudiedSongStore(): StudiedSongStore {
  const fallback = factoryStudiedSongStore();
  if (typeof window === "undefined") return fallback;
  try {
    const raw = window.localStorage.getItem(STUDIED_SONG_STORAGE_KEY);
    if (raw == null || raw.trim() === "") return fallback;
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    const selectedId =
      typeof parsed.selectedId === "string" && studiedSongById(parsed.selectedId) ? parsed.selectedId : fallback.selectedId;
    const song = studiedSongById(selectedId);
    const variationId = normalizeVariationId(song, parsed.variationId) ?? fallback.variationId;
    if (selectedId === MAHORORO_MAGAYA_2010.id && variationId) setMahororoLibraryVariationId(variationId);
    return { selectedId, variationId };
  } catch {
    return fallback;
  }
}

export function saveStudiedSongStore(store: StudiedSongStore): void {
  if (typeof window === "undefined") return;
  try {
    const factory = factoryStudiedSongStore();
    const variationId = store.variationId ?? factory.variationId;
    if (store.selectedId === factory.selectedId && (variationId == null || variationId === factory.variationId)) {
      window.localStorage.removeItem(STUDIED_SONG_STORAGE_KEY);
      return;
    }
    const payload: StudiedSongStore = { selectedId: store.selectedId };
    if (variationId && variationId !== factory.variationId) payload.variationId = variationId;
    else if (store.selectedId === MAHORORO_MAGAYA_2010.id) payload.variationId = variationId;
    window.localStorage.setItem(STUDIED_SONG_STORAGE_KEY, JSON.stringify(payload));
  } catch {
    // Private mode / quota: keep the in-memory session working.
  }
}

export function clearStudiedSongStore(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(STUDIED_SONG_STORAGE_KEY);
  } catch {
    // ignore
  }
}

export function pulsesAreValid(pulses: string[][]): boolean {
  if (pulses.length !== 48) return false;
  const keys = new Set<string>(MBIRA_KEY_IDS);
  return pulses.every((pulse) => pulse.every((id) => keys.has(id)));
}
