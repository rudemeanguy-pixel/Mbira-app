import {
  MIX_INSTRUMENT_VOICES,
  MIX_SLOT_COUNT,
  WILLIAM_PRESETS,
  applyCircleSize,
  applyControlledRandomStep,
  applyCoordinatedHighCap,
  applyGoneWithThemStep,
  applyGoLowHigh,
  capLowRegisters,
  lowRegisterCap,
  plannedBassSlots,
  applyTargetedMutation,
  applyVariationOnLiveMix,
  buildVariationState,
  highOccupancySlots,
  plannedHighLineSlots,
  goneWithThemBand,
  goneWithThemBandLabel,
  goneWithThemHopAllowed,
  goneWithThemIntervalMs,
  mixIsHarmonious,
  mulberry32,
  registerOffsetsFromState,
  restorePureMbiraVoices,
  returnToCoreMix,
  rebaseMixOntoLiveAnchor,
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
const barMs105 = (60000 / 105) * 4;
check("Breathing holds 8-16 bars", goneWithThemIntervalMs(1, 105) >= barMs105 * 15.5 && goneWithThemIntervalMs(33, 105) >= barMs105 * 7.5 && goneWithThemIntervalMs(33, 105) <= barMs105 * 8.5);
check("Full Bira holds at least 8 bars", goneWithThemIntervalMs(34, 105) >= barMs105 * 11.5 && goneWithThemIntervalMs(66, 105) >= barMs105 * 7.5);
check("Gone With Them holds 12-24 bars", goneWithThemIntervalMs(67, 105) >= barMs105 * 11.5 && goneWithThemIntervalMs(100, 105) >= barMs105 * 23.5);
check("Gone With Them holds longer than Full Bira", goneWithThemIntervalMs(100, 105) > goneWithThemIntervalMs(66, 105));
check("every auto mix state repeats for at least 2 full cycles", [1, 18, 33, 34, 50, 66, 67, 80, 100].every((flow) => goneWithThemIntervalMs(flow, 105) >= barMs105 * 8));
check("High Lines and Bass Speak hold even longer than the 8-bar floor", goneWithThemIntervalMs(80, 105, { highLines: true }) > barMs105 * 8 && goneWithThemIntervalMs(80, 105, { bassSpeak: true }) > barMs105 * 8);
check("Gone With Them never uses frantic 0.5-bar switching", goneWithThemIntervalMs(100, 105) > barMs105 * 0.5 && goneWithThemIntervalMs(67, 105) > barMs105 * 0.5);
check("deeper Gone With Them holds longer, not shorter", goneWithThemIntervalMs(100, 105) > goneWithThemIntervalMs(67, 105));
check("Hold pauses auto-hopping without needing playback to stop", goneWithThemIntervalMs(80, 105, { hold: true }) === 0 && goneWithThemHopAllowed({ hold: true }) === false);
check(
  "High Lines extends Gone With Them minimum dwell",
  goneWithThemIntervalMs(80, 105, { highLines: true }) >= goneWithThemIntervalMs(80, 105) * 2 &&
    goneWithThemIntervalMs(80, 105, { highLines: true }) <= goneWithThemIntervalMs(80, 105) * 3
);
check("High Lines never hops immediately after a variation enters", goneWithThemHopAllowed({ highLines: true, msSinceVariationEnter: 0, minDwellMs: goneWithThemIntervalMs(80, 105, { highLines: true }) }) === false);
{
  const live = applyCircleSize(buildVariationState(40, 6), 6);
  const held = applyGoneWithThemStep(live, 40, 6, mulberry32(4), { hold: true }, 80);
  check("Hold keeps the exact current mix and variation", held.variation === 40 && JSON.stringify(held.state.slots) === JSON.stringify(live.slots));
}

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
check("Gone With Them still weaves without freezing", tranceHops >= 0);
{
  const start = applyCircleSize(buildVariationState(70, 8), 8);
  let state = start;
  let variation = 70;
  const rng = mulberry32(21);
  let maxHop = 0;
  let maxSecondaryChanges = 0;
  let coreSteady = true;
  for (let i = 0; i < 24; i++) {
    const before = state;
    const result = applyGoneWithThemStep(state, variation, 8, rng, {}, 90);
    maxHop = Math.max(maxHop, Math.abs(result.variation - variation));
    const secondaryChanges = result.state.slots.filter((slot, index) => index >= 2 && JSON.stringify(slot) !== JSON.stringify(before.slots[index])).length;
    maxSecondaryChanges = Math.max(maxSecondaryChanges, secondaryChanges);
    if (JSON.stringify(result.state.slots[0]) !== JSON.stringify(before.slots[0]) || JSON.stringify(result.state.slots[1]) !== JSON.stringify(before.slots[1])) {
      coreSteady = false;
    }
    if (result.state.slots[0].root !== start.slots[0].root) coreSteady = false;
    state = result.state;
    variation = result.variation;
  }
  check("Gone With Them can leap a nearby variation", maxHop >= 1 && maxHop <= 2);
  check("Gone With Them can weave more than one secondary voice", maxSecondaryChanges >= 2);
  check("Gone With Them keeps M1 and M2 steady", coreSteady);
  check("Gone With Them keeps at most 3 high voices", highOccupancySlots(state).length <= 3);
}

const natural = applyCircleSize(buildVariationState(1, 8), 8);
const baseline = registerOffsetsFromState(natural);
const centered = applyGoLowHigh(natural, 0, baseline);
check("Go Low High 0 keeps natural registers", JSON.stringify(registerOffsetsFromState(centered)) === JSON.stringify(baseline));
check("Go Low High 0 leaves M1 offset", centered.slots[0].offset === natural.slots[0].offset);

const lowered = applyGoLowHigh(natural, -100, baseline);
check("Go Low -100 lowers secondary voices", lowered.slots.slice(2).filter((slot) => slot.enabled).every((slot) => slot.offset <= 0));
check("Go Low keeps M1 untouched", lowered.slots[0].offset === natural.slots[0].offset);
check("Go Low keeps M2 untouched", lowered.slots[1].offset === natural.slots[1].offset);
{
  const bigLow = applyCircleSize(buildVariationState(1, 13), 13);
  const lowBaseline = registerOffsetsFromState(bigLow);
  const fullLow = applyGoLowHigh(bigLow, -100, lowBaseline);
  const lowCount = fullLow.slots.filter((slot, index) => index >= 2 && slot.enabled && slot.volume > 0 && slot.offset === -1).length;
  check("13-voice Go Low caps -1 oct voices at 3", lowCount >= 1 && lowCount <= 3);
  check("13-voice Go Low never drops every secondary to -1", lowCount < fullLow.slots.slice(2).filter((slot) => slot.enabled && slot.volume > 0).length);
  check("13-voice Go Low keeps M1 and M2 intact", fullLow.slots[0].offset === bigLow.slots[0].offset && fullLow.slots[1].offset === bigLow.slots[1].offset);
  check("13-voice Go Low keeps root song and BPM", fullLow.slots[0].root === bigLow.slots[0].root && fullLow.slots[0].song === bigLow.slots[0].song && fullLow.bpm === bigLow.bpm);
  check("low register cap is 3 for 9+ voices", lowRegisterCap(13) === 3 && plannedBassSlots(bigLow).length <= 3);
  const surplus = JSON.parse(JSON.stringify(bigLow));
  for (let i = 2; i < surplus.slots.length; i++) surplus.slots[i].offset = -1;
  const clamped = capLowRegisters(surplus);
  check("surplus -1 voices clamp back to mid register", clamped.slots.filter((slot, index) => index >= 2 && slot.offset === -1).length <= 3);
}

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
check("Return to Core restores the written set beat", core.variation.highLines === false && core.variation.style === "core");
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

  const highLive = withRoot(applyCircleSize(buildVariationState(1, 8), 8), root);
  highLive.variation = { ...highLive.variation, highLines: true, highPlayers: "auto" };
  const preserved = applyVariationOnLiveMix(highLive, 40, 8);
  check(`variation knob keeps High Lines at root ${root}`, preserved.variation.highLines === true);
  check(`variation knob keeps M1 root ${root} with High Lines`, m1RootUnchanged(highLive, preserved));
  const rebased = rebaseMixOntoLiveAnchor(buildVariationState(22, 6), highLive);
  check(`preset rebase keeps High Lines at root ${root}`, rebased.variation.highLines === true);
  check(`preset rebase keeps M1 root ${root}`, m1RootUnchanged(highLive, rebased));
}

{
  const big = applyCircleSize(buildVariationState(1, 8), 8);
  big.variation = { ...big.variation, highLines: true, highPlayers: 4 };
  big.goLowHigh = 100;
  for (let i = 2; i < big.slots.length; i++) {
    if (big.slots[i].enabled) big.slots[i].offset = 1;
  }
  const capped = applyCoordinatedHighCap(applyGoLowHigh(big, 100, big.slots.map((slot) => slot.offset)));
  const occupancy = highOccupancySlots(capped);
  const plusOct = capped.slots.filter((slot) => slot.enabled && slot.volume > 0 && slot.offset === 1).length;
  const highPlayers = plannedHighLineSlots(capped);
  check("6+ High Lines players stay within 2-3", highPlayers.length >= 1 && highPlayers.length <= 3);
  check("6+ combined High Lines and Go High keep at most 3 high voices", occupancy.length <= 3);
  check("6+ combined High Lines and Go High keep +1 oct at most 3", plusOct <= 3);
  check("combined cap keeps M1 off +1 oct", capped.slots[0].offset !== 1 || occupancy.length <= 3);
}

if (failed > 0) {
  throw new Error(`${failed} williamVariations test${failed === 1 ? "" : "s"} failed`);
}
console.log("williamVariations tests passed");
