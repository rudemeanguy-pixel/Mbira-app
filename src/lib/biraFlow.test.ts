import {
  BIRA_FLOW_LABEL,
  beginBiraBringHosho,
  beginBiraBringM2,
  beginBiraOpeningState,
  beginBiraSchedule,
  captureVoiceGains,
  createBiraFlowController,
  easedBeginBpm,
  fadeOuterVoices,
  fadeToCoreComplete,
  finishEaseBpm,
  finishSongDropOuter,
  finishSongRestoredState,
  finishSongRingOut,
  glideBpmToward,
  lerpBpm,
  liftedBiraFlow,
  hardReturnToCoreState,
  restoreVoiceGains,
  rootsUnchanged,
  type BiraClock,
} from "./biraFlow.ts";
import { applyCircleSize, buildVariationState } from "./williamVariations.ts";
import { defaultMixShareState, type MixShareState } from "./mixShare.ts";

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

function liveEight(root = "A"): MixShareState {
  const state = applyCircleSize(buildVariationState(40, 8), 8);
  state.bpm = 112.4;
  state.hosho = { on: true, volume: 64, pattern: "classic", buzz: true };
  state.ngoma = { on: true, volume: 0.35, voice: "low", pattern: "soft_pulse", pocketMs: 0 };
  state.goLowHigh = 40;
  return withRoot(state, root);
}

check("Begin Bira opens at about 75% of target with a 60 BPM floor", easedBeginBpm(112.4) === 84.3 && easedBeginBpm(70) === 60);
check("Finish Song eases toward about 78% of target with a musical floor", finishEaseBpm(112.4) === 87.7 && finishEaseBpm(70) === 58);
check("BPM lerp keeps 0.1 precision", lerpBpm(84.3, 112.4, 0.5) === 98.4);
check("optional Full Bira lift stays off below 34", liftedBiraFlow(20, 1) === 0 && liftedBiraFlow(50, 1) === 50);
check("Begin Bira schedule brings M2 after two bars", beginBiraSchedule(105).bringM2At === beginBiraSchedule(105).hoshoAt - Math.round((60000 / easedBeginBpm(105)) * 4));
check("transition labels stay concise", BIRA_FLOW_LABEL.begin === "Opening bira…" && BIRA_FLOW_LABEL.fade === "Fading to core…" && BIRA_FLOW_LABEL.finish === "Finishing cycle…");

for (const root of ["B", "F#"] as const) {
  const live = liveEight(root);
  const saved = captureVoiceGains(live);
  const opening = beginBiraOpeningState(live, saved);
  check(`Begin Bira opening keeps root ${root}`, rootsUnchanged(live, opening) && opening.slots[0].root === root);
  check(`Begin Bira starts M1 solo at root ${root}`, opening.slots[0].enabled && opening.slots[0].volume > 0 && !opening.slots[1].enabled && opening.slots.slice(2).every((slot) => !slot.enabled));
  check(`Begin Bira eases BPM without changing root ${root}`, opening.bpm === easedBeginBpm(live.bpm));
  const withM2 = beginBiraBringM2(opening, saved);
  check(`Begin Bira M2 keeps root ${root}`, rootsUnchanged(live, withM2) && withM2.slots[1].enabled && withM2.slots[1].root === root);
  const withHosho = beginBiraBringHosho(withM2, saved, live.bpm);
  check(`Begin Bira hosho keeps the slow opening BPM and root ${root}`, rootsUnchanged(live, withHosho) && withHosho.hosho.on && withHosho.bpm === opening.bpm);

  const faded = fadeOuterVoices(live, saved, 0.5);
  check(`Gently Fade mid-step keeps root ${root}`, rootsUnchanged(live, faded));
  const core = fadeToCoreComplete(faded, saved);
  check(`Gently Fade complete keeps root ${root}`, rootsUnchanged(live, core) && core.slots[0].root === root);
  check(`Gently Fade restores saved target BPM at root ${root}`, core.bpm === live.bpm);
  const fadingHigh = fadeOuterVoices({ ...live, bpm: 130 }, saved, 1);
  check(`Gently Fade eases a pushed BPM back toward target at root ${root}`, fadingHigh.bpm === live.bpm);
  check(`Gently Fade restores M3–M13 gains at root ${root}`, core.slots.slice(2).every((slot, i) => slot.volume === saved.volumes[i + 2] && !slot.enabled));
  check(`Gently Fade leaves M1+M2 core at root ${root}`, core.slots[0].enabled && core.slots[1].enabled && core.slots[0].offset === 0 && core.slots[1].offset === 0);

  const hard = hardReturnToCoreState(live, saved);
  check(`Hard Return keeps root ${root}`, rootsUnchanged(live, hard) && hard.slots[0].song === live.slots[0].song);
  check(`Hard Return restores outer gains while muted at root ${root}`, hard.slots.slice(2).every((slot, i) => !slot.enabled && slot.volume === saved.volumes[i + 2]));

  const dropping = finishSongDropOuter(live, saved, 0.8);
  check(`Finish Song drop keeps root ${root}`, rootsUnchanged(live, dropping));
  const ringing = finishSongRingOut(dropping, saved, 0.6);
  check(`Finish Song ring-out keeps root ${root}`, rootsUnchanged(live, ringing) && ringing.slots[0].song === live.slots[0].song);
  const restored = finishSongRestoredState(ringing, saved);
  check(`Finish Song restore keeps root ${root} and gains`, rootsUnchanged(live, restored) && restored.slots.every((slot, i) => slot.volume === saved.volumes[i] && slot.enabled === saved.enabled[i]));
  check(`Finish Song restore brings back saved BPM at root ${root}`, restored.bpm === live.bpm);
  check(`Finish Song drop decelerates BPM at root ${root}`, dropping.bpm < live.bpm && dropping.bpm >= finishEaseBpm(live.bpm));
}

{
  const live = liveEight("A");
  live.slots[4].volume = 0;
  live.slots[4].enabled = true;
  const saved = captureVoiceGains(live);
  saved.volumes[4] = 75;
  const stuck = fadeOuterVoices(live, saved, 1);
  check("fade can temporarily lower outer gain", stuck.slots[4].volume === 0);
  const recovered = restoreVoiceGains(stuck, saved);
  check("gain restoration never leaves a saved voice stuck at 0", recovered.slots[4].volume === 75);
}

{
  const factory = defaultMixShareState();
  const live = liveEight("B");
  const hard = hardReturnToCoreState(live);
  check("Hard Return is not Factory Reset", hard.slots[0].song === live.slots[0].song && hard.slots[0].root === "B" && hard.bpm === live.bpm);
  check("Factory Reset would change song/root, Hard Return does not", factory.slots[0].song !== live.slots[0].song || factory.slots[0].root !== live.slots[0].root);
}

{
  let now = 0;
  const queued: Array<{ id: number; at: number; fn: () => void }> = [];
  let nextId = 1;
  const clock: BiraClock = {
    setTimeout: (fn, ms) => {
      const id = nextId++;
      queued.push({ id, at: now + ms, fn });
      return id;
    },
    clearTimeout: (id) => {
      const idx = queued.findIndex((item) => item.id === id);
      if (idx >= 0) queued.splice(idx, 1);
    },
  };
  const flush = (ms: number) => {
    now += ms;
    const due = queued.filter((item) => item.at <= now).sort((a, b) => a.at - b.at);
    for (const item of due) {
      const idx = queued.findIndex((entry) => entry.id === item.id);
      if (idx >= 0) queued.splice(idx, 1);
      item.fn();
    }
  };

  const controller = createBiraFlowController(clock);
  const seen: string[] = [];
  controller.start([
    { atMs: 10, run: () => seen.push("begin-m2") },
    { atMs: 20, run: () => seen.push("begin-hosho") },
  ]);
  check("Begin Bira arms two scheduled steps", controller.pendingCount() === 2);
  controller.start([{ atMs: 5, run: () => seen.push("fade") }]);
  check("starting Gently Fade cancels Begin Bira timers", controller.pendingCount() === 1);
  flush(20);
  check("cancelled Begin Bira steps never fire", seen.join(",") === "fade");
  controller.start([{ atMs: 8, run: () => seen.push("finish") }]);
  controller.cancel();
  flush(20);
  check("cancel clears Finish Song timers", controller.pendingCount() === 0 && !seen.includes("finish"));
}

{
  let bpm = 84.3;
  const target = 112.4;
  let steps = 0;
  while (bpm !== target && steps < 400) {
    bpm = glideBpmToward(bpm, target);
    steps += 1;
  }
  check("BPM glide lands on the exact 0.1 target", bpm === 112.4 && steps > 1);
}

if (failed > 0) {
  throw new Error(`${failed} biraFlow test${failed === 1 ? "" : "s"} failed`);
}
console.log("biraFlow tests passed");
