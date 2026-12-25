/**
 * Bira Flow lifecycle for the unified Mixing Station.
 * Pure state and scheduling helpers: Begin Bira, Gently Fade, Hard Return to Core, Finish Song.
 * None of these transitions may change the live song or root note.
 */

import { clampMixBpm, type MixShareState } from "./mixShare.ts";
import { returnToCoreMix } from "./williamVariations.ts";

export type BiraFlowId = "begin" | "fade" | "hard-return" | "finish";

export const BIRA_FLOW_LABEL: Record<BiraFlowId, string> = {
  begin: "Opening bira…",
  fade: "Fading to core…",
  "hard-return": "Returning to core…",
  finish: "Finishing cycle…",
};

export interface VoiceGainSnapshot {
  volumes: number[];
  enabled: boolean[];
  hoshoOn: boolean;
  hoshoVolume: number;
  ngomaOn: boolean;
  ngomaVolume: number;
  bpm: number;
}

export interface BiraClock {
  setTimeout: (fn: () => void, ms: number) => number;
  clearTimeout: (id: number) => void;
}

export interface BeginBiraSchedule {
  startBpm: number;
  bringM2At: number;
  hoshoAt: number;
  glideMs: number;
}

function cloneMix(state: MixShareState): MixShareState {
  return JSON.parse(JSON.stringify(state)) as MixShareState;
}

export function biraBarMs(bpm: number): number {
  return Math.max(400, Math.round((60000 / clampMixBpm(bpm)) * 4));
}

export const BEGIN_BPM_RATIO = 0.75;
export const BEGIN_BPM_FLOOR = 60;
export const FINISH_BPM_RATIO = 0.78;
export const FINISH_BPM_FLOOR = 58;

export function easedBeginBpm(targetBpm: number): number {
  const target = clampMixBpm(targetBpm);
  return clampMixBpm(Math.max(BEGIN_BPM_FLOOR, target * BEGIN_BPM_RATIO));
}

export function finishEaseBpm(targetBpm: number): number {
  const target = clampMixBpm(targetBpm);
  return clampMixBpm(Math.max(FINISH_BPM_FLOOR, target * FINISH_BPM_RATIO));
}

export function lerpBpm(fromBpm: number, toBpm: number, progress: number): number {
  const t = Math.max(0, Math.min(1, progress));
  return clampMixBpm(clampMixBpm(fromBpm) + (clampMixBpm(toBpm) - clampMixBpm(fromBpm)) * t);
}

export function climbDurationMs(targetBpm: number): number {
  const start = easedBeginBpm(targetBpm);
  const steps = Math.max(1, Math.round(Math.abs(clampMixBpm(targetBpm) - start) / 0.1));
  return Math.max(biraBarMs(targetBpm) * 3, steps * 40);
}

export function beginBiraSchedule(targetBpm: number): BeginBiraSchedule {
  const startBpm = easedBeginBpm(targetBpm);
  const bar = biraBarMs(startBpm);
  return {
    startBpm,
    bringM2At: bar * 2,
    hoshoAt: bar * 3,
    glideMs: climbDurationMs(targetBpm),
  };
}

export function liftedBiraFlow(savedFlow: number, progress: number): number {
  if (savedFlow < 34) return 0;
  return Math.max(0, Math.min(100, Math.round(savedFlow * Math.max(0, Math.min(1, progress)))));
}

export function fadeDurationMs(bpm: number): number {
  return biraBarMs(bpm) * 3;
}

export function finishDurationMs(bpm: number): number {
  return biraBarMs(bpm) * 2;
}

export function captureVoiceGains(state: MixShareState): VoiceGainSnapshot {
  return {
    volumes: state.slots.map((slot) => slot.volume),
    enabled: state.slots.map((slot) => slot.enabled),
    hoshoOn: state.hosho.on,
    hoshoVolume: state.hosho.volume,
    ngomaOn: state.ngoma.on,
    ngomaVolume: state.ngoma.volume,
    bpm: state.bpm,
  };
}

export function restoreVoiceGains(state: MixShareState, saved: VoiceGainSnapshot): MixShareState {
  const next = cloneMix(state);
  next.slots.forEach((slot, index) => {
    if (saved.volumes[index] !== undefined) slot.volume = saved.volumes[index];
  });
  next.hosho.volume = saved.hoshoVolume;
  next.ngoma.volume = saved.ngomaVolume;
  return next;
}

export function restoreVoiceSnapshot(state: MixShareState, saved: VoiceGainSnapshot): MixShareState {
  const next = restoreVoiceGains(state, saved);
  next.slots.forEach((slot, index) => {
    if (saved.enabled[index] !== undefined) slot.enabled = saved.enabled[index];
  });
  next.hosho.on = saved.hoshoOn;
  next.ngoma.on = saved.ngomaOn;
  next.bpm = saved.bpm;
  return next;
}

function lockRootAndSong(next: MixShareState, live: MixShareState): MixShareState {
  next.slots[0].song = live.slots[0].song;
  next.slots[0].tuning = live.slots[0].tuning;
  next.slots[0].root = live.slots[0].root;
  next.slots[0].linked = true;
  next.bpm = live.bpm;
  next.layout = live.layout;
  return next;
}

export function beginBiraOpeningState(live: MixShareState, saved: VoiceGainSnapshot): MixShareState {
  const next = cloneMix(live);
  const m1Gain = saved.volumes[0] > 0 ? saved.volumes[0] : 100;
  next.slots[0].enabled = true;
  next.slots[0].volume = Math.max(80, m1Gain);
  next.slots[0].offset = 0;
  next.slots[0].part = "kushaura";
  next.slots[1].enabled = false;
  next.slots[1].volume = 0;
  next.slots[1].offset = 0;
  for (let i = 2; i < next.slots.length; i++) {
    next.slots[i].enabled = false;
    next.slots[i].volume = saved.volumes[i] > 0 ? saved.volumes[i] : next.slots[i].volume;
    next.slots[i].offset = 0;
  }
  next.hosho.on = false;
  next.goLowHigh = 0;
  delete next.registerBaseline;
  next.bpm = easedBeginBpm(live.bpm);
  return lockRootAndSong(next, { ...live, bpm: next.bpm });
}

export function beginBiraBringM2(live: MixShareState, saved: VoiceGainSnapshot): MixShareState {
  const next = cloneMix(live);
  next.slots[1].enabled = true;
  next.slots[1].volume = saved.volumes[1] > 0 ? saved.volumes[1] : 60;
  next.slots[1].offset = 0;
  next.slots[1].part = "kutsinhira";
  next.slots[1].song = next.slots[0].song;
  next.slots[1].tuning = next.slots[0].tuning;
  next.slots[1].root = next.slots[0].root;
  next.slots[1].linked = true;
  return lockRootAndSong(next, live);
}

export function beginBiraBringHosho(live: MixShareState, saved: VoiceGainSnapshot, targetBpm: number): MixShareState {
  const next = cloneMix(live);
  next.hosho.on = true;
  next.hosho.pattern = "classic";
  next.hosho.volume = saved.hoshoVolume > 0 ? saved.hoshoVolume : 70;
  next.bpm = live.bpm;
  void targetBpm;
  return lockRootAndSong(next, live);
}

export function glideBpmToward(current: number, target: number): number {
  const from = clampMixBpm(current);
  const to = clampMixBpm(target);
  if (from === to) return to;
  const step = from < to ? 0.1 : -0.1;
  const next = clampMixBpm(from + step);
  if (step > 0 && next > to) return to;
  if (step < 0 && next < to) return to;
  return next;
}

export function fadeOuterVoices(live: MixShareState, saved: VoiceGainSnapshot, progress: number): MixShareState {
  const t = Math.max(0, Math.min(1, progress));
  const next = cloneMix(live);
  for (let i = 2; i < next.slots.length; i++) {
    const start = saved.volumes[i] ?? next.slots[i].volume;
    next.slots[i].volume = Math.round(start * (1 - t));
    if (saved.enabled[i]) next.slots[i].enabled = true;
  }
  if (t >= 0.5) {
    next.hosho.volume = Math.round(saved.hoshoVolume * (1 - (t - 0.5) * 2));
    next.ngoma.volume = saved.ngomaVolume * (1 - (t - 0.5) * 2);
  }
  next.goLowHigh = Math.round((live.goLowHigh ?? 0) * (1 - t));
  next.bpm = lerpBpm(live.bpm, saved.bpm, t);
  return lockRootAndSong(next, { ...live, bpm: next.bpm });
}

export function fadeToCoreComplete(live: MixShareState, saved: VoiceGainSnapshot): MixShareState {
  const restored = restoreVoiceGains(live, saved);
  const core = returnToCoreMix(restored);
  core.hosho.on = saved.hoshoOn;
  core.hosho.volume = saved.hoshoVolume;
  core.ngoma.on = saved.ngomaOn;
  core.ngoma.volume = saved.ngomaVolume;
  for (let i = 2; i < core.slots.length; i++) {
    core.slots[i].enabled = false;
    core.slots[i].volume = saved.volumes[i] > 0 ? saved.volumes[i] : core.slots[i].volume;
  }
  core.bpm = saved.bpm;
  return lockRootAndSong(core, { ...live, bpm: saved.bpm });
}

export function hardReturnToCoreState(live: MixShareState, saved?: VoiceGainSnapshot): MixShareState {
  const source = saved ? restoreVoiceGains(live, saved) : cloneMix(live);
  const core = returnToCoreMix(source);
  if (saved) {
    for (let i = 2; i < core.slots.length; i++) {
      core.slots[i].volume = saved.volumes[i] > 0 ? saved.volumes[i] : core.slots[i].volume;
    }
    core.hosho.volume = saved.hoshoVolume;
    core.ngoma.volume = saved.ngomaVolume;
    core.bpm = saved.bpm;
  }
  return lockRootAndSong(core, { ...live, bpm: saved?.bpm ?? live.bpm });
}

export function finishSongDropOuter(live: MixShareState, saved: VoiceGainSnapshot, progress: number): MixShareState {
  const next = fadeOuterVoices(live, saved, progress);
  next.bpm = lerpBpm(saved.bpm, finishEaseBpm(saved.bpm), progress);
  if (progress >= 0.7) {
    next.slots[1].volume = Math.round((saved.volumes[1] || next.slots[1].volume) * (1 - (progress - 0.7) / 0.3));
  }
  return lockRootAndSong(next, { ...live, bpm: next.bpm });
}

export function finishSongRingOut(live: MixShareState, saved: VoiceGainSnapshot, progress: number): MixShareState {
  const next = cloneMix(live);
  const m1 = saved.volumes[0] > 0 ? saved.volumes[0] : 100;
  next.slots[0].volume = Math.round(m1 * (1 - Math.max(0, Math.min(1, progress))));
  next.slots[1].enabled = false;
  next.slots[1].volume = 0;
  next.hosho.on = false;
  next.ngoma.on = false;
  next.bpm = finishEaseBpm(saved.bpm);
  return lockRootAndSong(next, { ...live, bpm: next.bpm });
}

export function finishSongRestoredState(live: MixShareState, saved: VoiceGainSnapshot): MixShareState {
  const next = restoreVoiceSnapshot(live, saved);
  return lockRootAndSong(next, { ...live, bpm: saved.bpm });
}

export function createBiraFlowController(clock: BiraClock = {
  setTimeout: (fn, ms) => window.setTimeout(fn, ms) as unknown as number,
  clearTimeout: (id) => window.clearTimeout(id),
}) {
  let generation = 0;
  const timers = new Set<number>();

  const clearTimers = () => {
    for (const id of timers) clock.clearTimeout(id);
    timers.clear();
  };

  return {
    start(steps: Array<{ atMs: number; run: () => void }>): number {
      clearTimers();
      const token = ++generation;
      for (const step of steps) {
        const id = clock.setTimeout(() => {
          timers.delete(id);
          if (token !== generation) return;
          step.run();
        }, Math.max(0, step.atMs));
        timers.add(id);
      }
      return token;
    },
    cancel(): void {
      generation += 1;
      clearTimers();
    },
    pendingCount(): number {
      return timers.size;
    },
    currentGeneration(): number {
      return generation;
    },
    isCurrent(token: number): boolean {
      return token === generation;
    },
  };
}

export function rootsUnchanged(before: MixShareState, after: MixShareState): boolean {
  return before.slots[0].root === after.slots[0].root && before.slots[0].song === after.slots[0].song;
}
