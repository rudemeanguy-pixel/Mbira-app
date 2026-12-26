/**
 * Traditional song meanings and Inside-QR woodcut mapping.
 * Catalog text and sources come from the verified song-meanings bundle.
 * Local file URLs were rewritten to public credits before shipping.
 */

import catalog from "../data/songMeaningsCatalog.json" with { type: "json" };

export const REPERTOIRE_SONG_IDS = [
  "bangiza",
  "nyamaropa",
  "nhemamusasa",
  "taireva",
  "mahororo",
  "karigamombe",
  "chakwi",
  "nyamamusango",
  "bukatiende",
  "shumba",
  "marenje",
  "dande",
  "mbavarira",
  "chaminuka",
  "nhemamusasa2",
  "nhemamusasa3",
  "mbavarira_mahealani",
  "chipembere",
  "nhimutimu",
  "karimugomba",
  "shumbayemukwasha",
  "guruswa",
  "nhemamusasayepasi",
  "chemutengure",
] as const;

export type RepertoireSongId = (typeof REPERTOIRE_SONG_IDS)[number];

export const ARTWORK_STYLE_IDS = ["auto", "builders", "jesus", "todzungaira"] as const;
export type ArtworkStyleId = (typeof ARTWORK_STYLE_IDS)[number];

export const WOODCUT_MOTIF_IDS = [
  "builders",
  "jesusHealing",
  "lionPride",
  "lionMukwasha",
  "oxWagon",
  "branchShelter",
  "huntBlood",
  "bullCattle",
  "riverCrossing",
  "showingWay",
  "eldersWarn",
  "waterHosho",
  "forestHunt",
  "forestCeremony",
  "healingSalt",
  "wakeAndGo",
  "persistence",
  "chaminukaKing",
  "blackRhino",
  "danceDust",
  "graveSpirit",
  "tallGrass",
] as const;

export type WoodcutMotifId = (typeof WOODCUT_MOTIF_IDS)[number];

export interface SongMeaningSource {
  label: string;
  href: string;
}

export interface SongMeaningRecord {
  songId: string;
  title: string;
  meaning: string;
  motif: WoodcutMotifId;
  motifDescription: string;
  sources: SongMeaningSource[];
  artSlug: string | null;
}

interface CatalogSong {
  id: string;
  slug: string;
  title: string;
  shona_meaning: string;
  story: string;
  visual_depiction: string;
  motif_note: string | null;
  in_app_song_list: boolean;
  sources: SongMeaningSource[];
}

const CATALOG_SONGS = catalog.songs as CatalogSong[];
const CATALOG_BY_ID = new Map(CATALOG_SONGS.map((song) => [song.id, song]));

const FALLBACK_MOTIF: Record<string, WoodcutMotifId> = {
  builders: "builders",
  jesus: "jesusHealing",
  dande: "jesusHealing",
  shumba: "lionPride",
  shumbayemukwasha: "lionMukwasha",
  chemutengure: "oxWagon",
  nhemamusasa: "branchShelter",
  nhemamusasa2: "branchShelter",
  nhemamusasa3: "branchShelter",
  nhemamusasayepasi: "branchShelter",
  nyamaropa: "huntBlood",
  karigamombe: "bullCattle",
  mahororo: "riverCrossing",
  bangiza: "showingWay",
  taireva: "eldersWarn",
  chakwi: "waterHosho",
  nyamamusango: "forestHunt",
  marenje: "forestCeremony",
  bukatiende: "wakeAndGo",
  mbavarira: "graveSpirit",
  mbavarira_mahealani: "persistence",
  chaminuka: "chaminukaKing",
  chipembere: "blackRhino",
  nhimutimu: "danceDust",
  karimugomba: "graveSpirit",
  guruswa: "tallGrass",
  todzungaira: "showingWay",
};

const BUILDERS_MEANING: SongMeaningRecord = {
  songId: "",
  title: "Mbira mix",
  meaning:
    "A custom or mixed Share Mix uses the Mbira Builders at work: makers shaping the gwariva and seating keys, the living craft behind every song in this repertoire.",
  motif: "builders",
  motifDescription: "Two mbira builders at the bench, one carving the board and one seating keys, with a finished mbira in the foreground.",
  sources: [
    { label: "Mbira Magic (mbira.online) lesson archive", href: "https://mbira.online/" },
    { label: "MBIRA / Erica Azim — Shona mbira music", href: "https://mbira.org/what-is-mbira/mbira-music/shona-mbira-music/" },
  ],
  artSlug: "builders",
};

function recordFromCatalog(song: CatalogSong): SongMeaningRecord {
  const meaning = [song.shona_meaning, song.story, song.motif_note].filter(Boolean).join(" ");
  return {
    songId: song.id,
    title: song.title,
    meaning,
    motif: FALLBACK_MOTIF[song.id] ?? "builders",
    motifDescription: song.visual_depiction,
    sources: song.sources,
    artSlug: song.slug,
  };
}

export function isRepertoireSongId(songId: string | undefined | null): songId is RepertoireSongId {
  return !!songId && (REPERTOIRE_SONG_IDS as readonly string[]).includes(songId);
}

export function catalogSong(songId: string | undefined | null): CatalogSong | undefined {
  return songId ? CATALOG_BY_ID.get(songId) : undefined;
}

export function songMeaningFor(songId: string | undefined | null, style: ArtworkStyleId = "auto"): SongMeaningRecord {
  if (style === "builders") return BUILDERS_MEANING;
  if (style === "todzungaira") {
    const lost = CATALOG_BY_ID.get("todzungaira");
    return lost ? recordFromCatalog(lost) : BUILDERS_MEANING;
  }
  if (style === "jesus") {
    const dande = CATALOG_BY_ID.get("dande");
    const base = catalogSong(songId);
    const jesus = dande ? recordFromCatalog(dande) : BUILDERS_MEANING;
    if (!base) return jesus;
    return {
      ...recordFromCatalog(base),
      motif: "jesusHealing",
      motifDescription: jesus.motifDescription,
      meaning: `${base.shona_meaning} ${base.story} Artwork style: radiant Jesus Christ healing motif, William's creative pairing on Dande, not a claim that this song is traditionally about Jesus.`,
      sources: [...base.sources, ...jesus.sources.filter((source) => !base.sources.some((existing) => existing.href === source.href && existing.label === source.label))],
      artSlug: "dande",
    };
  }
  const song = catalogSong(songId);
  if (song) return recordFromCatalog(song);
  return BUILDERS_MEANING;
}

export function motifForSong(songId: string | undefined | null, style: ArtworkStyleId = "auto"): WoodcutMotifId {
  return songMeaningFor(songId, style).motif;
}

export function artworkSlugFor(songId: string | undefined | null, style: ArtworkStyleId = "auto"): string | null {
  return songMeaningFor(songId, style).artSlug;
}

export function buildersMeaning(): SongMeaningRecord {
  return BUILDERS_MEANING;
}

export function formatMeaningSources(record: SongMeaningRecord): string {
  return record.sources.map((source) => source.label).join(" · ");
}

export function catalogSongCount(): number {
  return CATALOG_SONGS.length;
}
