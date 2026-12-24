import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import {
  MAHORORO_MAGAYA_2010,
  MAHORORO_VARIATION_CORE,
  MAHORORO_VARIATION_END,
  MAHORORO_VARIATION_MID,
  MAHORORO_VARIATION_SEQUENCE,
  MAWUNGIRA_ENHARIRA,
  STUDIED_SONGS,
  STUDIED_SONG_STORAGE_KEY,
  clearStudiedSongStore,
  loadStudiedSongStore,
  pulsesAreValid,
  saveStudiedSongStore,
  setMahororoLibraryVariationId,
  studiedSongPlaybackParts,
} from "./studiedSongs.ts";
import {
  MAHORORO_CORE_COMBINED,
  MAHORORO_END_HIGH_COMBINED,
  MAHORORO_MID_HIGH_COMBINED,
} from "./mahororoMagaya2010Patterns.ts";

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

check("studied songs keep Mawungira and add Mahororo", STUDIED_SONGS.length === 2 && STUDIED_SONGS[0].id === MAWUNGIRA_ENHARIRA.id && STUDIED_SONGS[1].id === MAHORORO_MAGAYA_2010.id);
check("Mawungira middle has 48 pulses", MAWUNGIRA_ENHARIRA.kushaura.length === 48);
check("Mawungira high has 48 pulses", MAWUNGIRA_ENHARIRA.kutsinhira.length === 48);
check("Mawungira middle keys are valid", pulsesAreValid(MAWUNGIRA_ENHARIRA.kushaura));
check("Mawungira high keys are valid", pulsesAreValid(MAWUNGIRA_ENHARIRA.kutsinhira));
check("Mawungira is Gandanga on G", MAWUNGIRA_ENHARIRA.tuningId === "gandanga" && MAWUNGIRA_ENHARIRA.root === "G");
check("Mawungira is in SONG_LIST", songList.includes('id: "mawungira_enharira"'));
check("Mawungira library label says the title is unknown", songList.includes("Title unknown — Mawungira Enharira (2007, Mbira dzeNharira)"));
check("song list does not treat Mawungira as the song name", !songList.includes('label: "Mawungira Enharira (2007 video, title unknown)"'));
check("studied songs play from the main song list, not a separate card", !mbiraSrc.includes("<StudiedSongBox") && !mbiraSrc.includes("data-studied-song-box"));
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
check("main player keeps study honesty and credits", mbiraSrc.includes("data-library-study-credit") && mbiraSrc.includes("Credits & Study Notes"));
check("Mawungira stays isolated from other grooves", mbiraSrc.includes('s1 !== "mawungira_enharira" && s.id !== "mawungira_enharira"'));
check("Mahororo study stays isolated from other grooves", mbiraSrc.includes('s1 !== "mahororo_magaya_2010" && s.id !== "mahororo_magaya_2010"'));
check("Play button does not treat Mawungira as the song name", mbiraSrc.includes('return "TITLE UNKNOWN"') && !mbiraSrc.includes("PLAY ${songId.toUpperCase()}"));
check("cross-tuning presets lock for studied songs", mbiraSrc.includes("disabled={grooveLocked}") && mbiraSrc.includes("data-cross-tuning-groove-lock"));
check("built-in Mahororo stays in the song list", songList.includes('id: "mahororo"') && songList.includes('label: "Mahororo"'));
check("Mahororo study is in SONG_LIST", songList.includes('id: "mahororo_magaya_2010"'));
check("Mahororo study label is distinct", songList.includes("Mahororo (Mhuri yekwa Magaya, 2010 study)"));
check("Mahororo study library id matches", MAHORORO_MAGAYA_2010.libraryId === "mahororo_magaya_2010");
check("Mahororo study uses Mahororo tuning on Bb", MAHORORO_MAGAYA_2010.tuningId === "mahororo" && MAHORORO_MAGAYA_2010.root === "Bb" && MAHORORO_MAGAYA_2010.traditionalCents);
check("Mahororo study tempo is 175", MAHORORO_MAGAYA_2010.bpm === 175);
check("Mahororo study hosho is classic with buzz", MAHORORO_MAGAYA_2010.hoshoPattern === "classic" && MAHORORO_MAGAYA_2010.hoshoBuzz);
check("Mahororo study offset is 0", MAHORORO_MAGAYA_2010.kutsinhiraOffset === 0);
check("Mahororo honesty names register split and Bb5", /register/i.test(MAHORORO_MAGAYA_2010.honesty) && /kutsinhiraOffset 0 is unverified/.test(MAHORORO_MAGAYA_2010.honesty) && /Bb5/.test(MAHORORO_MAGAYA_2010.honesty));
check("Mahororo credit names the group and players", MAHORORO_MAGAYA_2010.credit.text.includes("Mhuri yekwa Magaya") && MAHORORO_MAGAYA_2010.credit.text.includes("Cosmas Magaya") && MAHORORO_MAGAYA_2010.credit.text.includes("Jenny Muchumi") && MAHORORO_MAGAYA_2010.credit.text.includes("Jane Chingodza") && MAHORORO_MAGAYA_2010.credit.text.includes("Mudavanhu Magaya") && MAHORORO_MAGAYA_2010.credit.text.includes("Kudakwashe Sikalela") && MAHORORO_MAGAYA_2010.credit.text.includes("Artwell Kusarurwa") && MAHORORO_MAGAYA_2010.credit.text.includes("Melissa Cara Rigoli") && MAHORORO_MAGAYA_2010.credit.text.includes("dzivaproductions.com") && MAHORORO_MAGAYA_2010.credit.text.includes("Sophie Lardé") && MAHORORO_MAGAYA_2010.credit.text.includes("Melissa Cara"));
check("Mahororo video link is on the entry", MAHORORO_MAGAYA_2010.credit.url === "https://www.youtube.com/watch?v=TS5ASXu44bQ");
check("Mahororo study does not cite unused archives", !JSON.stringify(MAHORORO_MAGAYA_2010).includes("sympathetic-resonances.org") && !JSON.stringify(MAHORORO_MAGAYA_2010).includes("mbira.online"));
check("Mahororo info notes tempo drift and V5", /156/.test(MAHORORO_MAGAYA_2010.infoNote ?? "") && /188/.test(MAHORORO_MAGAYA_2010.infoNote ?? "") && /V5/.test(MAHORORO_MAGAYA_2010.infoNote ?? ""));
check("Mahororo has three playable variations", (MAHORORO_MAGAYA_2010.variations ?? []).map((v) => v.id).join(",") === "core,mid_high,end_high");
check("Mahororo variation labels stay descriptive", (MAHORORO_MAGAYA_2010.variations ?? []).map((v) => v.label).join("|") === "V1 / V2 Core / Sparse|V3 Mid-cycle High Line|V4 End-of-cycle High Line");

function hits(pulses: string[][]): number {
  return pulses.reduce((n, pulse) => n + pulse.length, 0);
}
function hasKey(pulses: string[][], key: string): boolean {
  return pulses.some((pulse) => pulse.includes(key));
}
function samePulses(a: string[][], b: string[][]): boolean {
  return JSON.stringify(a) === JSON.stringify(b);
}

const coreParts = studiedSongPlaybackParts(MAHORORO_MAGAYA_2010, MAHORORO_VARIATION_CORE);
const midParts = studiedSongPlaybackParts(MAHORORO_MAGAYA_2010, MAHORORO_VARIATION_MID);
const endParts = studiedSongPlaybackParts(MAHORORO_MAGAYA_2010, MAHORORO_VARIATION_END);
const seqParts = studiedSongPlaybackParts(MAHORORO_MAGAYA_2010, MAHORORO_VARIATION_SEQUENCE);

check("Mahororo core parts have 48 pulses", coreParts.kushaura.length === 48 && coreParts.kutsinhira.length === 48);
check("Mahororo mid parts have 48 pulses", midParts.kushaura.length === 48 && midParts.kutsinhira.length === 48);
check("Mahororo end parts have 48 pulses", endParts.kushaura.length === 48 && endParts.kutsinhira.length === 48);
check("Mahororo core keys are valid", pulsesAreValid(coreParts.kushaura) && pulsesAreValid(coreParts.kutsinhira));
check("Mahororo mid keys are valid", pulsesAreValid(midParts.kushaura) && pulsesAreValid(midParts.kutsinhira));
check("Mahororo end keys are valid", pulsesAreValid(endParts.kushaura) && pulsesAreValid(endParts.kutsinhira));
check("Mahororo arrays omit hiBb", !hasKey(MAHORORO_CORE_COMBINED, "hiBb") && !hasKey(MAHORORO_MID_HIGH_COMBINED, "hiBb") && !hasKey(MAHORORO_END_HIGH_COMBINED, "hiBb") && !hasKey(coreParts.kushaura, "hiBb") && !hasKey(midParts.kushaura, "hiBb") && !hasKey(endParts.kushaura, "hiBb"));
check("Mahororo core has 106 hits", hits(MAHORORO_CORE_COMBINED) === 106);
check("Mahororo mid high line has 125 hits", hits(MAHORORO_MID_HIGH_COMBINED) === 125);
check("Mahororo end high line has 120 hits", hits(MAHORORO_END_HIGH_COMBINED) === 120);
check("Mahororo core occupies 43 pulses", MAHORORO_CORE_COMBINED.filter((pulse) => pulse.length > 0).length === 43);
check("Mahororo default parts match core variation", samePulses(MAHORORO_MAGAYA_2010.kushaura, coreParts.kushaura) && samePulses(MAHORORO_MAGAYA_2010.kutsinhira, coreParts.kutsinhira));
check("Mahororo mid high line adds upper keys", hits(midParts.kushaura) > hits(coreParts.kushaura));
check("Mahororo end high line adds late upper keys", endParts.kushaura[42].includes("R8") && coreParts.kushaura[42].length === 0);
check("Mahororo sequence concatenates eight cycles", seqParts.kushaura.length === 384 && seqParts.kutsinhira.length === 384);
check("Mahororo variation switching changes the upper part", !samePulses(coreParts.kushaura, midParts.kushaura) && !samePulses(midParts.kushaura, endParts.kushaura));
check("library playback uses Mahororo studied pulses", mbiraSrc.includes("mahororoLibraryParts()"));
check("Mahororo tuning cents stay Ionian", mbiraSrc.includes("cents: [0, 174, 360, 512, 694, 870, 1094]"));
check("main player has a Mahororo variation picker", mbiraSrc.includes("data-library-study-variation"));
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
saveStudiedSongStore({ selectedId: MAHORORO_MAGAYA_2010.id, variationId: MAHORORO_VARIATION_MID });
check("Mahororo variation persists", loadStudiedSongStore().selectedId === MAHORORO_MAGAYA_2010.id && loadStudiedSongStore().variationId === MAHORORO_VARIATION_MID);
setMahororoLibraryVariationId(MAHORORO_VARIATION_END);
check("library variation switch selects end high line", studiedSongPlaybackParts(MAHORORO_MAGAYA_2010, MAHORORO_VARIATION_END).kushaura[42].includes("R8"));
clearStudiedSongStore();
check("cleared studied store is factory again", loadStudiedSongStore().selectedId === MAWUNGIRA_ENHARIRA.id);

if (failures) {
  console.error(failures + " failed");
  process.exit(1);
}
console.log("studied song tests passed");
