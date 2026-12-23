import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import {
  MAREHWAREHWA_STYLE,
  MAWUNGIRA_ENHARIRA,
  STUDIED_GUITAR_FACTORY,
  STUDIED_SONGS,
  STUDIED_SONG_STORAGE_KEY,
  clearStudiedSongStore,
  factoryStudiedSongStore,
  loadStudiedSongStore,
  pulsesAreValid,
  saveStudiedSongStore,
  studiedGuitarsActive,
  studiedGuitarsFor,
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

check("Marehwarehwa kushaura has 48 pulses", MAREHWAREHWA_STYLE.kushaura.length === 48);
check("Marehwarehwa kutsinhira has 48 pulses", MAREHWAREHWA_STYLE.kutsinhira.length === 48);
check("Marehwarehwa kushaura keys are valid", pulsesAreValid(MAREHWAREHWA_STYLE.kushaura));
check("Marehwarehwa kutsinhira keys are valid", pulsesAreValid(MAREHWAREHWA_STYLE.kutsinhira));
check("studied guitars factory is off", STUDIED_GUITAR_FACTORY.electricOn === false && STUDIED_GUITAR_FACTORY.acousticOn === false);
check("studied guitar store starts silent", !studiedGuitarsActive(studiedGuitarsFor(factoryStudiedSongStore(), MAREHWAREHWA_STYLE.id)));
check("Marehwarehwa is in SONG_LIST", songList.includes('id: "marehwarehwa_style"') && songList.includes("not a transcription") === false);
check("Marehwarehwa library label names the style", songList.includes("Marehwarehwa style (inspired by Thomas Mapfumo)"));
check("Marehwarehwa stays in its own box", MAREHWAREHWA_STYLE.placement === "box");
check("Marehwarehwa library id matches the song list", MAREHWAREHWA_STYLE.libraryId === "marehwarehwa_style");
check("honesty label says not a transcription", /not a transcription/i.test(MAREHWAREHWA_STYLE.honesty + MAREHWAREHWA_STYLE.credit.text));
check("credit names the recording", MAREHWAREHWA_STYLE.credit.text.includes("Marehwarehwa") && MAREHWAREHWA_STYLE.credit.text.includes("Thomas Mapfumo"));
check("recording link is on the entry", MAREHWAREHWA_STYLE.credit.url === "https://www.youtube.com/watch?v=cv69HX8481E");
check("only studied songs are listed", STUDIED_SONGS.every((s) => s.placement === "box"));
check("Mawungira middle has 48 pulses", MAWUNGIRA_ENHARIRA.kushaura.length === 48);
check("Mawungira high has 48 pulses", MAWUNGIRA_ENHARIRA.kutsinhira.length === 48);
check("Mawungira middle keys are valid", pulsesAreValid(MAWUNGIRA_ENHARIRA.kushaura));
check("Mawungira high keys are valid", pulsesAreValid(MAWUNGIRA_ENHARIRA.kutsinhira));
check("Mawungira is Gandanga on G", MAWUNGIRA_ENHARIRA.tuningId === "gandanga" && MAWUNGIRA_ENHARIRA.root === "G");
check("Mawungira has no guitars", MAWUNGIRA_ENHARIRA.guitars === undefined);
check("Mawungira is in SONG_LIST", songList.includes('id: "mawungira_enharira"'));
check("Mawungira library label says the title is unknown", songList.includes("Mawungira Enharira (2007 video, title unknown)"));
check("Mawungira stays in the studied-song box", MAWUNGIRA_ENHARIRA.placement === "box" && STUDIED_SONGS.some((s) => s.id === MAWUNGIRA_ENHARIRA.id));
check("Mawungira library id matches the song list", MAWUNGIRA_ENHARIRA.libraryId === "mawungira_enharira");
check("library playback uses the studied pulses", mbiraSrc.includes("pulses: MAREHWAREHWA_STYLE.kushaura") && mbiraSrc.includes("pulses: MAWUNGIRA_ENHARIRA.kushaura"));
check("library credits stay verbatim", mbiraSrc.includes("credit: MAREHWAREHWA_STYLE.credit.text") && mbiraSrc.includes("credit: MAWUNGIRA_ENHARIRA.credit.text"));
check("startup song list still begins with Bangiza", songList.trim().startsWith('{ id: "bangiza"'));
check("Mawungira title says the song is unknown", /title unknown/i.test(MAWUNGIRA_ENHARIRA.title));
check("Mawungira honesty says reconstruction by ear", /reconstruction by ear/i.test(MAWUNGIRA_ENHARIRA.honesty));
check("Mawungira credit names the group and uploader", MAWUNGIRA_ENHARIRA.credit.text.includes("Mawungira Enharira") && MAWUNGIRA_ENHARIRA.credit.text.includes("Yukiko Nakamura"));
check("Mawungira video link is on the entry", MAWUNGIRA_ENHARIRA.credit.url === "https://www.youtube.com/watch?v=S6wID8jBbGA");
check("Mawungira leaves guessed notes out", MAWUNGIRA_ENHARIRA.kushaura[0].length === 0 && MAWUNGIRA_ENHARIRA.kutsinhira[3].length === 0);
check("Mawungira keeps clearly heard cadence notes", MAWUNGIRA_ENHARIRA.kushaura[11][0] === "R4" && MAWUNGIRA_ENHARIRA.kutsinhira[1][0] === "R2");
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
check("fresh studied store is factory", loadStudiedSongStore().selectedId === MAREHWAREHWA_STYLE.id);
saveStudiedSongStore({
  selectedId: MAREHWAREHWA_STYLE.id,
  guitars: { [MAREHWAREHWA_STYLE.id]: { electricOn: true, electricVol: 70, acousticOn: false, acousticVol: 70 } },
});
check("studied guitar choice uses its own key", store.has(STUDIED_SONG_STORAGE_KEY));
check("saving studied guitars does not write mbira mix keys", ![...store.keys()].some((k) => k.includes("mbira") && k !== STUDIED_SONG_STORAGE_KEY));
const loaded = loadStudiedSongStore();
check("studied electric switch restores", studiedGuitarsFor(loaded, MAREHWAREHWA_STYLE.id).electricOn === true);
clearStudiedSongStore();
check("cleared studied store is silent again", !studiedGuitarsActive(studiedGuitarsFor(loadStudiedSongStore(), MAREHWAREHWA_STYLE.id)));

if (failures) {
  console.error(failures + " failed");
  process.exit(1);
}
console.log("studied song tests passed");
