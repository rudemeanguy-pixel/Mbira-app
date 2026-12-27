import { decodeMixShare, defaultMixShareState, encodeMixShare } from "./mixShare.ts";
import { audibleHoshoVolume, hoshoWithVolume, toggleHoshoPreservingSettings } from "./hoshoToggle.ts";
import {
  beginBiraOpeningState,
  beginBiraStateAtCycle,
  captureVoiceGains,
  restoreVoiceSnapshot,
} from "./biraFlow.ts";
import { applyCircleSize, buildVariationState } from "./williamVariations.ts";

let failed = 0;

function check(name: string, cond: boolean): void {
  if (!cond) {
    failed += 1;
    console.error(`FAIL ${name}`);
  } else {
    console.log(`ok ${name}`);
  }
}

{
  const hosho = { on: true, volume: 64, pattern: "driving" as const, buzz: false };
  const off = toggleHoshoPreservingSettings(hosho);
  check("Hosho toggle off keeps saved volume, pattern, and buzz", off.on === false && off.volume === 64 && off.pattern === "driving" && off.buzz === false);
  check("Hosho toggle off silences the audible mix", audibleHoshoVolume(off) === 0);
  const on = toggleHoshoPreservingSettings(off);
  check("Hosho toggle on restores the saved volume", on.on === true && on.volume === 64 && audibleHoshoVolume(on) === 64);
  const leveled = hoshoWithVolume(off, 80);
  check("changing Hosho level while muted keeps the mute and stores the new volume", leveled.on === false && leveled.volume === 80 && audibleHoshoVolume(leveled) === 0);
}

{
  const live = applyCircleSize(buildVariationState(40, 8), 8);
  live.bpm = 105;
  live.hosho = { on: true, volume: 64, pattern: "cross", buzz: true };
  const saved = captureVoiceGains(live);
  const opening = beginBiraOpeningState(live, saved);
  check("Begin Bira opening keeps Hosho muted without losing saved volume", opening.hosho.on === false && opening.hosho.volume === 64);
  const restored = restoreVoiceSnapshot(opening, saved);
  check("Begin Bira cancel restores Hosho toggle and saved volume", restored.hosho.on === true && restored.hosho.volume === 64 && restored.hosho.pattern === live.hosho.pattern);

  live.hosho = { on: false, volume: 58, pattern: "halftime", buzz: false };
  const mutedSaved = captureVoiceGains(live);
  const mutedOpening = beginBiraOpeningState(live, mutedSaved);
  const afterHoshoCycle = beginBiraStateAtCycle(mutedOpening, live, mutedSaved, 3);
  check("Begin Bira respects a user Hosho mute instead of forcing Hosho on", afterHoshoCycle.hosho.on === false && afterHoshoCycle.hosho.volume === 58);
  const mutedRestore = restoreVoiceSnapshot(afterHoshoCycle, mutedSaved);
  check("Begin Bira cancel restores a muted Hosho toggle", mutedRestore.hosho.on === false && mutedRestore.hosho.volume === 58);
}

{
  const state = defaultMixShareState();
  state.hosho = { on: false, volume: 64, pattern: "driving", buzz: false };
  const decoded = decodeMixShare(encodeMixShare(state));
  check("?mix= keeps Hosho off with saved volume", decoded.ok && decoded.state.hosho.on === false && decoded.state.hosho.volume === 64 && decoded.state.hosho.pattern === "driving");
  const legacyOn = defaultMixShareState();
  legacyOn.hosho = { on: true, volume: 70, pattern: "classic", buzz: true };
  const legacyDecoded = decodeMixShare(encodeMixShare(legacyOn));
  check("legacy Hosho-on mix links still decode", legacyDecoded.ok && legacyDecoded.state.hosho.on === true);
}

if (failed > 0) {
  throw new Error(`${failed} hoshoToggle test${failed === 1 ? "" : "s"} failed`);
}
console.log("hoshoToggle tests passed");
