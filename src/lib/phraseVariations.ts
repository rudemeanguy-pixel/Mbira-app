/**
 * One-hand, phrase-by-phrase variations.
 * Generated results are marked as new variations, not traditional transcriptions.
 */

export type PhraseVariationId =
  | "substitute"
  | "octave"
  | "manual-swap"
  | "soften-bass"
  | "shift-pulse";

export interface PhraseStep {
  keyIds: string[];
  hint: string;
}

export interface PhraseVariationResult {
  steps: PhraseStep[];
  label: string;
  generated: true;
}

const LEFT_UPPER: Record<string, string> = { L1: "B1", L2: "B4", L3: "B3", L4: "B5", L5: "B6", L6: "B7", L7: "B7" };
const LEFT_LOWER: Record<string, string> = { B1: "L1", B4: "L2", B3: "L3", B5: "L4", B6: "L5", B7: "L6" };
const OCTAVE_UP: Record<string, string> = {
  B1: "L1",
  L1: "L6",
  R2: "R9",
  R3: "R10",
  R4: "R11",
  R5: "R12",
  R6: "R13",
  L7: "L8",
};
const OCTAVE_DOWN: Record<string, string> = Object.fromEntries(Object.entries(OCTAVE_UP).map(([a, b]) => [b, a]));

function phraseBounds(len: number, phrase: number): { start: number; end: number } {
  const size = Math.max(1, Math.round(len / 4));
  const index = Math.max(1, Math.min(4, phrase)) - 1;
  return { start: index * size, end: Math.min(len, (index + 1) * size) };
}

function inPhrase(i: number, start: number, end: number): boolean {
  return i >= start && i < end;
}

export function applyPhraseVariation(
  steps: PhraseStep[],
  partner: PhraseStep[],
  phrase: number,
  kind: PhraseVariationId,
  hand: "left" | "right"
): PhraseVariationResult {
  const { start, end } = phraseBounds(steps.length, phrase);
  const out = steps.map((step) => ({ ...step, keyIds: [...step.keyIds] }));
  for (let i = start; i < end; i++) {
    const keys = out[i].keyIds;
    if (keys.length === 0) continue;
    if (kind === "substitute") {
      const idx = keys.findIndex((id) => (hand === "right" ? id.startsWith("R") : !id.startsWith("R")));
      if (idx >= 0) {
        const current = keys[idx];
        const alt = hand === "right" ? (current === "R2" ? "R5" : "R2") : current === "L3" ? "L4" : "L3";
        keys[idx] = alt;
      }
    } else if (kind === "octave") {
      out[i].keyIds = keys.map((id) => {
        if (hand === "right" && !id.startsWith("R")) return id;
        if (hand === "left" && id.startsWith("R")) return id;
        return OCTAVE_UP[id] ?? OCTAVE_DOWN[id] ?? id;
      });
    } else if (kind === "manual-swap" && hand === "left") {
      out[i].keyIds = keys.map((id) => LEFT_UPPER[id] ?? LEFT_LOWER[id] ?? id);
    } else if (kind === "soften-bass" && hand === "left") {
      const bass = keys.find((id) => id.startsWith("B"));
      if (bass && keys.length > 1) out[i].keyIds = keys.filter((id) => id !== bass);
    } else if (kind === "shift-pulse") {
      const dest = i + 1 < end ? i + 1 : start;
      const partnerBusy = (partner[dest]?.keyIds.length ?? 0) > 0 && (partner[i]?.keyIds.length ?? 0) > 0;
      if (!partnerBusy && out[dest].keyIds.length === 0) {
        out[dest].keyIds = [...keys];
        out[i].keyIds = [];
      }
    }
    if (out[i].keyIds.join("+") !== steps[i].keyIds.join("+") || (kind === "shift-pulse" && out[i].keyIds.length === 0 && steps[i].keyIds.length > 0)) {
      out[i].hint = `${out[i].hint} · new variation`;
    }
  }
  const labels: Record<PhraseVariationId, string> = {
    substitute: "Compatible note substitution",
    octave: "True octave shift",
    "manual-swap": "Left-hand manual swap",
    "soften-bass": "Softer bass by omitting a note",
    "shift-pulse": "Whole-pulse move if it still interlocks",
  };
  return { steps: out, label: `${labels[kind]} · phrase ${phrase} · ${hand} hand · new variation`, generated: true };
}

export function fallbackKeyForLayout(keyId: string, available: readonly string[]): string {
  if (available.includes(keyId)) return keyId;
  const down = OCTAVE_DOWN[keyId];
  if (down && available.includes(down)) return down;
  const up = OCTAVE_UP[keyId];
  if (up && available.includes(up)) return up;
  return available[0] ?? keyId;
}
