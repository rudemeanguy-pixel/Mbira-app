/**
 * Chimurenga guitar accompaniment (v5.3 candidate) for Playable Mbira.
 *
 * Two original guitar parts written in a style, not transcribed from any recording:
 *  - Electric (Mapfumo / chimurenga style): a palm-muted ostinato plus a contrasting answering line.
 *  - Acoustic (Tuku style): fingerpicked thumb bass with ringing upper strings.
 * Both are written for Karigamombe and follow Mbira 1's tuning, key and the suite reference pitch.
 *
 * Samples: FreePats "Electric Guitar FSBS (clean)" and "Spanish classical guitar", CC0 1.0.
 * See public/samples/guitar/CREDITS.txt.
 *
 * Nothing here runs unless a guitar is switched on, so with both guitars off the song loop is
 * exactly the v5.2 loop.
 */

import { createSampleYielder, runLoopGenSync, type LoopGen } from "./loopRenderSlice.ts";

export type GuitarPartId = "electric" | "acoustic";

export interface GuitarSettings {
  electricOn: boolean;
  electricVol: number; // 0..100
  acousticOn: boolean;
  acousticVol: number; // 0..100
}

export const GUITAR_STORAGE_KEY = "mbira-app.guitarParts.v1";
export const GUITAR_DEFAULT_VOLUME = 70;
export const GUITAR_PEAK_CEILING = 0.84;
export const GUITAR_FACTORY: GuitarSettings = {
  electricOn: false,
  electricVol: GUITAR_DEFAULT_VOLUME,
  acousticOn: false,
  acousticVol: GUITAR_DEFAULT_VOLUME,
};

/**
 * Songs whose guitar layers were written for that song's own 48-pulse cycle.
 * Karigamombe parts follow Prog. 1 (1 3 5 | 1 3 6 | 1 4 6 | 2 4 6).
 * Marehwarehwa parts follow 1 3 6 6 4 6 1 3 5 5 3 5.
 * Other repertoire songs fail a chord-tone audit against those parts, so the
 * mixer stays locked rather than letting a foreign guitar line sound.
 */
export const GUITAR_SONGS: readonly string[] = ["karigamombe", "marehwarehwa_style"];

export const GUITAR_SONG_LABEL: Record<string, string> = {
  karigamombe: "Karigamombe",
  marehwarehwa_style: "Marehwarehwa",
};

export interface GuitarAvailabilityInput {
  songId: string;
  song2Id: string;
  linkSong2: boolean;
  phraseFilter: number;
  chordsStage: boolean;
  /** Mbira 2 volume; 0 means Mbira 2 is silent, so its song cannot clash. */
  mbira2Vol?: number;
}

export interface GuitarAvailability {
  available: boolean;
  reason: string;
}

export function guitarSongLabel(songId: string): string {
  return GUITAR_SONG_LABEL[songId] ?? songId;
}

export function guitarAvailability(i: GuitarAvailabilityInput): GuitarAvailability {
  if (!GUITAR_SONGS.includes(i.songId)) {
    return { available: false, reason: "Locked · Karigamombe or Marehwarehwa only" };
  }
  const songLabel = guitarSongLabel(i.songId);
  const mbira2Audible = i.mbira2Vol === undefined ? true : i.mbira2Vol > 0;
  if (mbira2Audible && !i.linkSong2 && i.song2Id !== i.songId) {
    return { available: false, reason: "Guitar parts need Mbira 2 on " + songLabel + " too." };
  }
  if (i.phraseFilter > 0) {
    return { available: false, reason: "Guitar parts play the full 4-phrase cycle. Choose All phrases." };
  }
  if (i.chordsStage) {
    return { available: false, reason: "Guitar parts play with the full pattern, not the chords-only drill." };
  }
  return { available: true, reason: "" };
}

/** Force guitar switches off in the sounding mix when the active song cannot take them. */
export function mutedGuitarSettings(s: GuitarSettings, available: boolean): GuitarSettings {
  if (available) return s;
  return { ...s, electricOn: false, acousticOn: false };
}

function clampVol(v: unknown, fallback: number): number {
  return typeof v === "number" && Number.isFinite(v) ? Math.max(0, Math.min(100, Math.round(v))) : fallback;
}

export function sanitizeGuitarSettings(raw: unknown): GuitarSettings {
  if (!raw || typeof raw !== "object") return { ...GUITAR_FACTORY };
  const r = raw as Record<string, unknown>;
  return {
    electricOn: r.electricOn === true,
    electricVol: clampVol(r.electricVol, GUITAR_DEFAULT_VOLUME),
    acousticOn: r.acousticOn === true,
    acousticVol: clampVol(r.acousticVol, GUITAR_DEFAULT_VOLUME),
  };
}

export function loadGuitarSettings(): GuitarSettings {
  if (typeof window === "undefined") return { ...GUITAR_FACTORY };
  try {
    const raw = window.localStorage.getItem(GUITAR_STORAGE_KEY);
    if (raw == null || raw.trim() === "") return { ...GUITAR_FACTORY };
    return sanitizeGuitarSettings(JSON.parse(raw));
  } catch {
    return { ...GUITAR_FACTORY };
  }
}

export function saveGuitarSettings(s: GuitarSettings): void {
  if (typeof window === "undefined") return;
  try {
    const isFactory =
      !s.electricOn && !s.acousticOn && s.electricVol === GUITAR_DEFAULT_VOLUME && s.acousticVol === GUITAR_DEFAULT_VOLUME;
    if (isFactory) {
      window.localStorage.removeItem(GUITAR_STORAGE_KEY);
      return;
    }
    window.localStorage.setItem(GUITAR_STORAGE_KEY, JSON.stringify(s));
  } catch {
    // Private mode / quota: keep the in-memory session working.
  }
}

export function clearGuitarSettings(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(GUITAR_STORAGE_KEY);
  } catch {
    // ignore
  }
}

/** True when at least one guitar should actually sound. */
export function guitarsActive(s: GuitarSettings, available: boolean): boolean {
  if (!available) return false;
  return (s.electricOn && s.electricVol > 0) || (s.acousticOn && s.acousticVol > 0);
}

/** Cache-key suffix. Empty when no guitar sounds, so the guitars-off key is the unchanged v5.2 key. */
export function guitarStateKey(s: GuitarSettings, available: boolean): string {
  if (!guitarsActive(s, available)) return "";
  const e = s.electricOn && s.electricVol > 0 ? s.electricVol : 0;
  const a = s.acousticOn && s.acousticVol > 0 ? s.acousticVol : 0;
  return "|g:" + e + "," + a;
}

// Previous electric pattern (v5.3 candidate before the chimurenga guitar rewrite), kept so it can be restored.
export const GUITAR_PATTERNS_ELECTRIC_PREVIOUS = {
  electricVoice1: [
    [0.5, 0, 1, 0.9, 0],
    [1.5, 4, 1, 0.72, 0],
    [2.5, 0, 1, 0.8, 0],
    [3.5, 4, 2, 0.62, 0],
    [3.75, 2, 1, 0.5, 1],
    [4.5, 2, 1, 0.9, 0],
    [5.5, 6, 1, 0.72, 0],
    [6.5, 2, 1, 0.8, 0],
    [7.5, 6, 0, 0.62, 0],
    [8.5, 4, 1, 0.9, 0],
    [9.5, 1, 1, 0.72, 0],
    [10.5, 4, 1, 0.8, 0],
    [11.5, 1, 2, 0.62, 0],
    [12.5, 0, 1, 0.9, 0],
    [13.5, 4, 1, 0.72, 0],
    [14.5, 0, 1, 0.8, 0],
    [15.5, 4, 2, 0.62, 0],
    [15.75, 2, 1, 0.5, 1],
    [16.5, 2, 1, 0.9, 0],
    [17.5, 6, 1, 0.72, 0],
    [18.5, 2, 1, 0.8, 0],
    [19.5, 6, 0, 0.62, 0],
    [19.75, 5, 0, 0.5, 1],
    [20.5, 5, 0, 0.9, 0],
    [21.5, 0, 1, 0.72, 0],
    [22.5, 5, 0, 0.8, 0],
    [23.5, 2, 1, 0.62, 0],
    [24.5, 0, 1, 0.9, 0],
    [25.5, 4, 1, 0.72, 0],
    [26.5, 0, 1, 0.8, 0],
    [27.5, 4, 2, 0.62, 0],
    [28.5, 3, 1, 0.9, 0],
    [29.5, 0, 1, 0.72, 0],
    [30.5, 3, 1, 0.8, 0],
    [31.5, 0, 2, 0.62, 0],
    [31.75, 5, 0, 0.5, 1],
    [32.5, 5, 0, 0.9, 0],
    [33.5, 0, 1, 0.72, 0],
    [34.5, 5, 0, 0.8, 0],
    [35.5, 2, 1, 0.62, 0],
    [36.5, 1, 1, 0.9, 0],
    [37.5, 5, 1, 0.72, 0],
    [38.5, 1, 1, 0.8, 0],
    [39.5, 5, 2, 0.62, 0],
    [40.5, 3, 1, 0.9, 0],
    [41.5, 0, 1, 0.72, 0],
    [42.5, 3, 1, 0.8, 0],
    [43.5, 0, 2, 0.62, 0],
    [43.75, 5, 0, 0.5, 1],
    [44.5, 5, 0, 0.9, 0],
    [45.5, 0, 1, 0.72, 0],
    [46.5, 5, 0, 0.8, 0],
    [47.5, 2, 1, 0.62, 0],
    [47.75, 0, 1, 0.5, 1],
  ],
  electricVoice2: [
    [1, 4, 2, 0.78],
    [1, 0, 2, 0.62],
    [3, 0, 2, 0.66],
    [5, 2, 2, 0.72],
    [6, 6, 1, 0.6],
    [7, 2, 1, 0.64],
    [9, 4, 2, 0.72],
    [11, 1, 2, 0.62],
    [13, 4, 2, 0.78],
    [13, 0, 2, 0.62],
    [15, 0, 2, 0.66],
    [17, 2, 2, 0.72],
    [18, 6, 1, 0.6],
    [19, 2, 1, 0.64],
    [21, 5, 2, 0.74],
    [21, 0, 2, 0.58],
    [22, 0, 1, 0.58],
    [23, 2, 2, 0.62],
    [25, 4, 2, 0.78],
    [25, 0, 2, 0.62],
    [27, 0, 2, 0.66],
    [29, 3, 2, 0.72],
    [30, 0, 2, 0.58],
    [31, 3, 1, 0.62],
    [33, 5, 2, 0.74],
    [34, 0, 1, 0.58],
    [35, 2, 2, 0.62],
    [37, 5, 2, 0.78],
    [37, 1, 2, 0.6],
    [38, 5, 1, 0.58],
    [39, 1, 2, 0.64],
    [41, 3, 2, 0.72],
    [42, 0, 2, 0.58],
    [43, 3, 1, 0.62],
    [45, 5, 2, 0.74],
    [46, 0, 1, 0.58],
    [47, 2, 2, 0.62],
  ],
};

// ---------------------------------------------------------------- patterns (original)
// Electric voice 1 rows: [pulse, degree, octave, velocity, grace]
// Electric voice 2 rows: [pulse, degree, octave, velocity]
// Acoustic rows: [pulse, degree, octave, velocity, thumb]
export const GUITAR_PATTERNS: {
  electricVoice1: number[][];
  electricVoice2: number[][];
  electricVoice2Fuller: number[][];
  acoustic: number[][];
} = {
  // v5.3 chimurenga rewrite: Guitar 1 = right, tight palm-muted
  // ostinato on off-beat half pulses, low-mid/mid register, same shape on every chord. Guitar 2 = left,
  // sparse higher answering line with space, landing answers late in each 12-pulse bar.
  // Original notes written for Karigamombe's own chords (1 3 5 | 1 3 6 | 1 4 6 | 2 4 6).
  electricVoice1: [
    [0.5, 0, 1, 0.86, 0],
    [1.5, 4, 1, 0.66, 0],
    [2.5, 2, 1, 0.76, 0],
    [3.5, 0, 2, 0.6, 0],
    [4.5, 2, 1, 0.86, 0],
    [5.5, 6, 1, 0.66, 0],
    [6.5, 4, 1, 0.76, 0],
    [7.5, 2, 2, 0.6, 0],
    [8.5, 4, 1, 0.86, 0],
    [9.5, 1, 1, 0.66, 0],
    [10.5, 6, 1, 0.76, 0],
    [11.5, 4, 2, 0.6, 0],
    [11.75, 1, 1, 0.42, 1],
    [12.5, 0, 1, 0.86, 0],
    [13.5, 4, 1, 0.66, 0],
    [14.5, 2, 1, 0.76, 0],
    [15.5, 0, 2, 0.6, 0],
    [16.5, 2, 1, 0.86, 0],
    [17.5, 6, 1, 0.66, 0],
    [18.5, 4, 1, 0.76, 0],
    [19.5, 2, 2, 0.6, 0],
    [20.5, 5, 1, 0.86, 0],
    [21.5, 2, 1, 0.66, 0],
    [22.5, 0, 2, 0.76, 0],
    [23.5, 5, 2, 0.6, 0],
    [23.75, 2, 1, 0.42, 1],
    [24.5, 0, 1, 0.86, 0],
    [25.5, 4, 1, 0.66, 0],
    [26.5, 2, 1, 0.76, 0],
    [27.5, 0, 2, 0.6, 0],
    [28.5, 3, 1, 0.86, 0],
    [29.5, 0, 1, 0.66, 0],
    [30.5, 5, 1, 0.76, 0],
    [31.5, 3, 2, 0.6, 0],
    [32.5, 5, 1, 0.86, 0],
    [33.5, 2, 1, 0.66, 0],
    [34.5, 0, 2, 0.76, 0],
    [35.5, 5, 2, 0.6, 0],
    [35.75, 2, 1, 0.42, 1],
    [36.5, 1, 1, 0.86, 0],
    [37.5, 5, 1, 0.66, 0],
    [38.5, 3, 1, 0.76, 0],
    [39.5, 1, 2, 0.6, 0],
    [40.5, 3, 1, 0.86, 0],
    [41.5, 0, 1, 0.66, 0],
    [42.5, 5, 1, 0.76, 0],
    [43.5, 3, 2, 0.6, 0],
    [44.5, 5, 1, 0.86, 0],
    [45.5, 2, 1, 0.66, 0],
    [46.5, 0, 2, 0.76, 0],
    [47.5, 5, 2, 0.6, 0],
    [47.75, 2, 1, 0.42, 1],
  ],
  electricVoice2: [
    // Bar 1 answer, late in the bar
    [6.5, 4, 2, 0.62],
    [9.5, 6, 2, 0.7],
    [10.5, 1, 3, 0.66],
    // Bar 2 answer
    [18.5, 2, 2, 0.62],
    [21.5, 5, 2, 0.72],
    [22.5, 0, 3, 0.64],
    // Bar 3 answer
    [30.5, 3, 2, 0.62],
    [33.5, 5, 2, 0.72],
    [34.5, 2, 3, 0.64],
    // Bar 4 answer, turnaround
    [42.5, 3, 2, 0.64],
    [45.5, 5, 2, 0.74],
    [46.5, 2, 2, 0.66],
  ],
  electricVoice2Fuller: [
    [11, 4, 2, 0.55],
    [23, 2, 2, 0.55],
    [35, 0, 2, 0.55],
    [47, 0, 2, 0.55],
  ],
  acoustic: [
    [0.5, 0, 0, 0.92, 1],
    [1, 4, 2, 0.55, 0],
    [2, 0, 2, 0.5, 0],
    [2.5, 4, 1, 0.58, 0],
    [3, 4, 2, 0.52, 0],
    [4.5, 2, 0, 0.92, 1],
    [5, 2, 2, 0.55, 0],
    [6, 6, 1, 0.5, 0],
    [6.5, 2, 1, 0.58, 0],
    [7, 2, 2, 0.52, 0],
    [8.5, 4, 0, 0.92, 1],
    [9, 1, 2, 0.55, 0],
    [10, 4, 2, 0.5, 0],
    [10.5, 1, 1, 0.58, 0],
    [11, 1, 2, 0.52, 0],
    [12.5, 0, 0, 0.92, 1],
    [13, 4, 2, 0.55, 0],
    [14, 0, 2, 0.5, 0],
    [14.5, 4, 1, 0.58, 0],
    [15, 4, 2, 0.52, 0],
    [16.5, 2, 0, 0.92, 1],
    [17, 2, 2, 0.55, 0],
    [18, 6, 1, 0.5, 0],
    [18.5, 2, 1, 0.58, 0],
    [19, 2, 2, 0.52, 0],
    [20.5, 5, 0, 0.92, 1],
    [21, 5, 2, 0.55, 0],
    [22, 2, 2, 0.5, 0],
    [22.5, 0, 1, 0.58, 0],
    [23, 0, 2, 0.54, 0],
    [23.5, 2, 1, 0.5, 0],
    [24.5, 0, 0, 0.92, 1],
    [25, 4, 2, 0.55, 0],
    [26, 0, 2, 0.5, 0],
    [26.5, 4, 1, 0.58, 0],
    [27, 4, 2, 0.52, 0],
    [28.5, 3, 0, 0.92, 1],
    [29, 3, 2, 0.55, 0],
    [30, 0, 2, 0.5, 0],
    [30.5, 3, 1, 0.58, 0],
    [31, 3, 2, 0.52, 0],
    [32.5, 5, 0, 0.92, 1],
    [33, 5, 2, 0.55, 0],
    [34, 0, 2, 0.5, 0],
    [34.5, 2, 1, 0.58, 0],
    [35, 5, 2, 0.52, 0],
    [36.5, 1, 1, 0.92, 1],
    [37, 5, 2, 0.55, 0],
    [38, 1, 2, 0.5, 0],
    [38.5, 5, 1, 0.58, 0],
    [39, 5, 2, 0.52, 0],
    [40.5, 3, 0, 0.92, 1],
    [41, 3, 2, 0.55, 0],
    [42, 0, 2, 0.5, 0],
    [42.5, 3, 1, 0.58, 0],
    [43, 3, 2, 0.52, 0],
    [44.5, 5, 0, 0.92, 1],
    [45, 5, 2, 0.55, 0],
    [46, 2, 2, 0.5, 0],
    [46.5, 0, 1, 0.58, 0],
    [47, 0, 2, 0.54, 0],
    [47.5, 5, 1, 0.5, 0],
  ],
};

// ---------------------------------------------------------------- sample banks
interface BankEntry {
  file: string;
  f0: number;
}
const ELECTRIC_BANK: BankEntry[] = [
  { file: "eg_B3_s5_01.mp3", f0: 247.0379 },
  { file: "eg_B4_s6_01.mp3", f0: 493.8868 },
  { file: "eg_Cs4_s5_01.mp3", f0: 277.5057 },
  { file: "eg_C5_s6_02.mp3", f0: 523.1213 },
  { file: "eg_D5_s6_01.mp3", f0: 588.4037 },
  { file: "eg_E3_s3_01.mp3", f0: 165.0507 },
  { file: "eg_E4_s6_02.mp3", f0: 329.0127 },
  { file: "eg_G3_s4_01.mp3", f0: 195.2805 },
  { file: "eg_G4_s6_01.mp3", f0: 392.1485 },
];
const ACOUSTIC_BANK: BankEntry[] = [
  { file: "nylon_As3.mp3", f0: 234.8010 },
  { file: "nylon_As4.mp3", f0: 466.2158 },
  { file: "nylon_A3.mp3", f0: 221.4327 },
  { file: "nylon_A4.mp3", f0: 441.1984 },
  { file: "nylon_B2.mp3", f0: 123.9394 },
  { file: "nylon_C3.mp3", f0: 132.2416 },
  { file: "nylon_C4.mp3", f0: 262.9968 },
  { file: "nylon_C5.mp3", f0: 526.2158 },
  { file: "nylon_Ds4.mp3", f0: 312.7348 },
  { file: "nylon_Ds5.mp3", f0: 623.1519 },
  { file: "nylon_D3.mp3", f0: 147.2642 },
  { file: "nylon_D4.mp3", f0: 295.0335 },
  { file: "nylon_D5.mp3", f0: 590.9086 },
  { file: "nylon_E3.mp3", f0: 165.2327 },
  { file: "nylon_F4.mp3", f0: 349.8566 },
  { file: "nylon_G2.mp3", f0: 98.4682 },
  { file: "nylon_G3.mp3", f0: 195.5123 },
  { file: "nylon_G4.mp3", f0: 392.7573 },
];

export const GUITAR_SAMPLE_DIR = "samples/guitar/";

interface LoadedSample extends BankEntry {
  pcm: Float32Array;
}

const bankCache: Record<GuitarPartId, LoadedSample[] | null> = { electric: null, acoustic: null };
const bankLoading: Partial<Record<GuitarPartId, Promise<void>>> = {};

let decodeCtx: OfflineAudioContext | null = null;
function getDecodeCtx(sampleRate: number): OfflineAudioContext {
  if (!decodeCtx || decodeCtx.sampleRate !== sampleRate) decodeCtx = new OfflineAudioContext(1, 1, sampleRate);
  return decodeCtx;
}

/** Lazy-load one guitar's samples. Only called when that guitar is switched on. */
export function loadGuitarBank(part: GuitarPartId, sampleRate = 22050): Promise<void> {
  if (bankCache[part]) return Promise.resolve();
  const pending = bankLoading[part];
  if (pending) return pending;
  const base = typeof document !== "undefined" ? new URL("./", document.baseURI).href : "/";
  const bank = part === "electric" ? ELECTRIC_BANK : ACOUSTIC_BANK;
  const ctx = getDecodeCtx(sampleRate);
  const job = Promise.all(
    bank.map(async (b) => {
      const res = await fetch(base + GUITAR_SAMPLE_DIR + b.file);
      if (!res.ok) throw new Error("guitar sample " + b.file + ": " + res.status);
      const buf = await ctx.decodeAudioData(await res.arrayBuffer());
      const pcm = new Float32Array(buf.getChannelData(0));
      let peak = 0;
      for (let i = 0; i < pcm.length; i++) peak = Math.max(peak, Math.abs(pcm[i]));
      if (peak > 0) for (let i = 0; i < pcm.length; i++) pcm[i] /= peak;
      return { ...b, pcm };
    })
  ).then((loaded) => {
    bankCache[part] = loaded;
  });
  const tracked = job.finally(() => {
    delete bankLoading[part];
  });
  bankLoading[part] = tracked;
  return tracked;
}

export function guitarBankReady(part: GuitarPartId): boolean {
  return bankCache[part] !== null;
}

/** Seconds from the start of a rendered note to its pluck (high-passed envelope reaches 10% of its peak). */
function attackOffset(y: Float32Array, sampleRate: number): number {
  const look = Math.min(y.length, Math.floor(sampleRate * 0.1));
  if (look < 32) return 0;
  const rc = 1 / (2 * Math.PI * 1500);
  const dt = 1 / sampleRate;
  const a = rc / (rc + dt);
  const hp = new Float32Array(look);
  let prevX = y[0];
  let prevY = 0;
  for (let i = 0; i < look; i++) {
    const v = a * (prevY + y[i] - prevX);
    prevX = y[i];
    prevY = v;
    hp[i] = Math.abs(v);
  }
  const w = Math.max(1, Math.round(sampleRate * 0.0005));
  const env = new Float32Array(look);
  let max = 0;
  for (let i = 0; i < look; i++) {
    let s = 0;
    let n = 0;
    for (let k = -w; k <= w; k++) {
      const j = i + k;
      if (j >= 0 && j < look) {
        s += hp[j];
        n++;
      }
    }
    env[i] = s / n;
    if (env[i] > max) max = env[i];
  }
  for (let i = 0; i < look; i++) if (env[i] > 0.1 * max) return i / sampleRate;
  return 0;
}

interface NoteShape {
  gate: number | null;
  release: number;
  decayTau: number | null;
  lpHz: number | null;
  gain: number;
}

function renderNote(sample: LoadedSample, ratio: number, velocity: number, shape: NoteShape, sampleRate: number): Float32Array {
  return runLoopGenSync(renderNoteGen(sample, ratio, velocity, shape, sampleRate, createSampleYielder()));
}

function* renderNoteGen(
  sample: LoadedSample,
  ratio: number,
  velocity: number,
  shape: NoteShape,
  sampleRate: number,
  maybeYield: () => Generator<void, void, void>
): Generator<void, Float32Array, void> {
  const pcm = sample.pcm;
  const nSrc = pcm.length;
  let nOut = Math.floor(nSrc / ratio);
  if (shape.gate !== null) nOut = Math.min(nOut, Math.floor((shape.gate + shape.release) * sampleRate));
  nOut = Math.max(1, nOut);
  const y = new Float32Array(nOut);
  for (let i = 0; i < nOut; i++) {
    const t = i * ratio;
    const i0 = Math.min(Math.floor(t), nSrc - 1);
    const i1 = Math.min(i0 + 1, nSrc - 1);
    const f = t - i0;
    y[i] = pcm[i0] * (1 - f) + pcm[i1] * f;
    yield* maybeYield();
  }
  for (let i = 0; i < nOut; i++) {
    const t = i / sampleRate;
    let env = 1;
    if (shape.decayTau !== null) env *= Math.exp(-t / shape.decayTau);
    if (shape.gate !== null && t > shape.gate) env *= Math.max(0, Math.min(1, 1 - (t - shape.gate) / shape.release));
    y[i] *= env;
    yield* maybeYield();
  }
  const fa = Math.min(nOut, Math.floor(0.002 * sampleRate));
  for (let i = 0; i < fa; i++) y[i] *= i / fa;
  const fe = Math.min(nOut, Math.floor(0.01 * sampleRate));
  for (let i = 0; i < fe; i++) y[nOut - fe + i] *= 1 - i / fe;
  if (shape.lpHz !== null) {
    const a = 1 - Math.exp((-2 * Math.PI * shape.lpHz) / sampleRate);
    let z1 = 0;
    let z2 = 0;
    for (let i = 0; i < nOut; i++) {
      z1 += a * (y[i] - z1);
      z2 += a * (z1 - z2);
      y[i] = z2;
      yield* maybeYield();
    }
  }
  const g = velocity * shape.gain;
  for (let i = 0; i < nOut; i++) y[i] *= g;
  return y;
}

function panGains(pan: number): { l: number; r: number } {
  const p = Math.max(-1, Math.min(1, pan));
  const a = ((p + 1) * Math.PI) / 4;
  return { l: Math.cos(a) * Math.SQRT2, r: Math.sin(a) * Math.SQRT2 };
}

function pickSample(bank: LoadedSample[], targetHz: number): LoadedSample {
  let best = bank[0];
  let bestD = Infinity;
  for (const s of bank) {
    const d = Math.abs(Math.log2(targetHz / s.f0));
    if (d < bestD) {
      bestD = d;
      best = s;
    }
  }
  return best;
}

export interface GuitarPatternSet {
  electricVoice1: number[][];
  electricVoice2: number[][];
  electricVoice2Fuller?: number[][];
  acoustic: number[][];
}

export interface GuitarMixOptions {
  settings: GuitarSettings;
  /** Pitch of a scale degree / octave in Mbira 1's tuning, key and reference pitch. */
  pitchHz: (degree: number, octave: number) => number;
  sampleRate: number;
  stepSec: number;
  /** High Lines is on in the orchestra: thin Guitar 2 so it does not mask the high-line players. */
  highLinesOn?: boolean;
  /** Optional song-specific parts. Karigamombe keeps GUITAR_PATTERNS when this is omitted. */
  patterns?: GuitarPatternSet;
}

export interface GuitarMixReport {
  electricNotes: number;
  acousticNotes: number;
  trimmedDb: number;
}

interface PartEvent {
  pulse: number;
  hz: number;
  vel: number;
  shape: NoteShape;
  sample: LoadedSample;
}

/**
 * Add the active guitar parts on top of a finished v5.2 stereo loop (interleaved L,R).
 * The input PCM is not modified.
 */
export function mixGuitarsIntoLoop(
  pcm: Float32Array,
  o: GuitarMixOptions
): { pcm: Float32Array; url: string; report: GuitarMixReport } {
  return runLoopGenSync(mixGuitarsIntoLoopGen(pcm, o));
}

export function* mixGuitarsIntoLoopGen(
  pcm: Float32Array,
  o: GuitarMixOptions
): LoopGen<{ pcm: Float32Array; url: string; report: GuitarMixReport }> {
  const maybeYield = createSampleYielder();
  const sr = o.sampleRate;
  const frames = Math.floor(pcm.length / 2);
  const out = new Float32Array(pcm);
  const report: GuitarMixReport = { electricNotes: 0, acousticNotes: 0, trimmedDb: 0 };
  let bedSq = 0;
  for (let i = 0; i < out.length; i++) {
    bedSq += out[i] * out[i];
    yield* maybeYield();
  }
  const bedRms = Math.sqrt(bedSq / Math.max(1, out.length));

  const renderPart = function* (events: PartEvent[], pan: number, level: number) {
    const buf = new Float32Array(frames * 2);
    const pg = panGains(pan);
    for (const e of events) {
      const ratio = e.hz / e.sample.f0;
      const y = yield* renderNoteGen(e.sample, ratio, e.vel, e.shape, sr, maybeYield);
      const off = attackOffset(y, sr);
      const start = Math.round(e.pulse * o.stepSec * sr - off * sr);
      for (let i = 0; i < y.length; i++) {
        const pos = (((start + i) % frames) + frames) % frames;
        buf[pos * 2] += y[i] * pg.l;
        buf[pos * 2 + 1] += y[i] * pg.r;
        yield* maybeYield();
      }
    }
    let sq = 0;
    for (let i = 0; i < buf.length; i++) {
      sq += buf[i] * buf[i];
      yield* maybeYield();
    }
    const rms = Math.sqrt(sq / Math.max(1, buf.length));
    const k = rms > 0 ? (bedRms * Math.pow(10, -7 / 20) * level) / rms : 0;
    for (let i = 0; i < buf.length; i++) {
      out[i] += buf[i] * k;
      yield* maybeYield();
    }
  };

  // Guitar 1 right (+0.28), Guitar 2 left (-0.30).
  // The pair together is normalised to the same bed-relative level the single electric part had.
  const renderElectricPair = function* (evs1: PartEvent[], evs2: PartEvent[], level: number) {
    const make = function* (events: PartEvent[], pan: number, gain: number) {
      const buf = new Float32Array(frames * 2);
      const pg = panGains(pan);
      for (const e of events) {
        const ratio = e.hz / e.sample.f0;
        const y = yield* renderNoteGen(e.sample, ratio, e.vel, e.shape, sr, maybeYield);
        const off = attackOffset(y, sr);
        const start = Math.round(e.pulse * o.stepSec * sr - off * sr);
        for (let i = 0; i < y.length; i++) {
          const pos = (((start + i) % frames) + frames) % frames;
          buf[pos * 2] += y[i] * pg.l * gain;
          buf[pos * 2 + 1] += y[i] * pg.r * gain;
          yield* maybeYield();
        }
      }
      return buf;
    };
    const b1 = yield* make(evs1, 0.28, 1);
    const b2 = yield* make(evs2, -0.3, 0.8);
    const buf = new Float32Array(frames * 2);
    for (let i = 0; i < buf.length; i++) {
      buf[i] = b1[i] + b2[i];
      yield* maybeYield();
    }
    let sq = 0;
    for (let i = 0; i < buf.length; i++) {
      sq += buf[i] * buf[i];
      yield* maybeYield();
    }
    const rms = Math.sqrt(sq / Math.max(1, buf.length));
    const k = rms > 0 ? (bedRms * Math.pow(10, -7 / 20) * level) / rms : 0;
    for (let i = 0; i < buf.length; i++) {
      out[i] += buf[i] * k;
      yield* maybeYield();
    }
  };

  const s = o.settings;
  const patterns = o.patterns ?? GUITAR_PATTERNS;
  const cycleSteps = 48;
  const loopSteps = Math.round(frames / (o.stepSec * sr));
  const repeats = loopSteps >= cycleSteps && loopSteps % cycleSteps === 0 ? loopSteps / cycleSteps : 1;
  const levelOf = (vol: number) => vol / GUITAR_DEFAULT_VOLUME;

  if (s.electricOn && s.electricVol > 0 && bankCache.electric) {
    const bank = bankCache.electric;
    const evs1: PartEvent[] = [];
    const evs2: PartEvent[] = [];
    const thin = !!o.highLinesOn;
    for (let r = 0; r < repeats; r++) {
      for (const e of patterns.electricVoice1) {
        const hz = o.pitchHz(e[1], e[2]);
        evs1.push({
          pulse: e[0] + r * cycleSteps,
          hz,
          vel: e[3],
          sample: pickSample(bank, hz),
          shape: { gate: e[4] ? 0.07 : 0.11, release: 0.035, decayTau: null, lpHz: 2600, gain: 1 },
        });
      }
      // A slightly fuller answer on every 4th cycle, only when the loop holds whole groups of 4 cycles.
      const fuller = repeats % 4 === 0 && r % 4 === 3;
      for (const e of patterns.electricVoice2) {
        const top = e[2] >= 3;
        if (thin && top) continue; // keep Guitar 2 out of the high-line register
        const hz = o.pitchHz(e[1], e[2]);
        evs2.push({
          pulse: e[0] + r * cycleSteps,
          hz,
          vel: e[3] * (thin ? 0.7 : 1),
          sample: pickSample(bank, hz),
          shape: { gate: 0.17, release: 0.05, decayTau: null, lpHz: 3400, gain: 0.9 },
        });
      }
      if (fuller && !thin) {
        for (const e of patterns.electricVoice2Fuller ?? []) {
          const hz = o.pitchHz(e[1], e[2]);
          evs2.push({
            pulse: e[0] + r * cycleSteps,
            hz,
            vel: e[3],
            sample: pickSample(bank, hz),
            shape: { gate: 0.17, release: 0.05, decayTau: null, lpHz: 3400, gain: 0.9 },
          });
        }
      }
    }
    report.electricNotes = evs1.length + evs2.length;
    yield* renderElectricPair(evs1, evs2, levelOf(s.electricVol));
  }

  if (s.acousticOn && s.acousticVol > 0 && bankCache.acoustic) {
    const bank = bankCache.acoustic;
    const evs: PartEvent[] = [];
    for (let r = 0; r < repeats; r++) {
      for (const e of patterns.acoustic) {
        const hz = o.pitchHz(e[1], e[2]);
        const thumb = e[4] === 1;
        evs.push({
          pulse: e[0] + r * cycleSteps,
          hz,
          vel: e[3],
          sample: pickSample(bank, hz),
          shape: thumb
            ? { gate: null, release: 0, decayTau: 0.9, lpHz: 1800, gain: 0.8 }
            : { gate: null, release: 0, decayTau: 1.6, lpHz: null, gain: 0.85 },
        });
      }
    }
    report.acousticNotes = evs.length;
    yield* renderPart(evs, 0.28, levelOf(s.acousticVol));
  }

  // Only if the sum would clip: scale the whole loop down a little. Never touches the guitars-off path.
  let peak = 0;
  for (let i = 0; i < out.length; i++) {
    peak = Math.max(peak, Math.abs(out[i]));
    yield* maybeYield();
  }
  // 0.84 leaves room for inter-sample (true) peaks and MP3 overshoot, so guitar-on stays below 0 dBTP.
  const ceiling = GUITAR_PEAK_CEILING;
  if (peak > ceiling) {
    const k = ceiling / peak;
    for (let i = 0; i < out.length; i++) {
      out[i] *= k;
      yield* maybeYield();
    }
    report.trimmedDb = 20 * Math.log10(k);
  }
  return { pcm: out, url: yield* encodeLoopWavGen(out, sr), report };
}

/** Same 16-bit stereo WAV layout and tiling as the app's own song loops. */
export function encodeLoopWav(pcm: Float32Array, sampleRate: number): string {
  return runLoopGenSync(encodeLoopWavGen(pcm, sampleRate));
}

export function* encodeLoopWavGen(pcm: Float32Array, sampleRate: number): LoopGen<string> {
  const maybeYield = createSampleYielder();
  const frames = Math.floor(pcm.length / 2);
  const totalSec = frames / sampleRate;
  const wavRepeats = totalSec < 25 ? 6 : 3;
  const wavFrames = frames * wavRepeats;
  const wavValues = wavFrames * 2;
  const buffer = new ArrayBuffer(44 + wavValues * 2);
  const view = new DataView(buffer);
  const writeStr = (offset: number, str: string) => {
    for (let i = 0; i < str.length; i++) view.setUint8(offset + i, str.charCodeAt(i));
  };
  writeStr(0, "RIFF");
  view.setUint32(4, 36 + wavValues * 2, true);
  writeStr(8, "WAVE");
  writeStr(12, "fmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 2, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 4, true);
  view.setUint16(32, 4, true);
  view.setUint16(34, 16, true);
  writeStr(36, "data");
  view.setUint32(40, wavValues * 2, true);
  let idx = 44;
  for (let r = 0; r < wavRepeats; r++) {
    for (let i = 0; i < frames; i++) {
      const l = Math.max(-1, Math.min(1, pcm[i * 2]));
      const rr = Math.max(-1, Math.min(1, pcm[i * 2 + 1]));
      view.setInt16(idx, l < 0 ? l * 0x8000 : l * 0x7fff, true);
      view.setInt16(idx + 2, rr < 0 ? rr * 0x8000 : rr * 0x7fff, true);
      idx += 4;
      yield* maybeYield();
    }
  }
  return URL.createObjectURL(new Blob([buffer], { type: "audio/wav" }));
}
