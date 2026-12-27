import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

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
const mixShareSrc = readFileSync(join(root, "src/lib/mixShare.ts"), "utf8");
const readme = readFileSync(join(root, "README.md"), "utf8");
const songListMatch = mbiraSrc.match(/const SONG_LIST: Array<\{ id: SongId; label: string; prog: string \}> = \[([\s\S]*?)\];/);
const songList = songListMatch ? songListMatch[1] : "";

const removedSongIds = [
  ["mawungira", "enharira"].join("_"),
  ["mahororo", "magaya", "2010"].join("_"),
  ["mare", "hwarehwa"].join(""),
];

const removedModule = ["studied", "Songs"].join("");
const removedCard = ["Studied", "Song", "Box"].join("");
check("studied song module is gone", !existsSync(join(root, "src/audio/" + removedModule + ".ts")));
check("studied song card stays deleted", !existsSync(join(root, "src/components/" + removedCard + ".tsx")));
check("research note stays on disk", existsSync(join(root, "docs/research/mawungira-enharira.md")));
check("startup song list still begins with Bangiza", songList.trim().startsWith('{ id: "bangiza"'));
check("built-in Mahororo stays in the song list", songList.includes('id: "mahororo"') && songList.includes('label: "Mahororo"'));
check("Mbavarira stays in the song list", songList.includes('id: "mbavarira"'));
check("Karigamombe stays in the song list", songList.includes('id: "karigamombe"'));
check("Nhemamusasa stays in the song list", songList.includes('id: "nhemamusasa"'));
check("song list has no video-study entries", !/prog: "Nharira"|prog: "Study"/.test(songList));
for (const id of removedSongIds) {
  check(id + " is absent from the song list", !songList.includes(id));
  check(id + " is absent from the player", !mbiraSrc.includes(id));
  check(id + " is absent from share links", !mixShareSrc.includes(id));
}
check("app feature README no longer lists the 2007 study", !readme.includes("Title unknown — Mawungira Enharira") && !readme.includes("Mawungira Enharira (2007 video, title unknown)"));
check("separate studied-song card stays gone", !mbiraSrc.includes("<" + removedCard) && !mbiraSrc.includes("data-studied-song-box"));
check("startup song is Nhemamusasa 3", mbiraSrc.includes('const DEFAULT_MBIRA_SONG: SongId = "nhemamusasa3"'));
check("startup voice is Mbira with buzzer", mbiraSrc.includes('const DEFAULT_MBIRA_VOICE: InstrumentVoice = "real_mbira"'));
check("startup buzz stays on", mbiraSrc.includes("const DEFAULT_MBIRA_BUZZ_ON = true"));
check("factory Duriro uses Mbira with buzzer", mbiraSrc.includes("voice3: DEFAULT_MBIRA_VOICE"));
check("startup tempo stays 105", /demoBpm: 105/.test(mbiraSrc));
check("mix share wire defaults stay on Mbavarira", readFileSync(join(root, "src/lib/mixShare.ts"), "utf8").includes('song: "mbavarira", linked: true, tuning: "gandanga", root: "A", voice: "real_mbira"'));
check("newly added extras default to Mbira with buzzer", mbiraSrc.includes('voice: DEFAULT_MBIRA_VOICE') && !mbiraSrc.includes('part: "high_counter", voice: "mbira_clean"'));
check("Karigamombe guitars stay off by default", readFileSync(join(root, "src/audio/guitarParts.ts"), "utf8").includes("electricOn: false"));
check("Root control stays in the Mixing Station", mbiraSrc.includes("OrchestraRootControl"));

if (failures) {
  console.error(failures + " failed");
  process.exit(1);
}
console.log("studied song tests passed");
