/**
 * FFT-verified Chemutengure teaching skeleton (Kushaura + basic 4-bass Kutsinhira).
 *
 * Mapped onto the standard 22-key KEYS_22 board (L1–L7, B1–B7, R1–R8).
 * Playback uses these 48-pulse parts; SONG_CHORDS holds the closest 12-slot
 * harmonic summary for chord labels, variations, and pairing math.
 */

export const CHEMUTENGURE_SONG_ID = "chemutengure";

export const CHEMUTENGURE_CHORD_DEGREES = [1, 3, 4, 3, 1, 3, 5, 3, 1, 3, 4, 3] as const;

export const CHEMUTENGURE_SOURCE = "https://www.youtube.com/watch?v=zk-eShwNXnk";
export const CHEMUTENGURE_KUTSINHIRA_SOURCE = "https://www.youtube.com/watch?v=GQfHAgLi8w4";

export const CHEMUTENGURE_CREDIT =
  "Mugove wekwa Chigwedere / Gwenyambira (mwana) wa Chigwedere (Zimbabwe Mbira, Dr. P. Chigwedere) — Chemutengure Kushaura 2 (zk-eShwNXnk, 2024-02-18) & Kutsinhira 1 Basics (GQfHAgLi8w4, 2024-03-16, Nhimutimu style; story credit Chaka Chawasarira). Audio-FFT verified skeletal teaching pattern.";

export const CHEMUTENGURE_META = {
  tuning: "Nyamaropa (Bb teaching pitch)",
  masters:
    "Mugove wekwa Chigwedere / Gwenyambira wa Chigwedere (Zimbabwe Mbira, Dr. P. Chigwedere); Nhimutimu story credit: Chaka Chawasarira",
  note: "Skeletal teaching pattern verified via audio FFT from Kushaura 2 (https://www.youtube.com/watch?v=zk-eShwNXnk) & Kutsinhira 1 Basics (https://www.youtube.com/watch?v=GQfHAgLi8w4). Not a full performance transcription; L3 opening variant and upper Kutsinhira variations are not yet added. Bass-tine 5.1–5.3x overtones were filtered out.",
} as const;

const KUSHAURA_P1: string[][] = [
  ["L1"],
  ["R2"],
  ["L2"],
  ["R2"],
  ["L5"],
  ["R1"],
  ["L4"],
  ["R2"],
  ["L4"],
  ["R2"],
  ["L4"],
  ["R1"],
];

const KUSHAURA_P2: string[][] = [
  ["L1"],
  ["R2"],
  ["L2"],
  ["R2"],
  ["L5"],
  ["R1"],
  ["L2"],
  ["R3"],
  ["L2"],
  ["R3"],
  ["L2"],
  ["R1"],
];

const KUTSINHIRA_HALF: string[][] = [
  ["B1", "L1"],
  [],
  [],
  ["B2"],
  [],
  [],
  ["B3", "L3"],
  [],
  [],
  ["B2"],
  [],
  [],
  ["B1", "L1"],
  [],
  [],
  ["B2"],
  [],
  [],
  ["B4", "L2"],
  [],
  [],
  ["B2"],
  [],
  [],
];

export const CHEMUTENGURE_KUSHAURA = {
  label: "Standard Kushaura (ABAB teaching cycle)",
  pulses: [...KUSHAURA_P1, ...KUSHAURA_P2, ...KUSHAURA_P1, ...KUSHAURA_P2],
};

export const CHEMUTENGURE_KUTSINHIRA = {
  label: "Basic 4-bass Kutsinhira (chemu_kuts1 skeleton)",
  pulses: [...KUTSINHIRA_HALF, ...KUTSINHIRA_HALF],
};

export const CHEMUTENGURE_EXACT = {
  source: CHEMUTENGURE_SOURCE,
  credit: CHEMUTENGURE_CREDIT,
  kushaura: CHEMUTENGURE_KUSHAURA,
  kutsinhira: CHEMUTENGURE_KUTSINHIRA,
};

/** Chemutengure only pairs with itself; other songs never offer it as a companion. */
export function chemutengurePairingAllowed(s1: string, candidate: string): boolean {
  if (s1 === CHEMUTENGURE_SONG_ID || candidate === CHEMUTENGURE_SONG_ID) {
    return s1 === candidate;
  }
  return true;
}
