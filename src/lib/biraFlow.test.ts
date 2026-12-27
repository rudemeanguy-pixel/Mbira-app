import {
  BEGIN_BIRA_CYCLES,
  BEGIN_BIRA_HOLD_CYCLES,
  BIRA_CYCLE_PULSES,
  BIRA_FLOW_LABEL,
  beginBiraBloomFlow,
  beginBiraBloomVariation,
  beginBiraBringHosho,
  beginBiraBringM2,
  beginBiraBpmAtCycle,
  beginBiraCycleBpms,
  beginBiraLiveBlendState,
  beginBiraOpeningState,
  beginBiraSchedule,
  beginBiraStateAtCycle,
  biraCycleMs,
  biraFlowToggleAction,
  captureVoiceGains,
  createBiraFlowController,
  easedBeginBpm,
  fadeDurationMs,
  fadeOuterVoices,
  fadeToCoreComplete,
  finishDurationMs,
  finishEaseBpm,
  finishSongDropOuter,
  finishSongRestoredState,
  finishSongRingOut,
  glideBpmToward,
  lerpBpm,
  liftedBiraFlow,
  hardReturnToCoreState,
  restoreVoiceGains,
  restoreVoiceSnapshot,
  rootsUnchanged,
  type BiraClock,
} from "./biraFlow.ts";
import { applyCircleSize, applyCoordinatedHighCap, buildVariationState, highOccupancySlots } from "./williamVariations.ts";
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

check("Begin Bira opens at 85 BPM for a 105 target", easedBeginBpm(105) === 85);
check("Begin Bira opens near 81% of target with a 60 BPM floor", easedBeginBpm(112.4) === 91 && easedBeginBpm(70) === 60);
check("Begin Bira never starts faster than a slow target", easedBeginBpm(50) <= 50 && easedBeginBpm(60) <= 60);
check("Finish Song eases toward about 78% of target with a musical floor", finishEaseBpm(112.4) === 87.7 && finishEaseBpm(70) === 58);
check("BPM lerp keeps 0.1 precision", lerpBpm(84.3, 112.4, 0.5) === 98.4);
check("optional Full Bira lift stays off below 34", liftedBiraFlow(20, 1) === 0 && liftedBiraFlow(50, 1) === 50);
check("Begin Bira schedule brings M2 after two full 48-pulse cycles", beginBiraSchedule(105).bringM2At === biraCycleMs(85) * 2);
check("Begin Bira glide spans 7 full cycles, not a 1-BPM wall-clock staircase", beginBiraSchedule(105).cycles === 7 && BEGIN_BIRA_CYCLES >= 6 && BEGIN_BIRA_CYCLES <= 8);
check("transition labels stay concise", BIRA_FLOW_LABEL.begin === "Opening bira…" && BIRA_FLOW_LABEL.fade === "Fading to core…" && BIRA_FLOW_LABEL.finish === "Finishing cycle…");
check("second click on the active Bira Flow button stops it", biraFlowToggleAction("begin", "begin") === "stop" && biraFlowToggleAction("fade", "fade") === "stop" && biraFlowToggleAction("finish", "finish") === "stop");
check("first click starts a Bira Flow transition", biraFlowToggleAction(null, "begin") === "start" && biraFlowToggleAction("fade", "begin") === "start");

{
  const seq = beginBiraCycleBpms(105);
  check("105 BPM Begin Bira cycle sequence starts at 85 and lands on 105", seq[0] === 85 && seq[seq.length - 1] === 105);
  check("Begin Bira holds near 85 BPM for the opening cycles", seq[0] === 85 && seq[1] === 85 && seq[BEGIN_BIRA_HOLD_CYCLES] === 85);
  let monotonic = true;
  for (let i = 1; i < seq.length; i++) {
    if (seq[i] < seq[i - 1]) monotonic = false;
  }
  check("Begin Bira cycle BPMs rise monotonically", monotonic);
  check("Begin Bira is not a +1 BPM per cycle staircase", seq[4] - seq[3] !== 1 || seq[5] - seq[4] !== 1);
  check("48-pulse cycle helper stays musical", BIRA_CYCLE_PULSES === 48 && biraCycleMs(105) === Math.round(48 * (60000 / 105) * 0.5));
  check("Gently Fade and Finish Song durations follow full cycles", fadeDurationMs(105) === biraCycleMs(105) * 2 && finishDurationMs(105) === biraCycleMs(105) * 2);
}

for (const root of ["B", "F#"] as const) {
  const live = liveEight(root);
  live.bpm = 105;
  const saved = captureVoiceGains(live);
  const opening = beginBiraOpeningState(live, saved);
  check(`Begin Bira opening keeps root ${root}`, rootsUnchanged(live, opening) && opening.slots[0].root === root);
  check(`Begin Bira starts M1 solo at root ${root}`, opening.slots[0].enabled && opening.slots[0].volume > 0 && !opening.slots[1].enabled && opening.slots.slice(2).every((slot) => !slot.enabled));
  check(`Begin Bira eases BPM without changing root ${root}`, opening.bpm === easedBeginBpm(live.bpm) && opening.bpm === 85);
  const withM2 = beginBiraBringM2(opening, saved);
  check(`Begin Bira M2 keeps root ${root}`, rootsUnchanged(live, withM2) && withM2.slots[1].enabled && withM2.slots[1].root === root);
  const withHosho = beginBiraBringHosho(withM2, saved, live.bpm);
  check(`Begin Bira hosho keeps the slow opening BPM and root ${root}`, rootsUnchanged(live, withHosho) && withHosho.hosho.on && withHosho.bpm === opening.bpm);

  const cycle0 = beginBiraStateAtCycle(live, live, saved, 0);
  const cycle2 = beginBiraStateAtCycle(live, live, saved, 2);
  const cycle3 = beginBiraStateAtCycle(live, live, saved, 3);
  const cycle5 = beginBiraStateAtCycle(live, live, saved, 5);
  const cycle7 = beginBiraStateAtCycle(live, live, saved, 7);
  check(`Begin Bira cycle 0 is M1 only at root ${root}`, cycle0.slots[0].enabled && !cycle0.slots[1].enabled && cycle0.slots.slice(2).every((slot) => !slot.enabled) && !cycle0.hosho.on);
  check(`Begin Bira cycle 2 brings M2 at root ${root}`, cycle2.slots[1].enabled && cycle2.slots[1].volume > 0 && !cycle2.hosho.on);
  check(`Begin Bira cycle 3 brings hosho at root ${root}`, cycle3.hosho.on && cycle3.hosho.volume > 0);
  check(`Begin Bira later cycles add M3+ at root ${root}`, cycle5.slots.slice(2).some((slot) => slot.enabled));
  check(`Begin Bira variation depth rises across cycles at root ${root}`, beginBiraBloomVariation(40, 0) === 1 && beginBiraBloomVariation(40, 7) === 40);
  check(`Begin Bira flow blooms toward the saved energy at root ${root}`, beginBiraBloomFlow(0, 7) === 0);
  check(`Begin Bira progressive states keep root ${root}`, [cycle0, cycle2, cycle3, cycle5, cycle7].every((state) => rootsUnchanged(live, state) && state.slots[0].root === root));
  const capped = applyCoordinatedHighCap(cycle7);
  check(`Begin Bira keeps the high-voice cap at root ${root}`, highOccupancySlots(capped).length <= 3 || capped.slots.filter((slot) => slot.enabled && slot.volume > 0).length < 6);
  const cancelled = restoreVoiceSnapshot(cycle5, saved);
  check(`Begin Bira cancel restores saved BPM at root ${root}`, cancelled.bpm === 105 && cancelled.hosho.on === saved.hoshoOn && cancelled.slots[1].enabled === saved.enabled[1]);
  const liveBlend0 = beginBiraLiveBlendState(live, live, 0);
  const liveBlend4 = beginBiraLiveBlendState(live, live, 4);
  check(`live-blend keeps BPM at root ${root}`, liveBlend0.bpm === live.bpm && liveBlend4.bpm === live.bpm);
  check(`live-blend keeps enabled voices and volumes at root ${root}`, live.slots.every((slot, i) => !slot.enabled || slot.volume <= 0 || (liveBlend0.slots[i].enabled && liveBlend0.slots[i].volume >= slot.volume && liveBlend4.slots[i].enabled && liveBlend4.slots[i].volume >= slot.volume)));
  check(`live-blend keeps hosho and ngoma at root ${root}`, liveBlend0.hosho.on === live.hosho.on && liveBlend0.hosho.volume >= live.hosho.volume && liveBlend0.ngoma.on === live.ngoma.on && liveBlend0.ngoma.volume >= live.ngoma.volume);
  check(`live-blend keeps root song and tuning at root ${root}`, rootsUnchanged(live, liveBlend0) && liveBlend0.slots[0].tuning === live.slots[0].tuning && liveBlend0.slots[0].root === root && liveBlend4.slots[0].song === live.slots[0].song);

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

{
  const live = liveEight("A");
  live.bpm = 105;
  const saved = captureVoiceGains(live);
  const opening = beginBiraOpeningState(live, saved);
  check("cancel restore helper keeps saved target BPM", restoreVoiceSnapshot(opening, saved).bpm === 105);
  check("cycle BPM helper matches the 105 target sequence", beginBiraBpmAtCycle(105, 0) === 85 && beginBiraBpmAtCycle(105, 7) === 105);
}

if (failed > 0) {
  throw new Error(`${failed} biraFlow test${failed === 1 ? "" : "s"} failed`);
}
console.log("biraFlow tests passed");
