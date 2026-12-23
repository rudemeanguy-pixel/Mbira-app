/**
 * Studied-song box entries. These are original parts written in a style, not
 * transcriptions. The same parts also appear in the main song list, with the
 * honesty label and the source credit kept on the entry.
 *
 * Add a later studied song by appending another StudiedSong. Do not invent
 * notes for a song that has not been studied yet.
 */

export const STUDIED_SONG_STORAGE_KEY = "mbira-app.studiedSongs.v1";
export const STUDIED_GUITAR_DEFAULT_VOLUME = 70;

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

export type StudiedGuitarSettings = {
  electricOn: boolean;
  electricVol: number;
  acousticOn: boolean;
  acousticVol: number;
};

export type StudiedSongCredit = {
  text: string;
  url: string;
  linkLabel: string;
};

export type StudiedSongGuitars = {
  electricVoice1: number[][];
  electricVoice2: number[][];
  acoustic: number[][];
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
  guitars?: StudiedSongGuitars;
  placement: "box";
};

export const STUDIED_GUITAR_FACTORY: StudiedGuitarSettings = {
  electricOn: false,
  electricVol: STUDIED_GUITAR_DEFAULT_VOLUME,
  acousticOn: false,
  acousticVol: STUDIED_GUITAR_DEFAULT_VOLUME,
};

const KUSHAURA: string[][] = [
  ["B1", "R3"],
  ["L5"],
  ["R5"],
  ["B1", "L3"],
  ["B3", "R5"],
  ["L5"],
  ["R7"],
  ["B3", "L3"],
  ["B6", "R8"],
  ["L1"],
  ["R5"],
  ["B6", "L3"],
  ["B6", "R5"],
  ["L1"],
  ["R8"],
  ["B6", "L3"],
  ["B4", "R6"],
  ["L4"],
  ["R8"],
  ["B4", "R3"],
  ["B6", "R8"],
  ["L3"],
  ["R5"],
  ["B6", "L1"],
  ["B1", "R3"],
  ["L5"],
  ["R5"],
  ["B1", "R7"],
  ["B3", "R5"],
  ["L7"],
  ["R7"],
  ["B3", "L5"],
  ["B5", "R7"],
  ["L2"],
  ["R4"],
  ["B5", "L5"],
  ["B5", "R4"],
  ["L5"],
  ["R7"],
  ["B5", "L2"],
  ["B3", "R5"],
  ["L5"],
  ["R7"],
  ["B3", "L3"],
  ["B5", "R7"],
  ["L2"],
  ["R4"],
  ["B5", "L5"],
];

const KUTSINHIRA: string[][] = [
  ["L1"],
  ["R5"],
  ["B5"],
  ["R3"],
  ["L3"],
  ["R7"],
  ["B7"],
  ["R5"],
  ["L3"],
  ["R5"],
  ["B1"],
  ["R8"],
  ["L1"],
  ["R8"],
  ["B3"],
  ["R5"],
  ["L4"],
  ["R3"],
  ["B6"],
  ["R6"],
  ["L3"],
  ["R5"],
  ["B1"],
  ["R8"],
  ["L1"],
  ["R5"],
  ["B5"],
  ["R3"],
  ["L3"],
  ["R7"],
  ["B5"],
  ["R5"],
  ["L5"],
  ["R4"],
  ["B2"],
  ["R7"],
  ["L5"],
  ["R7"],
  ["B7"],
  ["R4"],
  ["L3"],
  ["R5"],
  ["B5"],
  ["R7"],
  ["L5"],
  ["R4"],
  ["B2"],
  ["R7"],
];

const ELECTRIC_VOICE_1: number[][] = [
  [0.5, 0, 1, 0.78, 0],
  [1.5, 4, 1, 0.68, 0],
  [2.5, 2, 2, 0.74, 0],
  [3.5, 0, 2, 0.62, 0],
  [4.5, 2, 1, 0.78, 0],
  [5.5, 6, 1, 0.68, 0],
  [6.5, 4, 2, 0.74, 0],
  [7.5, 2, 2, 0.62, 0],
  [8.5, 5, 1, 0.78, 0],
  [9.5, 2, 1, 0.68, 0],
  [10.5, 0, 2, 0.74, 0],
  [11.5, 5, 2, 0.62, 0],
  [11.75, 2, 1, 0.44, 1],
  [12.5, 5, 1, 0.78, 0],
  [13.5, 2, 1, 0.68, 0],
  [14.5, 0, 2, 0.74, 0],
  [15.5, 5, 2, 0.62, 0],
  [16.5, 3, 1, 0.78, 0],
  [17.5, 0, 1, 0.68, 0],
  [18.5, 5, 1, 0.74, 0],
  [19.5, 3, 2, 0.62, 0],
  [20.5, 5, 1, 0.78, 0],
  [21.5, 2, 1, 0.68, 0],
  [22.5, 0, 2, 0.74, 0],
  [23.5, 5, 2, 0.62, 0],
  [23.75, 2, 1, 0.44, 1],
  [24.5, 0, 1, 0.78, 0],
  [25.5, 4, 1, 0.68, 0],
  [26.5, 2, 2, 0.74, 0],
  [27.5, 0, 2, 0.62, 0],
  [28.5, 2, 1, 0.78, 0],
  [29.5, 6, 1, 0.68, 0],
  [30.5, 4, 2, 0.74, 0],
  [31.5, 2, 2, 0.62, 0],
  [32.5, 4, 1, 0.78, 0],
  [33.5, 1, 1, 0.68, 0],
  [34.5, 6, 1, 0.74, 0],
  [35.5, 4, 2, 0.62, 0],
  [35.75, 1, 1, 0.44, 1],
  [36.5, 4, 1, 0.78, 0],
  [37.5, 1, 1, 0.68, 0],
  [38.5, 6, 1, 0.74, 0],
  [39.5, 4, 2, 0.62, 0],
  [40.5, 2, 1, 0.78, 0],
  [41.5, 6, 1, 0.68, 0],
  [42.5, 4, 2, 0.74, 0],
  [43.5, 2, 2, 0.62, 0],
  [44.5, 4, 1, 0.78, 0],
  [45.5, 1, 1, 0.68, 0],
  [46.5, 6, 1, 0.74, 0],
  [47.5, 4, 2, 0.62, 0],
  [47.75, 1, 1, 0.44, 1],
];

const ELECTRIC_VOICE_2: number[][] = [
  [4.0, 2, 2, 0.72],
  [5.5, 4, 2, 0.66],
  [7.0, 6, 2, 0.78],
  [8.0, 5, 2, 0.85],
  [9.5, 0, 3, 0.74],
  [11.0, 2, 3, 0.7],
  [15.0, 5, 2, 0.72],
  [16.0, 3, 2, 0.86],
  [17.5, 5, 2, 0.74],
  [19.0, 0, 3, 0.8],
  [20.5, 5, 2, 0.84],
  [22.0, 2, 3, 0.72],
  [23.0, 5, 2, 0.68],
  [27.0, 0, 3, 0.82],
  [28.5, 2, 3, 0.76],
  [30.0, 4, 2, 0.74],
  [32.0, 4, 2, 0.85],
  [33.5, 6, 2, 0.72],
  [35.0, 1, 3, 0.78],
  [39.0, 4, 2, 0.8],
  [40.5, 2, 3, 0.74],
  [42.0, 4, 2, 0.78],
  [44.0, 1, 3, 0.82],
  [45.5, 6, 2, 0.74],
  [47.0, 4, 2, 0.88],
];

/** Harmony of the original Marehwarehwa-style part, one chord per 4-pulse segment. */
const MAREH_CHORDS: Array<{ root: number; third: number; fifth: number }> = [
  { root: 0, third: 2, fifth: 4 },
  { root: 2, third: 4, fifth: 6 },
  { root: 5, third: 0, fifth: 2 },
  { root: 5, third: 0, fifth: 2 },
  { root: 3, third: 5, fifth: 0 },
  { root: 5, third: 0, fifth: 2 },
  { root: 0, third: 2, fifth: 4 },
  { root: 2, third: 4, fifth: 6 },
  { root: 4, third: 6, fifth: 1 },
  { root: 4, third: 6, fifth: 1 },
  { root: 2, third: 4, fifth: 6 },
  { root: 4, third: 6, fifth: 1 },
];

function acousticFromChords(chords: Array<{ root: number; third: number; fifth: number }>): number[][] {
  const out: number[][] = [];
  chords.forEach((c, i) => {
    const p0 = i * 4;
    out.push([p0 + 0.0, c.root, 0, 0.72, 1]);
    out.push([p0 + 1.5, c.fifth, 1, 0.56, 0]);
    out.push([p0 + 2.5, c.third, 2, 0.58, 0]);
    out.push([p0 + 3.0, c.root, 1, 0.62, 1]);
  });
  return out;
}

export const MAREHWAREHWA_STYLE: StudiedSong = {
  id: "marehwarehwa-style",
  libraryId: "marehwarehwa_style",
  title: "Marehwarehwa style (inspired by Thomas Mapfumo)",
  pickLabel: "Marehwarehwa style",
  honesty: "Original mbira, hosho and guitar parts in this style, not a transcription.",
  credit: {
    text: 'Marehwarehwa style (inspired by Thomas Mapfumo). Original mbira, hosho and guitar parts in this style, not a transcription. Inspired by Thomas Mapfumo & the Blacks Unlimited, "Marehwarehwa" (Chimurenga Varieties, 1994); guitars Joshua Hlomayi Dube and Ashton "Sugar" Chiweshe (per the upload description). Guitar sounds: FreePats (CC0).',
    url: "https://www.youtube.com/watch?v=cv69HX8481E",
    linkLabel: "Studio recording: Marehwarehwa",
  },
  tuningId: "nyamaropa",
  root: "D",
  traditionalCents: true,
  bpm: 178,
  kushaura: KUSHAURA,
  kutsinhira: KUTSINHIRA,
  hoshoPattern: "classic",
  hoshoBuzz: true,
  levels: { kushaura: 1, kutsinhira: 0.85, hosho: 0.72 },
  kutsinhiraOffset: 0,
  guitars: {
    electricVoice1: ELECTRIC_VOICE_1,
    electricVoice2: ELECTRIC_VOICE_2,
    acoustic: acousticFromChords(MAREH_CHORDS),
  },
  placement: "box",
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
  title: "Mawungira Enharira (2007 video, title unknown)",
  pickLabel: "Mawungira Enharira (2007 video, title unknown)",
  honesty: "Best-effort reconstruction by ear. The song title is unknown. Guessed notes from the study are left out.",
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

/** Studied songs shown in the separate box. */
export const STUDIED_SONGS: StudiedSong[] = [MAREHWAREHWA_STYLE, MAWUNGIRA_ENHARIRA];

export function studiedSongById(id: string): StudiedSong | undefined {
  return STUDIED_SONGS.find((s) => s.id === id);
}

export function studiedSongByLibraryId(libraryId: string): StudiedSong | undefined {
  return STUDIED_SONGS.find((s) => s.libraryId === libraryId);
}

export function libraryBpmForSong(songId: string): number | null {
  return studiedSongByLibraryId(songId)?.bpm ?? null;
}

function clampVol(v: unknown, fallback: number): number {
  return typeof v === "number" && Number.isFinite(v) ? Math.max(0, Math.min(100, Math.round(v))) : fallback;
}

export function sanitizeStudiedGuitarSettings(raw: unknown): StudiedGuitarSettings {
  if (!raw || typeof raw !== "object") return { ...STUDIED_GUITAR_FACTORY };
  const r = raw as Record<string, unknown>;
  return {
    electricOn: r.electricOn === true,
    electricVol: clampVol(r.electricVol, STUDIED_GUITAR_DEFAULT_VOLUME),
    acousticOn: r.acousticOn === true,
    acousticVol: clampVol(r.acousticVol, STUDIED_GUITAR_DEFAULT_VOLUME),
  };
}

export type StudiedSongStore = {
  selectedId: string;
  guitars: Record<string, StudiedGuitarSettings>;
};

export function factoryStudiedSongStore(): StudiedSongStore {
  return { selectedId: MAREHWAREHWA_STYLE.id, guitars: {} };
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
    const guitars: Record<string, StudiedGuitarSettings> = {};
    const src = parsed.guitars && typeof parsed.guitars === "object" ? (parsed.guitars as Record<string, unknown>) : {};
    for (const song of STUDIED_SONGS) {
      if (src[song.id] !== undefined) guitars[song.id] = sanitizeStudiedGuitarSettings(src[song.id]);
    }
    return { selectedId, guitars };
  } catch {
    return fallback;
  }
}

export function saveStudiedSongStore(store: StudiedSongStore): void {
  if (typeof window === "undefined") return;
  try {
    const guitars: Record<string, StudiedGuitarSettings> = {};
    let anyOn = store.selectedId !== MAREHWAREHWA_STYLE.id;
    for (const song of STUDIED_SONGS) {
      const g = sanitizeStudiedGuitarSettings(store.guitars[song.id]);
      if (g.electricOn || g.acousticOn || g.electricVol !== STUDIED_GUITAR_DEFAULT_VOLUME || g.acousticVol !== STUDIED_GUITAR_DEFAULT_VOLUME) {
        guitars[song.id] = g;
        anyOn = true;
      }
    }
    if (!anyOn) {
      window.localStorage.removeItem(STUDIED_SONG_STORAGE_KEY);
      return;
    }
    window.localStorage.setItem(STUDIED_SONG_STORAGE_KEY, JSON.stringify({ selectedId: store.selectedId, guitars }));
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

export function studiedGuitarsFor(store: StudiedSongStore, songId: string): StudiedGuitarSettings {
  return sanitizeStudiedGuitarSettings(store.guitars[songId]);
}

export function studiedGuitarsActive(g: StudiedGuitarSettings): boolean {
  return (g.electricOn && g.electricVol > 0) || (g.acousticOn && g.acousticVol > 0);
}

export function pulsesAreValid(pulses: string[][]): boolean {
  if (pulses.length !== 48) return false;
  const keys = new Set<string>(MBIRA_KEY_IDS);
  return pulses.every((pulse) => pulse.every((id) => keys.has(id)));
}
