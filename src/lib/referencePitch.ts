import { useEffect, useState } from "react";

/** Standard concert A used by every existing MIDI / tine formula in the suite. */
export const CONCERT_A4_HZ = 440;
export const DEFAULT_REFERENCE_HZ = 440;
export const MIN_REFERENCE_HZ = 428;
export const MAX_REFERENCE_HZ = 448;
export const REFERENCE_PITCH_STORAGE_KEY = "mbira-app.referenceHz";
export const REFERENCE_PITCH_EVENT = "mbira-reference-pitch";

type Listener = (hz: number) => void;

const listeners = new Set<Listener>();

export function clampReferenceHz(value: number): number {
  if (!Number.isFinite(value)) return DEFAULT_REFERENCE_HZ;
  const rounded = Math.round(value * 10) / 10;
  return Math.min(MAX_REFERENCE_HZ, Math.max(MIN_REFERENCE_HZ, rounded));
}

function readStoredReferenceHz(): number {
  if (typeof window === "undefined") return DEFAULT_REFERENCE_HZ;
  try {
    const raw = window.localStorage.getItem(REFERENCE_PITCH_STORAGE_KEY);
    if (raw == null || raw.trim() === "") return DEFAULT_REFERENCE_HZ;
    return clampReferenceHz(Number(raw));
  } catch {
    return DEFAULT_REFERENCE_HZ;
  }
}

let currentHz = readStoredReferenceHz();

export function getReferenceHz(): number {
  return currentHz;
}

export function getPitchScale(referenceHz: number = currentHz): number {
  return referenceHz / CONCERT_A4_HZ;
}

/** Convert a concert-pitch (A=440) frequency into the user's current reference pitch. */
export function scaleConcertHz(concertHz: number, referenceHz: number = currentHz): number {
  return concertHz * getPitchScale(referenceHz);
}

export function midiToHz(midi: number, referenceHz: number = currentHz): number {
  return referenceHz * Math.pow(2, (midi - 69) / 12);
}

export function hzToNearestMidi(hz: number, referenceHz: number = currentHz): number {
  if (!(hz > 0) || !(referenceHz > 0)) return 69;
  return Math.round(69 + 12 * Math.log2(hz / referenceHz));
}

function persist(hz: number): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(REFERENCE_PITCH_STORAGE_KEY, String(hz));
  } catch {
    // Private mode / quota: keep the in-memory value so the session still retunes.
  }
}

function notify(hz: number): void {
  for (const listener of listeners) listener(hz);
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent(REFERENCE_PITCH_EVENT, { detail: hz }));
  }
}

export function setReferenceHz(next: number): number {
  const hz = clampReferenceHz(next);
  if (hz === currentHz) return hz;
  currentHz = hz;
  persist(hz);
  notify(hz);
  return hz;
}

export function resetReferenceHz(): number {
  return setReferenceHz(DEFAULT_REFERENCE_HZ);
}

export function subscribeReferenceHz(listener: Listener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function useReferenceHz(): number {
  const [hz, setHz] = useState<number>(() => getReferenceHz());
  useEffect(() => subscribeReferenceHz(setHz), []);
  return hz;
}

if (typeof window !== "undefined") {
  window.addEventListener("storage", (event) => {
    if (event.key !== REFERENCE_PITCH_STORAGE_KEY) return;
    const next = event.newValue == null ? DEFAULT_REFERENCE_HZ : clampReferenceHz(Number(event.newValue));
    if (next === currentHz) return;
    currentHz = next;
    notify(next);
  });
}
