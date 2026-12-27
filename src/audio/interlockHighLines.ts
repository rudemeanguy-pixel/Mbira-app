/**
 * Interlocking High Lines for Nhemamusasa-style two-side playing.
 *
 * Kushaura-side players (1 and 3, and other lead/duriro voices) may take
 * right-hand highs on odd pulses. Kutsinhira-side players (2 and 4, and other
 * answering voices) may take them on even pulses. Written rests stay rests.
 * A bass strike on the same pulse blocks a newly added upper key unless the
 * written part already plays that upper key.
 */

export type InterlockSide = "kushaura" | "kutsinhira";

export interface InterlockStep {
  phrase: number;
  chordNum: number;
  chordLabel: string;
  keyIds: string[];
  hint: string;
}

export function isRightHandHigh(id: string): boolean {
  return id.startsWith("R");
}

export function isBassKey(id: string): boolean {
  return id.startsWith("B");
}

export function sideForSlot(slot: number, part: string): InterlockSide {
  if (part === "kutsinhira" || part === "dongonda" || part === "bass_interlock") return "kutsinhira";
  if (slot === 2 || slot === 4 || slot === 6 || slot === 8 || slot === 10 || slot === 12) return "kutsinhira";
  return "kushaura";
}

/** Odd pulses are 1,3,5… (index 0,2,4…). Even pulses are 2,4,6… */
export function pulseAllowsSideHigh(side: InterlockSide, pulseIndex: number): boolean {
  const oddPulse = pulseIndex % 2 === 0;
  return side === "kushaura" ? oddPulse : !oddPulse;
}

export function highLineCap(audible: number): number {
  if (audible <= 1) return audible;
  if (audible <= 5) return 2;
  return 3;
}

export function bassCap(audible: number): number {
  if (audible < 6) return audible >= 4 ? 1 : 0;
  return 3;
}

export function pickHighLineSlots(
  players: Array<{ slot: number; part: string }>,
  requested = 2
): number[] {
  const cap = Math.min(highLineCap(players.length), Math.max(1, requested), players.length);
  const kush = players.filter((p) => sideForSlot(p.slot, p.part) === "kushaura");
  const kuts = players.filter((p) => sideForSlot(p.slot, p.part) === "kutsinhira");
  const out: number[] = [];
  if (kush[0]) out.push(kush[0].slot);
  if (cap >= 2 && kuts[0]) out.push(kuts[0].slot);
  for (const extra of [...kush.slice(1), ...kuts.slice(1)]) {
    if (out.length >= cap) break;
    if (!out.includes(extra.slot)) out.push(extra.slot);
  }
  return out.slice(0, cap);
}

export function pickBassSlots(players: Array<{ slot: number; part: string }>, highSlots: number[]): number[] {
  const cap = bassCap(players.length);
  const answering = players.filter(
    (p) => sideForSlot(p.slot, p.part) === "kutsinhira" && !highSlots.includes(p.slot)
  );
  const rest = players.filter((p) => !highSlots.includes(p.slot) && !answering.includes(p));
  return [...answering, ...rest].slice(0, cap).map((p) => p.slot);
}

function writtenHighs(step: InterlockStep | undefined): string[] {
  return (step?.keyIds ?? []).filter(isRightHandHigh);
}

export function applyInterlockHighLines(
  written: InterlockStep[],
  side: InterlockSide,
  takesHighLine: boolean,
  highSource: InterlockStep[] | null,
  chordRightHi: (pulseIndex: number) => string | null
): InterlockStep[] {
  return written.map((step, i) => {
    if (step.keyIds.length === 0) return { ...step, keyIds: [] };
    if (!takesHighLine) return { ...step, keyIds: [...step.keyIds] };
    if (!pulseAllowsSideHigh(side, i)) return { ...step, keyIds: [...step.keyIds] };

    const keys = [...step.keyIds];
    const bassHere = keys.some(isBassKey);
    const alreadyHigh = keys.some(isRightHandHigh);
    if (bassHere && !alreadyHigh) return { ...step, keyIds: keys };

    const sourceHighs = writtenHighs(highSource?.[i % Math.max(1, highSource.length)]);
    const candidates = sourceHighs.length > 0 ? sourceHighs : [chordRightHi(i)].filter((id): id is string => Boolean(id));
    for (const id of candidates) {
      if (isRightHandHigh(id) && !keys.includes(id)) keys.push(id);
    }
    if (keys.join("+") === step.keyIds.join("+")) return { ...step, keyIds: keys };
    return { ...step, keyIds: keys, hint: `${step.hint} · interlocking high line` };
  });
}

export function simultaneousRightHandHighs(
  sideA: InterlockStep[],
  sideB: InterlockStep[]
): number {
  const len = Math.max(sideA.length, sideB.length);
  let hits = 0;
  for (let i = 0; i < len; i++) {
    const a = (sideA[i % Math.max(1, sideA.length)]?.keyIds ?? []).some(isRightHandHigh);
    const b = (sideB[i % Math.max(1, sideB.length)]?.keyIds ?? []).some(isRightHandHigh);
    if (a && b) hits += 1;
  }
  return hits;
}

export function filledWrittenRests(written: InterlockStep[], result: InterlockStep[]): number {
  let filled = 0;
  const len = Math.min(written.length, result.length);
  for (let i = 0; i < len; i++) {
    if (written[i].keyIds.length === 0 && result[i].keyIds.length > 0) filled += 1;
  }
  return filled;
}
