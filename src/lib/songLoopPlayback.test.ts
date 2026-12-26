import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import {
  attachHtmlLoopRecovery,
  configureLoopingBufferSource,
  htmlAudioNeedsLoopRestart,
  isLoopUrlProtected,
  restartHtmlAudioLoop,
  revokeLoopUrlIfUnused,
  shouldRestartWebAudioLoop,
  startLoopingBufferSource,
  watchdogShouldFallbackToHtml,
} from "./songLoopPlayback.ts";

const root = join(dirname(fileURLToPath(import.meta.url)), "../..");
const playable = readFileSync(join(root, "src/instruments/PlayableMbira.tsx"), "utf8");

let failed = 0;
function check(name: string, cond: boolean): void {
  if (!cond) {
    failed += 1;
    console.error(`FAIL ${name}`);
  } else {
    console.log(`ok ${name}`);
  }
}

class FakeAudio {
  loop = false;
  paused = true;
  ended = false;
  muted = false;
  currentTime = 0;
  duration = 13.714;
  src = "";
  currentSrc = "";
  playCalls = 0;
  private listeners = new Map<string, Set<() => void>>();

  addEventListener(type: string, fn: () => void): void {
    const set = this.listeners.get(type) ?? new Set();
    set.add(fn);
    this.listeners.set(type, set);
  }

  removeEventListener(type: string, fn: () => void): void {
    this.listeners.get(type)?.delete(fn);
  }

  dispatch(type: string): void {
    for (const fn of this.listeners.get(type) ?? []) fn();
  }

  play(): Promise<void> {
    this.playCalls += 1;
    this.paused = false;
    this.ended = false;
    return Promise.resolve();
  }

  pause(): void {
    this.paused = true;
    this.dispatch("pause");
  }

  finishWithoutLooping(): void {
    this.currentTime = this.duration;
    this.paused = true;
    this.ended = true;
    this.dispatch("ended");
  }
}

const revoked: string[] = [];
const fakeRevoke = (url: string) => {
  revoked.push(url);
};

check(
  "active playing URL is protected from revoke",
  isLoopUrlProtected("blob:active", { activeUrl: "blob:active" })
);
check(
  "prepared URL is protected from revoke",
  isLoopUrlProtected("blob:prep", { preparedUrl: "blob:prep" })
);

const audioHolding = new FakeAudio();
audioHolding.src = "blob:held";
audioHolding.currentSrc = "blob:held";
check(
  "URL still assigned to an <audio> element is protected",
  isLoopUrlProtected("blob:held", { audioElements: [audioHolding as unknown as HTMLMediaElement] })
);
check(
  "unused URL is not protected",
  !isLoopUrlProtected("blob:old", {
    activeUrl: "blob:active",
    preparedUrl: "blob:prep",
    audioElements: [audioHolding as unknown as HTMLMediaElement],
  })
);

revoked.length = 0;
check(
  "revoke skips a URL the audio element still needs for looping",
  revokeLoopUrlIfUnused(
    "blob:held",
    { audioElements: [audioHolding as unknown as HTMLMediaElement] },
    fakeRevoke
  ) === false && revoked.length === 0
);
check(
  "revoke releases an unused URL",
  revokeLoopUrlIfUnused("blob:old", { activeUrl: "blob:active" }, fakeRevoke) === true &&
    revoked.includes("blob:old")
);

check(
  "ended HTML audio needs a loop restart",
  htmlAudioNeedsLoopRestart({
    paused: true,
    ended: true,
    currentTime: 13.714,
    duration: 13.714,
    loop: true,
  })
);
check(
  "paused HTML audio at the end needs a loop restart",
  htmlAudioNeedsLoopRestart({
    paused: true,
    ended: false,
    currentTime: 13.71,
    duration: 13.714,
    loop: true,
  })
);
check(
  "normally playing HTML audio does not need a restart",
  !htmlAudioNeedsLoopRestart({
    paused: false,
    ended: false,
    currentTime: 4.2,
    duration: 13.714,
    loop: true,
  })
);

const looping = new FakeAudio();
looping.src = "blob:loop";
let active = true;
attachHtmlLoopRecovery(looping as unknown as HTMLMediaElement, () => active);
void looping.play();
looping.finishWithoutLooping();
await Promise.resolve();
check("fallback ended recovery calls play again", looping.playCalls >= 2 && looping.paused === false);
check("fallback ended recovery rewinds to the start", looping.currentTime === 0);

active = false;
const stopped = new FakeAudio();
attachHtmlLoopRecovery(stopped as unknown as HTMLMediaElement, () => active);
stopped.finishWithoutLooping();
await Promise.resolve();
check("ended recovery stays idle after the user stops", stopped.playCalls === 0);

const restarted = new FakeAudio();
await restartHtmlAudioLoop(restarted as unknown as HTMLMediaElement);
check("restartHtmlAudioLoop sets loop and plays", restarted.loop === true && restarted.playCalls === 1);

const starts: Array<[number | undefined, number | undefined]> = [];
const fakeSrc = {
  loop: false,
  loopStart: 0,
  loopEnd: 0,
  buffer: { duration: 13.714 } as AudioBuffer,
  playbackRate: { value: 1 },
  onended: null,
  connect() {
    return undefined;
  },
  disconnect() {
    return undefined;
  },
  start(when?: number, offset?: number) {
    starts.push([when, offset]);
  },
  stop() {
    return undefined;
  },
};
configureLoopingBufferSource(fakeSrc, fakeSrc.buffer, 1);
check("Web Audio source is configured to loop", fakeSrc.loop === true && fakeSrc.loopStart === 0);
startLoopingBufferSource(fakeSrc, 0);
check("zero-offset start omits the offset argument", starts.length === 1 && starts[0][1] === undefined);
startLoopingBufferSource(fakeSrc, 2.5);
check("resume start keeps a mid-cycle offset", starts[1][1] === 2.5);

check(
  "Web Audio restarts when a looping source ends mid-session",
  shouldRestartWebAudioLoop({
    sessionActive: true,
    sourceIsCurrent: true,
    stoppedIntentionally: false,
  })
);
check(
  "intentional stop does not restart Web Audio",
  !shouldRestartWebAudioLoop({
    sessionActive: true,
    sourceIsCurrent: true,
    stoppedIntentionally: true,
  })
);
check(
  "watchdog falls back only when the AudioContext is not running",
  watchdogShouldFallbackToHtml({ contextState: "suspended", currentTimeAdvanced: false }) &&
    !watchdogShouldFallbackToHtml({ contextState: "running", currentTimeAdvanced: false })
);

check("PlayableMbira uses safe loop URL revocation", playable.includes("revokeLoopUrlIfUnused"));
check("PlayableMbira attaches HTML ended loop recovery", playable.includes("attachHtmlLoopRecovery"));
check("PlayableMbira restarts Web Audio after an unexpected source end", playable.includes("shouldRestartWebAudioLoop"));
check(
  "PlayableMbira does not keep duplicate object refs on two song <audio> elements",
  (playable.match(/ref=\{songAudioElRef\}/g) ?? []).length === 0
);
check("PlayableMbira binds song audio through a shared callback ref", playable.includes("bindSongAudioEl"));

if (failed) {
  console.error(`${failed} failed`);
  process.exit(1);
}
console.log("song loop playback tests passed");
