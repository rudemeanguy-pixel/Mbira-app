/**
 * 5.4 High Lines group rule.
 *
 * Groups of 1–5 keep the v5.2.0 High Lines overlay on every audible mbira.
 * With six or more audible mbiras and High Lines on, only the planned high-line
 * players take that v5.2 overlay; everyone else holds the plain core part.
 * Auto mode uses two high-line players, with a third joining every fourth cycle.
 */

import { planRoles, rolesForCycle, type AudibleMbira, type HighLineSetting, type RolePlan } from "./orchestraRoles.ts";

export const BIG_GROUP_MIN = 6;

export function bigGroupHighLinesActive(highLines: boolean, audibleCount: number): boolean {
  return highLines && audibleCount >= BIG_GROUP_MIN;
}

export function planBigGroupHighLines(
  audible: AudibleMbira[],
  setting: HighLineSetting,
  bassOn: boolean,
  highLines: boolean
): RolePlan {
  return planRoles(audible, setting, bassOn, highLines);
}

export function highLineSlotsForCycle(plan: RolePlan, cycle: number, audibleSlots: number[]): number[] {
  const roles = rolesForCycle(plan, cycle, audibleSlots);
  return audibleSlots.filter((slot) => roles[slot] === "high");
}

export function tileSteps<T>(steps: T[], total: number): T[] {
  if (steps.length === 0 || steps.length >= total) return steps.slice(0, Math.max(total, steps.length));
  const out: T[] = [];
  while (out.length < total) out.push(...steps);
  return out.slice(0, total);
}

/**
 * Mix a v5.2 varied/high-lined sequence with the plain core part.
 * High-line players keep the v5.2 result for that cycle; core players keep the written part.
 */
export function applyBigGroupHighLines<T>(
  core: T[],
  varied: T[],
  cycleLen: number,
  slot: number,
  plan: RolePlan,
  audibleSlots: number[]
): T[] {
  const len = Math.max(1, cycleLen);
  const variedCycles = Math.max(1, Math.ceil(Math.max(varied.length, core.length, len) / len));
  const cycles = plan.thirdJoins ? Math.max(variedCycles, 4) : variedCycles;
  const total = cycles * len;
  const variedT = tileSteps(varied.length > 0 ? varied : core, total);
  const coreT = tileSteps(core, total);
  const out: T[] = [];
  for (let c = 0; c < cycles; c++) {
    const roles = rolesForCycle(plan, c, audibleSlots);
    const src = roles[slot] === "high" ? variedT : coreT;
    out.push(...src.slice(c * len, (c + 1) * len));
  }
  return out;
}

export function bigGroupLoopCycles(plan: RolePlan, variedCycles: number): number {
  return plan.thirdJoins ? Math.max(variedCycles, 4) : variedCycles;
}
