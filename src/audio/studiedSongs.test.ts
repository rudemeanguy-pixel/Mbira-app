import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { guitarAvailability, mutedGuitarSettings } from "./guitarParts.ts";
import {
  MAREHWAREHWA_CHORDS,
  MAREHWAREHWA_STYLE,
  MAWUNGIRA_ENHARIRA,
  STUDIED_SONGS,
  libraryBpmForSong,
  pulsesAreValid,
  studiedGuitarPatternsForLibraryId,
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
check("Marehwarehwa is Nyamaropa on D", MAREHWAREHWA_STYLE.tuningId === "nyamaropa" && MAREHWAREHWA_STYLE.root === "D");
check("Marehwarehwa uses traditional cents at 178", MAREHWAREHWA_STYLE.traditionalCents === true && MAREHWAREHWA_STYLE.bpm === 178);
check("Marehwarehwa has guitar parts", Boolean(MAREHWAREHWA_STYLE.guitars));
check("Marehwarehwa is in SONG_LIST", songList.includes('id: "marehwarehwa_style"'));
check("Marehwarehwa library label names the style", songList.includes("Marehwarehwa style (inspired by Thomas Mapfumo)"));
check("Marehwarehwa lives in the main library", MAREHWAREHWA_STYLE.placement === "library");
check("Marehwarehwa library id matches the song list", MAREHWAREHWA_STYLE.libraryId === "marehwarehwa_style");
check("honesty label says not a transcription", /not a transcription/i.test(MAREHWAREHWA_STYLE.honesty + MAREHWAREHWA_STYLE.credit.text));
check("credit names the recording", MAREHWAREHWA_STYLE.credit.text.includes("Marehwarehwa") && MAREHWAREHWA_STYLE.credit.text.includes("Thomas Mapfumo"));
check("credit names both guitarists", MAREHWAREHWA_STYLE.credit.text.includes("Joshua Hlomayi Dube") && MAREHWAREHWA_STYLE.credit.text.includes('Ashton "Sugar" Chiweshe'));
check("recording link is on the entry", MAREHWAREHWA_STYLE.credit.url === "https://www.youtube.com/watch?v=cv69HX8481E");
check("Marehwarehwa chord roots match the library grid", MAREHWAREHWA_CHORDS.map((c) => c.root + 1).join(",") === "1,3,6,6,4,6,1,3,5,5,3,5");

const marehGuitars = MAREHWAREHWA_STYLE.guitars!;
const marehNotes = [...marehGuitars.electricVoice1, ...marehGuitars.electricVoice2, ...marehGuitars.acoustic];
const marehChordAt = (pulse: number) => MAREHWAREHWA_CHORDS[Math.floor(pulse / 4) % 12];
const marehTones = (c: { root: number; third: number; fifth: number }) => [c.root, c.third, c.fifth];
check(
  "Marehwarehwa guitar notes are chord tones of the Marehwarehwa cycle",
  marehNotes.every((e) => marehTones(marehChordAt(e[0])).includes(e[1]))
);

check("only studied songs are listed", STUDIED_SONGS.every((s) => s.placement === "library"));
check("both studied songs are listed", STUDIED_SONGS.length === 2 && STUDIED_SONGS[0].id === MAREHWAREHWA_STYLE.id && STUDIED_SONGS[1].id === MAWUNGIRA_ENHARIRA.id);
check("Mawungira middle has 48 pulses", MAWUNGIRA_ENHARIRA.kushaura.length === 48);
check("Mawungira high has 48 pulses", MAWUNGIRA_ENHARIRA.kutsinhira.length === 48);
check("Mawungira middle keys are valid", pulsesAreValid(MAWUNGIRA_ENHARIRA.kushaura));
check("Mawungira high keys are valid", pulsesAreValid(MAWUNGIRA_ENHARIRA.kutsinhira));
check("Mawungira is Gandanga on G", MAWUNGIRA_ENHARIRA.tuningId === "gandanga" && MAWUNGIRA_ENHARIRA.root === "G");
check("Mawungira uses traditional cents at 189", MAWUNGIRA_ENHARIRA.traditionalCents === true && MAWUNGIRA_ENHARIRA.bpm === 189);
check("Mawungira high part is one octave up", MAWUNGIRA_ENHARIRA.kutsinhiraOctave === 1);
check("Mawungira has no guitars", MAWUNGIRA_ENHARIRA.guitars === undefined);
check("Mawungira is in SONG_LIST", songList.includes('id: "mawungira_enharira"'));
check("Mawungira library label says the title is unknown", songList.includes("Mawungira Enharira (2007 video, title unknown)"));
check("Mawungira lives in the main library", MAWUNGIRA_ENHARIRA.placement === "library");
check("Mawungira library id matches the song list", MAWUNGIRA_ENHARIRA.libraryId === "mawungira_enharira");
check("library playback uses the studied pulses", mbiraSrc.includes("pulses: MAREHWAREHWA_STYLE.kushaura") && mbiraSrc.includes("pulses: MAWUNGIRA_ENHARIRA.kushaura"));
check("library credits stay verbatim", mbiraSrc.includes("credit: MAREHWAREHWA_STYLE.credit.text") && mbiraSrc.includes("credit: MAWUNGIRA_ENHARIRA.credit.text"));
check("startup song list still begins with Bangiza", songList.trim().startsWith('{ id: "bangiza"'));
check("Nhemamusasa stays in the main dial", songList.includes('id: "nhemamusasa"'));
check("Mawungira title says the song is unknown", /title unknown/i.test(MAWUNGIRA_ENHARIRA.title));
check("Mawungira honesty says reconstruction by ear", /reconstruction by ear/i.test(MAWUNGIRA_ENHARIRA.honesty));
check("Mawungira credit names the group and uploader", MAWUNGIRA_ENHARIRA.credit.text.includes("Mawungira Enharira") && MAWUNGIRA_ENHARIRA.credit.text.includes("Yukiko Nakamura"));
check("Mawungira video link is on the entry", MAWUNGIRA_ENHARIRA.credit.url === "https://www.youtube.com/watch?v=S6wID8jBbGA");
check("Mawungira leaves guessed notes out", MAWUNGIRA_ENHARIRA.kushaura[0].length === 0 && MAWUNGIRA_ENHARIRA.kutsinhira[3].length === 0);
check("Mawungira keeps clearly heard cadence notes", MAWUNGIRA_ENHARIRA.kushaura[11][0] === "R4" && MAWUNGIRA_ENHARIRA.kutsinhira[1][0] === "R2");
check("studied-song box UI is gone", !mbiraSrc.includes("StudiedSongBox") && !mbiraSrc.includes("data-studied-song-box"));
check("library credit line stays on the active studied song", mbiraSrc.includes("data-library-study-credit"));
check("app root list includes G", /\{ value: "G", label: "G \(Marimba \/ Western\)" \}/.test(mbiraSrc));
check("Gandanga tuning is present", mbiraSrc.includes('id: "gandanga"'));
check("startup song remains Mbavarira", mbiraSrc.includes('const DEFAULT_MBIRA_SONG: SongId = "mbavarira"'));
check("startup voice remains classic mbira", mbiraSrc.includes('const DEFAULT_MBIRA_VOICE: InstrumentVoice = "mbira_clean"'));
check("startup kutsinhira stays silent", /kutsinhiraVol: 0/.test(mbiraSrc));
check("startup tempo stays 105", /demoBpm: 105/.test(mbiraSrc));
check("Karigamombe guitars stay off by default", readFileSync(join(root, "src/audio/guitarParts.ts"), "utf8").includes("electricOn: false"));
check("library BPM is 178 for Marehwarehwa", libraryBpmForSong("marehwarehwa_style") === 178);
check("library BPM is 189 for Mawungira", libraryBpmForSong("mawungira_enharira") === 189);
check("library BPM is unset for Nhemamusasa", libraryBpmForSong("nhemamusasa") === null);
check("Marehwarehwa guitar patterns resolve from the library id", studiedGuitarPatternsForLibraryId("marehwarehwa_style") === MAREHWAREHWA_STYLE.guitars);
check("Mawungira has no library guitar patterns", studiedGuitarPatternsForLibraryId("mawungira_enharira") === undefined);

const guitarBase = { song2Id: "karigamombe", linkSong2: true, phraseFilter: 0, chordsStage: false };
check("Marehwarehwa unlocks its guitar dials", guitarAvailability({ ...guitarBase, songId: "marehwarehwa_style", song2Id: "marehwarehwa_style" }).available);
check("Karigamombe still unlocks its guitar dials", guitarAvailability({ ...guitarBase, songId: "karigamombe" }).available);
const nhemaLock = guitarAvailability({ ...guitarBase, songId: "nhemamusasa", song2Id: "nhemamusasa" });
check("Nhemamusasa locks the guitar dials", !nhemaLock.available && nhemaLock.reason.includes("Locked"));
const mawuLock = guitarAvailability({ ...guitarBase, songId: "mawungira_enharira", song2Id: "mawungira_enharira" });
check("Mawungira locks the guitar dials", !mawuLock.available && mawuLock.reason.includes("Locked"));
const mbavLock = guitarAvailability({ ...guitarBase, songId: "mbavarira", song2Id: "mbavarira" });
check("Mbavarira locks the guitar dials", !mbavLock.available && mbavLock.reason.includes("Locked"));
const nyamaLock = guitarAvailability({ ...guitarBase, songId: "nyamaropa", song2Id: "nyamaropa" });
check("Nyamaropa stays locked even though it shares Prog. 1 with Karigamombe", !nyamaLock.available);

const persistedOn = { electricOn: true, electricVol: 70, acousticOn: true, acousticVol: 70 };
const muted = mutedGuitarSettings(persistedOn, false);
check("persisted guitar switches are force-muted when locked", muted.electricOn === false && muted.acousticOn === false);
check("unlocked guitar switches keep their persisted state", mutedGuitarSettings(persistedOn, true).electricOn === true);

if (failures) {
  console.error(failures + " failed");
  process.exit(1);
}
console.log("studied song tests passed");
