import {
  Page,
  Section,
  Select,
  Text,
  useGrokTheme,
  useState,
  useRef,
  useEffect,
  useCallback,
  useMemo,
  type PointerEvent,
  type SyntheticEvent,
} from "grok/canvas";
import { resumeAudioContext, unlockAudioFromGesture } from "../lib/audioGate";
import { getReferenceHz, scaleConcertHz, useReferenceHz } from "../lib/referencePitch";
import { PercentSlider } from "../components/PercentSlider";
import {
  asBoolean,
  asEnum,
  asNumber,
  asRecord,
  clearInstrumentState,
  loadInstrumentState,
  useDebouncedInstrumentPersist,
} from "../lib/instrumentStorage";

// Kadori's madebe, numbered by Andrew Tracey, African Music 4/4 (1970), p. 44.
// Pitches below are Saini Madera's June 1969 measurements from the same article, p. 47.
// They are a cited reference tuning of Madera's instrument, not a measurement of Kadori's madebe.

type FingerId = "LI" | "LT" | "RT" | "RI";

interface KeySpec {
  id: string;
  reed: number;
  finger: FingerId;
  rank: "upper" | "lower";
  noteName: string;
  writtenHz: number;
  bassHz: number | null;
  lengthIn: number;
  x: number;
  tipY: number;
  width: number;
  hotkey: string;
}

const MADERA_KEYS: Array<Omit<KeySpec, "id" | "x" | "tipY" | "width">> = [
  { reed: 1, finger: "LI", rank: "upper", noteName: "D", writtenHz: 240, bassHz: null, lengthIn: 4.5, hotkey: "q" },
  { reed: 2, finger: "LI", rank: "upper", noteName: "C", writtenHz: 212, bassHz: null, lengthIn: 4.75, hotkey: "w" },
  { reed: 3, finger: "LI", rank: "upper", noteName: "B", writtenHz: 194, bassHz: null, lengthIn: 4.875, hotkey: "e" },
  { reed: 4, finger: "LT", rank: "lower", noteName: "F", writtenHz: 576, bassHz: 144, lengthIn: 5.375, hotkey: "a" },
  { reed: 5, finger: "LT", rank: "lower", noteName: "G", writtenHz: 640, bassHz: 160, lengthIn: 5.5, hotkey: "s" },
  { reed: 6, finger: "LT", rank: "lower", noteName: "E", writtenHz: 532, bassHz: 133, lengthIn: 6.125, hotkey: "d" },
  { reed: 7, finger: "LT", rank: "lower", noteName: "A", writtenHz: 712, bassHz: 178, lengthIn: 5.75, hotkey: "f" },
  { reed: 8, finger: "LT", rank: "lower", noteName: "C", writtenHz: 432, bassHz: 108, lengthIn: 6.5, hotkey: "g" },
  { reed: 9, finger: "LT", rank: "lower", noteName: "D", writtenHz: 480, bassHz: 120, lengthIn: 6.75, hotkey: "z" },
  { reed: 10, finger: "LT", rank: "lower", noteName: "B", writtenHz: 392, bassHz: 98, lengthIn: 6.94, hotkey: "x" },
  { reed: 11, finger: "LT", rank: "lower", noteName: "A", writtenHz: 352, bassHz: 88, lengthIn: 7.5, hotkey: "c" },
  { reed: 12, finger: "LT", rank: "lower", noteName: "G", writtenHz: 320, bassHz: 80, lengthIn: 7.75, hotkey: "v" },
  { reed: 13, finger: "RT", rank: "lower", noteName: "D", writtenHz: 240, bassHz: null, lengthIn: 4.5, hotkey: "n" },
  { reed: 14, finger: "RT", rank: "upper", noteName: "B", writtenHz: 194, bassHz: null, lengthIn: 4.75, hotkey: "m" },
  { reed: 15, finger: "RT", rank: "lower", noteName: "E", writtenHz: 266, bassHz: null, lengthIn: 4.625, hotkey: "," },
  { reed: 16, finger: "RT", rank: "upper", noteName: "C", writtenHz: 212, bassHz: null, lengthIn: 4.5, hotkey: "." },
  { reed: 17, finger: "RT", rank: "lower", noteName: "F", writtenHz: 288, bassHz: null, lengthIn: 4.25, hotkey: "/" },
  { reed: 18, finger: "RT", rank: "upper", noteName: "G", writtenHz: 320, bassHz: null, lengthIn: 4.1875, hotkey: "h" },
  { reed: 19, finger: "RT", rank: "upper", noteName: "A", writtenHz: 352, bassHz: null, lengthIn: 4, hotkey: "j" },
  { reed: 20, finger: "RI", rank: "upper", noteName: "B", writtenHz: 392, bassHz: null, lengthIn: 3.875, hotkey: "y" },
  { reed: 21, finger: "RI", rank: "upper", noteName: "C", writtenHz: 432, bassHz: null, lengthIn: 3.75, hotkey: "u" },
  { reed: 22, finger: "RI", rank: "upper", noteName: "D", writtenHz: 480, bassHz: null, lengthIn: 3.5, hotkey: "i" },
  { reed: 23, finger: "RI", rank: "upper", noteName: "E", writtenHz: 532, bassHz: null, lengthIn: 3.375, hotkey: "o" },
  { reed: 24, finger: "RI", rank: "upper", noteName: "F", writtenHz: 576, bassHz: null, lengthIn: 3.25, hotkey: "p" },
  { reed: 25, finger: "RI", rank: "upper", noteName: "G", writtenHz: 640, bassHz: null, lengthIn: 3.125, hotkey: "[" },
  { reed: 26, finger: "RI", rank: "upper", noteName: "A", writtenHz: 712, bassHz: null, lengthIn: 3.125, hotkey: "]" },
];

// Positions follow Tracey's numbered photograph: left index 1-2-3, staggered bass,
// then right-hand reeds 13-26 rising toward the right edge.
const KEY_PLACE: Record<number, { x: number; tipY: number }> = {
  1: { x: 78, tipY: 246 },
  2: { x: 108, tipY: 256 },
  3: { x: 138, tipY: 266 },
  4: { x: 168, tipY: 372 },
  5: { x: 200, tipY: 332 },
  6: { x: 232, tipY: 412 },
  7: { x: 264, tipY: 356 },
  8: { x: 296, tipY: 452 },
  9: { x: 328, tipY: 396 },
  10: { x: 360, tipY: 484 },
  11: { x: 392, tipY: 512 },
  12: { x: 424, tipY: 540 },
  13: { x: 468, tipY: 330 },
  14: { x: 494, tipY: 300 },
  15: { x: 520, tipY: 342 },
  16: { x: 546, tipY: 308 },
  17: { x: 572, tipY: 352 },
  18: { x: 598, tipY: 316 },
  19: { x: 624, tipY: 308 },
  20: { x: 650, tipY: 300 },
  21: { x: 676, tipY: 292 },
  22: { x: 702, tipY: 284 },
  23: { x: 728, tipY: 276 },
  24: { x: 754, tipY: 268 },
  25: { x: 780, tipY: 260 },
  26: { x: 806, tipY: 252 },
};

const ALL_KEYS: KeySpec[] = MADERA_KEYS.map((key) => ({
  ...key,
  id: "R" + String(key.reed),
  x: KEY_PLACE[key.reed].x,
  tipY: KEY_PLACE[key.reed].tipY,
  width: key.finger === "LT" ? 22 : 18,
}));

const FINGER_LABEL: Record<FingerId, string> = {
  LI: "Left index, pluck up",
  LT: "Left thumb, pluck down",
  RT: "Right thumb, pluck down",
  RI: "Right index, pluck up",
};

type VoiceId = "synth_matepe" | "warm_synth";

const VOICE_OPTIONS: Array<{ value: VoiceId; label: string }> = [
  { value: "synth_matepe", label: "Synthesized matepe-like pluck" },
  { value: "warm_synth", label: "Warm synthesized tone" },
];

function synthesizeSample(voice: VoiceId, freq: number, t: number, buzz: boolean): number {
  const twoPi = Math.PI * 2;
  const isBass = freq < 230;
  const noteDur = isBass ? 0.55 : freq < 440 ? 0.42 : 0.32;
  if (t >= noteDur) return 0;
  const tailFade = t > noteDur - 0.035 ? Math.max(0, (noteDur - t) / 0.035) : 1;
  const attack = t < 0.0025 ? t / 0.0025 : 1;
  let sample = 0;
  if (voice === "synth_matepe") {
    const click = t < 0.005 ? (1 - t / 0.005) * (Math.random() * 2 - 1) * 0.22 : 0;
    const e1 = Math.exp(-t * (isBass ? 4.8 : 8.2));
    const e2 = Math.exp(-t * 12);
    sample =
      0.78 * e1 * Math.sin(twoPi * freq * t) +
      0.28 * e2 * Math.sin(twoPi * freq * 2.01 * t) +
      0.12 * e2 * Math.sin(twoPi * freq * 2.76 * t) +
      click;
    if (buzz && t < 0.2) {
      sample += Math.exp(-t * 24) * 0.16 * (Math.random() * 2 - 1);
    }
  } else {
    const env = Math.exp(-t * 7);
    sample = env * (0.72 * Math.sin(twoPi * freq * t) + 0.2 * Math.sin(twoPi * freq * 2 * t));
  }
  return sample * attack * tailFade;
}

function encodeWavBlobUrl(pcm: Float32Array, sampleRate: number): string {
  const buffer = new ArrayBuffer(44 + pcm.length * 2);
  const view = new DataView(buffer);
  const writeStr = (offset: number, str: string) => {
    for (let i = 0; i < str.length; i++) view.setUint8(offset + i, str.charCodeAt(i));
  };
  writeStr(0, "RIFF");
  view.setUint32(4, 36 + pcm.length * 2, true);
  writeStr(8, "WAVE");
  writeStr(12, "fmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeStr(36, "data");
  view.setUint32(40, pcm.length * 2, true);
  for (let i = 0; i < pcm.length; i++) {
    const clamped = Math.max(-1, Math.min(1, pcm[i]));
    view.setInt16(44 + i * 2, Math.round(clamped * 32767), true);
  }
  return URL.createObjectURL(new Blob([buffer], { type: "audio/wav" }));
}

function buildKeyWav(voice: VoiceId, freq: number, buzz: boolean, volPct: number) {
  const sampleRate = 22050;
  const duration = freq < 230 ? 0.56 : 0.4;
  const pcm = new Float32Array(Math.floor(sampleRate * duration));
  const drive = Math.max(0.05, (volPct / 100) * 0.9);
  let peak = 0.0001;
  for (let i = 0; i < pcm.length; i++) {
    const shaped = Math.tanh(synthesizeSample(voice, freq, i / sampleRate, buzz) * drive);
    pcm[i] = shaped;
    peak = Math.max(peak, Math.abs(shaped));
  }
  const ceiling = Math.min(0.99, 0.25 + (volPct / 400) * 0.74);
  const norm = peak > 0.01 ? ceiling / peak : 1;
  for (let i = 0; i < pcm.length; i++) pcm[i] = Math.max(-1, Math.min(1, pcm[i] * norm));
  return { url: encodeWavBlobUrl(pcm, sampleRate), pcm, sampleRate };
}

function buildHoshoWavUrl(accent: boolean): string {
  const sampleRate = 22050;
  const duration = accent ? 0.11 : 0.065;
  const pcm = new Float32Array(Math.floor(sampleRate * duration));
  let prev = 0;
  for (let i = 0; i < pcm.length; i++) {
    const t = i / sampleRate;
    const attack = t < 0.006 ? t / 0.006 : 1;
    const env = Math.exp(-t * (accent ? 26 : 42));
    const n = Math.random() * 2 - 1;
    const hp = n - 0.72 * prev;
    prev = n;
    pcm[i] = Math.max(-1, Math.min(1, hp * attack * env * (accent ? 0.65 : 0.34)));
  }
  return encodeWavBlobUrl(pcm, sampleRate);
}

function SlideSwitch(props: {
  checked: boolean;
  onChange: (next: boolean) => void;
  accentColor: string;
  label: string;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={props.checked}
      aria-label={props.label}
      onClick={() => props.onChange(!props.checked)}
      style={{
        position: "relative",
        width: 46,
        height: 26,
        borderRadius: 999,
        border: "none",
        background: props.checked ? props.accentColor : "rgba(128,128,128,0.38)",
        cursor: "pointer",
        padding: 0,
        flexShrink: 0,
      }}
    >
      <span
        style={{
          position: "absolute",
          top: 3,
          left: props.checked ? 23 : 3,
          width: 20,
          height: 20,
          borderRadius: "50%",
          background: "#FFFFFF",
          boxShadow: "0 1px 3px rgba(0,0,0,0.35)",
        }}
      />
    </button>
  );
}

interface MatepePersisted {
  appMode: "player" | "teacher";
  masterVol: number;
  voice1: VoiceId;
  buzzOn: boolean;
  showNoteNames: boolean;
  bpm: number;
  hoshoOn: boolean;
  hoshoVol: number;
}

const MATEPE_FACTORY: MatepePersisted = {
  appMode: "player",
  masterVol: 300,
  voice1: "synth_matepe",
  buzzOn: true,
  showNoteNames: true,
  bpm: 108,
  hoshoOn: false,
  hoshoVol: 70,
};

const MATEPE_VOICES: VoiceId[] = ["synth_matepe", "warm_synth"];

function sanitizeMatepeState(raw: unknown): MatepePersisted {
  const rec = asRecord(raw);
  if (!rec) return { ...MATEPE_FACTORY };
  const voiceRaw = rec.voice1 === "analog_synth" ? "warm_synth" : rec.voice1;
  return {
    appMode: asEnum(rec.appMode, ["player", "teacher"] as const, MATEPE_FACTORY.appMode),
    masterVol: asNumber(rec.masterVol, MATEPE_FACTORY.masterVol, 0, 400),
    voice1: asEnum(voiceRaw, MATEPE_VOICES, MATEPE_FACTORY.voice1),
    buzzOn: asBoolean(rec.buzzOn, MATEPE_FACTORY.buzzOn),
    showNoteNames: asBoolean(rec.showNoteNames, MATEPE_FACTORY.showNoteNames),
    bpm: asNumber(rec.bpm, MATEPE_FACTORY.bpm, 40, 200),
    hoshoOn: asBoolean(rec.hoshoOn, MATEPE_FACTORY.hoshoOn),
    hoshoVol: asNumber(rec.hoshoVol, MATEPE_FACTORY.hoshoVol, 0, 400),
  };
}

export default function PlayableMatepeMbira() {
  const theme = useGrokTheme();
  const referenceHz = useReferenceHz();
  const [boot] = useState<MatepePersisted>(() =>
    loadInstrumentState("matepe", { ...MATEPE_FACTORY }, sanitizeMatepeState)
  );

  const [appMode, setAppMode] = useState<"player" | "teacher">(boot.appMode);
  const [sidewaysMode, setSidewaysMode] = useState(false);
  const [masterVol, setMasterVol] = useState(boot.masterVol);
  const [voice1, setVoice1] = useState<VoiceId>(boot.voice1);
  const [buzzOn, setBuzzOn] = useState(boot.buzzOn);
  const [showNoteNames, setShowNoteNames] = useState(boot.showNoteNames);
  const [bpm, setBpm] = useState(boot.bpm);
  const [hoshoOn, setHoshoOn] = useState(boot.hoshoOn);
  const [hoshoVol, setHoshoVol] = useState(boot.hoshoVol);
  const [hoshoSoloOn, setHoshoSoloOn] = useState(false);
  const [lastPlayed, setLastPlayed] = useState("Tap a reed to play");
  const [pressedKeys, setPressedKeys] = useState<Record<string, number>>({});

  const audioCtxRef = useRef<AudioContext | null>(null);
  const keyCacheRef = useRef<Map<string, { url: string; pcm: Float32Array; sampleRate: number }>>(new Map());
  const hoshoTimerRef = useRef<number | null>(null);
  const hoshoUrlsRef = useRef<{ accent?: string; soft?: string }>({});
  const lastTouchTimeRef = useRef(0);

  const keyPitchMap = useMemo(() => {
    const map: Record<string, { freq: number; noteName: string }> = {};
    for (const key of ALL_KEYS) {
      map[key.id] = { freq: scaleConcertHz(key.writtenHz), noteName: key.noteName };
    }
    return map;
  }, [referenceHz]);

  const ensureAudioCtx = useCallback((): AudioContext | null => {
    if (typeof window === "undefined") return null;
    if (!audioCtxRef.current) {
      const Ctx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Ctx) return null;
      audioCtxRef.current = new Ctx();
    }
    if (audioCtxRef.current.state === "suspended" || (audioCtxRef.current.state as string) === "interrupted") {
      void resumeAudioContext(audioCtxRef.current);
    }
    return audioCtxRef.current;
  }, []);

  const playKey = useCallback(
    (keySpec: KeySpec) => {
      if (masterVol <= 0) return;
      const pitch = keyPitchMap[keySpec.id];
      if (!pitch) return;
      const volBucket = Math.round(masterVol / 10) * 10;
      const cacheKey =
        "r" +
        getReferenceHz().toFixed(1) +
        "-" +
        voice1 +
        "-" +
        pitch.freq.toFixed(2) +
        "-" +
        (buzzOn ? "1" : "0") +
        "-" +
        String(volBucket);
      let cached = keyCacheRef.current.get(cacheKey);
      if (!cached) {
        if (keyCacheRef.current.size > 160) {
          for (const entry of keyCacheRef.current.values()) URL.revokeObjectURL(entry.url);
          keyCacheRef.current.clear();
        }
        cached = buildKeyWav(voice1, pitch.freq, buzzOn, masterVol);
        keyCacheRef.current.set(cacheKey, cached);
      }

      let playedViaWebAudio = false;
      const ctx = ensureAudioCtx();
      if (ctx && ctx.state === "running") {
        try {
          const buf = ctx.createBuffer(1, cached.pcm.length, cached.sampleRate);
          buf.getChannelData(0).set(cached.pcm);
          const src = ctx.createBufferSource();
          src.buffer = buf;
          const gain = ctx.createGain();
          gain.gain.value = Math.min(1.8, (masterVol / 100) * 0.55);
          src.connect(gain);
          gain.connect(ctx.destination);
          src.start();
          playedViaWebAudio = true;
        } catch {
          playedViaWebAudio = false;
        }
      }
      if (!playedViaWebAudio) {
        try {
          const audio = new Audio(cached.url);
          audio.volume = Math.min(1, masterVol / 100);
          audio.play().catch(() => {});
        } catch {
          // ignore
        }
      }

      const now = Date.now();
      setPressedKeys((prev) => ({ ...prev, [keySpec.id]: now }));
      const bass =
        keySpec.bassHz != null
          ? " · bass fundamental about " + String(Math.round(scaleConcertHz(keySpec.bassHz))) + " Hz, often flat"
          : "";
      setLastPlayed(
        "Reed " +
          String(keySpec.reed) +
          " · " +
          FINGER_LABEL[keySpec.finger] +
          " · Madera 1969 " +
          pitch.noteName +
          " (" +
          String(Math.round(pitch.freq)) +
          " Hz)" +
          bass
      );
      window.setTimeout(() => {
        setPressedKeys((prev) => {
          if (prev[keySpec.id] !== now) return prev;
          const next = { ...prev };
          delete next[keySpec.id];
          return next;
        });
      }, 240);
    },
    [masterVol, keyPitchMap, voice1, buzzOn, ensureAudioCtx, referenceHz]
  );

  useEffect(() => {
    for (const entry of keyCacheRef.current.values()) URL.revokeObjectURL(entry.url);
    keyCacheRef.current.clear();
  }, [referenceHz]);

  useEffect(() => {
    if (!hoshoSoloOn) {
      if (hoshoTimerRef.current !== null) {
        window.clearInterval(hoshoTimerRef.current);
        hoshoTimerRef.current = null;
      }
      return;
    }
    if (!hoshoUrlsRef.current.accent) {
      hoshoUrlsRef.current = { accent: buildHoshoWavUrl(true), soft: buildHoshoWavUrl(false) };
    }
    let step = 0;
    const intervalMs = Math.max(85, Math.round((60 / (bpm * 3)) * 1000));
    const fire = () => {
      const url = step % 3 === 0 ? hoshoUrlsRef.current.accent : hoshoUrlsRef.current.soft;
      if (url && masterVol > 0 && hoshoOn) {
        try {
          const audio = new Audio(url);
          audio.volume = Math.min(1, (masterVol / 100) * (hoshoVol / 100) * 0.5);
          audio.play().catch(() => {});
        } catch {
          // ignore
        }
      }
      step = (step + 1) % 6;
    };
    fire();
    hoshoTimerRef.current = window.setInterval(fire, intervalMs);
    return () => {
      if (hoshoTimerRef.current !== null) {
        window.clearInterval(hoshoTimerRef.current);
        hoshoTimerRef.current = null;
      }
    };
  }, [hoshoSoloOn, bpm, masterVol, hoshoOn, hoshoVol]);

  useEffect(() => {
    const onKeyDown = (e: globalThis.KeyboardEvent) => {
      if (e.repeat || e.metaKey || e.ctrlKey || e.altKey) return;
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === "INPUT" || tag === "SELECT" || tag === "TEXTAREA") return;
      const match = ALL_KEYS.find((k) => k.hotkey === e.key.toLowerCase());
      if (match) {
        e.preventDefault();
        playKey(match);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [playKey]);

  useEffect(() => {
    return () => {
      for (const entry of keyCacheRef.current.values()) URL.revokeObjectURL(entry.url);
      if (hoshoUrlsRef.current.accent) URL.revokeObjectURL(hoshoUrlsRef.current.accent);
      if (hoshoUrlsRef.current.soft) URL.revokeObjectURL(hoshoUrlsRef.current.soft);
    };
  }, []);

  useDebouncedInstrumentPersist("matepe", {
    appMode,
    masterVol,
    voice1,
    buzzOn,
    showNoteNames,
    bpm,
    hoshoOn,
    hoshoVol,
  } satisfies MatepePersisted);

  const handleFactoryReset = useCallback(() => {
    clearInstrumentState("matepe");
    setHoshoSoloOn(false);
    setAppMode("player");
    setSidewaysMode(false);
    setMasterVol(300);
    setVoice1("synth_matepe");
    setBuzzOn(true);
    setShowNoteNames(true);
    setBpm(108);
    setHoshoOn(false);
    setHoshoVol(70);
    setLastPlayed("Factory Reset complete · Tap a reed to play");
  }, []);

  const handleKeyTouchStart = useCallback(
    (e: SyntheticEvent<SVGGElement>, keySpec: KeySpec) => {
      e.preventDefault();
      e.stopPropagation();
      lastTouchTimeRef.current = Date.now();
      playKey(keySpec);
    },
    [playKey]
  );

  const handleKeyPointerDown = useCallback(
    (e: PointerEvent<SVGGElement>, keySpec: KeySpec) => {
      if (Date.now() - lastTouchTimeRef.current < 350) return;
      e.preventDefault();
      e.stopPropagation();
      playKey(keySpec);
    },
    [playKey]
  );

  const renderBoardSvg = (compact: boolean) => (
    <div style={{ width: "100%", userSelect: "none", WebkitUserSelect: "none", touchAction: "pan-y" }}>
      <svg
        viewBox="0 0 900 620"
        style={{
          width: "100%",
          height: "auto",
          maxHeight: compact ? "86vh" : "640px",
          display: "block",
          touchAction: "pan-y",
          userSelect: "none",
        }}
        role="img"
        aria-label="Kadori madebe, 26 reeds, after Andrew Tracey 1970"
      >
        <defs>
          <linearGradient id="matepeWood" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#C4A06A" />
            <stop offset="45%" stopColor="#A67C4A" />
            <stop offset="100%" stopColor="#7A542C" />
          </linearGradient>
          <linearGradient id="matepeSteel" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#6B7280" />
            <stop offset="40%" stopColor="#E5E7EB" />
            <stop offset="100%" stopColor="#4B5563" />
          </linearGradient>
          <linearGradient id="matepePressed" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#B45309" />
            <stop offset="50%" stopColor="#FDE68A" />
            <stop offset="100%" stopColor="#92400E" />
          </linearGradient>
        </defs>

        <path
          d="M 70 36 L 830 36 Q 848 36 850 54 L 868 560 Q 870 586 844 588 L 56 588 Q 30 586 32 560 L 50 54 Q 52 36 70 36 Z"
          fill="url(#matepeWood)"
          stroke="#5C3A1A"
          strokeWidth="4"
        />
        <path d="M 58 48 L 78 560" stroke="rgba(70,40,12,0.35)" strokeWidth="8" />
        <path d="M 842 48 L 822 560" stroke="rgba(70,40,12,0.35)" strokeWidth="8" />
        {[120, 210, 300, 400, 500, 600, 700, 780].map((gx) => (
          <line key={gx} x1={gx} y1={44} x2={gx + 8} y2={576} stroke="rgba(80,42,12,0.12)" strokeWidth="2" />
        ))}

        <rect x="64" y="52" width="772" height="16" rx="3" fill="#8A6232" stroke="#5C3A1A" strokeWidth="1" />
        <text x="450" y="64" textAnchor="middle" fontSize="10" fill="#3F2A14">
          backrest
        </text>

        <rect x="62" y="168" width="776" height="8" rx="2" fill="#3F3A36" />
        <rect x="54" y="214" width="792" height="16" rx="4" fill="#4B5563" stroke="#1F2937" strokeWidth="1.2" />
        <circle cx="58" cy="222" r="9" fill="none" stroke="#D1D5DB" strokeWidth="3" />
        <circle cx="842" cy="222" r="9" fill="none" stroke="#D1D5DB" strokeWidth="3" />
        {[150, 280, 450, 620, 750].map((rx) => (
          <ellipse key={rx} cx={rx} cy="222" rx="5" ry="12" fill="none" stroke="#E5E7EB" strokeWidth="2.4" />
        ))}

        <path
          d="M 78 548 Q 450 572 822 548 L 822 572 Q 450 596 78 572 Z"
          fill="#2A1A0C"
          stroke="#5C3A1A"
          strokeWidth="2"
        />
        <line x1="120" y1="560" x2="780" y2="560" stroke="#9CA3AF" strokeWidth="3" />
        {buzzOn &&
          [180, 280, 380, 480, 580, 680].map((cx) => (
            <circle key={cx} cx={cx} cy="560" r="8" fill="none" stroke="#D6D3D1" strokeWidth="2.2" />
          ))}
        <text x="450" y="608" textAnchor="middle" fontSize="12" fill={compact ? "#F5E6C8" : "#3F2A14"}>
          hollow mouth · masarima rings on a rattle bar
        </text>

        {ALL_KEYS.map((key) => {
          const pressed = Boolean(pressedKeys[key.id]);
          const topY = 78;
          const tipY = key.tipY + (pressed ? 3 : 0);
          const w = key.width;
          const d = [
            `M ${key.x - w * 0.38} ${topY}`,
            `L ${key.x + w * 0.38} ${topY}`,
            `L ${key.x + w / 2} ${tipY - 8}`,
            `Q ${key.x + w / 2} ${tipY} ${key.x} ${tipY}`,
            `Q ${key.x - w / 2} ${tipY} ${key.x - w / 2} ${tipY - 8}`,
            "Z",
          ].join(" ");
          return (
            <g
              key={key.id}
              role="button"
              tabIndex={0}
              aria-label={"Reed " + String(key.reed) + " " + key.noteName}
              onTouchStart={(e: SyntheticEvent<SVGGElement>) => handleKeyTouchStart(e, key)}
              onPointerDown={(e: PointerEvent<SVGGElement>) => handleKeyPointerDown(e, key)}
              style={{ cursor: "pointer", touchAction: "manipulation", userSelect: "none" }}
            >
              <path d={d} transform="translate(2,3)" fill="rgba(20,10,4,0.35)" />
              <path d={d} fill="transparent" stroke="transparent" strokeWidth="12" />
              <path
                d={d}
                fill={pressed ? "url(#matepePressed)" : "url(#matepeSteel)"}
                stroke={pressed ? "#FEF08A" : "#374151"}
                strokeWidth={pressed ? 2 : 1}
              />
              <text
                x={key.x}
                y={tipY - (showNoteNames ? 16 : 8)}
                textAnchor="middle"
                fontSize="10"
                fontWeight="700"
                fill="#1C1917"
                style={{ pointerEvents: "none" }}
              >
                {key.reed}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );

  const credits = (
    <Section heading="Instrument, sources, and sound">
      <Text>
        This page models Kadori’s madebe, the instrument Andrew Tracey photographed and numbered in “The Matepe mbira
        music of Rhodesia,” African Music 4, no. 4 (1970). Tracey bought it from Kadori in 1932. He called it
        representative of a basic matepe, and he also wrote that there is no standard matepe: makers and players add,
        remove, and reorder reeds.
      </Text>
      <Text>
        Reed numbers and positions follow that photograph. Left index: 1, 2, 3, plucked upward. Left thumb: 4–12,
        plucked downward. Right thumb: 13–19. Right index: 20–26, the extreme right, plucked upward. The right-hand
        thumb and index split follows Tracey’s statement that the extreme right has seven index reeds. The staff brackets
        in the scan are partly hard to read.
      </Text>
      <Text>
        Kadori’s own reed-by-reed pitches were not published in that article. The note names and frequencies on the keys
        are Saini Madera’s tuning, measured in June 1969 at Chief Mkota, Mtoko, and printed by Tracey on p. 47. That is a
        different instrument. Madera’s bass reeds are shown at the written overtone pitch Tracey lists; the deep
        fundamentals are often flat and are named in the play readout.
      </Text>
      <Text>
        No song is included. The earlier built-in pieces, including Siti, could not be traced to a transcription this app
        may use. Free play is the practice mode.
      </Text>
      <Text>
        Sound is synthesized in the browser. It is not a recording of a matepe. Buzz, when switched on, is a short
        synthesized rattle standing in for masarima rings.
      </Text>
      <Text>
        Sources: Andrew Tracey, African Music 4/4 (1970), doi 10.21504/amj.v4i4.1681. Visual comparison, not copied into
        the app: Grinnell College matepe by Boyi Nyamande, 2020; University of Washington matepe instruments made by
        Chaka Chawasarira. Photo details are in docs/research/instrument-photo-sources.md.
      </Text>
    </Section>
  );

  if (sidewaysMode) {
    return (
      <div
        style={{
          position: "fixed",
          inset: 0,
          zIndex: 9999,
          background: "#1A0F08",
          color: "#F8FAFC",
          display: "flex",
          flexDirection: "column",
          padding: "10px 14px",
          touchAction: "none",
          userSelect: "none",
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", gap: 10, flexWrap: "wrap" }}>
          <strong>Kadori’s madebe · 26 reeds · {lastPlayed}</strong>
          <button
            type="button"
            onClick={() => setSidewaysMode(false)}
            style={{
              padding: "6px 14px",
              borderRadius: 8,
              border: "1px solid #94A3B8",
              background: "#334155",
              color: "#FFFFFF",
              fontWeight: 800,
              cursor: "pointer",
            }}
          >
            Exit Full Screen
          </button>
        </div>
        <div style={{ flex: 1, minHeight: 0, display: "flex", alignItems: "center", justifyContent: "center", overflow: "hidden" }}>{renderBoardSvg(true)}</div>
      </div>
    );
  }

  return (
    <Page
      title="Playable Matepe"
      summary="Kadori’s madebe, numbered by Andrew Tracey in 1970. Matepe, madhebhe, and hera vary from maker to maker. This is one documented instrument."
      width="wide"
    >
      <div style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: 10, marginBottom: 12 }}>
        <div style={{ display: "inline-flex", gap: 6, flexWrap: "wrap" }}>
          <button
            type="button"
            onClick={() => setAppMode("player")}
            style={{
              padding: "8px 16px",
              borderRadius: 9,
              border: appMode === "player" ? "2px solid #D97706" : "1px solid " + theme.border.strong,
              background: appMode === "player" ? "#B45309" : theme.bg.subtle,
              color: appMode === "player" ? "#FFFFFF" : theme.text.primary,
              fontWeight: 800,
              cursor: "pointer",
            }}
          >
            Solo Player Mode
          </button>
          <button
            type="button"
            onClick={() => setAppMode("teacher")}
            style={{
              padding: "8px 16px",
              borderRadius: 9,
              border: appMode === "teacher" ? "2px solid #06B6D4" : "1px solid " + theme.border.strong,
              background: appMode === "teacher" ? "#0891B2" : theme.bg.subtle,
              color: appMode === "teacher" ? "#FFFFFF" : theme.text.primary,
              fontWeight: 800,
              cursor: "pointer",
            }}
          >
            Teacher &amp; Mixing Station
          </button>
        </div>
        <div style={{ display: "inline-flex", gap: 6, flexWrap: "wrap" }}>
          <button
            type="button"
            onClick={handleFactoryReset}
            style={{
              padding: "8px 14px",
              borderRadius: 9,
              border: "1px solid #EF4444",
              background: "rgba(239, 68, 68, 0.14)",
              color: "#EF4444",
              fontWeight: 800,
              cursor: "pointer",
            }}
          >
            Factory Reset
          </button>
          <button
            type="button"
            onClick={() => setSidewaysMode(true)}
            style={{
              padding: "8px 14px",
              borderRadius: 9,
              border: "1px solid " + theme.border.strong,
              background: theme.bg.subtle,
              color: theme.text.primary,
              fontWeight: 700,
              cursor: "pointer",
            }}
          >
            Play Sideways (Full Screen)
          </button>
        </div>
      </div>

      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 10,
          padding: "10px 14px",
          borderRadius: 10,
          background: theme.bg.elevated,
          border: "1px solid " + theme.border.subtle,
          marginBottom: 14,
        }}
      >
        <span style={{ fontSize: 13, fontWeight: 700, minWidth: 60 }}>Volume</span>
        <button type="button" onClick={() => setMasterVol((v) => Math.max(0, v - 25))} style={{ width: 34, height: 32 }}>
          −
        </button>
        <PercentSlider aria-label="Volume" min={0} max={400} step={5} value={masterVol} onChange={setMasterVol} accentColor="#D97706" height={88} />
        <button type="button" onClick={() => setMasterVol((v) => Math.min(400, v + 25))} style={{ width: 34, height: 32 }}>
          +
        </button>
        <span style={{ fontWeight: 800, minWidth: 48, textAlign: "right" }}>{masterVol}%</span>
      </div>

      <Section heading={appMode === "player" ? "Kadori’s madebe · 26 reeds" : "Matepe practice station"} caption={lastPlayed}>
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(175px, 1fr))",
            gap: 10,
            alignItems: "end",
            marginBottom: 14,
            padding: 12,
            borderRadius: 10,
            background: theme.bg.elevated,
            border: "1px solid " + theme.border.subtle,
          }}
        >
          <Select
            label="Sound"
            value={voice1}
            options={VOICE_OPTIONS}
            onChange={(val: string) => setVoice1(val as VoiceId)}
          />
          <div style={{ display: "flex", gap: 14, flexWrap: "wrap", alignItems: "center", paddingBottom: 4 }}>
            <SlideSwitch checked={buzzOn} onChange={setBuzzOn} accentColor="#D97706" label="Masarima buzz" />
            <span>Masarima buzz</span>
            <SlideSwitch checked={showNoteNames} onChange={setShowNoteNames} accentColor="#0891B2" label="Note names" />
            <span>Madera note names in the readout</span>
          </div>
        </div>

        {appMode === "teacher" && (
          <div
            style={{
              marginBottom: 14,
              padding: 12,
              borderRadius: 10,
              background: theme.bg.elevated,
              border: "1px solid " + theme.border.subtle,
            }}
          >
            <Text>
              No verified song transcription is included, so this station does not play a lead and response. Use the
              board for free practice. Hosho can mark a pulse while you play.
            </Text>
            <div style={{ display: "flex", gap: 12, flexWrap: "wrap", alignItems: "center", marginTop: 8 }}>
              <SlideSwitch checked={hoshoOn} onChange={setHoshoOn} accentColor="#10B981" label="Hosho" />
              <span>Hosho</span>
              <SlideSwitch checked={hoshoSoloOn} onChange={setHoshoSoloOn} accentColor="#10B981" label="Hosho pulse" />
              <span>Play hosho pulse</span>
              <label>
                Pulse {bpm}
                <input
                  type="range"
                  min={60}
                  max={160}
                  value={bpm}
                  onChange={(e) => setBpm(Number(e.target.value))}
                  style={{ marginLeft: 8 }}
                />
              </label>
              <PercentSlider aria-label="Hosho volume" min={0} max={100} value={hoshoVol} onChange={setHoshoVol} accentColor="#10B981" />
            </div>
          </div>
        )}

        {renderBoardSvg(false)}

        <div style={{ display: "flex", flexWrap: "wrap", gap: 12, marginTop: 10, fontSize: 12, color: theme.text.secondary }}>
          {(Object.keys(FINGER_LABEL) as FingerId[]).map((finger) => (
            <span key={finger}>{FINGER_LABEL[finger]}</span>
          ))}
        </div>
      </Section>

      {credits}
    </Page>
  );
}
