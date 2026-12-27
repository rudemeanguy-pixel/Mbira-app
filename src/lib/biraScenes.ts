import { hashSignature } from "./cymaticWaves.ts";

export const BIRA_MOTIF_IDS = [
  "mbiraDeze",
  "biraHut",
  "baobabMoon",
  "sunsetMoonrise",
  "circleDancers",
  "mothersChildren",
  "prayerOffering",
  "shumbaPride",
  "zebraHerd",
  "savannaTotems",
] as const;

export type BiraMotifId = (typeof BIRA_MOTIF_IDS)[number];

export interface BiraMotifPlacement {
  id: BiraMotifId;
  x: number;
  y: number;
  scale: number;
  rotate: number;
  opacity: number;
  emphasis: number;
}

export interface BiraScene {
  seed: string;
  songId: string;
  motifs: BiraMotifPlacement[];
  featured: BiraMotifId[];
}

const ORBIT: Array<{ x: number; y: number }> = [
  { x: 14, y: 18 },
  { x: 86, y: 18 },
  { x: 10, y: 48 },
  { x: 90, y: 48 },
  { x: 16, y: 80 },
  { x: 84, y: 80 },
  { x: 50, y: 12 },
  { x: 50, y: 88 },
];

const LION_SONGS = new Set(["shumba", "shumbayemukwasha"]);

function songBoost(songId: string, motif: BiraMotifId): number {
  if (motif === "mbiraDeze") return 1;
  if (LION_SONGS.has(songId) && (motif === "shumbaPride" || motif === "savannaTotems")) return 0.96;
  if ((songId === "nhemamusasa" || songId === "nhemamusasa2" || songId === "nhemamusasa3" || songId === "nhemamusasayepasi") && (motif === "biraHut" || motif === "circleDancers")) {
    return 0.9;
  }
  if ((songId === "mbavarira" || songId === "mbavarira_mahealani") && (motif === "baobabMoon" || motif === "sunsetMoonrise")) return 0.88;
  if ((songId === "mahororo" || songId === "nyamaropa") && motif === "prayerOffering") return 0.86;
  if ((songId === "dande" || songId === "marenje") && motif === "mothersChildren") return 0.84;
  if ((songId === "chipembere" || songId === "guruswa") && motif === "savannaTotems") return 0.85;
  return 0.42;
}

/** Deterministic bira scene: featured motifs, orbit slots, and emphasis from song/mix. */
export function biraSceneFromSignature(songId: string | undefined | null, mixKey: string): BiraScene {
  const id = songId || "mix";
  const seed = `${id}|${mixKey || "mbira"}`;
  const hash = hashSignature(seed);
  const ranked = BIRA_MOTIF_IDS.map((motif, index) => {
    const noise = ((hash >>> (index % 16)) & 255) / 255;
    const emphasis = Math.min(1, songBoost(id, motif) * 0.72 + noise * 0.28);
    return { motif, emphasis };
  }).sort((a, b) => b.emphasis - a.emphasis || a.motif.localeCompare(b.motif));

  const featured = ranked.slice(0, 6).map((entry) => entry.motif);
  if (!featured.includes("mbiraDeze")) featured[featured.length - 1] = "mbiraDeze";
  if (LION_SONGS.has(id) && !featured.includes("shumbaPride")) featured[1] = "shumbaPride";

  const motifs = featured.map((motif, index) => {
    const slot = ORBIT[(hash + index * 3) % ORBIT.length];
    const emphasis = ranked.find((entry) => entry.motif === motif)?.emphasis ?? 0.5;
    return {
      id: motif,
      x: slot.x,
      y: slot.y,
      scale: 0.82 + emphasis * 0.28,
      rotate: ((hash >>> (index + 2)) % 17) - 8,
      opacity: 0.28 + emphasis * 0.34,
      emphasis,
    };
  });

  return { seed, songId: id, motifs, featured };
}

export function biraSceneSignature(scene: BiraScene): string {
  return scene.motifs.map((motif) => `${motif.id}:${motif.x}:${motif.y}:${motif.opacity.toFixed(2)}`).join("|");
}
