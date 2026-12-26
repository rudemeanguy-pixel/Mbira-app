import { existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { ARTWORK_STYLE_IDS, REPERTOIRE_SONG_IDS, artworkSlugFor, catalogSongCount, songMeaningFor } from "./songMeanings.ts";

const root = join(dirname(fileURLToPath(import.meta.url)), "../..");

let failed = 0;

function check(name: string, cond: boolean): void {
  if (!cond) {
    failed += 1;
    console.error(`FAIL ${name}`);
  } else {
    console.log(`ok ${name}`);
  }
}

check("repertoire lists every built-in song", REPERTOIRE_SONG_IDS.length === 24);
check("catalog includes 24 songs plus todzungaira", catalogSongCount() === 25);
check("artwork styles include builders, jesus, and todzungaira", ARTWORK_STYLE_IDS.includes("todzungaira") && ARTWORK_STYLE_IDS.includes("jesus") && ARTWORK_STYLE_IDS.includes("builders"));

for (const songId of REPERTOIRE_SONG_IDS) {
  const record = songMeaningFor(songId);
  check(`${songId} has a traditional meaning`, record.meaning.length > 40);
  check(`${songId} has a visual motif description`, record.motifDescription.length > 12);
  check(`${songId} credits at least one public source`, record.sources.length > 0 && record.sources.every((source) => source.label && /^https?:\/\//.test(source.href)));
  check(`${songId} has a bundled woodcut`, !!record.artSlug && existsSync(join(root, "public/qr-art", `${record.artSlug}.png`)));
}

check("shumba woodcut is the lion slug", artworkSlugFor("shumba") === "shumba");
check("chemutengure woodcut is the ox-wagon slug", artworkSlugFor("chemutengure") === "chemutengure");
check("dande uses the jesus pairing woodcut", artworkSlugFor("dande") === "dande");
check("custom mix defaults to mbira builders", artworkSlugFor(undefined) === "builders" && songMeaningFor(undefined).motif === "builders");
check("builders style uses the builders woodcut", artworkSlugFor("shumba", "builders") === "builders" && existsSync(join(root, "public/qr-art/builders.png")));
check("jesus style uses dande art", artworkSlugFor("nhemamusasa", "jesus") === "dande");
check("todzungaira is selectable", artworkSlugFor("mbavarira", "todzungaira") === "todzungaira");
check("todzungaira meaning says we are lost", songMeaningFor("todzungaira", "todzungaira").meaning.toLowerCase().includes("lost"));
check("dande meaning labels the jesus pairing as creative", songMeaningFor("dande").meaning.toLowerCase().includes("creative pairing"));
check("mbavarira meaning keeps the kurova guva death reading", songMeaningFor("mbavarira").meaning.toLowerCase().includes("kurova guva"));
check("bangiza meaning is showing the way", songMeaningFor("bangiza").meaning.toLowerCase().includes("showing the way"));
check("no displayed source uses a local file url", REPERTOIRE_SONG_IDS.every((songId) => songMeaningFor(songId).sources.every((source) => !source.href.startsWith("file:") && !source.label.includes("/workspace/"))));

if (failed) {
  console.error(`${failed} failed`);
  process.exit(1);
}
console.log("song meaning tests passed");
