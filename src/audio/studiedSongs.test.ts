import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import {
  MAWUNGIRA_ENHARIRA,
  STUDIED_SONGS,
  STUDIED_SONG_STORAGE_KEY,
  clearStudiedSongStore,
  factoryStudiedSongStore,
  loadStudiedSongStore,
  pulsesAreValid,
  saveStudiedSongStore,
} from "./studiedSongs.ts";

let failures = 0;
function check(name: string, cond: boolean) {
  if (cond) console.log("ok " + name);
  else {
    failures++;
    console.log("FAIL " + name);
  }
}

const root = join(dirname(fileURLToPath(import.meta.url)), "../..");
const mbiraSrc = readFileSync(join(root, "src/instruments/PlayableMbira.tsx"), "utf8");
const songListMatch = mbiraSrc.match(/const SONG_LIST: Array<\{ id: SongId; label: string; prog: string \}> = \[([\s\S]*?)\];/);
const songList = songListMatch ? songListMatch[1] : "";

check("studied songs stay available for the main song list", STUDIED_SONGS.length === 1 && STUDIED_SONGS[0].id === MAWUNGIRA_ENHARIRA.id);
check("Mawungira is the remaining studied song", STUDIED_SONGS.length === 1 && STUDIED_SONGS[0].id === MAWUNGIRA_ENHARIRA.id);
check("Mawungira middle has 48 pulses", MAWUNGIRA_ENHARIRA.kushaura.length === 48);
check("Mawungira high has 48 pulses", MAWUNGIRA_ENHARIRA.kutsinhira.length === 48);
check("Mawungira middle keys are valid", pulsesAreValid(MAWUNGIRA_ENHARIRA.kushaura));
check("Mawungira high keys are valid", pulsesAreValid(MAWUNGIRA_ENHARIRA.kutsinhira));
check("Mawungira is Gandanga on G", MAWUNGIRA_ENHARIRA.tuningId === "gandanga" && MAWUNGIRA_ENHARIRA.root === "G");
check("Mawungira is in SONG_LIST", songList.includes('id: "mawungira_enharira"'));
check("Mawungira library label says the title is unknown", songList.includes("Title unknown — Mawungira Enharira (2007, Mbira dzeNharira)"));
check("song list does not treat Mawungira as the song name", !songList.includes('label: "Mawungira Enharira (2007 video, title unknown)"'));
check("Mawungira plays from the main song list, not a separate card", !mbiraSrc.includes("<StudiedSongBox") && !mbiraSrc.includes("data-studied-song-box"));
check("Mawungira library id matches the song list", MAWUNGIRA_ENHARIRA.libraryId === "mawungira_enharira");
check("library playback uses the studied pulses", mbiraSrc.includes("pulses: MAWUNGIRA_ENHARIRA.kushaura"));
check("library credits stay verbatim", mbiraSrc.includes("credit: MAWUNGIRA_ENHARIRA.credit.text"));
check("startup song list still begins with Bangiza", songList.trim().startsWith('{ id: "bangiza"'));
check("Mawungira title says the song is unknown", /title unknown/i.test(MAWUNGIRA_ENHARIRA.title));
check("Mawungira title names the group and Mbira dzeNharira", MAWUNGIRA_ENHARIRA.title.includes("Mawungira Enharira") && MAWUNGIRA_ENHARIRA.title.includes("Mbira dzeNharira"));
check("Mawungira honesty says reconstruction by ear", /reconstruction by ear/i.test(MAWUNGIRA_ENHARIRA.honesty));
check("Mawungira credit names the group and uploader", MAWUNGIRA_ENHARIRA.credit.text.includes("Mawungira Enharira") && MAWUNGIRA_ENHARIRA.credit.text.includes("Yukiko Nakamura"));
check("Mawungira video link is on the entry", MAWUNGIRA_ENHARIRA.credit.url === "https://www.youtube.com/watch?v=S6wID8jBbGA");
check("Mawungira leaves guessed notes out", MAWUNGIRA_ENHARIRA.kushaura[0].length === 0 && MAWUNGIRA_ENHARIRA.kutsinhira[3].length === 0);
check("Mawungira keeps clearly heard cadence notes", MAWUNGIRA_ENHARIRA.kushaura[11][0] === "R4" && MAWUNGIRA_ENHARIRA.kutsinhira[1][0] === "R2");
check("main player keeps Mawungira honesty and credits", mbiraSrc.includes("data-library-study-credit") && mbiraSrc.includes("Credits & Study Notes"));
check("Mawungira stays isolated from other grooves", mbiraSrc.includes('s1 !== "mawungira_enharira" && s.id !== "mawungira_enharira"'));
check("Play button does not treat Mawungira as the song name", mbiraSrc.includes('return "TITLE UNKNOWN"'));
check("built-in Mahororo stays in the song list", songList.includes('id: "mahororo"') && songList.includes('label: "Mahororo"'));
const removedStudyId = ["mahororo", "magaya", "2010"].join("_");
const removedStudyGroup = ["Mhuri", "yekwa", "Magaya"].join(" ");
check("2010 Mahororo study is absent from the song list", !songList.includes(removedStudyId) && !songList.includes(removedStudyGroup));
check("2010 Mahororo study is absent from the player", !mbiraSrc.includes(removedStudyId) && !mbiraSrc.includes(removedStudyGroup));
check("Marehwarehwa stays out", !mbiraSrc.toLowerCase().includes("marehwarehwa") && !JSON.stringify(STUDIED_SONGS).toLowerCase().includes("marehwarehwa"));
check("app root list includes G", /\{ value: "G", label: "G \(Marimba \/ Western\)" \}/.test(mbiraSrc));
check("Gandanga tuning is present", mbiraSrc.includes('id: "gandanga"'));
check("startup song remains Mbavarira", mbiraSrc.includes('const DEFAULT_MBIRA_SONG: SongId = "mbavarira"'));
check("startup voice remains classic mbira", mbiraSrc.includes('const DEFAULT_MBIRA_VOICE: InstrumentVoice = "mbira_clean"'));
check("startup kutsinhira stays silent", /kutsinhiraVol: 0/.test(mbiraSrc));
check("startup tempo stays 105", /demoBpm: 105/.test(mbiraSrc));
check("Karigamombe guitars stay off by default", readFileSync(join(root, "src/audio/guitarParts.ts"), "utf8").includes("electricOn: false"));

const store = new Map<string, string>();
(globalThis as { window?: unknown }).window = {
  localStorage: {
    getItem: (k: string) => (store.has(k) ? store.get(k)! : null),
    setItem: (k: string, v: string) => void store.set(k, v),
    removeItem: (k: string) => void store.delete(k),
  },
};

clearStudiedSongStore();
check("fresh studied store is factory", loadStudiedSongStore().selectedId === MAWUNGIRA_ENHARIRA.id);
saveStudiedSongStore({ selectedId: MAWUNGIRA_ENHARIRA.id });
check("factory studied selection does not persist", !store.has(STUDIED_SONG_STORAGE_KEY));
store.set(STUDIED_SONG_STORAGE_KEY, JSON.stringify({ selectedId: "removed-studied-song", guitars: { leftover: { electricOn: true } } }));
check("unknown studied selection falls back to Mawungira", loadStudiedSongStore().selectedId === MAWUNGIRA_ENHARIRA.id);
clearStudiedSongStore();
check("cleared studied store is factory again", loadStudiedSongStore().selectedId === MAWUNGIRA_ENHARIRA.id);

if (failures) {
  console.error(failures + " failed");
  process.exit(1);
}
console.log("studied song tests passed");
