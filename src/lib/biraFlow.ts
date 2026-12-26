/**
 * Bira Flow lifecycle for the unified Mixing Station.
 * Pure state and scheduling helpers: Begin Bira, Gently Fade, Hard Return to Core, Finish Song.
 * None of these transitions may change the live song or root note.
 */

import { clampMixBpm, MIX_BPM_MIN, type MixShareState } from "./mixShare.ts";
import { applyCoordinatedHighCap, applyGoLowHigh, returnToCoreMix } from "./williamVariations.ts";

export type BiraFlowId = "begin" | "fade" | "hard-return" | "finish";

export function biraFlowToggleAction(
  active: BiraFlowId | null,
  clicked: "begin" | "fade" | "finish"
): "start" | "stop" {
  return active === clicked ? "stop" : "start";
}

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
  cycleMs: number;
  cycles: number;
  cycleBpms: number[];
}

export const BIRA_CYCLE_PULSES = 48;
export const BIRA_PHRASE_PULSES = 12;
export const BEGIN_BIRA_CYCLES = 7;
export const BEGIN_BIRA_HOLD_CYCLES = 3;
export const BEGIN_BPM_RATIO = 0.81;
export const BEGIN_BPM_FLOOR = 60;
export const BEGIN_SLOW_TARGET = 74;
export const FINISH_BPM_RATIO = 0.78;
export const FINISH_BPM_FLOOR = 58;
export const FADE_CYCLES = 2;
export const FINISH_DROP_CYCLES = 2;
export const FINISH_RING_CYCLES = 1;

function cloneMix(state: MixShareState): MixShareState {
  return JSON.parse(JSON.stringify(state)) as MixShareState;
}

export function biraPulseMs(bpm: number): number {
  return Math.max(80, (60000 / clampMixBpm(bpm)) * 0.5);
}

export function biraCycleMs(bpm: number): number {
  return Math.max(400, Math.round(biraPulseMs(bpm) * BIRA_CYCLE_PULSES));
}

export function biraPhraseMs(bpm: number): number {
  return Math.max(200, Math.round(biraPulseMs(bpm) * BIRA_PHRASE_PULSES));
}

export function biraBarMs(bpm: number): number {
  return Math.max(400, Math.round((60000 / clampMixBpm(bpm)) * 4));
}

export function easeInOutSCurve(progress: number): number {
  const t = Math.max(0, Math.min(1, progress));
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

export function easedBeginBpm(targetBpm: number): number {
  const target = clampMixBpm(targetBpm);
  const proportional = Math.round(target * BEGIN_BPM_RATIO);
  if (target <= BEGIN_SLOW_TARGET) {
    const floor = Math.min(BEGIN_BPM_FLOOR, target);
    const start = clampMixBpm(Math.min(target, Math.max(proportional, floor)));
    if (start >= target) {
      const slightlyBelow = clampMixBpm(Math.max(MIX_BPM_MIN, target - Math.max(2, Math.round(target * 0.04))));
      return slightlyBelow < target ? slightlyBelow : target;
    }
    return start;
  }
  const start = clampMixBpm(Math.max(BEGIN_BPM_FLOOR, proportional));
  return start >= target ? target : start;
}

export function finishEaseBpm(targetBpm: number): number {
  const target = clampMixBpm(targetBpm);
  return clampMixBpm(Math.max(FINISH_BPM_FLOOR, target * FINISH_BPM_RATIO));
}

export function lerpBpm(fromBpm: number, toBpm: number, progress: number): number {
  const t = Math.max(0, Math.min(1, progress));
  return clampMixBpm(clampMixBpm(fromBpm) + (clampMixBpm(toBpm) - clampMixBpm(fromBpm)) * t);
}

export function easedBpm(fromBpm: number, toBpm: number, progress: number): number {
  return lerpBpm(fromBpm, toBpm, easeInOutSCurve(progress));
}

export function beginBiraBpmAtCycle(targetBpm: number, cycleIndex: number, totalCycles = BEGIN_BIRA_CYCLES): number {
  const start = easedBeginBpm(targetBpm);
  const target = clampMixBpm(targetBpm);
  if (start === target) return target;
  const hold = Math.min(BEGIN_BIRA_HOLD_CYCLES, Math.max(1, totalCycles - 1));
  if (cycleIndex <= hold) return start;
  if (cycleIndex >= totalCycles) return target;
  const t = (cycleIndex - hold) / (totalCycles - hold);
  return easedBpm(start, target, t);
}

export function beginBiraCycleBpms(targetBpm: number, totalCycles = BEGIN_BIRA_CYCLES): number[] {
  return Array.from({ length: totalCycles + 1 }, (_, cycle) => beginBiraBpmAtCycle(targetBpm, cycle, totalCycles));
}

export function beginBiraPhraseBpm(targetBpm: number, phraseIndex: number, totalCycles = BEGIN_BIRA_CYCLES): number {
  const phrasesPerCycle = BIRA_CYCLE_PULSES / BIRA_PHRASE_PULSES;
  const cycle = phraseIndex / phrasesPerCycle;
  const whole = Math.floor(cycle);
  const frac = cycle - whole;
  const from = beginBiraBpmAtCycle(targetBpm, whole, totalCycles);
  const to = beginBiraBpmAtCycle(targetBpm, Math.min(totalCycles, whole + 1), totalCycles);
  return easedBpm(from, to, frac);
}

export function climbDurationMs(targetBpm: number): number {
  const bpms = beginBiraCycleBpms(targetBpm);
  let total = 0;
  for (let cycle = 0; cycle < BEGIN_BIRA_CYCLES; cycle++) {
    total += biraCycleMs(bpms[cycle] ?? easedBeginBpm(targetBpm));
  }
  return total;
}

export function beginBiraSchedule(targetBpm: number): BeginBiraSchedule {
  const startBpm = easedBeginBpm(targetBpm);
  const cycleBpms = beginBiraCycleBpms(targetBpm);
  let bringM2At = 0;
  let hoshoAt = 0;
  for (let cycle = 0; cycle < 2; cycle++) bringM2At += biraCycleMs(cycleBpms[cycle] ?? startBpm);
  hoshoAt = bringM2At + biraCycleMs(cycleBpms[2] ?? startBpm);
  return {
    startBpm,
    bringM2At,
    hoshoAt,
    glideMs: climbDurationMs(targetBpm),
    cycleMs: biraCycleMs(startBpm),
    cycles: BEGIN_BIRA_CYCLES,
    cycleBpms,
  };
}

export function liftedBiraFlow(savedFlow: number, progress: number): number {
  if (savedFlow < 34) return 0;
  return Math.max(0, Math.min(100, Math.round(savedFlow * Math.max(0, Math.min(1, progress)))));
}

export function fadeDurationMs(bpm: number): number {
  return biraCycleMs(bpm) * FADE_CYCLES;
}

export function finishDurationMs(bpm: number): number {
  return biraCycleMs(bpm) * FINISH_DROP_CYCLES;
}

export function finishRingMs(bpm: number): number {
  return biraCycleMs(bpm) * FINISH_RING_CYCLES;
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

function fadeVolume(saved: number, progress: number): number {
  return Math.round(Math.max(0, saved) * Math.max(0, Math.min(1, progress)));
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
  next.hosho.volume = saved.hoshoVolume;
  next.ngoma.on = false;
  next.goLowHigh = 0;
  delete next.registerBaseline;
  next.variation = { ...next.variation, highLines: false };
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
  next.hosho.volume = saved.hoshoVolume;
  next.hosho.on = saved.hoshoOn;
  next.bpm = live.bpm;
  void targetBpm;
  return lockRootAndSong(next, live);
}

function savedOuterIndexes(saved: VoiceGainSnapshot): number[] {
  const indexes: number[] = [];
  for (let i = 2; i < saved.enabled.length; i++) {
    if (saved.enabled[i]) indexes.push(i);
  }
  return indexes;
}

export function beginBiraStateAtCycle(
  live: MixShareState,
  savedMix: MixShareState,
  saved: VoiceGainSnapshot,
  cycleIndex: number
): MixShareState {
  const next = beginBiraOpeningState({ ...live, bpm: saved.bpm }, saved);
  next.hosho.pattern = savedMix.hosho.pattern;
  next.hosho.buzz = savedMix.hosho.buzz;
  next.hosho.volume = saved.hoshoVolume;
  next.bpm = beginBiraBpmAtCycle(saved.bpm, cycleIndex);

  if (cycleIndex >= 2) {
    const m2 = beginBiraBringM2(next, saved);
    next.slots[1] = m2.slots[1];
    if (cycleIndex === 2) next.slots[1].volume = fadeVolume(saved.volumes[1] > 0 ? saved.volumes[1] : 60, 0.55);
  }

  if (cycleIndex >= 3) {
    if (saved.hoshoOn) {
      next.hosho.on = true;
      next.hosho.volume = cycleIndex === 3 ? fadeVolume(saved.hoshoVolume > 0 ? saved.hoshoVolume : 70, 0.45) : saved.hoshoVolume;
    } else {
      next.hosho.on = false;
      next.hosho.volume = saved.hoshoVolume;
    }
    if (saved.ngomaOn) {
      next.ngoma.on = true;
      next.ngoma.volume = cycleIndex === 3 ? saved.ngomaVolume * 0.5 : saved.ngomaVolume;
    } else {
      next.ngoma.on = false;
    }
  }

  const extras = savedOuterIndexes(saved);
  if (cycleIndex >= 4) {
    const entered = Math.min(extras.length, (cycleIndex - 3) * 2);
    extras.forEach((index, order) => {
      if (order >= entered) {
        next.slots[index].enabled = false;
        return;
      }
      next.slots[index] = { ...savedMix.slots[index] };
      if (next.slots[index].linked) {
        next.slots[index].song = next.slots[0].song;
        next.slots[index].tuning = next.slots[0].tuning;
        next.slots[index].root = next.slots[0].root;
      }
      next.slots[index].enabled = true;
      const justEntered = order >= entered - 2 && cycleIndex < BEGIN_BIRA_CYCLES;
      next.slots[index].volume = justEntered
        ? fadeVolume(saved.volumes[index] > 0 ? saved.volumes[index] : next.slots[index].volume, 0.6)
        : saved.volumes[index] > 0
          ? saved.volumes[index]
          : next.slots[index].volume;
    });
  }

  const bloomStart = 4;
  const bloom = cycleIndex <= bloomStart ? 0 : Math.min(1, (cycleIndex - bloomStart) / (BEGIN_BIRA_CYCLES - bloomStart));
  const easedBloom = easeInOutSCurve(bloom);
  next.variation = {
    ...savedMix.variation,
    highLines: easedBloom >= 0.85 ? savedMix.variation.highLines : false,
  };
  const targetGo = savedMix.goLowHigh ?? 0;
  next.goLowHigh = Math.round(targetGo * easedBloom);
  const withRegister =
    next.goLowHigh === 0
      ? next
      : applyGoLowHigh(next, next.goLowHigh, savedMix.registerBaseline ?? next.slots.map((slot) => slot.offset));
  withRegister.bpm = next.bpm;
  return applyCoordinatedHighCap(lockRootAndSong(withRegister, { ...live, bpm: next.bpm }));
}

export function beginBiraLiveBlendState(
  live: MixShareState,
  savedMix: MixShareState,
  cycleIndex: number
): MixShareState {
  const next = cloneMix(live);
  const progress = Math.max(0, Math.min(1, cycleIndex / BEGIN_BIRA_CYCLES));
  const eased = easeInOutSCurve(progress);

  next.slots.forEach((slot, index) => {
    const liveSlot = live.slots[index];
    if (liveSlot.enabled && liveSlot.volume > 0) {
      slot.enabled = true;
      slot.volume = Math.max(slot.volume, liveSlot.volume);
    }
  });

  if (cycleIndex >= 2) {
    savedMix.slots.forEach((savedSlot, index) => {
      if (!savedSlot.enabled || savedSlot.volume <= 0) return;
      if (live.slots[index].enabled && live.slots[index].volume > 0) return;
      next.slots[index] = { ...savedSlot };
      if (next.slots[index].linked) {
        next.slots[index].song = next.slots[0].song;
        next.slots[index].tuning = next.slots[0].tuning;
        next.slots[index].root = next.slots[0].root;
      }
      next.slots[index].enabled = true;
      next.slots[index].volume = Math.max(
        live.slots[index].volume,
        Math.round((savedSlot.volume > 0 ? savedSlot.volume : 60) * Math.max(0.35, eased))
      );
    });
  }

  if (live.hosho.on) {
    next.hosho.on = true;
    next.hosho.volume = Math.max(live.hosho.volume, savedMix.hosho.volume, next.hosho.volume);
    next.hosho.pattern = live.hosho.pattern;
    next.hosho.buzz = live.hosho.buzz;
  } else if (savedMix.hosho.on && cycleIndex >= 3) {
    next.hosho.on = true;
    next.hosho.pattern = savedMix.hosho.pattern;
    next.hosho.buzz = savedMix.hosho.buzz;
    next.hosho.volume = Math.max(live.hosho.volume, Math.round((savedMix.hosho.volume || 70) * Math.max(0.4, eased)));
  }

  if (live.ngoma.on) {
    next.ngoma.on = true;
    next.ngoma.volume = Math.max(live.ngoma.volume, savedMix.ngoma.volume, next.ngoma.volume);
  } else if (savedMix.ngoma.on && cycleIndex >= 3) {
    next.ngoma.on = true;
    next.ngoma.volume = Math.max(live.ngoma.volume, savedMix.ngoma.volume * Math.max(0.4, eased));
  }

  next.bpm = live.bpm;
  next.variation = { ...live.variation };
  next.goLowHigh = live.goLowHigh ?? 0;
  if (live.registerBaseline) next.registerBaseline = [...live.registerBaseline];
  return applyCoordinatedHighCap(lockRootAndSong(next, live));
}

export function beginBiraBloomVariation(savedVariation: number, cycleIndex: number): number {
  if (cycleIndex < 4) return 1;
  const bloom = Math.min(1, (cycleIndex - 3) / (BEGIN_BIRA_CYCLES - 3));
  return Math.max(1, Math.round(1 + (Math.max(1, savedVariation) - 1) * easeInOutSCurve(bloom)));
}

export function beginBiraBloomFlow(savedFlow: number, cycleIndex: number): number {
  if (cycleIndex < 4) return 0;
  const bloom = Math.min(1, (cycleIndex - 3) / (BEGIN_BIRA_CYCLES - 3));
  return liftedBiraFlow(savedFlow, easeInOutSCurve(bloom)) || Math.round(savedFlow * easeInOutSCurve(bloom));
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
  const eased = easeInOutSCurve(t);
  const next = cloneMix(live);
  for (let i = 2; i < next.slots.length; i++) {
    const start = saved.volumes[i] ?? next.slots[i].volume;
    next.slots[i].volume = Math.round(start * (1 - eased));
    if (saved.enabled[i]) next.slots[i].enabled = true;
  }
  if (eased >= 0.5) {
    next.hosho.volume = Math.round(saved.hoshoVolume * (1 - (eased - 0.5) * 2));
    next.ngoma.volume = saved.ngomaVolume * (1 - (eased - 0.5) * 2);
  }
  next.goLowHigh = Math.round((live.goLowHigh ?? 0) * (1 - eased));
  next.bpm = easedBpm(live.bpm, saved.bpm, eased);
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
  const eased = easeInOutSCurve(progress);
  const next = fadeOuterVoices(live, saved, progress);
  next.bpm = easedBpm(saved.bpm, finishEaseBpm(saved.bpm), eased);
  if (eased >= 0.7) {
    next.slots[1].volume = Math.round((saved.volumes[1] || next.slots[1].volume) * (1 - (eased - 0.7) / 0.3));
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
