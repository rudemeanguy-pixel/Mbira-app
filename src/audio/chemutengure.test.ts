// Focused checks for the Chemutengure teaching transcription, mix-share round-trip,
// 22-key pulse map, groove isolation, and guitar lock.
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { KEYS_22 } from "../lib/mbiraKeys.ts";
import { decodeMixShare, defaultMixShareState, encodeMixShare } from "../lib/mixShare.ts";
import {
  CHEMUTENGURE_CHORD_DEGREES,
  CHEMUTENGURE_CREDIT,
  CHEMUTENGURE_EXACT,
  CHEMUTENGURE_KUSHAURA,
  CHEMUTENGURE_KUTSINHIRA,
  CHEMUTENGURE_KUTSINHIRA_SOURCE,
  CHEMUTENGURE_META,
  CHEMUTENGURE_SONG_ID,
  CHEMUTENGURE_SOURCE,
  chemutengurePairingAllowed,
} from "./chemutengure.ts";
import {
  CHEMUTENGURE_GUITAR_LOCK,
  forceMuteGuitarSettings,
  guitarAvailability,
  guitarsActive,
} from "./guitarParts.ts";

let failures = 0;
let count = 0;
function check(name: string, cond: boolean) {
  count++;
  if (cond) console.log("ok " + name);
  else {
    failures++;
    console.log("FAIL " + name);
  }
}

const root = join(dirname(fileURLToPath(import.meta.url)), "../..");
const mbiraSrc = readFileSync(join(root, "src/instruments/PlayableMbira.tsx"), "utf8");
const mixShareSrc = readFileSync(join(root, "src/lib/mixShare.ts"), "utf8");
const songListMatch = mbiraSrc.match(/const SONG_LIST: Array<\{ id: SongId; label: string; prog: string \}> = \[([\s\S]*?)\];/);
const songList = songListMatch ? songListMatch[1] : "";
const keys22 = new Set(KEYS_22.map((k) => k.id));
const invalidIds = ["B2x", "R9", "R10"];

check("chemutengure is in SONG_LIST", songList.includes('id: "chemutengure"') && songList.includes('label: "Chemutengure"'));
check("chemutengure song-list prog is P1", /id: "chemutengure", label: "Chemutengure", prog: "P1"/.test(songList));
check("chemutengure is in EXACT_SONGS", mbiraSrc.includes("chemutengure: CHEMUTENGURE_EXACT"));
check("chemutengure is in SONG_META / study notes", mbiraSrc.includes("chemutengure: CHEMUTENGURE_META"));
check(
  "chemutengure is in SONG_CHORDS",
  mbiraSrc.includes("chemutengure: makeProgressionChords([1, 3, 4, 3, 1, 3, 5, 3, 1, 3, 4, 3])")
);
check("SONG_CHORDS degrees match the verified 12-slot summary", CHEMUTENGURE_CHORD_DEGREES.join(",") === "1,3,4,3,1,3,5,3,1,3,4,3");
check("mixShare lists chemutengure", mixShareSrc.includes('"chemutengure"'));
check("DEFAULT_MBIRA_SONG remains nhemamusasa3", mbiraSrc.includes('const DEFAULT_MBIRA_SONG: SongId = "nhemamusasa3"'));
check("selecting chemutengure defaults to Nyamaropa Bb", mbiraSrc.includes('nextSong === CHEMUTENGURE_SONG_ID') && mbiraSrc.includes('setTuningId("nyamaropa")') && mbiraSrc.includes('setRootPitch("Bb")'));
check("pairing helper is used by compatibleSongsForPartner", mbiraSrc.includes("chemutengurePairingAllowed(s1, s.id)"));
check("no studied-song card was added", !mbiraSrc.includes("StudiedSongBox") && !mbiraSrc.includes("studiedSongs"));
check("study notes dropdown stays the credits surface", mbiraSrc.includes('testId="study-notes"') && mbiraSrc.includes("data-chemutengure-credits"));

const mix = defaultMixShareState();
mix.slots[0] = { ...mix.slots[0], song: "chemutengure", tuning: "nyamaropa", root: "Bb" };
const mixBack = decodeMixShare(encodeMixShare(mix));
check("mixShare round-trips chemutengure", mixBack.ok === true && mixBack.state.slots[0].song === "chemutengure");
check("mixShare keeps Nyamaropa Bb on the chemutengure slot", mixBack.state.slots[0].tuning === "nyamaropa" && mixBack.state.slots[0].root === "Bb");
check("factory mixShare layout stays 22", defaultMixShareState().layout === "22");
const oldFactory = decodeMixShare("eyJ2IjoxfQ");
check("existing factory ?mix= still opens Mbavarira on 22 keys", oldFactory.ok && oldFactory.state.slots[0].song === "mbavarira" && oldFactory.state.layout === "22");
check("current factory mixShare opens Nhemamusasa 3", defaultMixShareState().slots[0].song === "nhemamusasa3");

check("kushaura has 48 pulses", CHEMUTENGURE_KUSHAURA.pulses.length === 48);
check("kutsinhira has 48 pulses", CHEMUTENGURE_KUTSINHIRA.pulses.length === 48);
check("exact song exposes both 48-pulse parts", CHEMUTENGURE_EXACT.kushaura.pulses.length === 48 && CHEMUTENGURE_EXACT.kutsinhira.pulses.length === 48);

function pulseKeysOk(pulses: string[][]): boolean {
  return pulses.every((pulse) => pulse.every((id) => keys22.has(id) && !invalidIds.includes(id)));
}
check("every kushaura key belongs to KEYS_22", pulseKeysOk(CHEMUTENGURE_KUSHAURA.pulses));
check("every kutsinhira key belongs to KEYS_22", pulseKeysOk(CHEMUTENGURE_KUTSINHIRA.pulses));
check("phrase 3 repeats phrase 1", JSON.stringify(CHEMUTENGURE_KUSHAURA.pulses.slice(24, 36)) === JSON.stringify(CHEMUTENGURE_KUSHAURA.pulses.slice(0, 12)));
check("phrase 4 repeats phrase 2", JSON.stringify(CHEMUTENGURE_KUSHAURA.pulses.slice(36, 48)) === JSON.stringify(CHEMUTENGURE_KUSHAURA.pulses.slice(12, 24)));
check("kutsinhira half 2 repeats half 1", JSON.stringify(CHEMUTENGURE_KUTSINHIRA.pulses.slice(24, 48)) === JSON.stringify(CHEMUTENGURE_KUTSINHIRA.pulses.slice(0, 24)));

check("chemutengure pairs with itself", chemutengurePairingAllowed("chemutengure", "chemutengure"));
check("chemutengure does not pair with nhemamusasa", !chemutengurePairingAllowed("chemutengure", "nhemamusasa"));
check("nhemamusasa does not pair with chemutengure", !chemutengurePairingAllowed("nhemamusasa", "chemutengure"));
check("karigamombe does not pair with chemutengure", !chemutengurePairingAllowed("karigamombe", "chemutengure"));
check("other songs still pair with each other", chemutengurePairingAllowed("nhemamusasa", "karigamombe"));
check("pairing helper names the isolated song id", CHEMUTENGURE_SONG_ID === "chemutengure");

const guitarBase = { songId: "karigamombe", song2Id: "karigamombe", linkSong2: true, phraseFilter: 0, chordsStage: false };
const locked = guitarAvailability({ ...guitarBase, songId: "chemutengure", song2Id: "chemutengure" });
check("guitars lock on chemutengure", !locked.available && locked.reason === CHEMUTENGURE_GUITAR_LOCK);
check("chemutengure lock tooltip names the different chord cycle", locked.reason === "Guitars locked for Chemutengure (different chord cycle)");
check("Karigamombe guitars stay available", guitarAvailability(guitarBase).available);
check("Nhemamusasa still uses the Karigamombe-only lock", guitarAvailability({ ...guitarBase, songId: "nhemamusasa", song2Id: "nhemamusasa" }).reason.includes("Karigamombe"));
const persistedOn = { electricOn: true, electricVol: 70, acousticOn: true, acousticVol: 70 };
check("switching to chemutengure force-mutes guitar tracks", !guitarsActive(persistedOn, locked.available));
const muted = forceMuteGuitarSettings(persistedOn, locked.available);
check("force-mute clears guitar on switches for chemutengure", muted.electricOn === false && muted.acousticOn === false);
check("Karigamombe guitar playback is unchanged when unlocked", guitarsActive(persistedOn, guitarAvailability(guitarBase).available));

check("credits name Mugove and Gwenyambira", CHEMUTENGURE_CREDIT.includes("Mugove wekwa Chigwedere") && CHEMUTENGURE_META.masters.includes("Gwenyambira"));
check("credits include both YouTube lessons", CHEMUTENGURE_SOURCE.includes("zk-eShwNXnk") && CHEMUTENGURE_KUTSINHIRA_SOURCE.includes("GQfHAgLi8w4") && CHEMUTENGURE_META.note.includes("zk-eShwNXnk") && CHEMUTENGURE_META.note.includes("GQfHAgLi8w4"));
check("honesty note says the pattern is skeletal", CHEMUTENGURE_META.note.includes("Not a full performance transcription"));
check("study note keeps the Bb Nyamaropa teaching pitch", CHEMUTENGURE_META.tuning.includes("Nyamaropa") && CHEMUTENGURE_META.tuning.includes("Bb"));

if (failures) {
  console.error(failures + " chemutengure tests failed");
  process.exit(1);
}
console.log("chemutengure tests passed (" + count + ")");
