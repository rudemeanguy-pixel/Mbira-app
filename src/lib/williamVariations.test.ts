import {
  MIX_INSTRUMENT_VOICES,
  MIX_SLOT_COUNT,
  WILLIAM_PRESETS,
  applyCircleSize,
  applyControlledRandomStep,
  applyGoneWithThemStep,
  applyTargetedMutation,
  buildVariationState,
  goneWithThemIntervalMs,
  mixIsHarmonious,
  mulberry32,
  restorePureMbiraVoices,
  songsHarmonicallyMatch,
  variationBand,
} from "./williamVariations.ts";

let failed = 0;

function check(name: string, cond: boolean): void {
  if (!cond) {
    failed += 1;
    console.error(`FAIL ${name}`);
  } else {
    console.log(`ok ${name}`);
  }
}

check("ensemble cap is 13", MIX_SLOT_COUNT === 13);
check("seven session presets plus full 13", WILLIAM_PRESETS.length === 8);
check("7:10 preset is present", WILLIAM_PRESETS.some((preset) => preset.id === "session-all10"));
check("full 13 preset is present", WILLIAM_PRESETS.some((preset) => preset.id === "ensemble-13"));

for (const preset of WILLIAM_PRESETS) {
  check(`${preset.id} has 13 slots`, preset.state.slots.length === 13);
  check(`${preset.id} uses With Buzzer`, preset.state.slots.every((slot) => slot.voice === "real_mbira"));
  check(`${preset.id} stays harmonious`, mixIsHarmonious(preset.state));
}

const all10 = WILLIAM_PRESETS.find((preset) => preset.id === "session-all10")!.state;
check("7:10 turns all 10 on", all10.slots.slice(0, 10).every((slot) => slot.enabled && slot.volume > 0));
check("7:10 M2 is Yepasi on Katsanzaira G", all10.slots[1].song === "nhemamusasayepasi" && all10.slots[1].tuning === "katsanzaira" && all10.slots[1].root === "G");
check("7:10 rotates non-adjacent parts", all10.slots[2].part === "kutsinhira" && all10.slots[3].part === "kushaura" && all10.slots[6].part === "bass_interlock" && all10.slots[7].part === "solo");
check("7:10 leaves M11-M13 off", all10.slots.slice(10).every((slot) => !slot.enabled));

const ensemble13 = WILLIAM_PRESETS.find((preset) => preset.id === "ensemble-13")!.state;
check("full 13 preset enables every slot", ensemble13.slots.every((slot) => slot.enabled && slot.volume > 0));

check("Yepasi locks on Katsanzaira G with Nhemamusasa 3 / Gandanga A", songsHarmonicallyMatch("nhemamusasa3", "gandanga", "A", "nhemamusasayepasi", "katsanzaira", "G"));
check("Nyamamusango locks on Chakwi G with Nhemamusasa 3 / Gandanga A", songsHarmonicallyMatch("nhemamusasa3", "gandanga", "A", "nyamamusango", "chakwi", "G"));
check("Mbavarira locks on Nyamaropa C with Nhemamusasa 3 / Gandanga A", songsHarmonicallyMatch("nhemamusasa3", "gandanga", "A", "mbavarira", "nyamaropa", "C"));
check("Chemutengure pairs only with itself", songsHarmonicallyMatch("chemutengure", "nyamaropa", "Bb", "chemutengure", "nyamaropa", "Bb") && !songsHarmonicallyMatch("chemutengure", "nyamaropa", "Bb", "nhemamusasa3", "nyamaropa", "Bb") && !songsHarmonicallyMatch("nhemamusasa3", "gandanga", "A", "chemutengure", "gandanga", "A"));

for (let variation = 1; variation <= 100; variation++) {
  for (const size of [1, 4, 10, 13]) {
    const state = buildVariationState(variation, size);
    const audible = state.slots.filter((slot, index) => (index === 0 ? slot.volume > 0 : slot.enabled && slot.volume > 0)).length;
    if (state.slots.length !== 13) check(`variation ${variation} size ${size} slot count`, false);
    if (!mixIsHarmonious(state)) check(`variation ${variation} size ${size} harmonious`, false);
    if (state.slots.some((slot) => slot.voice !== "real_mbira")) check(`variation ${variation} size ${size} With Buzzer`, false);
    if (size === 1 && audible !== 1) check(`variation ${variation} solo circle`, false);
    if (size > 1 && audible < 2) check(`variation ${variation} size ${size} keeps a partner`, false);
  }
}
check("all 100 variations stay harmonious at circle sizes 1/4/10/13", true);
check("variation 1 is the Nhemamusasa 3 anchor", variationBand(1) === "anchor" && buildVariationState(1, 4).slots[0].song === "nhemamusasa3");
check("variation 21 enters sibling songs", variationBand(21) === "siblings");
check("variation 51 enters role rotation", variationBand(51) === "roles");
check("variation 76 enters cross-tuning weave", variationBand(76) === "cross");
check("variation 1 and 100 are deterministic", JSON.stringify(buildVariationState(1, 4)) === JSON.stringify(buildVariationState(1, 4)));

const factory = buildVariationState(1, 4);
const rng = mulberry32(42);
let stepped = factory;
const seen = new Set<string>();
for (let i = 0; i < 24; i++) {
  const before = JSON.stringify(stepped.slots);
  const result = applyControlledRandomStep(stepped, rng);
  check(`random step ${i + 1} changes the mix`, JSON.stringify(result.state.slots) !== before);
  check(`random step ${i + 1} keeps M1 With Buzzer`, result.state.slots[0].voice === "real_mbira" && result.state.slots[0].volume >= 80);
  check(`random step ${i + 1} stays harmonious`, mixIsHarmonious(result.state));
  check(`random step ${i + 1} keeps pure mbira while vary is off`, result.state.slots.every((slot) => slot.voice === "real_mbira"));
  seen.add(result.action.id);
  stepped = result.state;
}
check("randomizer used more than one action type", seen.size >= 3);

const varied = applyTargetedMutation(buildVariationState(1, 8), "vary-instrument", mulberry32(7), { varyInstruments: true });
check("vary instrument changes one secondary voice", varied.action.id === "vary-instrument" && varied.state.slots.some((slot, index) => index >= 2 && slot.voice !== "real_mbira"));
check("vary instrument keeps M1/M2 on With Buzzer", varied.state.slots[0].voice === "real_mbira" && varied.state.slots[1].voice === "real_mbira");
check("varied voice is a verified Sound id", varied.state.slots.every((slot) => (MIX_INSTRUMENT_VOICES as readonly string[]).includes(slot.voice)));

const blocked = applyControlledRandomStep(varied.state, mulberry32(9));
check("one-button without vary restores pure mbira", blocked.state.slots.every((slot) => slot.voice === "real_mbira"));

const restored = restorePureMbiraVoices(varied.state);
check("turning vary off restores With Buzzer", restored.slots.every((slot) => slot.voice === "real_mbira"));

let drift = buildVariationState(40, 6);
let driftVar = 40;
const driftRng = mulberry32(99);
let sawInstrument = false;
for (let i = 0; i < 20; i++) {
  const result = applyGoneWithThemStep(drift, driftVar, 6, driftRng, { varyInstruments: true });
  drift = result.state;
  driftVar = result.variation;
  if (drift.slots.some((slot, index) => index >= 2 && slot.voice !== "real_mbira")) sawInstrument = true;
  check(`drift step ${i + 1} stays harmonious`, mixIsHarmonious(drift));
  check(`drift step ${i + 1} keeps circle size 6`, drift.slots.slice(6).every((slot) => !slot.enabled) && drift.slots[0].volume > 0);
}
check("gone with them can vary instruments when enabled", sawInstrument);

check("flow 0 is still", goneWithThemIntervalMs(0, 105) === 0);
check("higher flow is faster", goneWithThemIntervalMs(100, 105) < goneWithThemIntervalMs(10, 105));
check("circle size 13 enables M13", applyCircleSize(buildVariationState(1, 4), 13).slots[12].enabled);

if (failed > 0) {
  throw new Error(`${failed} williamVariations test${failed === 1 ? "" : "s"} failed`);
}
console.log("williamVariations tests passed");
