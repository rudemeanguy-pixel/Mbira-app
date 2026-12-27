/** Optional speech commands. The recognizer starts only after the user enables voice control. */

export type VoiceAction =
  | { type: "play" }
  | { type: "stop" }
  | { type: "mute" }
  | { type: "song"; query: string };

export function parseVoiceCommand(raw: string): VoiceAction | null {
  const text = raw.toLowerCase().replace(/[^a-z0-9\s]/g, " ").replace(/\s+/g, " ").trim();
  if (!text) return null;
  if (/\b(stop|pause|halt)\b/.test(text)) return { type: "stop" };
  if (/\b(play|start|begin)\b/.test(text)) return { type: "play" };
  if (/\b(mute|unmute|silence)\b/.test(text)) return { type: "mute" };
  const song = text.match(/\b(?:song|play)\s+(.+)$/);
  if (song?.[1]) return { type: "song", query: song[1].trim() };
  if (/\bchange song\b/.test(text)) return { type: "song", query: "" };
  return null;
}

type SpeechRec = {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: (() => void) | null;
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
  rec.onresult = (event) => {
    const last = event.results[event.results.length - 1];
    const transcript = last?.[0]?.transcript ?? "";
    const action = parseVoiceCommand(transcript);
    if (action) onAction(action);
  };
  rec.onerror = () => undefined;
  rec.onend = () => {
    try {
      rec.start();
    } catch {
      // Stopped by the user.
    }
  };
  rec.start();
  return {
    stop: () => {
      rec.onend = null;
      rec.stop();
    },
  };
}
