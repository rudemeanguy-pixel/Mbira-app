/**
 * v1 synthesized ngoma accompaniment for Playable Mbira.
 *
 * Honest scope:
 *  - Voices are generated in software. No CC0 Zimbabwean ngoma recording is
 *    available yet, and no conga, bongo, djembe, darbuka, or other
 *    non-Zimbabwean drum sample is used.
 *  - Frequency choices (~95 Hz, ~170 Hz, 320–420 Hz) are design choices for
 *    this synthesizer, not measured drum tunings.
 *  - The only v1 pattern, `soft_pulse`, is a placeholder guide pulse. It is
 *    not a transcription from a master drummer and is not mhande, dinhe,
 *    dandanda, or jiti dance-drumming.
 *
 * Nothing here sounds unless ngoma is switched on, so with ngoma off the
 * song loop stays exactly the incoming buffer.
 */

export type NgomaVoice = "low" | "mid" | "low_high";
export type NgomaPatternId = "soft_pulse";
export type NgomaHitKind = "rest" | "low" | "mid" | "slap";

export interface NgomaSettings {
  on: boolean;
  /** Linear mix level, 0–1. Factory 0.35 sits quietly beneath hosho. */
  volume: number;
  voice: NgomaVoice;
  pattern: NgomaPatternId;
  /** Hit-start offset versus the pulse grid, −15…+25 ms. */
  pocketMs: number;
}

export const NGOMA_STORAGE_KEY = "mbira-app.ngoma.v1";
export const NGOMA_DEFAULT_VOLUME = 0.35;
export const NGOMA_POCKET_MIN_MS = -15;
export const NGOMA_POCKET_MAX_MS = 25;
export const NGOMA_CYCLE_PULSES = 12;
export const NGOMA_VOICES: readonly NgomaVoice[] = ["low", "mid", "low_high"];
export const NGOMA_PATTERNS: readonly NgomaPatternId[] = ["soft_pulse"];

export const NGOMA_FACTORY: NgomaSettings = {
  on: false,
  volume: NGOMA_DEFAULT_VOLUME,
  voice: "low_high",
  pattern: "soft_pulse",
  pocketMs: 0,
};

export const NGOMA_SOURCE_LABEL =
  "Synthesized ngoma (no CC0 Zimbabwean ngoma recording available yet)";
export const NGOMA_PATTERN_LABEL = "Soft pulse (placeholder — not a transcription)";
export const NGOMA_HONEST_NOTE =
  "Synthesized ngoma (no CC0 Zimbabwean ngoma recording available yet). Placeholder guide pulse — not a traditional transcription.";

export const NGOMA_VOICE_LABELS: Record<NgomaVoice, string> = {
  low: "Low (mutumba-style)",
  mid: "Mid open",
  low_high: "Low + high response",
};

/** Design-choice fundamentals, not measured drum tunings. */
export const NGOMA_LOW_HZ = 95;
export const NGOMA_MID_HZ = 170;
export const NGOMA_BODY_HZ = 210;
export const NGOMA_SLAP_HZ_MIN = 320;
export const NGOMA_SLAP_HZ_MAX = 420;

export interface NgomaHit {
  pulse: number;
  kind: Exclude<NgomaHitKind, "rest">;
  gain: number;
}

export interface MixNgomaOptions {
  settings: NgomaSettings;
  sampleRate: number;
  stepSec: number;
  pulseCount: number;
  /** Song loops are interleaved stereo. Tests may pass a mono buffer. */
  interleaved?: boolean;
}

const TWO_PI = Math.PI * 2;

function clamp(n: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, n));
}

function clampVolume(value: unknown, fallback: number): number {
  const n = typeof value === "number" ? value : typeof value === "string" && value.trim() !== "" ? Number(value) : NaN;
  if (!Number.isFinite(n)) return fallback;
  // Accept 0–1 storage and 0–100 UI/share values.
  const unit = n > 1 ? n / 100 : n;
  return Math.round(clamp(unit, 0, 1) * 1000) / 1000;
}

function clampPocket(value: unknown, fallback: number): number {
  const n = typeof value === "number" ? value : typeof value === "string" && value.trim() !== "" ? Number(value) : NaN;
  if (!Number.isFinite(n)) return fallback;
  return Math.round(clamp(n, NGOMA_POCKET_MIN_MS, NGOMA_POCKET_MAX_MS));
}

function pickVoice(value: unknown, fallback: NgomaVoice): NgomaVoice {
  return typeof value === "string" && (NGOMA_VOICES as readonly string[]).includes(value)
    ? (value as NgomaVoice)
    : fallback;
}

function pickPattern(value: unknown, fallback: NgomaPatternId): NgomaPatternId {
  return typeof value === "string" && (NGOMA_PATTERNS as readonly string[]).includes(value)
    ? (value as NgomaPatternId)
    : fallback;
}

export function sanitizeNgomaSettings(raw: unknown): NgomaSettings {
  if (!raw || typeof raw !== "object") return { ...NGOMA_FACTORY };
  const r = raw as Record<string, unknown>;
  return {
    on: r.on === true,
    volume: clampVolume(r.volume, NGOMA_DEFAULT_VOLUME),
    voice: pickVoice(r.voice, NGOMA_FACTORY.voice),
    pattern: pickPattern(r.pattern, NGOMA_FACTORY.pattern),
    pocketMs: clampPocket(r.pocketMs, NGOMA_FACTORY.pocketMs),
  };
}

export function ngomaSettingsEqual(a: NgomaSettings, b: NgomaSettings): boolean {
  return (
    a.on === b.on &&
    a.volume === b.volume &&
    a.voice === b.voice &&
    a.pattern === b.pattern &&
    a.pocketMs === b.pocketMs
  );
}

export function ngomaIsFactory(s: NgomaSettings): boolean {
  return ngomaSettingsEqual(sanitizeNgomaSettings(s), NGOMA_FACTORY);
}

export function ngomaIsAudible(s: NgomaSettings): boolean {
  return s.on === true && s.volume > 0.001;
}

/** Cache-key fragment. Always present so toggling ngoma rebuilds the loop. */
export function ngomaStateKey(s: NgomaSettings): string {
  const clean = sanitizeNgomaSettings(s);
  return `ng:${clean.on ? 1 : 0}:${clean.volume}:${clean.voice}:${clean.pattern}:${clean.pocketMs}`;
}

export function loadNgomaSettings(): NgomaSettings {
  if (typeof window === "undefined") return { ...NGOMA_FACTORY };
  try {
    const raw = window.localStorage.getItem(NGOMA_STORAGE_KEY);
    if (raw == null || raw.trim() === "") return { ...NGOMA_FACTORY };
    return sanitizeNgomaSettings(JSON.parse(raw));
  } catch {
    return { ...NGOMA_FACTORY };
  }
}

export function saveNgomaSettings(s: NgomaSettings): void {
  if (typeof window === "undefined") return;
  try {
    const clean = sanitizeNgomaSettings(s);
    if (ngomaIsFactory(clean)) {
      window.localStorage.removeItem(NGOMA_STORAGE_KEY);
      return;
    }
    window.localStorage.setItem(NGOMA_STORAGE_KEY, JSON.stringify(clean));
  } catch {
    // Private mode / quota: keep the in-memory session working.
  }
}

export function clearNgomaSettings(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(NGOMA_STORAGE_KEY);
  } catch {
    // ignore
  }
}

/**
 * One 12-pulse placeholder cycle. Repeats across the 48-pulse mbira grid.
 * Downbeats sit on pulses 0, 3, 6, 9. This is not a traditional transcription.
 */
export function softPulseHits(voice: NgomaVoice): readonly NgomaHit[] {
  if (voice === "low") {
    return [
      { pulse: 0, kind: "low", gain: 1 },
      { pulse: 3, kind: "low", gain: 0.62 },
      { pulse: 6, kind: "low", gain: 0.92 },
      { pulse: 9, kind: "low", gain: 0.58 },
    ];
  }
  if (voice === "mid") {
    return [
      { pulse: 0, kind: "mid", gain: 0.9 },
      { pulse: 3, kind: "mid", gain: 0.7 },
      { pulse: 6, kind: "mid", gain: 0.84 },
      { pulse: 9, kind: "mid", gain: 0.66 },
    ];
  }
  return [
    { pulse: 0, kind: "low", gain: 1 },
    { pulse: 3, kind: "mid", gain: 0.7 },
    { pulse: 6, kind: "low", gain: 0.92 },
    { pulse: 9, kind: "mid", gain: 0.66 },
    // Occasional soft muted/slap on the answering high drum, every other cycle.
    { pulse: 9, kind: "slap", gain: 0.28 },
  ];
}

export function ngomaHitsAt(settings: NgomaSettings, pulseIdx: number): NgomaHit[] {
  const cycle = ((pulseIdx % NGOMA_CYCLE_PULSES) + NGOMA_CYCLE_PULSES) % NGOMA_CYCLE_PULSES;
  const phrase = Math.floor(Math.max(0, pulseIdx) / NGOMA_CYCLE_PULSES);
  return softPulseHits(settings.voice).filter((hit) => {
    if (hit.pulse !== cycle) return false;
    if (hit.kind === "slap") return phrase % 2 === 1;
    return true;
  });
}

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function onePoleBandpass(input: Float32Array, freq: number, q: number, sampleRate: number): Float32Array {
  const w0 = (TWO_PI * freq) / sampleRate;
  const alpha = Math.sin(w0) / (2 * Math.max(0.2, q));
  const b0 = alpha;
  const b1 = 0;
  const b2 = -alpha;
  const a0 = 1 + alpha;
  const a1 = -2 * Math.cos(w0);
  const a2 = 1 - alpha;
  const out = new Float32Array(input.length);
  let x1 = 0;
  let x2 = 0;
  let y1 = 0;
  let y2 = 0;
  for (let i = 0; i < input.length; i++) {
    const x0 = input[i];
    const y0 = (b0 / a0) * x0 + (b1 / a0) * x1 + (b2 / a0) * x2 - (a1 / a0) * y1 - (a2 / a0) * y2;
    out[i] = y0;
    x2 = x1;
    x1 = x0;
    y2 = y1;
    y1 = y0;
  }
  return out;
}

function triangle(phase: number): number {
  const p = phase - Math.floor(phase);
  return p < 0.5 ? 4 * p - 1 : 3 - 4 * p;
}

function renderLowDrum(sampleRate: number, seed: number): Float32Array {
  const duration = 0.42;
  const n = Math.max(1, Math.floor(sampleRate * duration));
  const raw = new Float32Array(n);
  const noise = new Float32Array(n);
  const rand = mulberry32(seed);
  let phase = 0;
  for (let i = 0; i < n; i++) {
    const t = i / sampleRate;
    const drop = t < 0.055 ? 1 - 0.2 * (t / 0.055) : 0.8;
    const freq = NGOMA_LOW_HZ * drop;
    phase += freq / sampleRate;
    const env = Math.exp(-t / 0.35);
    const attack = t < 0.004 ? t / 0.004 : 1;
    const body = 0.72 * Math.sin(TWO_PI * phase) + 0.28 * triangle(phase);
    raw[i] = body * env * attack;
    const skinEnv = t < 0.018 ? Math.exp(-t / 0.007) : 0;
    noise[i] = (rand() * 2 - 1) * skinEnv;
  }
  const body = onePoleBandpass(raw, NGOMA_BODY_HZ, 1.15, sampleRate);
  const skin = onePoleBandpass(noise, 780, 0.7, sampleRate);
  const out = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const fade = i > n - 48 ? (n - i) / 48 : 1;
    out[i] = clamp((raw[i] * 0.78 + body[i] * 0.34 + skin[i] * 0.16) * fade, -1, 1);
  }
  return out;
}

function renderMidDrum(sampleRate: number, seed: number): Float32Array {
  const duration = 0.26;
  const n = Math.max(1, Math.floor(sampleRate * duration));
  const raw = new Float32Array(n);
  const noise = new Float32Array(n);
  const rand = mulberry32(seed);
  let phase = 0;
  for (let i = 0; i < n; i++) {
    const t = i / sampleRate;
    const drop = t < 0.04 ? 1 - 0.08 * (t / 0.04) : 0.92;
    const freq = NGOMA_MID_HZ * drop;
    phase += freq / sampleRate;
    const env = Math.exp(-t / 0.2);
    const attack = t < 0.003 ? t / 0.003 : 1;
    raw[i] = (0.82 * Math.sin(TWO_PI * phase) + 0.18 * triangle(phase)) * env * attack;
    const skinEnv = t < 0.012 ? Math.exp(-t / 0.005) : 0;
    noise[i] = (rand() * 2 - 1) * skinEnv * 0.7;
  }
  const skin = onePoleBandpass(noise, 980, 0.8, sampleRate);
  const out = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const fade = i > n - 36 ? (n - i) / 36 : 1;
    out[i] = clamp((raw[i] * 0.9 + skin[i] * 0.12) * fade, -1, 1);
  }
  return out;
}

function renderSlap(sampleRate: number, seed: number): Float32Array {
  const duration = 0.072;
  const n = Math.max(1, Math.floor(sampleRate * duration));
  const noise = new Float32Array(n);
  const rand = mulberry32(seed);
  const center = (NGOMA_SLAP_HZ_MIN + NGOMA_SLAP_HZ_MAX) / 2;
  for (let i = 0; i < n; i++) {
    const t = i / sampleRate;
    const env = Math.exp(-t / 0.018);
    const click = t < 0.0025 ? (1 - t / 0.0025) * 0.55 : 0;
    noise[i] = ((rand() * 2 - 1) * env + click) * (t < 0.0015 ? t / 0.0015 : 1);
  }
  const filtered = onePoleBandpass(noise, center, 1.4, sampleRate);
  const out = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const fade = i > n - 16 ? (n - i) / 16 : 1;
    out[i] = clamp(filtered[i] * 1.35 * fade, -1, 1);
  }
  return out;
}

const hitCache = new Map<string, Float32Array>();

export function synthesizeNgomaHit(
  kind: Exclude<NgomaHitKind, "rest">,
  sampleRate: number,
  seed = 1
): Float32Array {
  const key = `${kind}|${sampleRate}|${seed}`;
  const cached = hitCache.get(key);
  if (cached) return cached;
  const rendered =
    kind === "low" ? renderLowDrum(sampleRate, seed) : kind === "mid" ? renderMidDrum(sampleRate, seed) : renderSlap(sampleRate, seed);
  hitCache.set(key, rendered);
  return rendered;
}

function writeMonoWav(samples: Float32Array, sampleRate: number): ArrayBuffer {
  const numSamples = samples.length;
  const buffer = new ArrayBuffer(44 + numSamples * 2);
  const view = new DataView(buffer);
  const writeStr = (offset: number, str: string) => {
    for (let i = 0; i < str.length; i++) view.setUint8(offset + i, str.charCodeAt(i));
  };
  writeStr(0, "RIFF");
  view.setUint32(4, 36 + numSamples * 2, true);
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
  view.setUint32(40, numSamples * 2, true);
  for (let i = 0; i < numSamples; i++) {
    const s = clamp(samples[i], -1, 1);
    view.setInt16(44 + i * 2, Math.round(s * 32767), true);
  }
  return buffer;
}

/** Solo-player WAV, mirroring the hosho one-hit blob URLs. */
export function buildNgomaWavUrl(kind: Exclude<NgomaHitKind, "rest">, sampleRate = 22050): string {
  const samples = synthesizeNgomaHit(kind, sampleRate, kind === "low" ? 11 : kind === "mid" ? 23 : 37);
  const buffer = writeMonoWav(samples, sampleRate);
  return URL.createObjectURL(new Blob([buffer], { type: "audio/wav" }));
}

function encodeStereoLoopWav(pcm: Float32Array, sampleRate: number): string {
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
      const l = clamp(pcm[i * 2], -1, 1);
      const rr = clamp(pcm[i * 2 + 1], -1, 1);
      view.setInt16(idx, l < 0 ? l * 0x8000 : l * 0x7fff, true);
      view.setInt16(idx + 2, rr < 0 ? rr * 0x8000 : rr * 0x7fff, true);
      idx += 4;
    }
  }
  return URL.createObjectURL(new Blob([buffer], { type: "audio/wav" }));
}

function wrapIndex(index: number, length: number): number {
  return ((index % length) + length) % length;
}

/**
 * Mix synthesized ngoma into a finished loop buffer.
 * When ngoma is off, the input buffer is returned unchanged.
 * Hit starts follow `sIdx * stepSec`, then `pocketMs`, with circular wrap.
 */
export function mixNgomaIntoBuffer(buffer: Float32Array, options: MixNgomaOptions): Float32Array {
  const settings = sanitizeNgomaSettings(options.settings);
  if (!ngomaIsAudible(settings)) return buffer;

  const interleaved = options.interleaved !== false;
  const sampleRate = options.sampleRate > 0 ? options.sampleRate : 22050;
  const frames = interleaved ? Math.floor(buffer.length / 2) : buffer.length;
  if (frames <= 0) return buffer;
  const out = new Float32Array(buffer);
  const pulseCount = Math.max(1, Math.round(options.pulseCount));
  const pocketSamples = Math.round((settings.pocketMs / 1000) * sampleRate);
  const level = settings.volume * 0.42;

  for (let sIdx = 0; sIdx < pulseCount; sIdx++) {
    const hits = ngomaHitsAt(settings, sIdx);
    if (hits.length === 0) continue;
    const startSample = Math.floor(sIdx * options.stepSec * sampleRate) + pocketSamples;
    for (const hit of hits) {
      const seed = (hit.kind === "low" ? 11 : hit.kind === "mid" ? 23 : 37) + sIdx * 17;
      const wave = synthesizeNgomaHit(hit.kind, sampleRate, seed);
      const gain = hit.gain * level * (hit.kind === "slap" ? 0.55 : hit.kind === "mid" ? 0.78 : 1);
      for (let i = 0; i < wave.length; i++) {
        const pos = wrapIndex(startSample + i, frames);
        const sample = wave[i] * gain;
        if (interleaved) {
          out[pos * 2] = clamp(out[pos * 2] + sample, -1, 1);
          out[pos * 2 + 1] = clamp(out[pos * 2 + 1] + sample, -1, 1);
        } else {
          out[pos] = clamp(out[pos] + sample, -1, 1);
        }
      }
    }
  }
  return out;
}

/** Mix ngoma onto a finished stereo song loop and rebuild the WAV URL. */
export function mixNgomaIntoLoop(
  pcm: Float32Array,
  options: Omit<MixNgomaOptions, "interleaved">
): { pcm: Float32Array; url: string } {
  const mixed = mixNgomaIntoBuffer(pcm, { ...options, interleaved: true });
  return { pcm: mixed, url: encodeStereoLoopWav(mixed, options.sampleRate) };
}

export function ngomaDisclosureBadge(settings: NgomaSettings): { badge: string; active: boolean } {
  if (!ngomaIsAudible(settings)) return { badge: "Off", active: false };
  if (settings.voice === "low_high") return { badge: "Low + high", active: true };
  return { badge: "Soft pulse", active: true };
}
