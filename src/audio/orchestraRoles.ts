// Orchestra role planner. In 5.4 the set beat, High Lines and Variation Mixer follow
// v5.2.0 for groups of 1–5. With six or more audible mbiras and High Lines on, this
// planner chooses the two (sometimes three) high-line players; the others hold core.
//
// The split lives in ONE table (ROLE_SPLIT) so it is easy to adjust.

import { pickHighLineSlots } from "./interlockHighLines.ts";

export type HighLineSetting = "auto" | 1 | 2 | 3 | 4;
export type OrchestraRole = "core" | "high" | "bass" | "solo";

/**
 * Per audible-mbira count:
 *  high: high-line players in Auto mode
 *  thirdEvery: in Auto mode with 6+ audible, a further high-line player joins on every
 *              Nth cycle (0 = never). The join lasts one whole cycle.
 *  bass: max bass-variation players (taken from non-high-line players, only if bass is on)
 */
export const ROLE_SPLIT: Record<number, { high: number; thirdEvery: number; bass: number }> = {
  1: { high: 0, thirdEvery: 0, bass: 0 }, // solo varies as before
  2: { high: 1, thirdEvery: 0, bass: 0 },
  3: { high: 1, thirdEvery: 0, bass: 0 },
  4: { high: 1, thirdEvery: 0, bass: 1 },
  5: { high: 2, thirdEvery: 0, bass: 0 },
  6: { high: 2, thirdEvery: 4, bass: 2 },
};
/** Used for 7+ audible mbiras. */
export const ROLE_SPLIT_MANY = { high: 2, thirdEvery: 4, bass: 3 };

export function splitFor(audible: number): { high: number; thirdEvery: number; bass: number } {
  if (audible >= 7) return ROLE_SPLIT_MANY;
  return ROLE_SPLIT[Math.max(1, audible)] ?? ROLE_SPLIT[1];
}

/** At least half of the audible mbiras must stay on core. */
export function maxVarying(audible: number): number {
  return Math.floor(audible / 2);
}

export interface AudibleMbira {
  slot: number; // 1..13
  part: string; // orchestra part id
}

export interface RolePlan {
  audible: number;
  /** Requested high-line count before the half-core cap. */
  requestedHigh: number;
  /** Effective high-line count in a normal cycle (after cap). */
  high: number;
  /** True when a further high-line player joins on some cycles (Auto, 6+ audible). */
  thirdJoins: boolean;
  capped: boolean;
  bass: boolean;
  /** Slots in high-line priority order (first = voice 0). */
  highOrder: number[];
  bassSlot: number | null;
  solo: boolean;
}

const HIGH_PREF = ["high_counter"];
const BASS_PREF = ["dongonda", "bass_interlock"];

function rank(list: AudibleMbira[], pref: string[]): AudibleMbira[] {
  // Preferred parts first; never M1 (kushaura) or M2 (kutsinhira) unless nothing else is left.
  const score = (m: AudibleMbira) => (pref.includes(m.part) ? 0 : 10) + (m.slot <= 2 ? 100 : 0) - m.slot * 0.01;
  return [...list].sort((a, b) => score(a) - score(b));
}

export function planRoles(audibleList: AudibleMbira[], setting: HighLineSetting, bassOn: boolean, highLinesOn: boolean): RolePlan {
  const n = audibleList.length;
  const split = splitFor(n);
  if (n <= 1) {
    return { audible: n, requestedHigh: 0, high: 0, thirdJoins: false, capped: false, bass: false, highOrder: [], bassSlot: null, solo: true };
  }
  const auto = setting === "auto";
  const rawRequested = auto ? (n >= 3 ? Math.max(split.high, 2) : split.high) : setting;
  // Without High Lines on, the "high" slots are simply the players allowed to vary.
  void highLinesOn;
  // With 6+ audible voices, at most 3 may take the high line even if the stepper asks for 4.
  const requested = n >= 6 ? Math.min(rawRequested, 3) : Math.min(rawRequested, 2);
  const cap = n <= 5 ? Math.min(2, Math.max(1, n - 1)) : Math.min(maxVarying(n), 3);
  let high = Math.min(requested, cap);
  const thirdJoins = auto && split.thirdEvery > 0 && high + 1 <= cap;
  let bass = false;
  let bassSlot: number | null = null;
  const preferredHigh = pickHighLineSlots(audibleList, high);
  const highOrder = [...preferredHigh, ...rank(audibleList, HIGH_PREF).map((m) => m.slot).filter((slot) => !preferredHigh.includes(slot))];
  if (bassOn && split.bass > 0) {
    const highNormal = new Set(highOrder.slice(0, high + (thirdJoins ? 1 : 0)));
    const cands = rank(audibleList.filter((m) => !highNormal.has(m.slot)), BASS_PREF);
    // bass only if at least half stay core in the busiest normal cycle
    if (cands.length > 0 && high + 1 <= cap) {
      bass = true;
      bassSlot = cands[0].slot;
    }
  }
  return { audible: n, requestedHigh: rawRequested, high, thirdJoins, capped: high < rawRequested, bass, bassSlot, highOrder, solo: false };
}

/** Roles for one cycle index (0-based) of the rendered sequence. */
export function rolesForCycle(plan: RolePlan, cycle: number, audibleSlots: number[]): Record<number, OrchestraRole> {
  const out: Record<number, OrchestraRole> = {};
  for (const s of audibleSlots) out[s] = "core";
  if (plan.solo) {
    for (const s of audibleSlots) out[s] = "solo";
    return out;
  }
  const split = splitFor(plan.audible);
  const joins = plan.thirdJoins && split.thirdEvery > 0 && cycle % split.thirdEvery === split.thirdEvery - 1;
  const count = plan.high + (joins ? 1 : 0);
  const highs = plan.highOrder.slice(0, count);
  highs.forEach((s) => (out[s] = "high"));
  // When a third high joins, bass returns to core so at least half stay core.
  if (plan.bass && plan.bassSlot !== null && !joins && !highs.includes(plan.bassSlot)) out[plan.bassSlot] = "bass";
  return out;
}

// ---------------------------------------------------------------------------
// Sparse descending high lines
// ---------------------------------------------------------------------------
export interface HLStep {
  phrase: number;
  chordNum: number;
  chordLabel: string;
  keyIds: string[];
  hint: string;
}
export interface HLChord {
  chord: number;
  rightHi: string;
  rightMid: string;
}
export interface HLKey {
  id: string;
  manual: string;
  degree: number;
  octave: number;
}

/**
 * Voice shapes: for each 12-pulse phrase, the pulse offsets (within the phrase) on which
 * the voice plays, and where in its descent it starts. Voices answer each other: voice 1
 * plays in voice 0's gaps, voice 2 fills later gaps, voice 3 plays the remaining offbeats.
 */
const VOICES: Array<{ hits: number[]; startDrop: number; floorDrop: number }> = [
  { hits: [0, 2, 4, 7, 9], startDrop: 0, floorDrop: 3 },
  { hits: [1, 3, 6, 8, 11], startDrop: 1, floorDrop: 4 },
  { hits: [5, 10], startDrop: 0, floorDrop: 2 },
  { hits: [2, 9], startDrop: 0, floorDrop: 3 },
];

export function buildHighLine(
  base: HLStep[],
  chords: HLChord[],
  keys: HLKey[],
  phraseFilter: number,
  voice: number,
  avoid: HLStep[][] = []
): HLStep[] {
  const len = base.length;
  const pitch = (id: string) => {
    const k = keys.find((x) => x.id === id);
    return k ? k.degree + 7 * k.octave : 0;
  };
  const degree = (id: string) => keys.find((x) => x.id === id)?.degree ?? -1;
  const right = keys.filter((k) => k.manual === "right").sort((a, b) => b.degree + 7 * b.octave - (a.degree + 7 * a.octave));
  const nChords = phraseFilter > 0 ? 3 : 12;
  const per = Math.max(1, len / nChords);
  const chordAt = (i: number): HLChord | undefined => {
    const local = Math.floor((i % len) / per);
    const idx = (phraseFilter > 0 ? (phraseFilter - 1) * 3 : 0) + Math.min(nChords - 1, local);
    return chords[Math.min(chords.length - 1, idx)];
  };
  const ladder = (c: HLChord | undefined): string[] => {
    if (!c) return right.map((k) => k.id);
    const tones = [(c.chord - 1) % 7, (c.chord + 1) % 7, (c.chord + 3) % 7];
    const l = right.filter((k) => tones.includes(k.degree)).map((k) => k.id);
    return l.length > 0 ? l : [c.rightHi];
  };
  const v = VOICES[((voice % VOICES.length) + VOICES.length) % VOICES.length];
  const phraseLen = Math.max(1, Math.round(per * 3));
  const out: HLStep[] = base.map((st) => ({ ...st, keyIds: [], hint: "High line " + (voice + 1) }));
  const scale = phraseLen / 12;
  for (let pStart = 0; pStart < len; pStart += phraseLen) {
    // Descent ladder for this phrase: chord tones of the phrase's chords, high to low.
    const pool = new Set<string>();
    for (let i = pStart; i < Math.min(len, pStart + phraseLen); i++) for (const k of ladder(chordAt(i))) pool.add(k);
    const desc = [...pool].sort((a, b) => pitch(b) - pitch(a));
    let prevPitch = Infinity;
    v.hits.forEach((h, j) => {
      const i = pStart + Math.round(h * scale);
      if (i >= len || i >= pStart + phraseLen) return;
      const here = ladder(chordAt(i));
      const span = Math.max(1, v.hits.length - 1);
      const drop = v.startDrop + Math.round(((v.floorDrop - v.startDrop) * j) / span) + Math.floor(j / 2);
      // walk down the phrase ladder, then snap to a chord tone of the chord sounding now
      let target = desc[Math.min(desc.length - 1, drop)];
      if (!here.includes(target)) {
        const tp = pitch(target);
        const below = here.filter((k) => pitch(k) <= tp).sort((a, b) => pitch(b) - pitch(a));
        target = below.length > 0 ? below[0] : here[here.length - 1];
      }
      // keep each phrase falling: never higher than this voice's previous note in the phrase
      if (pitch(target) > prevPitch) {
        const lower = here.filter((k) => pitch(k) <= prevPitch).sort((x, y) => pitch(y) - pitch(x));
        if (lower.length > 0) target = lower[0];
      }
      // complement the other high-line voices: never the same key on the same pulse
      const taken = new Set<string>();
      for (const other of avoid) for (const k of other[i]?.keyIds ?? []) taken.add(k);
      if (taken.has(target)) {
        const alt = here.filter((k) => !taken.has(k)).sort((a, b) => Math.abs(pitch(a) - pitch(target)) - Math.abs(pitch(b) - pitch(target)));
        const falling = alt.filter((k) => pitch(k) <= prevPitch);
        if (falling.length === 0) return;
        target = falling[0];
      }
      if (pitch(target) > prevPitch) return;
      if (j === v.hits.length - 1 && pitch(target) >= prevPitch) {
        const lower = here.filter((k) => pitch(k) < prevPitch && !avoid.some((o) => (o[i]?.keyIds ?? []).includes(k))).sort((x, y) => pitch(y) - pitch(x));
        if (lower.length > 0) target = lower[0];
      }
      void degree;
      out[i].keyIds = [target];
      prevPitch = pitch(target);
    });
  }
  return out;
}
