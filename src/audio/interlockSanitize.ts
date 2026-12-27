/**
 * Keep generated variations inside the written interlock.
 * Written rests stay rests. Written simultaneous notes stay.
 * Added right-hand highs stay on that side's pulses and off bass-only pulses.
 */

import { isBassKey, isRightHandHigh, pulseAllowsSideHigh, type InterlockSide } from "./interlockHighLines.ts";

export interface SanitizeStep {
  keyIds: string[];
  hint: string;
}

export function sanitizeVariedAgainstWritten<T extends SanitizeStep>(
  written: T[],
  varied: T[],
  side: InterlockSide
): T[] {
  return varied.map((step, i) => {
    const core = written[i % Math.max(1, written.length)];
    if (!core || core.keyIds.length === 0) {
      return { ...step, keyIds: [] };
    }
    const writtenSet = new Set(core.keyIds);
    const writtenHasHigh = core.keyIds.some(isRightHandHigh);
    const writtenBassOnly = core.keyIds.some(isBassKey) && !writtenHasHigh;
    const next: string[] = [];
    for (const id of step.keyIds) {
      if (next.includes(id)) continue;
      if (writtenSet.has(id)) {
        next.push(id);
        continue;
      }
      if (isRightHandHigh(id) && writtenBassOnly) continue;
      if (isRightHandHigh(id) && !pulseAllowsSideHigh(side, i) && !writtenHasHigh) continue;
      next.push(id);
    }
    for (const id of core.keyIds) {
      if (!next.includes(id) && step.keyIds.includes(id)) next.push(id);
    }
    const keys = next.length > 0 ? next : [...core.keyIds];
    if (keys.join("+") === step.keyIds.join("+")) return { ...step, keyIds: keys };
    return { ...step, keyIds: keys, hint: step.hint.includes("interlock kept") ? step.hint : `${step.hint} · interlock kept` };
  });
}

export function restoreWrittenRests<T extends SanitizeStep>(written: T[], varied: T[]): T[] {
  return varied.map((step, i) => {
    const core = written[i % Math.max(1, written.length)];
    if (core && core.keyIds.length === 0) return { ...step, keyIds: [] };
    return step;
  });
}
