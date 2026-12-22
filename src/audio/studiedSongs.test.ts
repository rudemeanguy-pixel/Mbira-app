import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import {
  MAREHWAREHWA_STYLE,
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
check("Marehwarehwa is not in SONG_LIST", !songList.includes("marehwarehwa") && !songList.includes(MAREHWAREHWA_STYLE.id));
check("Marehwarehwa stays in its own box", MAREHWAREHWA_STYLE.placement === "box");
check("honesty label says not a transcription", /not a transcription/i.test(MAREHWAREHWA_STYLE.honesty + MAREHWAREHWA_STYLE.credit.text));
check("credit names the recording", MAREHWAREHWA_STYLE.credit.text.includes("Marehwarehwa") && MAREHWAREHWA_STYLE.credit.text.includes("Thomas Mapfumo"));
check("recording link is on the entry", MAREHWAREHWA_STYLE.credit.url === "https://www.youtube.com/watch?v=cv69HX8481E");
check("only studied songs are listed", STUDIED_SONGS.every((s) => s.placement === "box"));
check("Mawungira Enharira is not invented", !STUDIED_SONGS.some((s) => /mawungira/i.test(s.id + s.title + s.pickLabel)));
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
