/** Optional speech commands. The recognizer starts only after the user enables voice control. */

export type VoiceAction =
  | { type: "play" }
  | { type: "stop" }
  | { type: "mute" }
  | { type: "song"; query: string; play?: boolean };

const PLAY_FILLER = /^(now|please|it|music|mbira|the song|a song)$/;
const FATAL_SPEECH_ERRORS = new Set(["not-allowed", "service-not-allowed", "audio-capture", "language-not-supported"]);
const MAX_SPEECH_RESTARTS = 4;

export function parseVoiceCommand(raw: string): VoiceAction | null {
  const text = raw.toLowerCase().replace(/[^a-z0-9\s]/g, " ").replace(/\s+/g, " ").trim();
  if (!text) return null;
  if (/\b(stop|pause|halt)\b/.test(text)) return { type: "stop" };
  if (/\b(mute|unmute|silence)\b/.test(text)) return { type: "mute" };

  const playSong = text.match(/^(?:please\s+)?(?:play|start|begin)\s+(?:the\s+)?(?:song\s+)?(.+)$/);
  if (playSong?.[1]) {
    const query = playSong[1].trim();
    if (query && !PLAY_FILLER.test(query)) return { type: "song", query, play: true };
  }

  const namedSong = text.match(/\b(?:song|change song)\s+(.+)$/);
  if (namedSong?.[1]) return { type: "song", query: namedSong[1].trim() };
  if (/\bchange song\b/.test(text)) return { type: "song", query: "" };
  if (/\b(play|start|begin)\b/.test(text)) return { type: "play" };
  return null;
}

export function shouldRestartSpeechRecognition(
  error: string | undefined,
  consecutiveErrors: number,
  stopped: boolean
): boolean {
  if (stopped) return false;
  if (error && FATAL_SPEECH_ERRORS.has(error)) return false;
  if (consecutiveErrors >= MAX_SPEECH_RESTARTS) return false;
  return true;
}

type SpeechRec = {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: ((event: { error?: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
};

export function speechRecognitionAvailable(): boolean {
  if (typeof window === "undefined") return false;
  const w = window as Window & { SpeechRecognition?: new () => SpeechRec; webkitSpeechRecognition?: new () => SpeechRec };
  return Boolean(w.SpeechRecognition || w.webkitSpeechRecognition);
}

export function startVoiceControl(onAction: (action: VoiceAction) => void): { stop: () => void } | null {
  if (!speechRecognitionAvailable()) return null;
  const w = window as Window & { SpeechRecognition?: new () => SpeechRec; webkitSpeechRecognition?: new () => SpeechRec };
  const Ctor = w.SpeechRecognition || w.webkitSpeechRecognition;
  if (!Ctor) return null;
  const rec = new Ctor();
  rec.continuous = true;
  rec.interimResults = false;
  rec.lang = "en-US";
  let stopped = false;
  let consecutiveErrors = 0;
  let lastError: string | undefined;
  let restartTimer: number | null = null;

  rec.onresult = (event) => {
    consecutiveErrors = 0;
    lastError = undefined;
    const last = event.results[event.results.length - 1];
    const transcript = last?.[0]?.transcript ?? "";
    const action = parseVoiceCommand(transcript);
    if (action) onAction(action);
  };
  rec.onerror = (event) => {
    lastError = event?.error;
    consecutiveErrors += 1;
    if (!shouldRestartSpeechRecognition(lastError, consecutiveErrors, stopped)) {
      stopped = true;
    }
  };
  rec.onend = () => {
    if (!shouldRestartSpeechRecognition(lastError, consecutiveErrors, stopped)) return;
    restartTimer = window.setTimeout(() => {
      restartTimer = null;
      if (stopped) return;
      try {
        rec.start();
      } catch {
        stopped = true;
      }
    }, 280);
  };
  rec.start();
  return {
    stop: () => {
      stopped = true;
      rec.onend = null;
      rec.onerror = null;
      if (restartTimer != null) window.clearTimeout(restartTimer);
      rec.stop();
    },
  };
}
