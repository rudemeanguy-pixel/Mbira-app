/**
 * Studied-song entries. These are original parts written in a style, not
 * transcriptions. They play from the main song list. "Own groove" means the
 * piece stays musically isolated when it does not jam with another song,
 * guitar part, or pairing — not a separate UI card.
 *
 * Add a later studied song by appending another StudiedSong. Do not invent
 * notes for a song that has not been studied yet.
 */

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

export type StudiedSong = {
  id: string;
  /** Main-library song id. The studied-song box keeps its own id. */
  libraryId: string;
  title: string;
  pickLabel: string;
  honesty: string;
  credit: StudiedSongCredit;
  tuningId: "nyamaropa" | "gandanga";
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

/** Studied songs that play from the main song list. */
export const STUDIED_SONGS: StudiedSong[] = [MAWUNGIRA_ENHARIRA];

export function studiedSongById(id: string): StudiedSong | undefined {
  return STUDIED_SONGS.find((s) => s.id === id);
}

export function studiedSongByLibraryId(libraryId: string): StudiedSong | undefined {
  return STUDIED_SONGS.find((s) => s.libraryId === libraryId);
}

export function libraryBpmForSong(songId: string): number | null {
  return studiedSongByLibraryId(songId)?.bpm ?? null;
}

export type StudiedSongStore = {
  selectedId: string;
};

export function factoryStudiedSongStore(): StudiedSongStore {
  return { selectedId: MAWUNGIRA_ENHARIRA.id };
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
    return { selectedId };
  } catch {
    return fallback;
  }
}

export function saveStudiedSongStore(store: StudiedSongStore): void {
  if (typeof window === "undefined") return;
  try {
    if (store.selectedId === factoryStudiedSongStore().selectedId) {
      window.localStorage.removeItem(STUDIED_SONG_STORAGE_KEY);
      return;
    }
    window.localStorage.setItem(STUDIED_SONG_STORAGE_KEY, JSON.stringify({ selectedId: store.selectedId }));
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
