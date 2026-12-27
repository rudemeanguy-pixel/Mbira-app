/**
 * Endless song-loop playback helpers.
 *
 * Playable Mbira renders one musical cycle into PCM for Web Audio and tiles that
 * cycle into a blob: WAV for the HTML <audio> fallback / native player.
 * Desktop Chrome usually honors AudioBufferSourceNode.loop and <audio loop>.
 * Android Chrome often does not: a blob WAV can play once and then fire
 * `ended` instead of seeking back to 0, and a looping BufferSource can stop
 * after the first buffer if the source ends. These helpers keep the loop
 * alive: never revoke a blob URL that playback still needs, restart HTML
 * audio when `ended` fires, and restart a Web Audio source that ends while
 * the session is still supposed to be looping.
 */

export type LoopUrlGuard = {
  activeUrl?: string | null;
  preparedUrl?: string | null;
  guitarUrl?: string | null;
  extraUrls?: readonly (string | null | undefined)[];
  audioElements?: readonly (HTMLMediaElement | null | undefined)[];
};

export function mediaElementUsesUrl(
  el: HTMLMediaElement | null | undefined,
  url: string
): boolean {
  if (!el || !url) return false;
  const src = el.currentSrc || el.src || "";
  return src === url || src.endsWith(url) || url.endsWith(src);
}

export function collectBoundAudioUrls(
  audioElements: readonly (HTMLMediaElement | null | undefined)[] | undefined
): Set<string> {
  const bound = new Set<string>();
  if (!audioElements) return bound;
  for (const el of audioElements) {
    if (!el) continue;
    const src = el.currentSrc || el.src || "";
    if (src) bound.add(src);
  }
  return bound;
}

export function isLoopUrlProtected(url: string | null | undefined, guard: LoopUrlGuard): boolean {
  if (!url) return true;
  if (guard.activeUrl && guard.activeUrl === url) return true;
  if (guard.preparedUrl && guard.preparedUrl === url) return true;
  if (guard.guitarUrl && guard.guitarUrl === url) return true;
  if (guard.extraUrls) {
    for (const extra of guard.extraUrls) {
      if (extra && extra === url) return true;
    }
  }
  if (guard.audioElements) {
    for (const el of guard.audioElements) {
      if (mediaElementUsesUrl(el, url)) return true;
    }
  }
  return false;
}

export function revokeLoopUrlIfUnused(
  url: string | null | undefined,
  guard: LoopUrlGuard,
  revoke: (url: string) => void = (value) => URL.revokeObjectURL(value)
): boolean {
  if (!url || isLoopUrlProtected(url, guard)) return false;
  try {
    revoke(url);
    return true;
  } catch {
    return false;
  }
}

export function htmlAudioNeedsLoopRestart(audio: {
  paused: boolean;
  ended: boolean;
  currentTime: number;
  duration: number;
  loop: boolean;
}): boolean {
  if (audio.ended) return true;
  if (!Number.isFinite(audio.duration) || audio.duration <= 0) return false;
  // Some Android builds pause at the end instead of wrapping, even with loop=true.
  if (audio.paused && audio.currentTime >= audio.duration - 0.05) return true;
  if (audio.loop && audio.currentTime >= audio.duration - 0.02 && audio.paused) return true;
  return false;
}

export function restartHtmlAudioLoop(
  audio: HTMLMediaElement,
  resumeAt = 0
): Promise<void> {
  audio.loop = true;
  audio.muted = false;
  try {
    const target =
      resumeAt > 0 && Number.isFinite(audio.duration) && resumeAt < audio.duration ? resumeAt : 0;
    audio.currentTime = target;
  } catch {
    try {
      audio.currentTime = 0;
    } catch {
      // ignore
    }
  }
  const playResult = audio.play();
  if (playResult && typeof playResult.then === "function") {
    return playResult.then(
      () => undefined,
      () => undefined
    );
  }
  return Promise.resolve();
}

export type HtmlLoopRecoveryHandle = {
  detach: () => void;
};

/**
 * Keep an HTML audio element looping even when the browser ignores `loop`
 * on blob: WAV URLs. Safe to call more than once on the same element.
 */
export function attachHtmlLoopRecovery(
  audio: HTMLMediaElement,
  isActive: () => boolean,
  onRecovered?: () => void
): HtmlLoopRecoveryHandle {
  const marker = audio as HTMLMediaElement & { __mbiraLoopRecovery?: HtmlLoopRecoveryHandle };
  if (marker.__mbiraLoopRecovery) return marker.__mbiraLoopRecovery;

  let recovering = false;
  const recover = () => {
    if (!isActive() || recovering) return;
    recovering = true;
    audio.loop = true;
    void restartHtmlAudioLoop(audio, 0).finally(() => {
      recovering = false;
      if (isActive() && !audio.paused) onRecovered?.();
    });
  };

  const onEnded = () => {
    recover();
  };
  const onPause = () => {
    if (!isActive()) return;
    if (htmlAudioNeedsLoopRestart(audio)) recover();
  };
  const onTimeUpdate = () => {
    if (!isActive() || audio.paused || audio.loop) return;
    if (!Number.isFinite(audio.duration) || audio.duration <= 0) return;
    if (audio.currentTime >= audio.duration - 0.08) recover();
  };

  audio.loop = true;
  audio.addEventListener("ended", onEnded);
  audio.addEventListener("pause", onPause);
  audio.addEventListener("timeupdate", onTimeUpdate);

  const handle: HtmlLoopRecoveryHandle = {
    detach: () => {
      audio.removeEventListener("ended", onEnded);
      audio.removeEventListener("pause", onPause);
      audio.removeEventListener("timeupdate", onTimeUpdate);
      if (marker.__mbiraLoopRecovery === handle) delete marker.__mbiraLoopRecovery;
    },
  };
  marker.__mbiraLoopRecovery = handle;
  return handle;
}

export type LoopingBufferSource = {
  loop: boolean;
  loopStart: number;
  loopEnd: number;
  buffer: AudioBuffer | null;
  playbackRate: { value: number };
  onended: ((this: AudioScheduledSourceNode, ev: Event) => unknown) | null;
  connect: (dest: AudioNode) => unknown;
  disconnect: () => unknown;
  start: (when?: number, offset?: number) => unknown;
  stop: (when?: number) => unknown;
};

export function configureLoopingBufferSource(
  src: LoopingBufferSource,
  buffer: AudioBuffer,
  playbackRate: number
): void {
  src.buffer = buffer;
  src.loop = true;
  src.loopStart = 0;
  // Leave loopEnd at the spec default (buffer duration). Setting it explicitly
  // to duration has tripped wrap bugs on some mobile implementations.
  src.loopEnd = 0;
  src.playbackRate.value = playbackRate;
}

export function startLoopingBufferSource(src: LoopingBufferSource, offsetSec: number): void {
  const duration = src.buffer?.duration ?? 0;
  const offset = offsetSec > 0 && offsetSec < duration ? offsetSec : 0;
  // Omit the offset argument when starting at 0. Some Chrome builds treated
  // start(0, 0) as a non-looping playthrough.
  if (offset > 0) src.start(0, offset);
  else src.start(0);
}

export function shouldRestartWebAudioLoop(opts: {
  sessionActive: boolean;
  sourceIsCurrent: boolean;
  stoppedIntentionally: boolean;
}): boolean {
  return opts.sessionActive && opts.sourceIsCurrent && !opts.stoppedIntentionally;
}

export function watchdogShouldFallbackToHtml(opts: {
  contextState: string;
  currentTimeAdvanced: boolean;
}): boolean {
  // A slow currentTime tick is common on Android at loop start. Only fall
  // back when the context itself is not running.
  void opts.currentTimeAdvanced;
  return opts.contextState !== "running";
}
