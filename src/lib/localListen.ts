/**
 * On-device listening helpers. Audio stays in the browser; nothing is uploaded.
 */

export interface ListenSongHint {
  id: string;
  label: string;
  prog: string;
  degrees: number[];
}

export interface ListenMatch {
  songId: string;
  songLabel: string;
  tuningId: string;
  progression: string;
  confidence: number;
  keys: string[];
  notes: string[];
}

const NOTE_NAMES = ["C", "C#", "D", "Eb", "E", "F", "F#", "G", "G#", "A", "Bb", "B"];

export function hzToNoteName(hz: number): string {
  if (!(hz > 0)) return "";
  const midi = Math.round(69 + 12 * Math.log2(hz / 440));
  const pc = ((midi % 12) + 12) % 12;
  const oct = Math.floor(midi / 12) - 1;
  return `${NOTE_NAMES[pc]}${oct}`;
}

export function detectPitchHz(samples: Float32Array, sampleRate: number): number | null {
  if (samples.length < 1024 || sampleRate <= 0) return null;
  let rms = 0;
  for (let i = 0; i < samples.length; i++) rms += samples[i] * samples[i];
  rms = Math.sqrt(rms / samples.length);
  if (rms < 0.01) return null;

  const minHz = 80;
  const maxHz = 1200;
  const minLag = Math.floor(sampleRate / maxHz);
  const maxLag = Math.min(samples.length - 2, Math.floor(sampleRate / minHz));
  let bestLag = -1;
  let bestCorr = 0;
  for (let lag = minLag; lag <= maxLag; lag++) {
    let corr = 0;
    for (let i = 0; i < samples.length - lag; i++) corr += samples[i] * samples[i + lag];
    if (corr > bestCorr) {
      bestCorr = corr;
      bestLag = lag;
    }
  }
  if (bestLag <= 0) return null;
  return sampleRate / bestLag;
}

export function nearestKeyForHz(
  hz: number,
  keys: Array<{ id: string; hz: number }>
): { id: string; hz: number } | null {
  if (!(hz > 0) || keys.length === 0) return null;
  let best = keys[0];
  let bestDist = Infinity;
  for (const key of keys) {
    const dist = Math.abs(Math.log2(hz / key.hz));
    if (dist < bestDist) {
      best = key;
      bestDist = dist;
    }
  }
  return bestDist < 0.08 ? best : best;
}

export function matchSongFromPitchClasses(
  pitchClasses: number[],
  songs: ListenSongHint[],
  tuningId: string
): ListenMatch | null {
  if (pitchClasses.length === 0 || songs.length === 0) return null;
  const counts = new Array(7).fill(0);
  for (const pc of pitchClasses) counts[((pc % 7) + 7) % 7] += 1;
  let best = songs[0];
  let bestScore = -1;
  for (const song of songs) {
    let score = 0;
    for (const degree of song.degrees) score += counts[(degree - 1 + 7) % 7] ?? 0;
    if (score > bestScore) {
      best = song;
      bestScore = score;
    }
  }
  const confidence = Math.max(0.12, Math.min(0.96, bestScore / Math.max(1, pitchClasses.length)));
  return {
    songId: best.id,
    songLabel: best.label,
    tuningId,
    progression: best.prog,
    confidence,
    keys: [],
    notes: [],
  };
}

export async function decodeLocalMedia(file: File, ctx: AudioContext): Promise<AudioBuffer> {
  const bytes = await file.arrayBuffer();
  return ctx.decodeAudioData(bytes.slice(0));
}

export function collectBufferPitches(buffer: AudioBuffer, hop = 4096): number[] {
  const data = buffer.getChannelData(0);
  const hz: number[] = [];
  for (let start = 0; start + hop < data.length; start += hop) {
    const slice = data.subarray(start, start + hop);
    const pitch = detectPitchHz(slice, buffer.sampleRate);
    if (pitch) hz.push(pitch);
  }
  return hz;
}
