// Tests for the v5.3 guitar accompaniment: defaults, availability, persistence and Factory Reset storage.
import {
  GUITAR_FACTORY,
  GUITAR_STORAGE_KEY,
  clearGuitarSettings,
  guitarAvailability,
  guitarStateKey,
  guitarsActive,
  loadGuitarSettings,
  mutedGuitarSettings,
  sanitizeGuitarSettings,
  saveGuitarSettings,
  GUITAR_PATTERNS,
  GUITAR_PATTERNS_ELECTRIC_PREVIOUS,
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

// in-memory localStorage
const store = new Map<string, string>();
(globalThis as any).window = {
  localStorage: {
    getItem: (k: string) => (store.has(k) ? store.get(k)! : null),
    setItem: (k: string, v: string) => void store.set(k, v),
    removeItem: (k: string) => void store.delete(k),
  },
};

// defaults
check("factory: electric off", GUITAR_FACTORY.electricOn === false);
check("factory: acoustic off", GUITAR_FACTORY.acousticOn === false);
const fresh = loadGuitarSettings();
check("fresh load is factory (both off)", !fresh.electricOn && !fresh.acousticOn);
check("fresh load volumes 70", fresh.electricVol === 70 && fresh.acousticVol === 70);
check("guitars inactive by default on Karigamombe", !guitarsActive(fresh, true));
check("guitars-off cache key suffix is empty (v5.2 key unchanged)", guitarStateKey(fresh, true) === "");

// availability
const base = { songId: "karigamombe", song2Id: "karigamombe", linkSong2: true, phraseFilter: 0, chordsStage: false };
check("available on Karigamombe", guitarAvailability(base).available);
check("available on Marehwarehwa", guitarAvailability({ ...base, songId: "marehwarehwa_style", song2Id: "marehwarehwa_style" }).available);
const other = guitarAvailability({ ...base, songId: "nyamaropa", song2Id: "nyamaropa" });
check("unavailable on Nyamaropa", !other.available && other.reason.includes("Locked"));
const nhemamusasa = guitarAvailability({ ...base, songId: "nhemamusasa", song2Id: "nhemamusasa" });
check("unavailable on Nhemamusasa", !nhemamusasa.available && nhemamusasa.reason.includes("Locked"));
const mawungira = guitarAvailability({ ...base, songId: "mawungira_enharira", song2Id: "mawungira_enharira" });
check("unavailable on Mawungira Enharira", !mawungira.available && mawungira.reason.includes("Locked"));
const marehPartner = guitarAvailability({ ...base, songId: "marehwarehwa_style", song2Id: "nhemamusasa", linkSong2: false, mbira2Vol: 85 });
check("unavailable when Mbira 2 plays another song over Marehwarehwa", !marehPartner.available && marehPartner.reason.includes("Mbira 2"));
const partner = guitarAvailability({ ...base, linkSong2: false, song2Id: "nhemamusasa" });
check("unavailable when Mbira 2 plays another song", !partner.available && partner.reason.includes("Mbira 2"));
check("available when Mbira 2 unlinked on another song but silent", guitarAvailability({ ...base, linkSong2: false, song2Id: "taireva", mbira2Vol: 0 }).available);
check("unavailable when Mbira 2 unlinked on another song and audible", !guitarAvailability({ ...base, linkSong2: false, song2Id: "taireva", mbira2Vol: 85 }).available);
check("available when Mbira 2 unlinked but also Karigamombe", guitarAvailability({ ...base, linkSong2: false }).available);
const drill = guitarAvailability({ ...base, phraseFilter: 2 });
check("unavailable in single-phrase drill", !drill.available && drill.reason.includes("All phrases"));
const onButUnavailable = { electricOn: true, electricVol: 70, acousticOn: true, acousticVol: 70 };
check("switched-on guitars stay silent where unavailable", !guitarsActive(onButUnavailable, false) && guitarStateKey(onButUnavailable, false) === "");
check("switched-on guitars sound where available", guitarsActive(onButUnavailable, true));
check("locked mute clears persisted on switches", mutedGuitarSettings(onButUnavailable, false).electricOn === false && mutedGuitarSettings(onButUnavailable, false).acousticOn === false);
check("on with volume 0 is silent", !guitarsActive({ ...onButUnavailable, electricVol: 0, acousticVol: 0 }, true));

// persistence
saveGuitarSettings({ electricOn: true, electricVol: 55, acousticOn: false, acousticVol: 80 });
const reloaded = loadGuitarSettings();
check("reload restores electric on", reloaded.electricOn === true);
check("reload restores volumes", reloaded.electricVol === 55 && reloaded.acousticVol === 80);
check("reload restores acoustic off", reloaded.acousticOn === false);
saveGuitarSettings({ ...GUITAR_FACTORY });
check("saving factory settings removes the key", !store.has(GUITAR_STORAGE_KEY));
store.set(GUITAR_STORAGE_KEY, "{not json");
const bad = loadGuitarSettings();
check("corrupt storage falls back to factory", !bad.electricOn && !bad.acousticOn);
const weird = sanitizeGuitarSettings({ electricOn: "yes", electricVol: 900, acousticVol: -4 });
check("sanitize rejects truthy strings and clamps volumes", !weird.electricOn && weird.electricVol === 100 && weird.acousticVol === 0);

// Factory Reset storage
saveGuitarSettings({ electricOn: true, electricVol: 40, acousticOn: true, acousticVol: 40 });
clearGuitarSettings();
const afterReset = loadGuitarSettings();
check("Factory Reset clears guitar settings to off", !afterReset.electricOn && !afterReset.acousticOn && afterReset.electricVol === 70);

// Chimurenga rewrite: Guitar 1 ostinato, Guitar 2 sparse answers, previous pattern kept
{
  const g1 = GUITAR_PATTERNS.electricVoice1;
  const g2 = GUITAR_PATTERNS.electricVoice2;
  check("guitar 1 plays between mbira pulses (half-pulse offsets)", g1.every((e) => Math.abs(e[0] - Math.floor(e[0]) - 0.5) < 1e-9 || Math.abs(e[0] - Math.floor(e[0]) - 0.75) < 1e-9));
  check("guitar 1 stays low-mid/mid (octave <= 2)", g1.every((e) => e[2] <= 2));
  check("guitar 1 is repetitive: same rhythm in every 4-pulse chord", (() => {
    const shape = (c: number) => g1.filter((e) => e[0] >= c * 4 && e[0] < c * 4 + 4).map((e) => (e[0] - c * 4).toFixed(2)).filter((x) => x !== "3.75").join(",");
    return Array.from({ length: 12 }, (_, c) => shape(c)).every((x) => x === shape(0));
  })());
  check("guitar 2 is sparser than guitar 1", g2.length < g1.length / 2);
  check("guitar 2 sits higher than guitar 1 on average", g2.reduce((a, e) => a + e[1] + 7 * e[2], 0) / g2.length > g1.reduce((a, e) => a + e[1] + 7 * e[2], 0) / g1.length);
  check("guitar 2 leaves space: no notes in the first half of each 12-pulse bar", g2.every((e) => e[0] % 12 >= 6));
  check("guitar 2 answers land late in bars", [0, 1, 2, 3].every((b) => g2.some((e) => e[0] >= b * 12 + 9 && e[0] < b * 12 + 12)));
  const chords = [1, 3, 5, 1, 3, 6, 1, 4, 6, 2, 4, 6];
  const tones = (c: number) => [(c - 1) % 7, (c + 1) % 7, (c + 3) % 7];
  const chordAt = (pulse: number) => chords[Math.floor(pulse / 4) % 12];
  check("guitar 1 notes are chord tones of Karigamombe", g1.every((e) => tones(chordAt(e[0])).includes(e[1])));
  check("guitar 2 notes are chord tones of Karigamombe", g2.every((e) => tones(chordAt(e[0])).includes(e[1])));
  check("previous electric pattern preserved", GUITAR_PATTERNS_ELECTRIC_PREVIOUS.electricVoice1.length === 54 && GUITAR_PATTERNS_ELECTRIC_PREVIOUS.electricVoice2.length > 0);
}

console.log(failures === 0 ? "guitar parts tests passed (" + count + ")" : failures + " guitar parts tests failed");
if (failures > 0) process.exit(1);
