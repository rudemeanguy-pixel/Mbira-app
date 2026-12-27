import {
  NGOMA_DEFAULT_VOLUME,
  NGOMA_FACTORY,
  NGOMA_PATTERN_LABEL,
  NGOMA_STORAGE_KEY,
  clearNgomaSettings,
  loadNgomaSettings,
  mixNgomaIntoBuffer,
  ngomaHitsAt,
  ngomaIsAudible,
  ngomaStateKey,
  sanitizeNgomaSettings,
  saveNgomaSettings,
  softPulseHits,
  synthesizeNgomaHit,
  type NgomaSettings,
} from "./ngoma.ts";

let failures = 0;
function check(name: string, cond: boolean) {
  if (cond) console.log("ok " + name);
  else {
    failures++;
    console.log("FAIL " + name);
  }
}

function finiteBounded(samples: Float32Array): boolean {
  if (samples.length === 0) return false;
  for (let i = 0; i < samples.length; i++) {
    const s = samples[i];
    if (!Number.isFinite(s) || s < -1 || s > 1) return false;
  }
  return true;
}

function peakAbs(samples: Float32Array): number {
  let peak = 0;
  for (let i = 0; i < samples.length; i++) peak = Math.max(peak, Math.abs(samples[i]));
  return peak;
}

function firstOnset(samples: Float32Array, threshold = 0.0008): number {
  for (let i = 0; i < samples.length; i++) {
    if (Math.abs(samples[i]) >= threshold) return i;
  }
  return -1;
}

function bytesEqual(a: Float32Array, b: Float32Array): boolean {
  if (a.length !== b.length) return false;
  const aa = new Uint8Array(a.buffer, a.byteOffset, a.byteLength);
  const bb = new Uint8Array(b.buffer, b.byteOffset, b.byteLength);
  if (aa.length !== bb.length) return false;
  for (let i = 0; i < aa.length; i++) if (aa[i] !== bb[i]) return false;
  return true;
}

const store = new Map<string, string>();
(globalThis as { window?: unknown }).window = {
  localStorage: {
    getItem: (k: string) => (store.has(k) ? store.get(k)! : null),
    setItem: (k: string, v: string) => void store.set(k, v),
    removeItem: (k: string) => void store.delete(k),
  },
};

check("factory ngoma is off", NGOMA_FACTORY.on === false);
check("factory volume is 0.35", NGOMA_FACTORY.volume === NGOMA_DEFAULT_VOLUME);
check("factory voice is low_high", NGOMA_FACTORY.voice === "low_high");
check("factory pattern is soft_pulse", NGOMA_FACTORY.pattern === "soft_pulse");
check("factory pocket is 0", NGOMA_FACTORY.pocketMs === 0);
check("pattern label stays honest", NGOMA_PATTERN_LABEL === "Soft pulse (placeholder — not a transcription)");
check("fresh load is factory", loadNgomaSettings().on === false && loadNgomaSettings().volume === 0.35);

const lowHigh = softPulseHits("low_high");
check(
  "soft_pulse low_high uses pulses 0,3,6,9",
  lowHigh.filter((h) => h.kind !== "slap").map((h) => h.pulse).join(",") === "0,3,6,9"
);
check("soft_pulse low_high puts low on 0 and 6", lowHigh.some((h) => h.pulse === 0 && h.kind === "low") && lowHigh.some((h) => h.pulse === 6 && h.kind === "low"));
check("soft_pulse low_high puts mid response on 3 and 9", lowHigh.some((h) => h.pulse === 3 && h.kind === "mid") && lowHigh.some((h) => h.pulse === 9 && h.kind === "mid"));
check("soft_pulse has no hits off the four downbeats", lowHigh.every((h) => h.pulse === 0 || h.pulse === 3 || h.pulse === 6 || h.pulse === 9));

const onLowHigh: NgomaSettings = { ...NGOMA_FACTORY, on: true };
check("pulse 1 of the placeholder cycle is a rest", ngomaHitsAt(onLowHigh, 1).length === 0);
check("pulse 0 is a low hit", ngomaHitsAt(onLowHigh, 0).some((h) => h.kind === "low"));
check("pulse 12 repeats pulse 0", ngomaHitsAt(onLowHigh, 12).some((h) => h.kind === "low"));
check("occasional slap lands on odd phrases only", ngomaHitsAt(onLowHigh, 9).every((h) => h.kind !== "slap") && ngomaHitsAt(onLowHigh, 21).some((h) => h.kind === "slap"));

for (const kind of ["low", "mid", "slap"] as const) {
  const wave = synthesizeNgomaHit(kind, 22050, 11);
  check(kind + " synthesis is finite and bounded", finiteBounded(wave));
  check(kind + " synthesis is non-silent", peakAbs(wave) > 0.02);
}
for (const voice of ["low", "mid", "low_high"] as const) {
  const settings: NgomaSettings = { ...NGOMA_FACTORY, on: true, voice };
  const silent = new Float32Array(22050);
  const mixed = mixNgomaIntoBuffer(silent, {
    settings,
    sampleRate: 22050,
    stepSec: 0.5,
    pulseCount: 12,
    interleaved: false,
  });
  check(voice + " mix is finite and bounded", finiteBounded(mixed));
  check(voice + " mix is non-silent", peakAbs(mixed) > 0.01);
}

const pocketBuf = new Float32Array(22050);
const baseSettings: NgomaSettings = { ...NGOMA_FACTORY, on: true, voice: "low", pocketMs: 0 };
const laidBack: NgomaSettings = { ...baseSettings, pocketMs: 20 };
const mixed0 = mixNgomaIntoBuffer(pocketBuf, {
  settings: baseSettings,
  sampleRate: 22050,
  stepSec: 0.5,
  pulseCount: 12,
  interleaved: false,
});
const mixed20 = mixNgomaIntoBuffer(pocketBuf, {
  settings: laidBack,
  sampleRate: 22050,
  stepSec: 0.5,
  pulseCount: 12,
  interleaved: false,
});
const onset0 = firstOnset(mixed0);
const onset20 = firstOnset(mixed20);
const expectedShift = Math.round(0.02 * 22050);
check("pocketMs 0 starts near sample 0", onset0 >= 0 && onset0 < 8);
check("pocketMs +20 shifts the first onset by about 20 ms", onset20 - onset0 === expectedShift || Math.abs(onset20 - onset0 - expectedShift) <= 1);

const incoming = new Float32Array(2048);
for (let i = 0; i < incoming.length; i++) incoming[i] = Math.sin(i / 17) * 0.2;
const untouched = mixNgomaIntoBuffer(incoming, {
  settings: NGOMA_FACTORY,
  sampleRate: 22050,
  stepSec: 0.5,
  pulseCount: 12,
  interleaved: false,
});
check("on:false returns the same buffer reference", untouched === incoming);
check("on:false leaves the buffer byte-identical", bytesEqual(untouched, incoming));
check("factory ngoma is not audible", ngomaIsAudible(NGOMA_FACTORY) === false);

saveNgomaSettings({ ...NGOMA_FACTORY, on: true, volume: 0.4, pocketMs: 8 });
const loaded = loadNgomaSettings();
check("saved ngoma reloads", loaded.on === true && loaded.volume === 0.4 && loaded.pocketMs === 8);
check("storage key is versioned", NGOMA_STORAGE_KEY === "mbira-app.ngoma.v1");
clearNgomaSettings();
check("clear restores factory", loadNgomaSettings().on === false);
check("sanitize clamps pocket", sanitizeNgomaSettings({ pocketMs: 99 }).pocketMs === 25);
check("sanitize accepts 0-100 volume", sanitizeNgomaSettings({ volume: 35 }).volume === 0.35);
check("cache key includes ngoma fields", ngomaStateKey(NGOMA_FACTORY) === "ng:0:0.35:low_high:soft_pulse:0");

if (failures) {
  console.error(failures + " failed");
  process.exit(1);
}
console.log("ngoma tests passed");
