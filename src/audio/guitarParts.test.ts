// Tests for the v5.3 guitar accompaniment: defaults, availability, persistence and Factory Reset storage.
import {
  GUITAR_FACTORY,
  GUITAR_STORAGE_KEY,
  clearGuitarSettings,
  guitarAvailability,
  guitarStateKey,
  guitarsActive,
  loadGuitarSettings,
  sanitizeGuitarSettings,
  saveGuitarSettings,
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

console.log(failures === 0 ? "guitar parts tests passed (" + count + ")" : failures + " guitar parts tests failed");
if (failures > 0) process.exit(1);
