// Tests for the v5.3 guitar accompaniment: defaults, availability, persistence and Factory Reset storage.
import {
  GUITAR_FACTORY,
  GUITAR_STORAGE_KEY,
  clearGuitarSettings,
  guitarAvailability,
  guitarStateKey,
  guitarsActive,
  forceMuteGuitarSettings,
  loadGuitarSettings,
  sanitizeGuitarSettings,
  saveGuitarSettings,
  GUITAR_LOCK_LABEL,
  GUITAR_PATTERNS,
  GUITAR_PATTERNS_ELECTRIC_PREVIOUS,
  guitarBankReady,
  loadGuitarBank,
  mixGuitarsIntoLoop,
  synthesizeGuitarNote,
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
const other = guitarAvailability({ ...base, songId: "nyamaropa", song2Id: "nyamaropa" });
check("unavailable on Nyamaropa", !other.available && other.reason.includes("Karigamombe"));
check("lock label is short", GUITAR_LOCK_LABEL === "Locked · Karigamombe only");
for (const songId of ["nhemamusasa", "mbavarira", "nyamaropa", "mahororo"]) {
  const locked = guitarAvailability({ ...base, songId, song2Id: songId });
  check("locked on " + songId, !locked.available && locked.reason === GUITAR_LOCK_LABEL);
}
// When Karigamombe holds down the root song, guitars should still fit under cross-tuned/other Mbira 2 parts.
const partner = guitarAvailability({ ...base, linkSong2: false, song2Id: "nhemamusasa" });
check("available when Mbira 1 is Karigamombe and Mbira 2 plays another song", partner.available && partner.reason === "");
check("available when Mbira 2 unlinked on another song but silent", guitarAvailability({ ...base, linkSong2: false, song2Id: "taireva", mbira2Vol: 0 }).available);
check("available when Mbira 2 unlinked on another song and audible", guitarAvailability({ ...base, linkSong2: false, song2Id: "taireva", mbira2Vol: 85 }).available);
check("available when Mbira 2 unlinked but also Karigamombe", guitarAvailability({ ...base, linkSong2: false }).available);
check("still locked when Mbira 1 is not Karigamombe even if Mbira 2 is", !guitarAvailability({ ...base, songId: "nhemamusasa", song2Id: "karigamombe", linkSong2: false, mbira2Vol: 85 }).available);
const drill = guitarAvailability({ ...base, phraseFilter: 2 });
check("unavailable in single-phrase drill", !drill.available && drill.reason.includes("All phrases"));
const onButUnavailable = { electricOn: true, electricVol: 70, acousticOn: true, acousticVol: 70 };
check("switched-on guitars stay silent where unavailable", !guitarsActive(onButUnavailable, false) && guitarStateKey(onButUnavailable, false) === "");
check("switched-on guitars sound where available", guitarsActive(onButUnavailable, true));
check("on with volume 0 is silent", !guitarsActive({ ...onButUnavailable, electricVol: 0, acousticVol: 0 }, true));
const persistedOn = { electricOn: true, electricVol: 70, acousticOn: true, acousticVol: 70 };
const muted = forceMuteGuitarSettings(persistedOn, false);
check("force-mute clears persisted on switches", muted.electricOn === false && muted.acousticOn === false);
check("force-mute keeps volumes", muted.electricVol === 70 && muted.acousticVol === 70);
check("force-mute is a no-op when unlocked", forceMuteGuitarSettings(persistedOn, true).electricOn === true);
saveGuitarSettings(persistedOn);
const storedOn = loadGuitarSettings();
check("persisted guitar-on still loads as on", storedOn.electricOn && storedOn.acousticOn);
check("persisted guitar-on is force-muted off Karigamombe", !guitarsActive(storedOn, guitarAvailability({ ...base, songId: "nhemamusasa", song2Id: "nhemamusasa" }).available));
check("persisted guitar-on is force-muted on Mbavarira", !guitarsActive(storedOn, guitarAvailability({ ...base, songId: "mbavarira", song2Id: "mbavarira" }).available));
check("persisted guitar-on is force-muted on built-in Mahororo", !guitarsActive(storedOn, guitarAvailability({ ...base, songId: "mahororo", song2Id: "mahororo" }).available));
check("persisted guitar-on can sound on Karigamombe", guitarsActive(storedOn, guitarAvailability(base).available));
check("persisted guitar-on is force-muted on Chemutengure", !guitarsActive(storedOn, guitarAvailability({ ...base, songId: "chemutengure", song2Id: "chemutengure" }).available));
check("rapid switch Karigamombe -> Nhemamusasa mutes", guitarsActive(storedOn, true) && !guitarsActive(storedOn, guitarAvailability({ ...base, songId: "nhemamusasa", song2Id: "nhemamusasa" }).available));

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
  check("acoustic notes are chord tones of Karigamombe", GUITAR_PATTERNS.acoustic.every((e) => tones(chordAt(e[0])).includes(e[1])));
  const nhemamusasa = [4, 6, 1, 4, 6, 2, 4, 7, 2, 5, 7, 2];
  const mbavarira = [2, 4, 6, 2, 4, 7, 2, 5, 7, 3, 5, 7];
  const chordAtSong = (prog: number[], pulse: number) => prog[Math.floor(pulse / 4) % 12];
  const offChord = (notes: number[][], prog: number[]) => notes.some((e) => !tones(chordAtSong(prog, e[0])).includes(e[1]));
  check("Karigamombe guitar parts clash with Nhemamusasa chords", offChord(g1, nhemamusasa) && offChord(g2, nhemamusasa) && offChord(GUITAR_PATTERNS.acoustic, nhemamusasa));
  check("Karigamombe guitar parts clash with Mbavarira chords", offChord(g1, mbavarira) && offChord(g2, mbavarira) && offChord(GUITAR_PATTERNS.acoustic, mbavarira));
  check("previous electric pattern preserved", GUITAR_PATTERNS_ELECTRIC_PREVIOUS.electricVoice1.length === 54 && GUITAR_PATTERNS_ELECTRIC_PREVIOUS.electricVoice2.length > 0);
}

check("synthesized electric bank is ready without a fetch", guitarBankReady("electric") && guitarBankReady("acoustic"));
await loadGuitarBank("electric");
await loadGuitarBank("acoustic");
check("loadGuitarBank resolves for both synthesized voices", guitarBankReady("electric") && guitarBankReady("acoustic"));

{
  const electric = synthesizeGuitarNote(196, 0.8, { gate: 0.11, release: 0.035, decayTau: null, lpHz: 2600, gain: 1 }, "electric", 22050);
  const acoustic = synthesizeGuitarNote(146.8, 0.9, { gate: null, release: 0, decayTau: 0.9, lpHz: 1800, gain: 0.8 }, "acoustic", 22050);
  const energy = (y: Float32Array) => y.reduce((s, v) => s + v * v, 0);
  check("synthesized electric pluck has audio energy", electric.length > 100 && energy(electric) > 0.01);
  check("synthesized acoustic pluck has audio energy", acoustic.length > 100 && energy(acoustic) > 0.01);
}

{
  if (typeof URL.createObjectURL !== "function") {
    (URL as unknown as { createObjectURL: (b: Blob) => string }).createObjectURL = () => "blob:guitar-test";
  }
  const sampleRate = 22050;
  const stepSec = 0.12;
  const frames = Math.round(48 * stepSec * sampleRate);
  const bed = new Float32Array(frames * 2);
  for (let i = 0; i < frames; i++) {
    const v = 0.08 * Math.sin((2 * Math.PI * 220 * i) / sampleRate);
    bed[i * 2] = v;
    bed[i * 2 + 1] = v;
  }
  const mixed = mixGuitarsIntoLoop(bed, {
    settings: { electricOn: true, electricVol: 70, acousticOn: true, acousticVol: 70 },
    pitchHz: (degree, octave) => 146.8 * Math.pow(2, (degree + octave * 7) / 7),
    sampleRate,
    stepSec,
  });
  let diff = 0;
  for (let i = 0; i < bed.length; i++) diff += Math.abs(mixed.pcm[i] - bed[i]);
  check("guitar mix adds synthesized notes on top of the bed", mixed.report.electricNotes > 0 && mixed.report.acousticNotes > 0 && diff > 1);
  check("guitar mix stays under the peak ceiling", mixed.pcm.every((v) => Math.abs(v) <= 0.84 + 1e-6));
}

console.log(failures === 0 ? "guitar parts tests passed (" + count + ")" : failures + " guitar parts tests failed");
if (failures > 0) process.exit(1);
