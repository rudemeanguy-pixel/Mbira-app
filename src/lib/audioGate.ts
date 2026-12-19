type AudioContextCtor = typeof AudioContext;

const liveContexts = new Set<AudioContext>();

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
