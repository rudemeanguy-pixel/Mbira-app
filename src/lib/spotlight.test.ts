import {
  applyCallResponsePhase,
  applySpotlightMode,
  callResponsePhaseMs,
  captureSpotlightSnapshot,
  nextCallResponsePhase,
  restoreSpotlightSnapshot,
  spotlightHighCount,
  spotlightRootLocked,
} from "./spotlight.ts";
import { applyCircleSize, buildVariationState } from "./williamVariations.ts";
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
  const after = restoreSpotlightSnapshot(response, saved);
  check(`Call & Response restores gains at root ${root}`, after.slots.every((slot, i) => slot.volume === saved.volumes[i]));
}

if (failed > 0) {
  throw new Error(`${failed} spotlight test${failed === 1 ? "" : "s"} failed`);
}
console.log("spotlight tests passed");
