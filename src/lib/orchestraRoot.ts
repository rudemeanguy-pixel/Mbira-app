/**
 * Named-root helpers for a Mixing Station key change.
 *
 * Each mbira keeps its own root name so cross-tuned partners can sit a step
 * away from Mbira 1 (for example Gandanga A with Nyamaropa G). A global key
 * change moves every named root by the same pitch-class interval, which keeps
 * those relative keys intact. Sounding register still comes from each
 * instrument's existing ROOT_MIDI map.
 */

export const ORCHESTRA_ROOTS = ["C", "C#", "D", "Eb", "E", "F", "F#", "G", "G#", "A", "Bb", "B"] as const;

export type OrchestraRoot = (typeof ORCHESTRA_ROOTS)[number];

const ROOT_PITCH_CLASS: Record<string, number> = {
  C: 0,
  "C#": 1,
  D: 2,
  Eb: 3,
  E: 4,
  F: 5,
  "F#": 6,
  G: 7,
  "G#": 8,
  A: 9,
  Bb: 10,
  B: 11,
};

export function isOrchestraRoot(value: string): value is OrchestraRoot {
  return (ORCHESTRA_ROOTS as readonly string[]).includes(value);
}

export function rootPitchClass(root: string): number {
  return ROOT_PITCH_CLASS[root] ?? ROOT_PITCH_CLASS.A;
}

/** Semitone steps from `fromRoot` up to `toRoot`, in 0–11. */
export function semitoneDelta(fromRoot: string, toRoot: string): number {
  return (rootPitchClass(toRoot) - rootPitchClass(fromRoot) + 12) % 12;
}

export function transposeRoot(root: string, semitones: number): OrchestraRoot {
  const next = ((rootPitchClass(root) + semitones) % 12 + 12) % 12;
  return ORCHESTRA_ROOTS[next];
}

/** Move every named root by the interval from `fromRoot` to `toRoot`. */
export function transposeOrchestraRoots(roots: readonly string[], fromRoot: string, toRoot: string): OrchestraRoot[] {
  const delta = semitoneDelta(fromRoot, toRoot);
  if (delta === 0) return roots.map((root) => (isOrchestraRoot(root) ? root : "A"));
  return roots.map((root) => transposeRoot(root, delta));
}
