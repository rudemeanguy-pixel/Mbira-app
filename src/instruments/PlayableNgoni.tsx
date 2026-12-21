import {
  Page,
  Section,
  Select,
  useGrokTheme,
  useState,
  useRef,
  useEffect,
  useCallback,
  useMemo,
  type CSSProperties,
  type SyntheticEvent,
} from "grok/canvas";
import { resumeAudioContext, unlockAudioContext, unlockAudioFromGesture } from "../lib/audioGate";
import { midiToHz, useReferenceHz } from "../lib/referencePitch";
import { PercentSlider } from "../components/PercentSlider";
import {
  asBoolean,
  asEnum,
  asId,
  asNumber,
  asRecord,
  clearInstrumentState,
  loadInstrumentState,
  useDebouncedInstrumentPersist,
} from "../lib/instrumentStorage";
import { ngoniEngine, type LoudnessMode } from "../audio/ngoniEngine";
import {
  LAYOUTS,
  ROOT_OPTIONS,
  SONGS,
  STAGE_OPTIONS,
  STUDY_PIECES,
  TUNINGS,
  VARIATION_DEFAULT,
  VARIATION_STYLE_OPTIONS,
  buildStrings,
  layoutById,
  midiForString,
  noteNameForMidi,
  songById,
  tuningById,
  variationIsNeutral,
  visualOrder,
  type LayoutId,
  type LessonStage,
  type StringSpec,
  type VariationConfig,
  type VariationStyle,
} from "../data/ngoniSongs";

type AppMode = "player" | "teacher";

interface MixSongSnapshot {
  appMode: AppMode;
  layout: LayoutId;
  tuningId: string;
  rootPitch: string;
  songId: string;
  song2Id: string;
  linkSong2: boolean;
  stage: LessonStage;
  bpm: number;
  bassVol: number;
  leadVol: number;
  percVol: number;
  percOn: boolean;
  seseOn: boolean;
  loudness: LoudnessMode;
  variation: VariationConfig;
  dualBoards: boolean;
}

const MIX_HISTORY_LIMIT = 30;
const MIX_HISTORY_DEBOUNCE_MS = 400;

const FACTORY: MixSongSnapshot = {
  appMode: "teacher",
  layout: "12",
  tuningId: "wassoulou",
  rootPitch: "E",
  songId: "yiriba",
  song2Id: "yiriba",
  linkSong2: true,
  stage: "full",
  bpm: 108,
  bassVol: 100,
  leadVol: 100,
  percVol: 70,
  percOn: true,
  seseOn: true,
  loudness: "loud",
  variation: { ...VARIATION_DEFAULT },
  dualBoards: true,
};

function cloneSnap(s: MixSongSnapshot): MixSongSnapshot {
  return { ...s, variation: { ...s.variation } };
}

const NGONI_SONG_IDS = SONGS.map((s) => s.id);
const NGONI_TUNING_IDS = TUNINGS.map((t) => t.id);
const NGONI_ROOTS = ROOT_OPTIONS.map((r) => r.value);
const NGONI_LAYOUTS: LayoutId[] = ["6", "10", "12"];
const NGONI_STAGES: LessonStage[] = ["bass", "lead", "full"];
const NGONI_VARIATION_STYLES: VariationStyle[] = ["core", "bass", "high", "sync", "dense", "sparse"];

function sanitizeNgoniState(raw: unknown): MixSongSnapshot {
  const rec = asRecord(raw);
  if (!rec) return cloneSnap(FACTORY);
  const variationRaw = asRecord(rec.variation);
  return {
    appMode: asEnum(rec.appMode, ["player", "teacher"] as const, FACTORY.appMode),
    layout: asEnum(rec.layout, NGONI_LAYOUTS, FACTORY.layout),
    tuningId: asId(rec.tuningId, NGONI_TUNING_IDS, FACTORY.tuningId),
    rootPitch: asId(rec.rootPitch, NGONI_ROOTS, FACTORY.rootPitch),
    songId: asId(rec.songId, NGONI_SONG_IDS, FACTORY.songId),
    song2Id: asId(rec.song2Id, NGONI_SONG_IDS, FACTORY.song2Id),
    linkSong2: asBoolean(rec.linkSong2, FACTORY.linkSong2),
    stage: asEnum(rec.stage, NGONI_STAGES, FACTORY.stage),
    bpm: asNumber(rec.bpm, FACTORY.bpm, 50, 180),
    bassVol: asNumber(rec.bassVol, FACTORY.bassVol, 0, 400),
    leadVol: asNumber(rec.leadVol, FACTORY.leadVol, 0, 400),
    percVol: asNumber(rec.percVol, FACTORY.percVol, 0, 400),
    percOn: asBoolean(rec.percOn, FACTORY.percOn),
    seseOn: asBoolean(rec.seseOn, FACTORY.seseOn),
    loudness: asEnum(rec.loudness, ["normal", "loud", "max"] as const, FACTORY.loudness),
    variation: {
      style: asEnum(variationRaw?.style, NGONI_VARIATION_STYLES, FACTORY.variation.style),
      highLines: asBoolean(variationRaw?.highLines, FACTORY.variation.highLines),
    },
    dualBoards: asBoolean(rec.dualBoards, FACTORY.dualBoards),
  };
}

function loadNgoniState(): MixSongSnapshot {
  return loadInstrumentState("ngoni", cloneSnap(FACTORY), sanitizeNgoniState);
}

function snapsEqual(a: MixSongSnapshot, b: MixSongSnapshot): boolean {
  return (
    a.appMode === b.appMode &&
    a.layout === b.layout &&
    a.tuningId === b.tuningId &&
    a.rootPitch === b.rootPitch &&
    a.songId === b.songId &&
    a.song2Id === b.song2Id &&
    a.linkSong2 === b.linkSong2 &&
    a.stage === b.stage &&
    a.bpm === b.bpm &&
    a.bassVol === b.bassVol &&
    a.leadVol === b.leadVol &&
    a.percVol === b.percVol &&
    a.percOn === b.percOn &&
    a.seseOn === b.seseOn &&
    a.loudness === b.loudness &&
    a.variation.style === b.variation.style &&
    a.variation.highLines === b.variation.highLines &&
    a.dualBoards === b.dualBoards
  );
}

interface BoardProps {
  strings: StringSpec[];
  tuningId: string;
  root: string;
  active: Record<string, number>;
  leadActive?: Record<string, number>;
  title: string;
  onPluck: (spec: StringSpec) => void;
}

function NgoniBoard(p: BoardProps) {
  const tuning = tuningById(p.tuningId);
  const order = visualOrder(p.strings);
  const names: Record<string, string> = {};
  for (const s of p.strings) names[s.id] = noteNameForMidi(midiForString(tuning, p.root, s));

  const lit = (s: StringSpec) => p.active[s.id] !== undefined || (p.leadActive ? p.leadActive[s.id] !== undefined : false);
  const leadLit = (s: StringSpec) => (p.leadActive ? p.leadActive[s.id] !== undefined : false);

  const handlers = (s: StringSpec) => ({
    onPointerDown: (e: SyntheticEvent) => {
      e.preventDefault();
      p.onPluck(s);
    },
    style: { cursor: "pointer", touchAction: "manipulation" } as CSSProperties,
  });

  const W = 560;
  const H = 780;
  const gx = 280;
  const gy = 548;
  const gr = 198;
  const bridgeY = 528;
  const neckTop = 78;

  return (
    <svg
      viewBox={"0 0 " + W + " " + H}
      width="100%"
      role="img"
      aria-label={p.title}
      style={{ display: "block", maxHeight: "82dvh", userSelect: "none" }}
    >
      <defs>
        <radialGradient id="ngoniGourd" cx="42%" cy="36%" r="72%">
          <stop offset="0%" stopColor="#E0B06A" />
          <stop offset="38%" stopColor="#C4843E" />
          <stop offset="72%" stopColor="#8C5424" />
          <stop offset="100%" stopColor="#4A2A12" />
        </radialGradient>
        <radialGradient id="ngoniSkin" cx="50%" cy="46%" r="62%">
          <stop offset="0%" stopColor="#F3E4C4" />
          <stop offset="70%" stopColor="#D7BC8A" />
          <stop offset="100%" stopColor="#B8925C" />
        </radialGradient>
        <linearGradient id="ngoniNeck" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#3A220F" />
          <stop offset="45%" stopColor="#7A4E28" />
          <stop offset="100%" stopColor="#2C180A" />
        </linearGradient>
        <linearGradient id="ngoniWood" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#2A170C" />
          <stop offset="100%" stopColor="#160C06" />
        </linearGradient>
        <filter id="ngoniGlow" x="-40%" y="-40%" width="180%" height="180%">
          <feGaussianBlur stdDeviation="3.2" result="b" />
          <feMerge>
            <feMergeNode in="b" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
      </defs>
      <rect x="6" y="6" width={W - 12} height={H - 12} rx="22" fill="url(#ngoniWood)" stroke="#6A4324" strokeWidth="2.5" />
      <text x={W / 2} y="38" textAnchor="middle" fill="#F3E2C4" fontSize="20" fontWeight="700">
        {p.title}
      </text>
      <rect x={gx - 18} y={neckTop - 28} width="36" height={bridgeY - neckTop + 54} rx="12" fill="url(#ngoniNeck)" stroke="#241206" strokeWidth="1.6" />
      <ellipse cx={gx} cy={gy} rx={gr} ry={gr - 8} fill="url(#ngoniGourd)" stroke="#3A200E" strokeWidth="3.2" />
      <ellipse cx={gx} cy={gy + 4} rx={gr - 26} ry={gr - 34} fill="url(#ngoniSkin)" stroke="#A78452" strokeWidth="1.6" />
      <ellipse cx={gx} cy={gy + 4} rx={gr - 62} ry={gr - 70} fill="none" stroke="#C4A36A" strokeWidth="1.1" opacity="0.45" />
      <ellipse cx={gx - 48} cy={gy - 36} rx="34" ry="18" fill="#F6E7C4" opacity="0.16" />
      <rect x={gx - 22} y={gy + gr - 36} width="44" height="22" rx="5" fill="#2E1A0C" />
      <rect x={gx - 128} y={bridgeY - 11} width="256" height="24" rx="6" fill="#4A2C14" stroke="#241206" strokeWidth="1.6" />
      {order.map((s, i) => {
        const isLeft = s.side === "L";
        const idxOnSide = order.filter((o, j) => j < i && o.side === s.side).length;
        const sideCount = Math.max(1, order.filter((o) => o.side === s.side).length);
        const distFromCenter = isLeft ? sideCount - 1 - idxOnSide : idxOnSide;
        const off = 16 + ((distFromCenter + 0.5) / sideCount) * 108;
        const xTop = gx + (isLeft ? -off * 0.52 : off * 0.52);
        const xBot = gx + (isLeft ? -off : off);
        const pegY = neckTop + idxOnSide * ((bridgeY - neckTop - 52) / sideCount);
        const on = lit(s);
        const color = on ? (leadLit(s) && s.side === "R" ? "#F5C451" : "#7DD3FC") : "#F4E8D0";
        const labelX = isLeft ? 46 : W - 46;
        const labelY = 96 + idxOnSide * Math.min(58, 520 / sideCount);
        return (
          <g key={s.id} {...handlers(s)}>
            <rect
              x={isLeft ? gx - 18 - 42 : gx + 18}
              y={pegY - 5}
              width="42"
              height="10"
              rx="4"
              fill="#241206"
              stroke="#8A5A2B"
              strokeWidth="1.2"
            />
            <line
              x1={xTop}
              y1={pegY}
              x2={xBot}
              y2={bridgeY}
              stroke={color}
              strokeWidth={on ? 4.4 : 1.7 + (1 - s.rank / Math.max(1, p.strings.length)) * 1.8}
              strokeLinecap="round"
              filter={on ? "url(#ngoniGlow)" : undefined}
            />
            <line x1={xBot} y1={bridgeY} x2={gx + (isLeft ? -12 : 12)} y2={gy + gr - 22} stroke={on ? color : "#E8D7B4"} strokeWidth="1.6" opacity="0.85" />
            <line x1={xTop} y1={pegY} x2={xBot} y2={bridgeY + 36} stroke="transparent" strokeWidth={Math.max(22, 180 / sideCount)} strokeLinecap="round" />
            <rect x={labelX - 26} y={labelY - 16} width="52" height="32" rx="8" fill={on ? color : "#EFE0C4"} stroke={on ? "#FFF7E0" : "#8A6A3E"} strokeWidth={on ? 2 : 1.2} />
            <text x={labelX} y={labelY + 1} textAnchor="middle" dominantBaseline="middle" fill="#1C1208" fontSize="12" fontWeight="800">
              {names[s.id]}
            </text>
            <text x={labelX} y={labelY + 13} textAnchor="middle" fill="#1C1208" fontSize="8" fontWeight="700">
              {s.side === "L" ? "Bass" : "Lead"} {s.shortcut}
            </text>
          </g>
        );
      })}
      <text x={gx - 156} y={bridgeY + 42} textAnchor="middle" fill="#BAE6FD" fontSize="13" fontWeight="700">
        Left · Bass
      </text>
      <text x={gx + 156} y={bridgeY + 42} textAnchor="middle" fill="#FDE68A" fontSize="13" fontWeight="700">
        Right · Lead
      </text>
    </svg>
  );
}

export default function App() {
  const theme = useGrokTheme();
  const referenceHz = useReferenceHz();
  const [boot] = useState<MixSongSnapshot>(() => loadNgoniState());
  const [appMode, setAppMode] = useState<AppMode>(boot.appMode);
  const [layout, setLayout] = useState<LayoutId>(boot.layout);
  const [tuningId, setTuningId] = useState<string>(boot.tuningId);
  const [rootPitch, setRootPitch] = useState<string>(boot.rootPitch);
  const [songId, setSongId] = useState<string>(boot.songId);
  const [song2Id, setSong2Id] = useState<string>(boot.song2Id);
  const [linkSong2, setLinkSong2] = useState<boolean>(boot.linkSong2);
  const [stage, setStage] = useState<LessonStage>(boot.stage);
  const [playing, setPlaying] = useState<boolean>(false);
  const [bpm, setBpm] = useState<number>(boot.bpm);
  const [bassVol, setBassVol] = useState<number>(boot.bassVol);
  const [leadVol, setLeadVol] = useState<number>(boot.leadVol);
  const [percVol, setPercVol] = useState<number>(boot.percVol);
  const [percOn, setPercOn] = useState<boolean>(boot.percOn);
  const [seseOn, setSeseOn] = useState<boolean>(boot.seseOn);
  const [loudness, setLoudness] = useState<LoudnessMode>(boot.loudness);
  const [variation, setVariation] = useState<VariationConfig>({ ...boot.variation });
  const [variationOpen, setVariationOpen] = useState<boolean>(false);
  const [dualBoards, setDualBoards] = useState<boolean>(boot.dualBoards);
  const [sideways, setSideways] = useState<boolean>(false);
  const [activeBass, setActiveBass] = useState<Record<string, number>>({});
  const [activeLead, setActiveLead] = useState<Record<string, number>>({});
  const [lastPlayed, setLastPlayed] = useState<string>("Tap any string, or use keys 1-0 - =");
  const [audioStatus, setAudioStatus] = useState<string>("");
  const [studyOpen, setStudyOpen] = useState<boolean>(true);
  const [viewport, setViewport] = useState<{ w: number; h: number }>({ w: 800, h: 600 });
  const [undoCount, setUndoCount] = useState<number>(0);
  const [redoCount, setRedoCount] = useState<number>(0);
  const [historyPending, setHistoryPending] = useState<boolean>(false);

  const audioCtxRef = useRef<AudioContext | null>(null);
  const lastTapRef = useRef<Record<string, number>>({});
  const playingRef = useRef(false);
  playingRef.current = playing;
  const fullRef = useRef<HTMLDivElement | null>(null);
  const undoStackRef = useRef<MixSongSnapshot[]>([]);
  const redoStackRef = useRef<MixSongSnapshot[]>([]);
  const committedSnapshotRef = useRef<MixSongSnapshot | null>(null);
  const pendingHistoryPrevRef = useRef<MixSongSnapshot | null>(null);
  const historyTimerRef = useRef<number | null>(null);
  const applyingHistoryRef = useRef(false);
  const historyReadyRef = useRef(false);
  const liveSnapshotRef = useRef<MixSongSnapshot | null>(null);

  const layoutDef = layoutById(layout);
  const tuning = tuningById(tuningId);
  const song = songById(songId);
  const strings = useMemo(() => buildStrings(layoutDef.count, tuning), [layoutDef.count, tuning]);
  const teacher = appMode === "teacher";

  const liveSnapshot: MixSongSnapshot = {
    appMode,
    layout,
    tuningId,
    rootPitch,
    songId,
    song2Id,
    linkSong2,
    stage,
    bpm,
    bassVol,
    leadVol,
    percVol,
    percOn,
    seseOn,
    loudness,
    variation: { ...variation },
    dualBoards,
  };
  liveSnapshotRef.current = liveSnapshot;
  useDebouncedInstrumentPersist("ngoni", liveSnapshot);

  const ensureAudio = useCallback((): AudioContext | null => {
    if (typeof window === "undefined") return null;
    try {
      const nav = navigator as unknown as { audioSession?: { type: string } };
      if (nav.audioSession && nav.audioSession.type !== "playback") nav.audioSession.type = "playback";
    } catch {
      // ignore
    }
    if (!audioCtxRef.current) {
      const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Ctx) return null;
      audioCtxRef.current = new Ctx();
    }
    const ctx = audioCtxRef.current;
    if (ctx.state === "suspended" || (ctx.state as string) === "interrupted") void resumeAudioContext(ctx);
    ngoniEngine.attach(ctx);
    return ctx;
  }, []);

  const pushTransport = useCallback(() => {
    ngoniEngine.setTransport({
      songId,
      leadSongId: linkSong2 ? songId : song2Id,
      bpm,
      stage,
      variation,
      strings,
      tuning,
      root: rootPitch,
      voice: layoutDef.voice,
    });
    ngoniEngine.setMix({ bassVol, leadVol, percVol, percOn, seseOn, loudness });
  }, [songId, song2Id, linkSong2, bpm, stage, variation, strings, tuning, rootPitch, layoutDef.voice, bassVol, leadVol, percVol, percOn, seseOn, loudness]);

  useEffect(() => {
    pushTransport();
  }, [pushTransport]);

  useEffect(() => {
    ngoniEngine.setReferenceHz(referenceHz);
  }, [referenceHz]);

  const flashString = (rank: number, hand: "L" | "R") => {
    const sid = "s" + rank;
    const stamp = Date.now();
    const setter = hand === "L" ? setActiveBass : setActiveLead;
    setter((prev) => ({ ...prev, [sid]: stamp }));
    window.setTimeout(() => {
      setter((prev) => {
        if (prev[sid] !== stamp) return prev;
        const next = { ...prev };
        delete next[sid];
        return next;
      });
    }, 180);
  };

  const pluck = useCallback(
    (spec: StringSpec) => {
      const nowMs = Date.now();
      if (nowMs - (lastTapRef.current[spec.id] ?? 0) < 40) return;
      lastTapRef.current[spec.id] = nowMs;
      const ctx = ensureAudio();
      void unlockAudioFromGesture(ctx);
      ngoniEngine.setMix({ bassVol, leadVol, percVol, percOn, seseOn, loudness });
      ngoniEngine.pluckLive(spec, tuning, rootPitch, layoutDef.voice);
      const midi = midiForString(tuning, rootPitch, spec);
      const hz = midiToHz(midi, referenceHz);
      setLastPlayed(
        (spec.side === "L" ? "Bass" : "Lead") +
          " string " +
          (spec.rank + 1) +
          " · " +
          noteNameForMidi(midi) +
          " · " +
          hz.toFixed(1) +
          " Hz"
      );
      flashString(spec.rank, spec.side);
    },
    [ensureAudio, tuning, rootPitch, layoutDef.voice, bassVol, leadVol, percVol, percOn, seseOn, loudness, referenceHz]
  );

  const stopAudio = useCallback(() => {
    ngoniEngine.stop();
    setPlaying(false);
    setAudioStatus("");
  }, []);

  const startPlayback = useCallback(() => {
    const ctx = ensureAudio();
    void unlockAudioFromGesture(ctx);
    const run = () => {
      if (!ctx) return;
      ngoniEngine.start(
        ctx,
        {
          songId,
          leadSongId: linkSong2 ? songId : song2Id,
          bpm,
          stage,
          variation,
          strings,
          tuning,
          root: rootPitch,
          voice: layoutDef.voice,
        },
        { bassVol, leadVol, percVol, percOn, seseOn, loudness }
      );
      setPlaying(true);
      setAudioStatus("Live groove");
    };
    if (ctx && ctx.state === "running") run();
    else if (ctx) {
      void unlockAudioContext(ctx).then((ok) => {
        if (ok) run();
        else setAudioStatus("Tap Play again to enable audio");
      });
    }
  }, [ensureAudio, songId, song2Id, linkSong2, bpm, stage, variation, strings, tuning, rootPitch, layoutDef.voice, bassVol, leadVol, percVol, percOn, seseOn, loudness]);

  const togglePlay = useCallback(() => {
    if (playing) {
      stopAudio();
      return;
    }
    startPlayback();
  }, [playing, stopAudio, startPlayback]);

  useEffect(() => {
    if (!playing) return;
    let raf = 0;
    const tick = () => {
      const ctx = audioCtxRef.current;
      if (ctx) {
        const due = ngoniEngine.consumeFlashes(ctx.currentTime);
        for (const f of due) flashString(f.rank, f.hand);
      }
      raf = window.requestAnimationFrame(tick);
    };
    raf = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(raf);
  }, [playing]);

  useEffect(() => {
    const onKey = (e: globalThis.KeyboardEvent) => {
      if (e.repeat || e.metaKey || e.ctrlKey || e.altKey) return;
      const m = strings.find((s) => s.shortcut === e.key);
      if (m) pluck(m);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [strings, pluck]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const measure = () => {
      const vv = window.visualViewport;
      const el = fullRef.current;
      setViewport({
        w: Math.round(el?.clientWidth || vv?.width || window.innerWidth),
        h: Math.round(el?.clientHeight || vv?.height || window.innerHeight),
      });
    };
    measure();
    window.addEventListener("resize", measure);
    window.addEventListener("orientationchange", measure);
    window.visualViewport?.addEventListener("resize", measure);
    return () => {
      window.removeEventListener("resize", measure);
      window.removeEventListener("orientationchange", measure);
      window.visualViewport?.removeEventListener("resize", measure);
    };
  }, [sideways]);

  useEffect(() => {
    return () => {
      ngoniEngine.stop();
    };
  }, []);

  const syncHistoryCounts = () => {
    setUndoCount(undoStackRef.current.length);
    setRedoCount(redoStackRef.current.length);
  };

  const applySnapshot = (snap: MixSongSnapshot) => {
    applyingHistoryRef.current = true;
    if (historyTimerRef.current !== null) {
      window.clearTimeout(historyTimerRef.current);
      historyTimerRef.current = null;
    }
    pendingHistoryPrevRef.current = null;
    setHistoryPending(false);
    setAppMode(snap.appMode);
    setLayout(snap.layout);
    setTuningId(snap.tuningId);
    setRootPitch(snap.rootPitch);
    setSongId(snap.songId);
    setSong2Id(snap.song2Id);
    setLinkSong2(snap.linkSong2);
    setStage(snap.stage);
    setBpm(snap.bpm);
    setBassVol(snap.bassVol);
    setLeadVol(snap.leadVol);
    setPercVol(snap.percVol);
    setPercOn(snap.percOn);
    setSeseOn(snap.seseOn);
    setLoudness(snap.loudness);
    setVariation({ ...snap.variation });
    setDualBoards(snap.dualBoards);
    committedSnapshotRef.current = cloneSnap(snap);
    window.setTimeout(() => {
      if (liveSnapshotRef.current) committedSnapshotRef.current = cloneSnap(liveSnapshotRef.current);
      applyingHistoryRef.current = false;
    }, 140);
  };

  const undoMix = () => {
    if (historyTimerRef.current !== null) {
      window.clearTimeout(historyTimerRef.current);
      historyTimerRef.current = null;
    }
    const pending = pendingHistoryPrevRef.current;
    pendingHistoryPrevRef.current = null;
    setHistoryPending(false);
    const current = liveSnapshotRef.current;
    if (!current) return;
    if (pending && !snapsEqual(pending, current)) {
      redoStackRef.current = [...redoStackRef.current, cloneSnap(current)].slice(-MIX_HISTORY_LIMIT);
      applySnapshot(pending);
      syncHistoryCounts();
      return;
    }
    if (undoStackRef.current.length === 0) return;
    redoStackRef.current = [...redoStackRef.current, cloneSnap(current)].slice(-MIX_HISTORY_LIMIT);
    const prev = undoStackRef.current.pop();
    if (!prev) return;
    syncHistoryCounts();
    applySnapshot(prev);
  };

  const redoMix = () => {
    if (redoStackRef.current.length === 0) return;
    const current = liveSnapshotRef.current;
    if (!current) return;
    undoStackRef.current = [...undoStackRef.current, cloneSnap(current)].slice(-MIX_HISTORY_LIMIT);
    const next = redoStackRef.current.pop();
    if (!next) return;
    syncHistoryCounts();
    applySnapshot(next);
  };

  useEffect(() => {
    const current = liveSnapshotRef.current;
    if (!current) return;
    if (!historyReadyRef.current) {
      historyReadyRef.current = true;
      committedSnapshotRef.current = cloneSnap(current);
      return;
    }
    if (applyingHistoryRef.current) {
      committedSnapshotRef.current = cloneSnap(current);
      return;
    }
    const committed = committedSnapshotRef.current;
    if (committed && snapsEqual(current, committed) && !pendingHistoryPrevRef.current) return;
    if (!pendingHistoryPrevRef.current) {
      pendingHistoryPrevRef.current = cloneSnap(committed ?? current);
      setHistoryPending(true);
    }
    if (historyTimerRef.current !== null) window.clearTimeout(historyTimerRef.current);
    historyTimerRef.current = window.setTimeout(() => {
      historyTimerRef.current = null;
      if (applyingHistoryRef.current) {
        pendingHistoryPrevRef.current = null;
        setHistoryPending(false);
        return;
      }
      const settled = liveSnapshotRef.current;
      const prev = pendingHistoryPrevRef.current;
      pendingHistoryPrevRef.current = null;
      setHistoryPending(false);
      if (!settled || !prev || snapsEqual(prev, settled)) {
        if (settled) committedSnapshotRef.current = cloneSnap(settled);
        return;
      }
      undoStackRef.current = [...undoStackRef.current, cloneSnap(prev)].slice(-MIX_HISTORY_LIMIT);
      redoStackRef.current = [];
      committedSnapshotRef.current = cloneSnap(settled);
      setUndoCount(undoStackRef.current.length);
      setRedoCount(0);
    }, MIX_HISTORY_DEBOUNCE_MS);
  }, [
    appMode,
    layout,
    tuningId,
    rootPitch,
    songId,
    song2Id,
    linkSong2,
    stage,
    bpm,
    bassVol,
    leadVol,
    percVol,
    percOn,
    seseOn,
    loudness,
    variation,
    dualBoards,
  ]);

  const handleFactoryReset = () => {
    stopAudio();
    clearInstrumentState("ngoni");
    applySnapshot(FACTORY);
    undoStackRef.current = [];
    redoStackRef.current = [];
    setUndoCount(0);
    setRedoCount(0);
    setLastPlayed("Factory Reset complete · Tap any string to play");
  };

  const cycleLoudness = () => {
    setLoudness((m) => (m === "normal" ? "loud" : m === "loud" ? "max" : "normal"));
  };

  const btn = (active: boolean, color: string, border: string): CSSProperties => ({
    padding: "8px 14px",
    minHeight: 40,
    borderRadius: 9,
    border: active ? "2px solid " + border : "1px solid " + theme.border.strong,
    background: active ? color : theme.bg.subtle,
    color: active ? "#FFFFFF" : theme.text.primary,
    fontSize: 13,
    fontWeight: 800,
    cursor: "pointer",
  });

  const canUndoMix = undoCount > 0 || historyPending;
  const canRedoMix = redoCount > 0;
  const loudLabel = loudness === "max" ? "Vol: MAX" : loudness === "loud" ? "Vol: Loud" : "Vol: Normal";

  const historyButtons = (
    <div style={{ display: "inline-flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
      <button type="button" data-testid="ngoni-undo" onClick={undoMix} disabled={!canUndoMix} style={{ ...btn(false, "", ""), opacity: canUndoMix ? 1 : 0.5 }}>
        ← Undo
      </button>
      <button type="button" data-testid="ngoni-redo" onClick={redoMix} disabled={!canRedoMix} style={{ ...btn(false, "", ""), opacity: canRedoMix ? 1 : 0.5 }}>
        Redo →
      </button>
    </div>
  );

  const boards = (
    <div
      style={{
        display: "grid",
        gridTemplateColumns: teacher && dualBoards ? "repeat(auto-fit, minmax(280px, 1fr))" : "1fr",
        gap: 12,
        justifyItems: "center",
      }}
    >
      <div style={{ width: "100%", maxWidth: 560 }}>
        <NgoniBoard
          strings={strings}
          tuningId={tuningId}
          root={rootPitch}
          active={activeBass}
          leadActive={teacher && !dualBoards ? activeLead : teacher ? undefined : activeLead}
          title={teacher ? "Ngoni · Bass / Ostinato" : layoutDef.label}
          onPluck={pluck}
        />
      </div>
      {teacher && dualBoards && (
        <div style={{ width: "100%", maxWidth: 560 }}>
          <NgoniBoard
            strings={strings}
            tuningId={tuningId}
            root={rootPitch}
            active={activeLead}
            title="Ngoni · Lead / Melody"
            onPluck={pluck}
          />
        </div>
      )}
    </div>
  );

  if (sideways) {
    const portrait = viewport.h > viewport.w;
    const safeW = Math.max(1, viewport.w - 16);
    const safeH = Math.max(1, viewport.h - 16);
    return (
      <div
        ref={fullRef}
        style={{
          position: "fixed",
          inset: 0,
          width: "100%",
          height: "100dvh",
          background: "#1E0F06",
          overflow: "auto",
          touchAction: "pan-x pan-y",
          userSelect: "none",
          zIndex: 9999,
        }}
      >
        <div style={{ position: "absolute", top: 8, right: 8, zIndex: 20, display: "flex", gap: 6 }}>
          {teacher && (
            <button type="button" onClick={togglePlay} style={{ ...btn(true, playing ? "#DC2626" : "#16A34A", "#FFFFFF"), minHeight: 34 }}>
              {playing ? "■ Stop" : "▶ Play"}
            </button>
          )}
          <button type="button" onClick={() => setSideways(false)} style={{ ...btn(false, "", ""), minHeight: 34 }}>
            Exit
          </button>
        </div>
        <div
          style={
            portrait
              ? {
                  position: "absolute",
                  top: "50%",
                  left: "50%",
                  width: safeH,
                  height: safeW,
                  transform: "translate(-50%, -50%) rotate(90deg)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  overflow: "auto",
                }
              : { position: "absolute", inset: 6, display: "flex", alignItems: "center", justifyContent: "center", overflow: "auto" }
          }
        >
          <div style={{ width: "100%" }}>{boards}</div>
        </div>
      </div>
    );
  }

  return (
    <Page
      title="Playable Ngoni"
      summary="Kamale Ngoni and Donso Ngoni with a live calabash harp-lute engine, Teacher & Mixing Station, and interlocking West African grooves."
      width="wide"
    >
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 10,
          marginBottom: 12,
          padding: "8px 12px",
          borderRadius: 12,
          background: theme.bg.elevated,
          border: "1px solid " + theme.border.strong,
        }}
      >
        <div style={{ display: "inline-flex", gap: 6, flexWrap: "wrap" }}>
          <button
            type="button"
            data-testid="ngoni-solo-mode"
            onClick={() => {
              stopAudio();
              setAppMode("player");
            }}
            style={{ ...btn(appMode === "player", "#B45309", "#F59E0B"), fontSize: 14, padding: "8px 16px" }}
          >
            Solo Player Mode
          </button>
          <button
            type="button"
            data-testid="ngoni-teacher-mode"
            onClick={() => setAppMode("teacher")}
            style={{ ...btn(teacher, "#0891B2", "#06B6D4"), fontSize: 14, padding: "8px 16px" }}
          >
            Teacher &amp; Mixing Station
          </button>
        </div>
        {historyButtons}
        <div style={{ display: "inline-flex", gap: 6, flexWrap: "wrap" }}>
          <button
            type="button"
            data-testid="ngoni-factory-reset"
            onClick={handleFactoryReset}
            style={{
              padding: "8px 14px",
              borderRadius: 9,
              border: "1px solid #EF4444",
              background: "rgba(239, 68, 68, 0.14)",
              color: "#EF4444",
              fontSize: 13,
              fontWeight: 700,
              cursor: "pointer",
            }}
          >
            Factory Reset
          </button>
          <button type="button" onClick={() => setSideways(true)} style={btn(false, "", "")}>
            Play Sideways (Full Screen)
          </button>
        </div>
      </div>

      <Section
        heading={teacher ? "Ngoni Teacher & Mixing Station" : "Solo Ngoni Player"}
        caption={tuning.label + " · Root " + rootPitch + " · A = " + referenceHz.toFixed(1) + " Hz"}
      >
        <div
          style={{
            height: 18,
            lineHeight: "18px",
            marginBottom: 6,
            fontSize: 12,
            color: theme.text.secondary,
            whiteSpace: "nowrap",
            overflow: "hidden",
            textOverflow: "ellipsis",
            fontVariantNumeric: "tabular-nums",
          }}
        >
          {lastPlayed}
        </div>

        {!teacher && (
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(170px, 1fr))",
              gap: 10,
              alignItems: "end",
              marginBottom: 12,
              padding: "10px 12px",
              borderRadius: 10,
              background: theme.bg.elevated,
              border: "1px solid " + theme.border.subtle,
            }}
          >
            <Select
              label="String Layout"
              value={layout}
              onChange={(v: string) => {
                const next = v as LayoutId;
                setLayout(next);
                const def = layoutById(next);
                setTuningId(def.defaultTuning);
                setRootPitch(tuningById(def.defaultTuning).defaultRoot);
              }}
              options={LAYOUTS.map((l) => ({ value: l.id, label: l.label }))}
            />
            <Select
              label="Ngoni Tuning"
              value={tuningId}
              onChange={(v: string) => {
                setTuningId(v);
                const f = TUNINGS.find((t) => t.id === v);
                if (f) setRootPitch(f.defaultRoot);
              }}
              options={TUNINGS.map((t) => ({ value: t.id, label: t.label }))}
            />
            <Select label="Root Pitch" value={rootPitch} onChange={(v: string) => setRootPitch(v)} options={ROOT_OPTIONS} />
            <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
              <button type="button" onClick={cycleLoudness} style={{ ...btn(loudness !== "normal", loudness === "max" ? "#D97706" : "#B45309", "#F59E0B"), flex: 1 }}>
                {loudLabel}
              </button>
              <button type="button" onClick={() => setSeseOn((b) => !b)} style={btn(seseOn, "#059669", "#10B981")}>
                {seseOn ? "Sese Buzz: On" : "Sese Buzz: Off"}
              </button>
            </div>
          </div>
        )}

        {teacher && (
          <>
            <div
              style={{
                display: "flex",
                flexWrap: "wrap",
                alignItems: "center",
                gap: 8,
                marginBottom: 10,
                padding: "10px 12px",
                borderRadius: 12,
                background: playing ? "rgba(220, 38, 38, 0.14)" : "rgba(22, 163, 74, 0.14)",
                border: playing ? "2px solid #DC2626" : "2px solid #16A34A",
              }}
            >
              <button
                type="button"
                data-testid="ngoni-play"
                onClick={togglePlay}
                style={{
                  flex: "1 1 170px",
                  minHeight: 44,
                  padding: "10px 20px",
                  borderRadius: 10,
                  border: "none",
                  background: playing ? "#DC2626" : "#16A34A",
                  color: "#FFFFFF",
                  fontSize: 16,
                  fontWeight: 800,
                  cursor: "pointer",
                }}
              >
                {playing ? "■ STOP" + (audioStatus ? " (" + audioStatus + ")" : "") : "▶ PLAY " + song.label.toUpperCase()}
              </button>
              {historyButtons}
              <div
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 6,
                  padding: "5px 8px",
                  borderRadius: 10,
                  background: theme.bg.elevated,
                  border: "1px solid " + theme.border.strong,
                  color: theme.text.primary,
                  fontSize: 13,
                  fontWeight: 700,
                }}
              >
                <button type="button" onClick={() => setBpm((b) => Math.max(50, b - 5))} style={btn(false, "", "")}>
                  − Slower
                </button>
                <span data-testid="ngoni-bpm" style={{ minWidth: 64, textAlign: "center" }}>
                  {bpm} BPM
                </span>
                <button type="button" onClick={() => setBpm((b) => Math.min(180, b + 5))} style={btn(false, "", "")}>
                  + Faster
                </button>
              </div>
              <button type="button" onClick={cycleLoudness} style={btn(loudness !== "normal", loudness === "max" ? "#D97706" : "#B45309", "#F59E0B")}>
                {loudLabel}
              </button>
              <button type="button" onClick={() => setSeseOn((b) => !b)} style={btn(seseOn, "#059669", "#10B981")}>
                {seseOn ? "Sese Buzz: On" : "Sese Buzz: Off"}
              </button>
            </div>

            <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginBottom: 10 }}>
              {SONGS.map((g) => (
                <button
                  key={g.id}
                  type="button"
                  data-testid={"ngoni-song-" + g.id}
                  onClick={() => {
                    setSongId(g.id);
                    if (linkSong2) setSong2Id(g.id);
                    setBpm(g.defaultBpm);
                  }}
                  style={btn(songId === g.id, "#B45309", "#F59E0B")}
                >
                  {g.label} ({g.meter})
                </button>
              ))}
            </div>
            <div style={{ color: theme.text.secondary, fontSize: 13, marginBottom: 10 }}>{song.about}</div>

            <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginBottom: 12 }}>
              {STAGE_OPTIONS.map((s) => (
                <button key={s.value} type="button" data-testid={"ngoni-stage-" + s.value} onClick={() => setStage(s.value)} style={btn(stage === s.value, "#0E7490", "#06B6D4")}>
                  {s.label}
                </button>
              ))}
            </div>

            <div
              role="tabpanel"
              aria-label="Variations"
              style={{
                display: "flex",
                flexDirection: "column",
                gap: 8,
                padding: "8px 12px",
                marginBottom: 12,
                borderRadius: 10,
                background: theme.bg.subtle,
                border: "1px solid " + (variation.highLines ? "#F59E0B" : theme.border.subtle),
              }}
            >
              <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
                <button
                  type="button"
                  data-testid="ngoni-variations-tab"
                  aria-expanded={variationOpen}
                  onClick={() => setVariationOpen((o) => !o)}
                  style={{ ...btn(false, "", ""), minWidth: 168 }}
                >
                  {variationOpen ? "▾" : "▸"} Variations
                  {variationIsNeutral(variation) ? " · Core" : variation.highLines ? " · High Lines" : " · " + (VARIATION_STYLE_OPTIONS.find((o) => o.value === variation.style)?.label ?? "")}
                </button>
                <button
                  type="button"
                  data-testid="ngoni-high-lines"
                  aria-pressed={variation.highLines}
                  onClick={() => {
                    setVariationOpen(true);
                    setVariation((v) => ({ ...v, highLines: !v.highLines }));
                  }}
                  style={{
                    flex: "0 0 160px",
                    width: 160,
                    minHeight: 44,
                    minWidth: 160,
                    maxWidth: 160,
                    padding: "10px 16px",
                    boxSizing: "border-box",
                    borderRadius: 10,
                    border: variation.highLines ? "2px solid #F59E0B" : "1px solid " + theme.border.strong,
                    background: variation.highLines ? "#B45309" : theme.bg.elevated,
                    color: variation.highLines ? "#FFFFFF" : theme.text.primary,
                    fontSize: 15,
                    fontWeight: 800,
                    cursor: "pointer",
                  }}
                >
                  High Lines
                </button>
              </div>
              {variationOpen && (
                <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                  {VARIATION_STYLE_OPTIONS.map((o) => (
                    <button
                      key={o.value}
                      type="button"
                      data-testid={"ngoni-var-" + o.value}
                      onClick={() => setVariation((v) => ({ ...v, style: o.value as VariationStyle }))}
                      style={{
                        padding: "5px 10px",
                        borderRadius: 999,
                        border: "1px solid " + (variation.style === o.value ? "#0891B2" : theme.border.strong),
                        background: variation.style === o.value ? "#0891B2" : theme.bg.elevated,
                        color: variation.style === o.value ? "#FFFFFF" : theme.text.primary,
                        fontSize: 12,
                        fontWeight: 700,
                        cursor: "pointer",
                      }}
                    >
                      {o.label}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
                gap: 10,
                marginBottom: 12,
                padding: "10px 12px",
                borderRadius: 10,
                background: theme.bg.elevated,
                border: "1px solid " + theme.border.subtle,
              }}
            >
              <div>
                <div style={{ fontWeight: 800, color: "#7DD3FC", marginBottom: 6 }}>Bass / Ostinato · {bassVol}%</div>
                <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
                  <PercentSlider aria-label="Bass Ostinato volume" min={0} max={100} value={bassVol} onChange={setBassVol} accentColor="#38BDF8" />
                  <div style={{ flex: 1 }}>
                    <Select
                      label="String Layout"
                      value={layout}
                      onChange={(v: string) => {
                        const next = v as LayoutId;
                        setLayout(next);
                        const def = layoutById(next);
                        setTuningId(def.defaultTuning);
                        setRootPitch(tuningById(def.defaultTuning).defaultRoot);
                      }}
                      options={LAYOUTS.map((l) => ({ value: l.id, label: l.label }))}
                    />
                    <Select label="Ngoni Tuning" value={tuningId} onChange={(v: string) => setTuningId(v)} options={TUNINGS.map((t) => ({ value: t.id, label: t.label }))} />
                    <Select label="Root Pitch" value={rootPitch} onChange={(v: string) => setRootPitch(v)} options={ROOT_OPTIONS} />
                  </div>
                </div>
              </div>
              <div>
                <div style={{ fontWeight: 800, color: "#F5C451", marginBottom: 6 }}>Lead / Melody · {leadVol}%</div>
                <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
                  <PercentSlider aria-label="Lead Melody volume" min={0} max={100} value={leadVol} onChange={setLeadVol} accentColor="#F59E0B" />
                  <div style={{ flex: 1 }}>
                    <Select
                      label="Lead song (latched interlock)"
                      value={linkSong2 ? "__link" : song2Id}
                      onChange={(v: string) => {
                        if (v === "__link") {
                          setLinkSong2(true);
                          setSong2Id(songId);
                        } else {
                          setLinkSong2(false);
                          setSong2Id(v);
                        }
                      }}
                      options={[{ value: "__link", label: "Same song as Bass" }, ...SONGS.map((g) => ({ value: g.id, label: g.label }))]}
                    />
                    <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginTop: 10 }}>
                      <button type="button" onClick={() => setDualBoards(true)} style={btn(dualBoards, "#7C3AED", "#A855F7")}>
                        2 Boards
                      </button>
                      <button type="button" onClick={() => setDualBoards(false)} style={btn(!dualBoards, "#7C3AED", "#A855F7")}>
                        1 Board
                      </button>
                    </div>
                  </div>
                </div>
              </div>
              <div>
                <div style={{ fontWeight: 800, color: theme.text.primary, marginBottom: 6 }}>
                  Calabasse / Bara / Shaker · {percOn ? percVol + "%" : "Off"}
                </div>
                <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
                  <PercentSlider aria-label="Calabash percussion volume" min={0} max={100} value={percVol} onChange={setPercVol} accentColor="#10B981" />
                  <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 8 }}>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={percOn}
                      data-testid="ngoni-perc-toggle"
                      onClick={() => setPercOn((v) => !v)}
                      style={btn(percOn, "#059669", "#10B981")}
                    >
                      {percOn ? "Percussion: On" : "Percussion: Off"}
                    </button>
                    <div style={{ color: theme.text.secondary, fontSize: 12 }}>
                      Cyan = bass strings · Gold = lead strings. Groove changes latch on the next cycle.
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </>
        )}

        {boards}

        <div style={{ color: theme.text.secondary, fontSize: 13, marginTop: 10 }}>
          Left-hand bass strings sit toward the centre-left of the notched bridge; right-hand lead strings rise to the right. Tap a string or use keys 1 2 3 4 5 6 7 8 9 0 - =.
        </div>
      </Section>

      <Section>
        <div
          data-testid="ngoni-study-references"
          style={{
            borderRadius: 12,
            background: theme.bg.elevated,
            border: "1px solid " + theme.border.subtle,
            overflow: "hidden",
          }}
        >
          <button
            type="button"
            aria-expanded={studyOpen}
            onClick={() => setStudyOpen((open) => !open)}
            style={{
              width: "100%",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 10,
              padding: "10px 12px",
              border: "none",
              background: "transparent",
              color: theme.text.primary,
              fontSize: 14,
              fontWeight: 800,
              cursor: "pointer",
              textAlign: "left",
            }}
          >
            <span>Study References: Yiriba / Jiriba · Sinte Konofe · Bobo-Dioulasso Solo</span>
            <span style={{ color: theme.text.secondary, fontSize: 12, fontWeight: 700 }}>{studyOpen ? "Hide" : "Show"}</span>
          </button>
          <div style={{ padding: "0 12px 12px", display: studyOpen ? "grid" : "none", gap: 14 }}>
            {STUDY_PIECES.map((piece) => (
              <div key={piece.id}>
                <div style={{ fontSize: 13, fontWeight: 800, color: "#D97706", marginBottom: 4 }}>{piece.heading}</div>
                <div style={{ color: theme.text.secondary, fontSize: 12.5, lineHeight: 1.45, marginBottom: 8 }}>{piece.intro}</div>
                <ol style={{ margin: 0, paddingLeft: 18, display: "grid", gap: 8 }}>
                  {piece.videos.map((video) => (
                    <li key={video.url} style={{ color: theme.text.primary, fontSize: 13, lineHeight: 1.45 }}>
                      <a href={video.url} target="_blank" rel="noopener noreferrer" style={{ color: "#F59E0B", fontWeight: 800, textDecoration: "underline" }}>
                        {video.title}
                      </a>
                      <div style={{ color: theme.text.secondary, fontSize: 12, marginTop: 2 }}>Channel: {video.channel}</div>
                      <div style={{ color: theme.text.secondary, fontSize: 12.5, marginTop: 2 }}>{video.note}</div>
                    </li>
                  ))}
                </ol>
              </div>
            ))}
          </div>
        </div>
      </Section>
    </Page>
  );
}
