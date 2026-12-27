/**
 * Master-style approximations inspired by published teaching notes.
 * These are not transcriptions of any player's recorded parts.
 */

export const ARTIST_STYLE_IDS = [
  "forward_kwenda",
  "musekiwa_chingodza",
  "garikayi_tirikoti",
  "nyamasvisva",
  "chris_berry",
] as const;

export type ArtistStyleId = (typeof ARTIST_STYLE_IDS)[number];
export type VariationDensityId = "sparse" | "medium" | "dense";

export interface ArtistStyleProfile {
  id: ArtistStyleId;
  displayName: string;
  shortName: string;
  inspiredBy: string;
  teachingNote: string;
  density: VariationDensityId;
  variation: {
    style: "sparse" | "core" | "high" | "dense" | "bass";
    bass: number;
    high: number;
    density: number;
    highLines: boolean;
  };
}

export const ARTIST_STYLES: Record<ArtistStyleId, ArtistStyleProfile> = {
  forward_kwenda: {
    id: "forward_kwenda",
    displayName: "Forward Kwenda",
    shortName: "Forward",
    inspiredBy: "Inspired by Forward Kwenda's spare, theory-clear playing. Not a transcription.",
    teachingNote:
      "This approximation stays close to chord roots and fifths, keeps ornaments few, and leaves space in the pocket. The variation works because the written kushaura/kutsinhira conversation stays audible.",
    density: "sparse",
    variation: { style: "sparse", bass: 10, high: 15, density: 28, highLines: false },
  },
  musekiwa_chingodza: {
    id: "musekiwa_chingodza",
    displayName: "Musekiwa Chingodza",
    shortName: "Musekiwa",
    inspiredBy: "Inspired by Musekiwa Chingodza's lyrical, singing line. Not a transcription.",
    teachingNote:
      "This approximation lets the upper line sing a little more while the answering part still fills the gaps. The variation works because the melody moves without covering the interlocking rest.",
    density: "medium",
    variation: { style: "high", bass: 20, high: 45, density: 50, highLines: true },
  },
  garikayi_tirikoti: {
    id: "garikayi_tirikoti",
    displayName: "Garikayi Tirikoti",
    shortName: "Garikayi",
    inspiredBy: "Inspired by Garikayi Tirikoti's layered orchestra thinking. Not a transcription.",
    teachingNote:
      "This approximation stacks more chord tones and a denser high line, the way an orchestra thinks in layers. The variation works because extra voices still sit on the same pulse grid.",
    density: "dense",
    variation: { style: "dense", bass: 35, high: 70, density: 78, highLines: true },
  },
  nyamasvisva: {
    id: "nyamasvisva",
    displayName: "Nyamasvisva / Mawungira eNharira",
    shortName: "Nyamasvisva",
    inspiredBy: "Inspired by Nyamasvisva and Mawungira eNharira ensemble playing. Not a transcription.",
    teachingNote:
      "This approximation keeps a ceremonial pace and a balanced two-side conversation. The variation works because the answering side still owns the even-pulse reply.",
    density: "medium",
    variation: { style: "core", bass: 25, high: 40, density: 52, highLines: true },
  },
  chris_berry: {
    id: "chris_berry",
    displayName: "Chris Berry",
    shortName: "Chris Berry",
    inspiredBy: "Inspired by Chris Berry's groove-forward teaching style. Not a transcription.",
    teachingNote:
      "This approximation leans into a clear groove and a brighter high line so a listener can hear the cycle quickly. The variation works because the pulse stays steady while the upper answer moves.",
    density: "dense",
    variation: { style: "high", bass: 20, high: 75, density: 70, highLines: true },
  },
};

export const DENSITY_VALUES: Record<VariationDensityId, number> = {
  sparse: 28,
  medium: 50,
  dense: 78,
};

export function isArtistStyleId(value: unknown): value is ArtistStyleId {
  return typeof value === "string" && (ARTIST_STYLE_IDS as readonly string[]).includes(value);
}

export function applyArtistStyleDensity(
  styleId: ArtistStyleId,
  density: VariationDensityId
): ArtistStyleProfile["variation"] {
  const base = ARTIST_STYLES[styleId].variation;
  return { ...base, density: DENSITY_VALUES[density] };
}
