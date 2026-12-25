import {
  applyCallResponsePhase,
  applySpotlightMode,
  callResponseHighLinesActive,
  callResponsePhaseMs,
  captureSpotlightSnapshot,
  nextCallResponseDirection,
  nextCallResponsePhase,
  restoreSpotlightSnapshot,
  spotlightHighCount,
  spotlightRootLocked,
} from "./spotlight.ts";
import { applyCircleSize, buildVariationState } from "./williamVariations.ts";
import { lowRegisterCap } from "./williamVariations.ts";
import type { MixShareState } from "./mixShare.ts";

let failed = 0;

function check(name: string, cond: boolean): void {
  if (!cond) {
    failed += 1;
    console.error(`FAIL ${name}`);
  } else {
    console.log(`ok ${name}`);
  }
}

function withRoot(state: MixShareState, root: string): MixShareState {
  const next = JSON.parse(JSON.stringify(state)) as MixShareState;
  const names = ["C", "C#", "D", "Eb", "E", "F", "F#", "G", "G#", "A", "Bb", "B"];
  const pc: Record<string, number> = { C: 0, "C#": 1, D: 2, Eb: 3, E: 4, F: 5, "F#": 6, G: 7, "G#": 8, A: 9, Bb: 10, B: 11 };
  const from = pc[next.slots[0].root] ?? 9;
  const delta = ((pc[root] ?? 9) - from + 12) % 12;
  for (const slot of next.slots) slot.root = names[((pc[slot.root] ?? 9) + delta) % 12];
  next.slots[0].root = root;
  return next;
}

function liveEight(root: string): MixShareState {
  const state = applyCircleSize(buildVariationState(24, 8), 8);
  state.bpm = 112.4;
  return withRoot(state, root);
}

check("Call & Response dwell is a slow phrase, not a frantic beat", callResponsePhaseMs(105) >= 1600);
check("Call & Response alternates call then response", nextCallResponsePhase("call") === "response" && nextCallResponsePhase("response") === "call");
check("direction toggle swaps low-first and high-first", nextCallResponseDirection("low-first") === "high-first" && nextCallResponseDirection("high-first") === "low-first");
check("low-first high lines wait for the response", callResponseHighLinesActive("call-response", "call", "low-first") === false && callResponseHighLinesActive("call-response", "response", "low-first") === true);
check("high-first high lines speak on the call", callResponseHighLinesActive("call-response", "call", "high-first") === true && callResponseHighLinesActive("call-response", "response", "high-first") === false);

for (const root of ["B", "F#"] as const) {
  const live = liveEight(root);
  const saved = captureSpotlightSnapshot(live);
  const bass = applySpotlightMode(live, "bass-speak", saved);
  check(`Bass Speak keeps root ${root}`, spotlightRootLocked(live, bass) && bass.slots[0].root === root);
  check(`Bass Speak lowers high shimmer at root ${root}`, bass.variation.highLines === false && bass.slots.some((slot, i) => i >= 2 && slot.volume < saved.volumes[i]));
  const restored = restoreSpotlightSnapshot(bass, saved);
  check(`Bass Speak restores gains and offsets at root ${root}`, restored.slots.every((slot, i) => slot.volume === saved.volumes[i] && slot.offset === saved.offsets[i]));

  const call = applyCallResponsePhase(live, saved, "call");
  const response = applyCallResponsePhase(live, saved, "response");
  check(`Call phase keeps root ${root}`, spotlightRootLocked(live, call));
  check(`Response phase keeps root ${root}`, spotlightRootLocked(live, response));
  check(`Response keeps at most 3 high voices at root ${root}`, spotlightHighCount(response) <= 3);
  check(`Call and Response are different mixes at root ${root}`, JSON.stringify(call.slots.map((s) => s.volume)) !== JSON.stringify(response.slots.map((s) => s.volume)) || call.variation.highLines !== response.variation.highLines);
  check(`low-first call boosts M1 and keeps high lines off at root ${root}`, call.variation.highLines === false && call.slots[0].volume >= saved.volumes[0]);
  check(`low-first response turns high lines on at root ${root}`, response.variation.highLines === true);
  const highCall = applyCallResponsePhase(live, saved, "call", "high-first");
  const highResponse = applyCallResponsePhase(live, saved, "response", "high-first");
  check(`high-first call turns high lines on at root ${root}`, highCall.variation.highLines === true && spotlightRootLocked(live, highCall) && highCall.bpm === live.bpm && highCall.slots[0].song === live.slots[0].song);
  check(`high-first response boosts M1 and keeps high lines off at root ${root}`, highResponse.variation.highLines === false && highResponse.slots[0].volume >= saved.volumes[0] && spotlightRootLocked(live, highResponse));
  check(`high-first call keeps at most 3 high voices at root ${root}`, spotlightHighCount(highCall) <= 3);
  check(`high-first response keeps at most 3 high voices at root ${root}`, spotlightHighCount(highResponse) <= 3);
  const after = restoreSpotlightSnapshot(response, saved);
  check(`Call & Response restores gains at root ${root}`, after.slots.every((slot, i) => slot.volume === saved.volumes[i]));
}

{
  const live = applyCircleSize(buildVariationState(24, 13), 13);
  live.bpm = 105;
  const saved = captureSpotlightSnapshot(live);
  const bass = applySpotlightMode(live, "bass-speak", saved);
  const lowCount = bass.slots.filter((slot, index) => index >= 2 && slot.enabled && slot.volume > 0 && slot.offset === -1).length;
  check("13-voice Bass Speak caps -1 oct voices at 3", lowCount >= 1 && lowCount <= 3 && lowCount <= lowRegisterCap(13));
  check("13-voice Bass Speak never drops every secondary to -1", lowCount < bass.slots.slice(2).filter((slot) => slot.enabled && slot.volume > 0).length);
  check("13-voice Bass Speak keeps root song tuning and BPM", bass.slots[0].root === live.slots[0].root && bass.slots[0].song === live.slots[0].song && bass.slots[0].tuning === live.slots[0].tuning && bass.bpm === live.bpm);
  check("13-voice Bass Speak preserves M1 and M2", bass.slots[0].offset === live.slots[0].offset && bass.slots[1].offset === live.slots[1].offset);
  const lowCall = applyCallResponsePhase(live, saved, "call");
  const callLows = lowCall.slots.filter((slot, index) => index >= 2 && slot.enabled && slot.volume > 0 && slot.offset === -1).length;
  check("13-voice low call respects the low-register cap", callLows <= 3);
}

if (failed > 0) {
  throw new Error(`${failed} spotlight test${failed === 1 ? "" : "s"} failed`);
}
console.log("spotlight tests passed");
