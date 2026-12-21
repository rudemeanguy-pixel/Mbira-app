type AudioContextCtor = typeof AudioContext;

const liveContexts = new Set<AudioContext>();

const SILENT_WAV =
  "data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEARKwAAIhYAQACABAAZGF0YQAAAAA=";

function wrapCtor(Original: AudioContextCtor | undefined): AudioContextCtor | undefined {
  if (!Original) return Original;
  class WrappedAudioContext extends Original {
    constructor(...args: ConstructorParameters<AudioContextCtor>) {
      super(...args);
      liveContexts.add(this);
    }
    override close(): Promise<void> {
      liveContexts.delete(this);
      return super.close();
    }
  }
  return WrappedAudioContext;
}

function contextNeedsResume(ctx: AudioContext): boolean {
  const state = ctx.state as string;
  return state === "suspended" || state === "interrupted";
}

export function resumeAudioContext(ctx: AudioContext | null | undefined): Promise<void> {
  if (!ctx || ctx.state === "closed") return Promise.resolve();
  if (!contextNeedsResume(ctx)) return Promise.resolve();
  try {
    return ctx.resume().then(
      () => undefined,
      () => undefined
    );
  } catch {
    return Promise.resolve();
  }
}

function kickstartRunningContext(ctx: AudioContext): void {
  try {
    const buffer = ctx.createBuffer(1, 1, Math.max(8000, ctx.sampleRate || 44100));
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    src.connect(ctx.destination);
    src.start(0);
  } catch {
    // Kickstart is best-effort; playback can still proceed if the context is running.
  }
}

export async function unlockAudioContext(ctx: AudioContext | null | undefined): Promise<boolean> {
  if (!ctx || ctx.state === "closed") return false;
  await resumeAudioContext(ctx);
  if ((ctx.state as string) !== "running") return false;
  kickstartRunningContext(ctx);
  return (ctx.state as string) === "running";
}

export function primeHtmlAudioInGesture(): void {
  if (typeof Audio === "undefined") return;
  try {
    const audio = new Audio(SILENT_WAV);
    audio.muted = true;
    audio.volume = 0;
    const playResult = audio.play();
    if (playResult && typeof playResult.then === "function") {
      void playResult
        .then(() => {
          try {
            audio.pause();
            audio.src = "";
          } catch {
            // ignore
          }
        })
        .catch(() => {
          // Autoplay may still be blocked; Web Audio unlock remains the primary path.
        });
    }
  } catch {
    // ignore
  }
}

export function unlockAudioFromGesture(ctx?: AudioContext | null): Promise<boolean> {
  primeHtmlAudioInGesture();
  if (ctx) {
    void resumeAudioContext(ctx);
    return unlockAudioContext(ctx);
  }
  const pending = [...liveContexts].map((live) => unlockAudioContext(live));
  if (pending.length === 0) return Promise.resolve(false);
  return Promise.all(pending).then((results) => results.some(Boolean));
}

function resumeLiveContexts(): void {
  primeHtmlAudioInGesture();
  for (const ctx of liveContexts) {
    if (ctx.state !== "closed" && contextNeedsResume(ctx)) {
      void resumeAudioContext(ctx);
    }
  }
}

export function installAudioGate(): void {
  if (typeof window === "undefined") return;
  const w = window as unknown as {
    AudioContext?: AudioContextCtor;
    webkitAudioContext?: AudioContextCtor;
    __mbiraAudioGateInstalled?: boolean;
  };
  if (w.__mbiraAudioGateInstalled) return;
  w.__mbiraAudioGateInstalled = true;
  if (w.AudioContext) {
    w.AudioContext = wrapCtor(w.AudioContext);
  }
  if (w.webkitAudioContext) {
    w.webkitAudioContext = wrapCtor(w.webkitAudioContext);
  }
}

export function installAudioUnlockGestures(): void {
  if (typeof window === "undefined") return;
  const w = window as unknown as { __mbiraAudioUnlockInstalled?: boolean };
  if (w.__mbiraAudioUnlockInstalled) return;
  w.__mbiraAudioUnlockInstalled = true;
  const opts: AddEventListenerOptions = { capture: true };
  window.addEventListener("pointerdown", resumeLiveContexts, opts);
  window.addEventListener("touchend", resumeLiveContexts, opts);
  window.addEventListener("keydown", resumeLiveContexts, opts);
}

export function stopAllInstrumentAudio(): void {
  if (typeof document !== "undefined") {
    document.querySelectorAll("audio").forEach((el) => {
      try {
        el.pause();
        el.currentTime = 0;
      } catch {
        // ignore
      }
    });
  }
  for (const ctx of [...liveContexts]) {
    liveContexts.delete(ctx);
    try {
      void ctx.close();
    } catch {
      // ignore
    }
  }
}
