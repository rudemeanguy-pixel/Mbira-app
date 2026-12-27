/**
 * Compact Spotlight / Focus modes for the unified Mixing Station.
 * Balanced, High Lines, Bass Speak, and Call & Response never change the live root or song.
 */

import type { MixShareState } from "./mixShare.ts";
import { applyCoordinatedHighCap, capLowRegisters, highOccupancySlots, plannedBassSlots } from "./williamVariations.ts";

export type SpotlightMode = "balanced" | "high-lines" | "bass-speak" | "call-response";
export type CallResponsePhase = "call" | "response";
export type CallResponseDirection = "low-first" | "high-first";

export const SPOTLIGHT_PILLS: ReadonlyArray<{ id: SpotlightMode; label: string }> = [
  { id: "balanced", label: "Balanced" },
  { id: "high-lines", label: "High Lines" },
  { id: "bass-speak", label: "Bass Speak" },
  { id: "call-response", label: "Call & Response" },
];

export interface SpotlightSnapshot {
  volumes: number[];
  offsets: number[];
  highLines: boolean;
  bass: number;
  high: number;
  goLowHigh: number;
}

const BASS_PARTS = new Set(["kutsinhira", "dongonda", "bass_interlock"]);
const HIGH_PARTS = new Set(["high_counter", "solo"]);

function cloneMix(state: MixShareState): MixShareState {
  return JSON.parse(JSON.stringify(state)) as MixShareState;
}

function lockRoot(next: MixShareState, live: MixShareState): MixShareState {
  next.slots[0].song = live.slots[0].song;
  next.slots[0].tuning = live.slots[0].tuning;
  next.slots[0].root = live.slots[0].root;
  next.bpm = live.bpm;
  next.layout = live.layout;
  return next;
}

export function captureSpotlightSnapshot(state: MixShareState): SpotlightSnapshot {
  return {
    volumes: state.slots.map((slot) => slot.volume),
    offsets: state.slots.map((slot) => slot.offset),
    highLines: state.variation.highLines,
    bass: state.variation.bass,
    high: state.variation.high,
    goLowHigh: state.goLowHigh ?? 0,
  };
}

export function restoreSpotlightSnapshot(state: MixShareState, saved: SpotlightSnapshot): MixShareState {
  const next = cloneMix(state);
  next.slots.forEach((slot, index) => {
    if (saved.volumes[index] !== undefined) slot.volume = saved.volumes[index];
    if (saved.offsets[index] !== undefined) slot.offset = saved.offsets[index];
  });
  next.variation = {
    ...next.variation,
    highLines: saved.highLines,
    bass: saved.bass,
    high: saved.high,
  };
  next.goLowHigh = saved.goLowHigh;
  return lockRoot(next, state);
}

function isBassVoice(part: string, index: number): boolean {
  return index === 1 || BASS_PARTS.has(part);
}

function isHighVoice(part: string, offset: number): boolean {
  return HIGH_PARTS.has(part) || offset === 1;
}

export function applyBassSpeak(state: MixShareState, saved: SpotlightSnapshot): MixShareState {
  const next = restoreSpotlightSnapshot(state, saved);
  next.variation.highLines = false;
  next.variation.bass = Math.max(saved.bass, 55);
  next.variation.high = Math.min(saved.high, 20);
  const bassSpeakers = new Set(plannedBassSlots(next));
  next.slots.forEach((slot, index) => {
    if (!slot.enabled || slot.volume <= 0) return;
    if (index >= 2 && bassSpeakers.has(index + 1)) {
      slot.volume = Math.min(100, Math.max(saved.volumes[index] ?? slot.volume, (saved.volumes[index] ?? slot.volume) + 8));
      slot.offset = -1;
    } else if (index >= 2 && isBassVoice(slot.part, index)) {
      slot.volume = Math.min(100, Math.max(saved.volumes[index] ?? slot.volume, (saved.volumes[index] ?? slot.volume) + 4));
      const savedOffset = saved.offsets[index] ?? slot.offset;
      slot.offset = savedOffset === -1 ? 0 : savedOffset;
    } else if (index >= 2 && isHighVoice(slot.part, saved.offsets[index] ?? slot.offset)) {
      slot.volume = Math.max(28, Math.round((saved.volumes[index] ?? slot.volume) * 0.72));
      if (slot.offset === 1) slot.offset = 0;
    } else if (index >= 2 && slot.offset === -1 && !bassSpeakers.has(index + 1)) {
      slot.offset = 0;
    }
  });
  return applyCoordinatedHighCap(capLowRegisters(lockRoot(next, state)));
}

function applyLowCall(next: MixShareState, saved: SpotlightSnapshot): void {
  next.variation.highLines = false;
  next.slots.forEach((slot, index) => {
    if (!slot.enabled || slot.volume <= 0) return;
    if (isBassVoice(slot.part, index) || index === 0) {
      slot.volume = Math.min(100, Math.round((saved.volumes[index] ?? slot.volume) * 1.06));
    } else if (index >= 2 && isHighVoice(slot.part, saved.offsets[index] ?? slot.offset)) {
      slot.volume = Math.max(30, Math.round((saved.volumes[index] ?? slot.volume) * 0.74));
    }
  });
}

function applyHighResponse(next: MixShareState, saved: SpotlightSnapshot): void {
  next.variation.highLines = true;
  next.slots.forEach((slot, index) => {
    if (!slot.enabled || slot.volume <= 0) return;
    slot.volume = saved.volumes[index] ?? slot.volume;
    slot.offset = saved.offsets[index] ?? slot.offset;
  });
}

export function applyCallResponsePhase(
  state: MixShareState,
  saved: SpotlightSnapshot,
  phase: CallResponsePhase,
  direction: CallResponseDirection = "low-first"
): MixShareState {
  const next = restoreSpotlightSnapshot(state, saved);
  const highLeads = direction === "high-first";
  const lowSpeaks = highLeads ? phase === "response" : phase === "call";
  if (lowSpeaks) applyLowCall(next, saved);
  else applyHighResponse(next, saved);
  return applyCoordinatedHighCap(capLowRegisters(lockRoot(next, state)));
}

export function applySpotlightMode(
  state: MixShareState,
  mode: SpotlightMode,
  saved: SpotlightSnapshot,
  phase: CallResponsePhase = "call",
  direction: CallResponseDirection = "low-first"
): MixShareState {
  if (mode === "balanced") return applyCoordinatedHighCap(restoreSpotlightSnapshot(state, saved));
  if (mode === "high-lines") {
    const next = restoreSpotlightSnapshot(state, saved);
    next.variation.highLines = true;
    return applyCoordinatedHighCap(lockRoot(next, state));
  }
  if (mode === "bass-speak") return applyBassSpeak(state, saved);
  return applyCallResponsePhase(state, saved, phase, direction);
}

export function nextCallResponsePhase(phase: CallResponsePhase): CallResponsePhase {
  return phase === "call" ? "response" : "call";
}

export function nextCallResponseDirection(dir: CallResponseDirection): CallResponseDirection {
  return dir === "low-first" ? "high-first" : "low-first";
}

export function callResponseHighLinesActive(
  mode: SpotlightMode,
  phase: CallResponsePhase,
  direction: CallResponseDirection
): boolean {
  if (mode === "high-lines") return true;
  if (mode !== "call-response") return false;
  return direction === "high-first" ? phase === "call" : phase === "response";
}

export function callResponsePhaseMs(bpm: number): number {
  const beatMs = 60000 / Math.max(40, Math.min(200, bpm || 105));
  return Math.max(1600, Math.round(beatMs * 8));
}

export function spotlightHighCount(state: MixShareState): number {
  return highOccupancySlots(state).length;
}

export function spotlightRootLocked(before: MixShareState, after: MixShareState): boolean {
  return before.slots[0].root === after.slots[0].root && before.slots[0].song === after.slots[0].song;
}
