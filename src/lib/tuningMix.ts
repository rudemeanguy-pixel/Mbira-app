/** Allocate M1–M10 slots from per-tuning mbira counts. M1 stays the lead anchor. */

export const TUNING_MIX_MIN = 1;
export const TUNING_MIX_MAX = 10;

/** Nyamaropa and Magaya first, then the rest of the shared-scale cross-tuning set. */
export const TUNING_MIX_IDS = [
  "nyamaropa",
  "magaya",
  "nhemamusasa",
  "dongonda",
  "taireva",
  "mahororo",
  "dambatsoko",
  "gandanga",
  "nemakonde",
  "bass_nemakonde",
  "nyabango",
  "chakwi",
  "bangiza",
  "katsanzaira",
  "mazingizi",
] as const;

export type TuningMixSlot = {
  slot: number;
  active: boolean;
  tuningId: string;
  root: string;
  voice: string;
  vol: number;
  pan: number;
  song: string;
  linked: boolean;
};

export function activeTuningMixSlots(slots: readonly TuningMixSlot[]): TuningMixSlot[] {
  return slots.filter((slot) => slot.active);
}

export function tuningMixTotal(slots: readonly TuningMixSlot[]): number {
  return activeTuningMixSlots(slots).length;
}

export function tuningMixCounts(slots: readonly TuningMixSlot[]): Record<string, number> {
  const counts: Record<string, number> = {};
  for (const slot of activeTuningMixSlots(slots)) {
    counts[slot.tuningId] = (counts[slot.tuningId] ?? 0) + 1;
  }
  return counts;
}

export function tuningMixTuningCount(slots: readonly TuningMixSlot[]): number {
  return Object.keys(tuningMixCounts(slots)).length;
}

function cloneSlots(slots: readonly TuningMixSlot[]): TuningMixSlot[] {
  return slots.map((slot) => ({ ...slot }));
}

/** Add one mbira of `tuningId` on the lowest free slot M2–M10. M1 is never replaced. */
export function addTuningMbira(
  slots: readonly TuningMixSlot[],
  tuningId: string,
  root: string,
  voice: string
): TuningMixSlot[] {
  const next = cloneSlots(slots);
  if (tuningMixTotal(next) >= TUNING_MIX_MAX) return next;
  const free = next.find((slot) => slot.slot >= 2 && !slot.active);
  if (!free) return next;
  free.active = true;
  free.tuningId = tuningId;
  free.root = root;
  free.voice = voice;
  if (free.vol <= 0) free.vol = free.slot === 2 ? 60 : free.slot === 3 ? 80 : free.slot === 4 ? 75 : 70;
  return next;
}

/**
 * Remove one mbira of `tuningId`.
 * Prefers the highest-numbered active slot of that tuning, and never removes M1
 * while another active mbira remains.
 */
export function removeTuningMbira(slots: readonly TuningMixSlot[], tuningId: string): TuningMixSlot[] {
  const next = cloneSlots(slots);
  if (tuningMixTotal(next) <= TUNING_MIX_MIN) return next;
  const matches = next.filter((slot) => slot.active && slot.tuningId === tuningId);
  const removable = matches.filter((slot) => slot.slot !== 1);
  const target = (removable.length > 0 ? removable : []).sort((a, b) => b.slot - a.slot)[0];
  if (!target) return next;
  target.active = false;
  return next;
}

export function canRemoveTuning(slots: readonly TuningMixSlot[], tuningId: string): boolean {
  if (tuningMixTotal(slots) <= TUNING_MIX_MIN) return false;
  return slots.some((slot) => slot.active && slot.tuningId === tuningId && slot.slot !== 1);
}

export function canAddTuning(slots: readonly TuningMixSlot[]): boolean {
  return tuningMixTotal(slots) < TUNING_MIX_MAX && slots.some((slot) => slot.slot >= 2 && !slot.active);
}
