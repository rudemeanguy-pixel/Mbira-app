import {
  MIX_INSTRUMENT_VOICES,
  MIX_SLOT_COUNT,
  WILLIAM_PRESETS,
  applyCircleSize,
  applyControlledRandomStep,
  applyGoneWithThemStep,
  applyGoLowHigh,
  applyTargetedMutation,
  applyVariationOnLiveMix,
  buildVariationState,
  goneWithThemBand,
  goneWithThemBandLabel,
  goneWithThemIntervalMs,
  mixIsHarmonious,
  mulberry32,
  registerOffsetsFromState,
  restorePureMbiraVoices,
  returnToCoreMix,
  ONE_BUTTON_ACTIONS,
  songsHarmonicallyMatch,
  variationBand,
} from "./williamVariations.ts";
import { clampMixBpm, formatMixBpm, stepMixBpm } from "./mixShare.ts";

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
check("band 0 is Still", goneWithThemBand(0) === "still" && goneWithThemBandLabel(0) === "Still");
check("band 1-33 is Breathing", goneWithThemBand(1) === "breathing" && goneWithThemBand(33) === "breathing" && goneWithThemBandLabel(18) === "Breathing");
check("band 34-66 is Full Bira", goneWithThemBand(34) === "full-bira" && goneWithThemBand(66) === "full-bira" && goneWithThemBandLabel(50) === "Full Bira");
check("band 67-100 is Gone With Them", goneWithThemBand(67) === "gone-with-them" && goneWithThemBand(100) === "gone-with-them" && goneWithThemBandLabel(100) === "Gone With Them");
check("Breathing is slower than Full Bira", goneWithThemIntervalMs(33, 105) > goneWithThemIntervalMs(34, 105));
check("Full Bira is slower than Gone With Them", goneWithThemIntervalMs(66, 105) > goneWithThemIntervalMs(67, 105));
check("higher flow is faster", goneWithThemIntervalMs(100, 105) < goneWithThemIntervalMs(10, 105));
check("Breathing stays on long bar intervals", goneWithThemIntervalMs(1, 105) >= goneWithThemIntervalMs(33, 105) && goneWithThemIntervalMs(33, 105) > 8000);
check("Gone With Them stays frequent", goneWithThemIntervalMs(100, 105) < 3000);

const breathingRng = mulberry32(3);
let breathingVar = 12;
let breathingHops = 0;
let breathingState = buildVariationState(12, 4);
for (let i = 0; i < 16; i++) {
  const result = applyGoneWithThemStep(breathingState, breathingVar, 4, breathingRng, {}, 18);
  if (result.variation !== breathingVar) breathingHops += 1;
  breathingState = result.state;
  breathingVar = result.variation;
  check(`breathing step ${i + 1} stays harmonious`, mixIsHarmonious(breathingState));
}
check("Breathing does not hop variations", breathingHops === 0);

const fullBiraRng = mulberry32(11);
let fullVar = 40;
let fullHops = 0;
let fullState = buildVariationState(40, 6);
for (let i = 0; i < 20; i++) {
  const result = applyGoneWithThemStep(fullState, fullVar, 6, fullBiraRng, {}, 50);
  if (result.variation !== fullVar) fullHops += 1;
  fullState = result.state;
  fullVar = result.variation;
}
check("Full Bira can hop nearby variations", fullHops >= 1);

const tranceRng = mulberry32(21);
let tranceVar = 70;
let tranceHops = 0;
let tranceState = buildVariationState(70, 8);
for (let i = 0; i < 20; i++) {
  const result = applyGoneWithThemStep(tranceState, tranceVar, 8, tranceRng, {}, 90);
  if (result.variation !== tranceVar) tranceHops += 1;
  tranceState = result.state;
  tranceVar = result.variation;
}
check("Gone With Them hops variations more freely", tranceHops >= fullHops);

const natural = applyCircleSize(buildVariationState(1, 8), 8);
const baseline = registerOffsetsFromState(natural);
const centered = applyGoLowHigh(natural, 0, baseline);
check("Go Low High 0 keeps natural registers", JSON.stringify(registerOffsetsFromState(centered)) === JSON.stringify(baseline));
check("Go Low High 0 leaves M1 offset", centered.slots[0].offset === natural.slots[0].offset);

const lowered = applyGoLowHigh(natural, -100, baseline);
check("Go Low -100 lowers secondary voices", lowered.slots.slice(2).filter((slot) => slot.enabled).every((slot) => slot.offset <= 0));
check("Go Low keeps M1 untouched", lowered.slots[0].offset === natural.slots[0].offset);
check("Go Low keeps M2 untouched", lowered.slots[1].offset === natural.slots[1].offset);

const lifted = applyGoLowHigh(applyCircleSize(buildVariationState(1, 13), 13), 100, registerOffsetsFromState(applyCircleSize(buildVariationState(1, 13), 13)));
const highCount = lifted.slots.filter((slot, index) => index >= 2 && slot.enabled && slot.volume > 0 && slot.offset === 1).length;
const audible13 = lifted.slots.filter((slot) => slot.enabled && slot.volume > 0).length;
check("13-piece ensemble is a big group", audible13 >= 6);
check("Go High caps +1 oct voices at 2-3 when 6+ are active", highCount >= 1 && highCount <= 3);
check("Go High keeps M1 untouched", lifted.slots[0].offset === 0);

const midHigh = applyGoLowHigh(applyCircleSize(buildVariationState(1, 8), 8), 40, registerOffsetsFromState(applyCircleSize(buildVariationState(1, 8), 8)));
const midHighCount = midHigh.slots.filter((slot, index) => index >= 2 && slot.enabled && slot.volume > 0 && slot.offset === 1).length;
check("moderate Go High caps +1 oct voices at 2 in a big group", midHighCount <= 2);

check("BPM clamp keeps tenths", clampMixBpm(112.4) === 112.4);
check("BPM display uses one decimal when fractional", formatMixBpm(112.4) === "112.4" && formatMixBpm(105) === "105");
check("+1 BPM steps by exactly 1", stepMixBpm(105, 1) === 106);
check("-1 BPM steps by exactly 1", stepMixBpm(105, -1) === 104);
check("+0.1 BPM keeps a tenth", stepMixBpm(112.4, 0.1) === 112.5);
check("BPM clamp holds 40-200", stepMixBpm(40, -1) === 40 && stepMixBpm(200, 1) === 200 && stepMixBpm(40, -0.1) === 40);
check("circle size 13 enables M13", applyCircleSize(buildVariationState(1, 4), 13).slots[12].enabled);

const wild = applyCircleSize(buildVariationState(76, 13), 13);
wild.slots[0].song = "karigamombe";
wild.slots[0].tuning = "gandanga";
wild.slots[0].root = "A";
wild.slots[0].voice = "real_mbira";
wild.slots[1].voice = "mbira_clean";
wild.bpm = 112.4;
wild.layout = "23";
wild.goLowHigh = 40;
const core = returnToCoreMix(wild);
check("Return to Core keeps the current song", core.slots[0].song === "karigamombe" && core.slots[1].song === "karigamombe");
check("Return to Core keeps tuning and root", core.slots[0].tuning === "gandanga" && core.slots[0].root === "A" && core.slots[1].tuning === "gandanga" && core.slots[1].root === "A");
check("Return to Core keeps BPM and layout", core.bpm === 112.4 && core.layout === "23");
check("Return to Core keeps M1/M2 voices", core.slots[0].voice === "real_mbira" && core.slots[1].voice === "mbira_clean");
check("Return to Core restores Standard kushaura/kutsinhira", core.slots[0].part === "kushaura" && core.slots[1].part === "kutsinhira" && core.slots[0].offset === 0 && core.slots[1].offset === 0);
check("Return to Core silences M3-M13", core.slots.slice(2).every((slot) => !slot.enabled));
check("Return to Core centers Go Low High", core.goLowHigh === 0);
check("Return to Core is not Factory Reset", core.slots[0].song !== "nhemamusasa3" && core.bpm !== 105);
const soloWild = applyCircleSize(buildVariationState(1, 1), 1);
soloWild.slots[0].song = "mbavarira";
const soloCore = returnToCoreMix(soloWild);
check("Return to Core keeps a solo M1 circle", soloCore.slots[0].song === "mbavarira" && soloCore.slots[1].volume <= 0 && soloCore.slots.slice(2).every((slot) => !slot.enabled));

function withRoot(state: ReturnType<typeof buildVariationState>, root: string) {
  const next = JSON.parse(JSON.stringify(state)) as typeof state;
  const from = next.slots[0].root;
  const delta = (({ C: 0, "C#": 1, D: 2, Eb: 3, E: 4, F: 5, "F#": 6, G: 7, "G#": 8, A: 9, Bb: 10, B: 11 }[root] ?? 9) - ({ C: 0, "C#": 1, D: 2, Eb: 3, E: 4, F: 5, "F#": 6, G: 7, "G#": 8, A: 9, Bb: 10, B: 11 }[from] ?? 9) + 12) % 12;
  const names = ["C", "C#", "D", "Eb", "E", "F", "F#", "G", "G#", "A", "Bb", "B"];
  for (const slot of next.slots) {
    const pc = { C: 0, "C#": 1, D: 2, Eb: 3, E: 4, F: 5, "F#": 6, G: 7, "G#": 8, A: 9, Bb: 10, B: 11 }[slot.root] ?? 9;
    slot.root = names[(pc + delta) % 12];
  }
  next.slots[0].root = root;
  return next;
}

function m1RootUnchanged(before: { slots: Array<{ root: string }> }, after: { slots: Array<{ root: string }> }): boolean {
  return after.slots[0].root === before.slots[0].root;
}

for (const root of ["B", "F#"] as const) {
  const live = withRoot(applyCircleSize(buildVariationState(1, 6), 6), root);
  for (let variation = 1; variation <= 100; variation++) {
    const next = applyVariationOnLiveMix(live, variation, 6);
    if (!m1RootUnchanged(live, next)) check(`variation ${variation} keeps root ${root}`, false);
    if (next.slots[0].song !== live.slots[0].song || next.slots[0].tuning !== live.slots[0].tuning) {
      check(`variation ${variation} keeps M1 song/tuning at root ${root}`, false);
    }
  }
  check(`all 100 variations keep M1 root ${root}`, true);

  for (const flow of [0, 18, 50, 90]) {
    let driftState = live;
    let driftVar = 24;
    const rng = mulberry32(root === "B" ? 5 : 9);
    for (let i = 0; i < 12; i++) {
      const result = applyGoneWithThemStep(driftState, driftVar, 6, rng, { varyInstruments: true }, flow);
      if (!m1RootUnchanged(live, result.state)) check(`Gone With Them flow ${flow} keeps root ${root}`, false);
      driftState = result.state;
      driftVar = result.variation;
    }
  }
  check(`all Gone With Them bands keep M1 root ${root}`, true);

  for (let amount = -100; amount <= 100; amount++) {
    const next = applyGoLowHigh(live, amount, registerOffsetsFromState(live));
    if (!m1RootUnchanged(live, next)) check(`Go Low High ${amount} keeps root ${root}`, false);
  }
  check(`Go Low High -100..100 keeps M1 root ${root}`, true);

  let stepped = live;
  const stepRng = mulberry32(root === "B" ? 17 : 23);
  for (let i = 0; i < 20; i++) {
    const result = applyControlledRandomStep(stepped, stepRng, { varyInstruments: true });
    if (!m1RootUnchanged(live, result.state)) check(`one-step mutator ${i + 1} keeps root ${root}`, false);
    stepped = result.state;
  }
  for (const action of ONE_BUTTON_ACTIONS) {
    const result = applyTargetedMutation(live, action.id, mulberry32(31), { varyInstruments: true });
    if (!m1RootUnchanged(live, result.state)) check(`targeted ${action.id} keeps root ${root}`, false);
  }
  check(`one-step mutator and targeted actions keep M1 root ${root}`, true);

  const variedVoices = restorePureMbiraVoices(applyTargetedMutation(live, "vary-instrument", mulberry32(7), { varyInstruments: true }).state);
  check(`Vary Instruments keeps M1 root ${root}`, m1RootUnchanged(live, variedVoices));
  check(`Return to Core keeps M1 root ${root}`, m1RootUnchanged(live, returnToCoreMix(live)));
}

if (failed > 0) {
  throw new Error(`${failed} williamVariations test${failed === 1 ? "" : "s"} failed`);
}
console.log("williamVariations tests passed");
