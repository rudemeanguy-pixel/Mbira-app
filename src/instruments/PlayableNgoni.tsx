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
import { getReferenceHz, midiToHz, useReferenceHz } from "../lib/referencePitch";
import { PercentSlider } from "../components/PercentSlider";

type LoudnessMode = "normal" | "loud" | "max";
type VoiceId = "kamele" | "donso" | "kora" | "guitar" | "synth";
type LayoutId = "6" | "10" | "12";
type ViewId = "triangle" | "harp";
type StageId = "free" | "bass" | "left" | "right" | "full";
type Side = "L" | "R";

interface TuningDef {
  id: string;
  label: string;
  defaultRoot: string;
  semis: number[];
  note: string;
}

interface StringSpec {
  id: string;
  rank: number;
  side: Side;
  degree: number;
  octave: number;
  shortcut: string;
}

interface GrooveStep {
  lead: number[];
  accomp: number[];
  perc: 0 | 1 | 2;
}

interface GrooveDef {
  id: string;
  label: string;
  meter: string;
  defaultBpm: number;
  about: string;
  steps: GrooveStep[];
}

const NOTE_NAMES = ["C", "C#", "D", "Eb", "E", "F", "F#", "G", "G#", "A", "Bb", "B"];

const ROOT_MIDI: Record<string, number> = {
  C: 48,
  D: 50,
  Eb: 51,
  E: 52,
  F: 53,
  G: 43,
  A: 45,
  Bb: 46,
};

const ROOT_OPTIONS = ["C", "D", "Eb", "E", "F", "G", "A", "Bb"].map((r) => ({ value: r, label: r }));

const TUNINGS: TuningDef[] = [
  {
    id: "wassoulou",
    label: "Wasulu / Wassoulou Minor Pentatonic",
    defaultRoot: "E",
    semis: [0, 3, 5, 7, 10],
    note: "The soulful minor pentatonic (1 b3 4 5 b7) heard across Wassoulou ngoni songs.",
  },
  {
    id: "donso",
    label: "Donso Hunter's Pentatonic",
    defaultRoot: "D",
    semis: [0, 2, 5, 7, 10],
    note: "Open hunter pentatonic (1 2 4 5 b7) for Donso ngoni praise songs.",
  },
  {
    id: "major_pent",
    label: "Major Pentatonic / Kora Bright",
    defaultRoot: "G",
    semis: [0, 2, 4, 7, 9],
    note: "Bright major pentatonic (1 2 3 5 6), close to the kora's Silaba feel.",
  },
  {
    id: "dorian",
    label: "Dorian Mande",
    defaultRoot: "A",
    semis: [0, 2, 3, 5, 7, 9, 10],
    note: "Seven-note Mande Dorian colour (1 2 b3 4 5 6 b7).",
  },
  {
    id: "mixo",
    label: "Mixolydian / Blues Ngoni",
    defaultRoot: "G",
    semis: [0, 2, 4, 5, 7, 9, 10],
    note: "Mixolydian (1 2 3 4 5 6 b7) with a bluesy flat seventh.",
  },
];

const VOICE_OPTIONS: Array<{ value: VoiceId; label: string }> = [
  { value: "kamele", label: "Real Kamele Ngoni (Calabash + Nylon)" },
  { value: "donso", label: "Deep Donso Ngoni (Gourd Bass)" },
  { value: "kora", label: "21-String Kora Harp" },
  { value: "guitar", label: "Acoustic Guitar" },
  { value: "synth", label: "Warm Synth" },
];

const LAYOUT_OPTIONS: Array<{ value: LayoutId; label: string }> = [
  { value: "6", label: "6-String Donso Ngoni" },
  { value: "10", label: "10-String Kamele Ngoni" },
  { value: "12", label: "12-String Kamele Ngoni" },
];

const STAGE_OPTIONS: Array<{ value: StageId; label: string }> = [
  { value: "free", label: "Free Play" },
  { value: "bass", label: "1. Bass Anchor" },
  { value: "left", label: "2. Left Hand" },
  { value: "right", label: "3. Right Hand" },
  { value: "full", label: "4. Full Groove" },
];

const SHORTCUTS = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "0", "-", "="];

interface StudyVideo {
  title: string;
  channel: string;
  url: string;
  note: string;
}

interface StudyPiece {
  id: string;
  heading: string;
  intro: string;
  videos: StudyVideo[];
}

const STUDY_PIECES: StudyPiece[] = [
  {
    id: "yiriba",
    heading: "Yiriba / Jiriba (Bobo-Dioulasso)",
    intro:
      "Pentatonic Jula tradition from Bobo-Dioulasso, Burkina Faso. “Yiriba” / “Jiriba” is commonly glossed as “big tree,” a song celebrating the resilience and wisdom of elders.",
    videos: [
      {
        title: "German woman playing the Ngoni in Burkina Faso (Jiriba Rhythm)",
        channel: "Belleville Ngoni",
        url: "https://www.youtube.com/watch?v=2zvxkVW8hlo",
        note: "10-minute Kamele Ngoni session filmed in Bobo-Dioulasso with ngoni teacher Adama Diabate; great for hearing the core Jiriba bass-and-treble groove pocket, steady cycle, and teacher/student phrasing.",
      },
      {
        title: "Dramane Kone and Rob Usher playing the N'goni Yiriba rhythm from Burkina Faso and improvisation",
        channel: "djembebalafon",
        url: "https://www.youtube.com/watch?v=WwkLe6Keo9U",
        note: "Burkina Faso Kamele Ngoni Yiriba groove with live melodic improvisation over the core pentatonic pattern.",
      },
      {
        title: "Sali Diabate's Afro Faso rehearsing Yiriba",
        channel: "Yacou Konate",
        url: "https://music.youtube.com/watch?v=qEFPZ1H71Fc",
        note: "Bobo-Dioulasso Jula ensemble on balafons, djembes, dundun, and bara; ideal for hearing how the Bobo balafon melody and percussion pocket interlock with Yiriba's ngoni phrasing.",
      },
      {
        title: 'Yiriba, a "Ngoni song" played on the Kora',
        channel: "Albert Distelbrink",
        url: "https://www.youtube.com/watch?v=1x9u97yAmPc",
        note: 'Pentatonic interpretation of Yiriba ("big tree", celebrating the resilience and wisdom of elders) showing the core melody clearly stripped down to plucked harp-lute lines.',
      },
      {
        title: "MORIBAYA - Yiriba live concert, balafon african music",
        channel: "Moribaya",
        url: "https://www.youtube.com/watch?v=mgUJXLficPg",
        note: "Full-length live balafon and percussion arrangement of Yiriba showing song form, dynamics, and breaks.",
      },
    ],
  },
  {
    id: "sinte",
    heading: "Sinte Konofe (Sin Té Kono Fè)",
    intro:
      "Foundational pentatonic Bambara/Dioula balafon and Kamele Ngoni piece from Burkina Faso / Mali. The proverb means “Birds have no breasts, yet God/Nature feeds their young.”",
    videos: [
      {
        title: "4 -Ngoni Tutorial Beginners : Sinte Konofe by Alex Wielemans",
        channel: "Wassolon Groove",
        url: "https://www.youtube.com/watch?v=gC8ddYRHw8M",
        note: "12:39 beginner Kamele Ngoni tutorial (Wassolon Groove) with tuning at 2:02, pattern explanations at 2:34, and slow play-along at 10:22.",
      },
      {
        title: "Sinte Konofe - Fina Ahimsa & Dominique Zuniga | Kamele Ngoni + Calabash",
        channel: "Fina Ahimsa",
        url: "https://www.youtube.com/watch?v=feijauIcUMY",
        note: "Clean bass Kamele Ngoni + calabash duet showing the core groove pocket.",
      },
      {
        title: "PaPa GoNi @ TukaTuka 2016 - Sinte Konofe - XXL with guests!",
        channel: "PaPa GoNi",
        url: "https://www.youtube.com/watch?v=3WNaQcJoJJY",
        note: "16-minute live ensemble with dual ngonis, balafon (Paul Nas), and djembe showing full-band phrasing and solos.",
      },
      {
        title: "Sinté Könöfè - Balafon, Djembe & Bass Drums from Burkina Faso",
        channel: "World Beat 101",
        url: "https://www.youtube.com/watch?v=c6O2d7hrvaw",
        note: 'Salif "Malima" Kone playing the traditional Burkina Faso pentatonic balafon, djembe, and bass drum foundation.',
      },
      {
        title: '"Sinte Kono fè", a pentatonic Bala and Ngoni song; interpretation on the heptatonic Kora',
        channel: "Albert Distelbrink",
        url: "https://www.youtube.com/watch?v=eC-vTerVdlM",
        note: "Albert Distelbrink's stripped-down plucked arrangement highlighting the core pentatonic melody.",
      },
    ],
  },
  {
    id: "bobo-solo",
    heading: "Bobo-Dioulasso Solo & Improvisation",
    intro:
      "Solo Kamele Ngoni playing from Bobo-Dioulasso, for studying phrasing, touch, and improvisation outside a single named cycle.",
    videos: [
      {
        title: "Salutation de Bobo-Dioulasso ! N'goni fola Aboubakar Traoré",
        channel: "Balima",
        url: "https://www.youtube.com/watch?v=dkJOD4VjFeo",
        note: '2:42 solo Kamele Ngoni improvisation from Bobo-Dioulasso by Aboubakar Traoré ("Petite improvisation juste en passant", aboubakartraore.net); great for studying solo Bobo-Dioulasso ngoni phrasing, touch, and improvisation.',
      },
    ],
  },
];

function st(lead: number[], accomp: number[], perc: 0 | 1 | 2): GrooveStep {
  return { lead, accomp, perc };
}

const GROOVES: GrooveDef[] = [
  {
    id: "wassoulou",
    label: "Wassoulou 12/8 Groove",
    meter: "12/8",
    defaultBpm: 120,
    about: "Rolling triplet pulse: thumb bass anchor on the beat, melody answers between the beats.",
    steps: [
      st([4], [0], 2), st([], [1], 0), st([5], [], 1),
      st([3], [0], 1), st([], [], 0), st([4], [1], 1),
      st([6], [0], 2), st([5], [], 0), st([4], [1], 1),
      st([2], [0], 1), st([], [1], 0), st([3], [], 1),
      st([4], [0], 2), st([], [1], 0), st([7], [], 1),
      st([5], [0], 1), st([], [], 0), st([6], [1], 1),
      st([4], [0], 2), st([3], [], 0), st([2], [1], 1),
      st([], [0], 1), st([3], [1], 0), st([4], [], 1),
    ],
  },
  {
    id: "donso",
    label: "Donso Hunter's Walk",
    meter: "4/4",
    defaultBpm: 92,
    about: "Steady walking bass from the hunter's ngoni, with short answering calls up high.",
    steps: [
      st([3], [0], 2), st([], [], 0), st([4], [1], 1), st([], [], 1),
      st([5], [0], 1), st([4], [], 0), st([3], [2], 2), st([], [1], 1),
      st([2], [0], 2), st([], [], 0), st([3], [1], 1), st([4], [], 1),
      st([3], [0], 1), st([], [2], 0), st([1], [1], 2), st([2], [], 1),
    ],
  },
  {
    id: "yanfolila",
    label: "Yanfolila Bounce",
    meter: "12/8",
    defaultBpm: 132,
    about: "Bouncy Wassoulou dance feel from the Yanfolila region, with syncopated right-hand plucks.",
    steps: [
      st([5], [0], 2), st([3], [], 0), st([], [1], 1),
      st([4], [], 1), st([], [0], 0), st([6], [1], 1),
      st([5], [0], 2), st([], [], 0), st([4], [1], 1),
      st([3], [], 1), st([2], [0], 0), st([], [1], 1),
      st([5], [0], 2), st([7], [], 0), st([], [1], 1),
      st([6], [], 1), st([], [0], 0), st([4], [1], 1),
      st([5], [0], 2), st([3], [], 0), st([4], [1], 1),
      st([], [], 1), st([2], [0], 0), st([3], [1], 1),
    ],
  },
  {
    id: "koulikoro",
    label: "Koulikoro 4/4 Roll",
    meter: "4/4",
    defaultBpm: 110,
    about: "Fast sixteenth-note rolls alternating hands over a driving bass.",
    steps: [
      st([4], [0], 2), st([5], [], 0), st([6], [1], 1), st([5], [], 0),
      st([4], [0], 1), st([3], [], 0), st([4], [1], 1), st([5], [], 0),
      st([6], [0], 2), st([7], [], 0), st([6], [1], 1), st([5], [], 0),
      st([4], [0], 1), st([3], [2], 0), st([2], [1], 1), st([3], [], 0),
    ],
  },
  {
    id: "segou",
    label: "Segou Interlock",
    meter: "12/8",
    defaultBpm: 116,
    about: "Two ngonis trade notes so each fills the gaps of the other, a Segou-style interlock.",
    steps: [
      st([4], [], 2), st([], [2], 0), st([5], [], 1),
      st([], [1], 1), st([6], [], 0), st([], [0], 1),
      st([5], [], 2), st([], [2], 0), st([4], [], 1),
      st([], [1], 1), st([3], [], 0), st([], [0], 1),
      st([7], [], 2), st([], [2], 0), st([6], [], 1),
      st([], [1], 1), st([5], [], 0), st([], [0], 1),
      st([4], [], 2), st([], [3], 0), st([3], [], 1),
      st([], [1], 1), st([2], [], 0), st([], [0], 1),
    ],
  },
  {
    id: "bambara",
    label: "Bambara Bass Ostinato",
    meter: "4/4",
    defaultBpm: 100,
    about: "Repeating low ostinato on the bass strings with sparse high-string answers.",
    steps: [
      st([], [0], 2), st([4], [], 0), st([], [0], 1), st([], [1], 0),
      st([5], [0], 1), st([], [], 0), st([], [2], 2), st([3], [1], 0),
      st([], [0], 2), st([4], [], 0), st([], [0], 1), st([6], [1], 0),
      st([], [0], 1), st([5], [], 0), st([3], [2], 2), st([], [1], 0),
    ],
  },
];

function buildStrings(count: number, tuning: TuningDef): StringSpec[] {
  const out: StringSpec[] = [];
  const len = tuning.semis.length;
  for (let rank = 0; rank < count; rank++) {
    out.push({
      id: "s" + rank,
      rank,
      side: rank % 2 === 0 ? "R" : "L",
      degree: rank % len,
      octave: Math.floor(rank / len),
      shortcut: SHORTCUTS[rank] ?? "",
    });
  }
  return out;
}

function visualOrder(strings: StringSpec[]): StringSpec[] {
  const left = strings.filter((s) => s.side === "L").sort((a, b) => b.rank - a.rank);
  const right = strings.filter((s) => s.side === "R").sort((a, b) => a.rank - b.rank);
  return [...left, ...right];
}

function stringFreq(tuning: TuningDef, root: string, spec: StringSpec): { freq: number; noteName: string } {
  const rootMidi = ROOT_MIDI[root] ?? 52;
  const semis = tuning.semis[spec.degree] + spec.octave * 12;
  const midi = rootMidi + semis;
  const freq = midiToHz(midi);
  const pc = ((midi % 12) + 12) % 12;
  const oct = Math.floor(midi / 12) - 1;
  return { freq, noteName: NOTE_NAMES[pc] + oct };
}

function writeWavHeader(view: DataView, numSamples: number, sampleRate: number) {
  const writeStr = (offset: number, str: string) => {
    for (let i = 0; i < str.length; i++) view.setUint8(offset + i, str.charCodeAt(i));
  };
  writeStr(0, "RIFF");
  view.setUint32(4, 36 + numSamples * 2, true);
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
  view.setUint32(40, numSamples * 2, true);
}

// Physical-model style ngoni string: nylon pluck transient + singing harmonics + calabash body + sese buzz
function synthNgoni(voice: VoiceId, freq: number, t: number, sese: boolean): number {
  const w = Math.PI * 2;
  const bass = freq < 200;
  let s = 0;
  const pluck = (len: number, amt: number, tone: number) =>
    t < len ? (1 - t / len) * (0.6 * (Math.random() * 2 - 1) + 0.4 * Math.sin(w * tone * t)) * amt : 0;

  if (voice === "kamele") {
    const e1 = Math.exp(-t * (bass ? 1.3 : 2.0));
    const e2 = Math.exp(-t * (bass ? 2.4 : 3.6));
    const e3 = Math.exp(-t * 5.6);
    const e4 = Math.exp(-t * 8.5);
    const body = (bass ? 0.26 : 0.14) * Math.exp(-t * 13) * Math.sin(w * 150 * t);
    const body2 = 0.06 * Math.exp(-t * 18) * Math.sin(w * 168 * t);
    s =
      0.72 * e1 * Math.sin(w * freq * t) +
      0.42 * e2 * Math.sin(w * freq * 2.001 * t) +
      0.26 * e3 * Math.sin(w * freq * 3.003 * t) +
      0.14 * e4 * Math.sin(w * freq * 4.006 * t) +
      0.06 * e4 * Math.sin(w * freq * 5.01 * t) +
      body +
      body2 +
      pluck(0.009, 0.34, 2900);
  } else if (voice === "donso") {
    const e1 = Math.exp(-t * (bass ? 1.0 : 1.6));
    const e2 = Math.exp(-t * 2.2);
    const e3 = Math.exp(-t * 4.0);
    const body = (bass ? 0.36 : 0.2) * Math.exp(-t * 10) * Math.sin(w * 132 * t);
    s =
      0.86 * e1 * Math.sin(w * freq * t) +
      0.5 * e2 * Math.sin(w * freq * 2 * t) +
      0.22 * e3 * Math.sin(w * freq * 3 * t) +
      0.08 * e3 * Math.sin(w * freq * 4 * t) +
      body +
      pluck(0.012, 0.26, 1800);
  } else if (voice === "kora") {
    const e1 = Math.exp(-t * (bass ? 1.4 : 1.9));
    const e2 = Math.exp(-t * 3.2);
    const e3 = Math.exp(-t * 5.8);
    s =
      0.64 * e1 * Math.sin(w * freq * t) +
      0.46 * e2 * Math.sin(w * freq * 2 * t) +
      0.32 * e3 * Math.sin(w * freq * 3 * t) +
      0.2 * e3 * Math.sin(w * freq * 4 * t) +
      0.12 * e3 * Math.sin(w * freq * 5 * t) +
      pluck(0.011, 0.22, 3200);
  } else if (voice === "guitar") {
    const e1 = Math.exp(-t * (bass ? 1.7 : 2.5));
    const e2 = Math.exp(-t * 4.2);
    const e3 = Math.exp(-t * 7.6);
    s =
      0.62 * e1 * Math.sin(w * freq * t) +
      0.5 * e2 * Math.sin(w * freq * 2 * t) +
      0.34 * e2 * Math.sin(w * freq * 3 * t) +
      0.22 * e3 * Math.sin(w * freq * 4 * t) +
      0.14 * e3 * Math.sin(w * freq * 6 * t) +
      pluck(0.01, 0.32, 2500);
  } else {
    const e1 = Math.exp(-t * 2.0);
    const eF = Math.exp(-t * 5.6);
    s =
      0.46 * e1 * (Math.sin(w * freq * 0.996 * t) + Math.sin(w * freq * 1.004 * t)) +
      0.3 * eF * (Math.sin(w * freq * 1.992 * t) + Math.sin(w * freq * 2.008 * t)) +
      0.18 * eF * Math.sin(w * freq * 3 * t) +
      0.12 * eF * Math.sin(w * freq * 4 * t);
  }

  if (sese && t < 0.5) {
    // Metallic sese plate / rings rattling sympathetically with the plucked string
    const buzzMod = 0.5 + 0.5 * Math.sin(w * (bass ? 46 : 70) * t);
    const buzzEnv = Math.exp(-t * (bass ? 6 : 9)) * (bass ? 0.2 : 0.13);
    const metal = 0.5 * (Math.random() * 2 - 1) + 0.5 * Math.sin(w * 5200 * t) * Math.sin(w * 310 * t);
    s += buzzEnv * buzzMod * metal;
  }
  return s;
}

function loudBoost(l: LoudnessMode): number {
  return l === "max" ? 2.1 : l === "loud" ? 1.45 : 0.9;
}

function buildPluckWavUrl(freq: number, sese: boolean, loudness: LoudnessMode, voice: VoiceId): string {
  const sampleRate = 22050;
  const numSamples = Math.floor(sampleRate * 1.4);
  const buffer = new ArrayBuffer(44 + numSamples * 2);
  const view = new DataView(buffer);
  writeWavHeader(view, numSamples, sampleRate);
  const bass = freq < 200;
  const drive = (bass ? 2.2 : 1.7) * loudBoost(loudness);
  const raw = new Float32Array(numSamples);
  let peak = 0.0001;
  for (let i = 0; i < numSamples; i++) {
    const t = i / sampleRate;
    const attack = t < 0.003 ? t / 0.003 : 1;
    const fade = i > numSamples - 600 ? (numSamples - i) / 600 : 1;
    const v = Math.tanh(synthNgoni(voice, freq, t, sese) * attack * drive) * fade;
    raw[i] = v;
    if (Math.abs(v) > peak) peak = Math.abs(v);
  }
  const norm = (loudness === "normal" ? 0.78 : 0.99) / peak;
  for (let i = 0; i < numSamples; i++) {
    view.setInt16(44 + i * 2, Math.round(Math.max(-1, Math.min(1, raw[i] * norm)) * 32767), true);
  }
  return URL.createObjectURL(new Blob([buffer], { type: "audio/wav" }));
}

function filterStage(ranks: number[], stage: StageId, strings: StringSpec[]): number[] {
  if (stage === "bass") return ranks.filter((r) => r <= 1);
  if (stage === "left") return ranks.filter((r) => strings[r]?.side === "L");
  if (stage === "right") return ranks.filter((r) => strings[r]?.side === "R");
  return ranks;
}

interface LoopBuild {
  url: string;
  pcm: Float32Array;
  sampleRate: number;
  stepSec: number;
  totalSec: number;
  leadSteps: number[][];
  accompSteps: number[][];
}

const BASE_BPM = 100;

function buildGrooveLoop(
  g1: GrooveDef,
  g2: GrooveDef,
  stage: StageId,
  strings1: StringSpec[],
  tuning1: TuningDef,
  root1: string,
  voice1: VoiceId,
  strings2: StringSpec[],
  tuning2: TuningDef,
  root2: string,
  voice2: VoiceId,
  sese: boolean,
  loudness: LoudnessMode,
  leadVol: number,
  accompVol: number,
  percVol: number
): LoopBuild {
  const sampleRate = 22050;
  const stepSec = 60 / BASE_BPM;
  const count = Math.max(g1.steps.length, g2.steps.length);
  const totalSamples = Math.round(count * stepSec * sampleRate);
  const mix = new Float32Array(totalSamples);
  const noteSamples = Math.floor(sampleRate * 0.9);
  const n1 = strings1.length;
  const n2 = strings2.length;

  const leadSteps: number[][] = [];
  const accompSteps: number[][] = [];

  const renderTrack = (
    g: GrooveDef,
    which: "lead" | "accomp",
    strings: StringSpec[],
    tuning: TuningDef,
    root: string,
    voice: VoiceId,
    level: number,
    out: number[][]
  ) => {
    for (let i = 0; i < count; i++) {
      const step = g.steps[i % g.steps.length];
      const rawRanks = (which === "lead" ? step.lead : step.accomp).map((r) => r % strings.length);
      const ranks = Array.from(new Set(filterStage(rawRanks, stage, strings)));
      out.push(ranks);
      if (level <= 0.01) continue;
      const start = Math.floor(i * stepSec * sampleRate) % totalSamples;
      for (const r of ranks) {
        const spec = strings[r];
        if (!spec) continue;
        const { freq } = stringFreq(tuning, root, spec);
        const gain = (freq < 200 ? 0.85 : 0.62) * level * (which === "accomp" ? 0.95 : 1);
        for (let k = 0; k < noteSamples; k++) {
          const t = k / sampleRate;
          const attack = k < 44 ? k / 44 : 1;
          mix[(start + k) % totalSamples] += synthNgoni(voice, freq, t, sese) * attack * gain;
        }
      }
    }
  };

  renderTrack(g1, "lead", strings1, tuning1, root1, voice1, leadVol, leadSteps);
  renderTrack(g2, "accomp", strings2, tuning2, root2, voice2, accompVol, accompSteps);

  if (percVol > 0.01) {
    for (let i = 0; i < count; i++) {
      const p = g1.steps[i % g1.steps.length].perc;
      if (p === 0) continue;
      const start = Math.floor(i * stepSec * sampleRate) % totalSamples;
      const accent = p === 2;
      const len = Math.floor(sampleRate * (accent ? 0.16 : 0.07));
      let prev = 0;
      for (let k = 0; k < len; k++) {
        const t = k / sampleRate;
        const n = Math.random() * 2 - 1;
        let v: number;
        if (accent) {
          // Calabash slap: low skin thump + short noise
          const hp = n - 0.6 * prev;
          v = (0.7 * Math.sin(Math.PI * 2 * 110 * t) * Math.exp(-t * 28) + 0.35 * hp * Math.exp(-t * 40)) * 0.42;
        } else {
          const hp = n - 0.8 * prev;
          v = hp * Math.exp(-t * 70) * 0.16;
        }
        prev = n;
        mix[(start + k) % totalSamples] += v * percVol;
      }
    }
  }

  const drive = loudness === "max" ? 2.6 : loudness === "loud" ? 1.8 : 1.05;
  let peak = 0.0001;
  for (let i = 0; i < totalSamples; i++) {
    mix[i] = Math.tanh(mix[i] * drive);
    if (Math.abs(mix[i]) > peak) peak = Math.abs(mix[i]);
  }
  const norm = (loudness === "normal" ? 0.78 : 0.99) / peak;
  for (let i = 0; i < totalSamples; i++) mix[i] = Math.max(-1, Math.min(1, mix[i] * norm));
  void n1;
  void n2;

  const repeats = 6;
  const wavSamples = totalSamples * repeats;
  const buffer = new ArrayBuffer(44 + wavSamples * 2);
  const view = new DataView(buffer);
  writeWavHeader(view, wavSamples, sampleRate);
  for (let r = 0; r < repeats; r++) {
    const base = 44 + r * totalSamples * 2;
    for (let i = 0; i < totalSamples; i++) view.setInt16(base + i * 2, Math.round(mix[i] * 32767), true);
  }
  return {
    url: URL.createObjectURL(new Blob([buffer], { type: "audio/wav" })),
    pcm: mix,
    sampleRate,
    stepSec,
    totalSec: totalSamples / sampleRate,
    leadSteps,
    accompSteps,
  };
}

interface BoardProps {
  board: 1 | 2;
  view: ViewId;
  strings: StringSpec[];
  tuning: TuningDef;
  root: string;
  active: Record<string, number>;
  otherActive?: Record<string, number>;
  targets: Set<string>;
  activeColor: string;
  otherColor?: string;
  sese: boolean;
  title: string;
  tall?: boolean;
  onPluck: (spec: StringSpec, board: 1 | 2) => void;
}

function NgoniBoard(p: BoardProps) {
  const order = visualOrder(p.strings);
  const n = order.length;
  const names: Record<string, string> = {};
  for (const s of p.strings) names[s.id] = stringFreq(p.tuning, p.root, s).noteName;

  const fillFor = (s: StringSpec): { fill: string; stroke: string; sw: number; glow: boolean } => {
    const a = p.active[s.id] !== undefined;
    const o = p.otherActive ? p.otherActive[s.id] !== undefined : false;
    const target = p.targets.has(s.id);
    if (a) return { fill: p.activeColor, stroke: "#FFF7E0", sw: 3, glow: true };
    if (o && p.otherColor) return { fill: p.otherColor, stroke: "#F3E8FF", sw: 3, glow: true };
    if (target) return { fill: "#22D3EE", stroke: "#ECFEFF", sw: 3, glow: true };
    return { fill: s.side === "L" ? "#F3E3C3" : "#EAD7B0", stroke: "#8A6A3E", sw: 1.5, glow: false };
  };
  const textFor = (s: StringSpec): string => {
    const a = p.active[s.id] !== undefined;
    const o = p.otherActive ? p.otherActive[s.id] !== undefined : false;
    return a || o ? "#1C1208" : "#2A1B0C";
  };

  const handlers = (s: StringSpec) => ({
    onPointerDown: (e: SyntheticEvent) => {
      e.preventDefault();
      p.onPluck(s, p.board);
    },
    onTouchStart: (e: SyntheticEvent) => {
      e.preventDefault();
      p.onPluck(s, p.board);
    },
    onClick: () => p.onPluck(s, p.board),
    style: { cursor: "pointer", touchAction: "none" } as CSSProperties,
  });

  if (p.view === "triangle") {
    const W = 720;
    const H = p.tall ? 560 : 520;
    const gap = 8;
    const margin = 26;
    const barW = (W - margin * 2 - gap * (n - 1)) / n;
    const bottom = H - 70;
    const maxLen = H - 150;
    const minLen = maxLen * 0.46;
    return (
      <svg viewBox={"0 0 " + W + " " + H} width="100%" style={{ display: "block", maxHeight: "80dvh", userSelect: "none" }}>
        <defs>
          <radialGradient id={"calabash" + p.board} cx="50%" cy="40%" r="70%">
            <stop offset="0%" stopColor="#C98A45" />
            <stop offset="60%" stopColor="#9A5E28" />
            <stop offset="100%" stopColor="#5A3314" />
          </radialGradient>
          <linearGradient id={"board" + p.board} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#3B2211" />
            <stop offset="100%" stopColor="#241308" />
          </linearGradient>
          <linearGradient id={"skin" + p.board} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#E9D3A8" />
            <stop offset="100%" stopColor="#C9A877" />
          </linearGradient>
        </defs>
        <rect x="4" y="4" width={W - 8} height={H - 8} rx="26" fill={"url(#board" + p.board + ")"} stroke="#6B4423" strokeWidth="3" />
        {/* Calabash gourd behind the strings */}
        <ellipse cx={W / 2} cy={H * 0.56} rx={W * 0.4} ry={H * 0.36} fill={"url(#calabash" + p.board + ")"} stroke="#3E220D" strokeWidth="3" />
        <ellipse cx={W / 2} cy={H * 0.56} rx={W * 0.33} ry={H * 0.29} fill={"url(#skin" + p.board + ")"} opacity="0.92" />
        {[0.2, 0.3, 0.4].map((f) => (
          <ellipse key={f} cx={W / 2} cy={H * 0.56} rx={W * f} ry={H * f * 0.88} fill="none" stroke="#A67C4E" strokeWidth="1" opacity="0.35" />
        ))}
        {/* Sese buzzer plate */}
        {p.sese && (
          <g>
            <rect x={W / 2 - 46} y={H * 0.56 - 16} width="92" height="30" rx="6" fill="#B8BCC2" stroke="#5C6168" strokeWidth="2" />
            {[-30, -15, 0, 15, 30].map((dx) => (
              <circle key={dx} cx={W / 2 + dx} cy={H * 0.56 - 1} r="4.5" fill="#7A7F86" stroke="#E5E7EB" strokeWidth="1" />
            ))}
          </g>
        )}
        <text x={W / 2} y="40" textAnchor="middle" fill="#F6E7C8" fontSize="22" fontWeight="800">
          {p.title}
        </text>
        <text x="60" y="66" textAnchor="middle" fill="#C4B5FD" fontSize="15" fontWeight="700">
          Left hand
        </text>
        <text x={W - 60} y="66" textAnchor="middle" fill="#FCD34D" fontSize="15" fontWeight="700">
          Right hand
        </text>
        {order.map((s, i) => {
          const x = margin + i * (barW + gap);
          const len = maxLen - (s.rank / Math.max(1, p.strings.length - 1)) * (maxLen - minLen);
          const y = bottom - len;
          const c = fillFor(s);
          const cx = x + barW / 2;
          return (
            <g key={s.id} {...handlers(s)}>
              {/* generous invisible touch pad */}
              <rect x={x - gap / 2} y={Math.max(50, y - 40)} width={barW + gap} height={bottom - Math.max(50, y - 40) + 60} fill="transparent" />
              <rect
                x={x}
                y={y}
                width={barW}
                height={len}
                rx={Math.min(16, barW / 2)}
                fill={c.fill}
                stroke={c.stroke}
                strokeWidth={c.sw}
                opacity={c.glow ? 1 : 0.96}
              />
              <rect x={x + barW * 0.38} y={y + 10} width={Math.max(2, barW * 0.08)} height={len - 20} rx="2" fill="#FFFFFF" opacity="0.35" />
              <text x={cx} y={y + 30} textAnchor="middle" fill={textFor(s)} fontSize={barW > 44 ? 18 : 14} fontWeight="800">
                {names[s.id]}
              </text>
              <text x={cx} y={y + 50} textAnchor="middle" fill={textFor(s)} fontSize={barW > 44 ? 13 : 10} fontWeight="700" opacity="0.8">
                {s.side}
              </text>
              <text x={cx} y={bottom + 26} textAnchor="middle" fill="#F6E7C8" fontSize={barW > 44 ? 15 : 11} fontWeight="700">
                {s.shortcut}
              </text>
            </g>
          );
        })}
        {/* Notched wooden bridge */}
        <rect x={margin - 10} y={bottom + 2} width={W - margin * 2 + 20} height="26" rx="8" fill="#5A3417" stroke="#2E190A" strokeWidth="2" />
        {order.map((s, i) => {
          const cx = margin + i * (barW + gap) + barW / 2;
          return <rect key={s.id} x={cx - 3} y={bottom + 4} width="6" height="9" rx="2" fill="#1E0F05" />;
        })}
        <text x={W / 2} y={H - 14} textAnchor="middle" fill="#D9C29A" fontSize="13">
          Longest bass strings in the center, rising outward for both thumbs
        </text>
      </svg>
    );
  }

  // Calabash Harp View
  const W = 520;
  const H = 760;
  const gx = 250;
  const gy = 540;
  const gr = 190;
  const bridgeY = 520;
  const neckTop = 70;
  return (
    <svg viewBox={"0 0 " + W + " " + H} width="100%" style={{ display: "block", maxHeight: "82dvh", userSelect: "none" }}>
      <defs>
        <radialGradient id={"gourd" + p.board} cx="45%" cy="40%" r="70%">
          <stop offset="0%" stopColor="#D89A52" />
          <stop offset="65%" stopColor="#A5672C" />
          <stop offset="100%" stopColor="#5E3515" />
        </radialGradient>
        <linearGradient id={"neck" + p.board} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#4A2A12" />
          <stop offset="50%" stopColor="#7A4A22" />
          <stop offset="100%" stopColor="#3E220D" />
        </linearGradient>
        <radialGradient id={"goat" + p.board} cx="50%" cy="50%" r="60%">
          <stop offset="0%" stopColor="#EEDCB8" />
          <stop offset="100%" stopColor="#C7A675" />
        </radialGradient>
      </defs>
      <rect x="4" y="4" width={W - 8} height={H - 8} rx="26" fill="#241308" stroke="#6B4423" strokeWidth="3" />
      <text x={W / 2} y="36" textAnchor="middle" fill="#F6E7C8" fontSize="22" fontWeight="800">
        {p.title}
      </text>
      {/* Neck */}
      <rect x={gx - 22} y={neckTop - 30} width="44" height={bridgeY - neckTop + 60} rx="14" fill={"url(#neck" + p.board + ")"} stroke="#2A1608" strokeWidth="2" />
      {/* Calabash body + goatskin */}
      <circle cx={gx} cy={gy} r={gr} fill={"url(#gourd" + p.board + ")"} stroke="#3E220D" strokeWidth="4" />
      <circle cx={gx} cy={gy} r={gr - 22} fill={"url(#goat" + p.board + ")"} stroke="#9C7A4A" strokeWidth="2" />
      <circle cx={gx} cy={gy} r={gr - 60} fill="none" stroke="#A98A5A" strokeWidth="1.5" opacity="0.5" />
      {/* Tail piece */}
      <rect x={gx - 26} y={gy + gr - 30} width="52" height="26" rx="6" fill="#3A210E" />
      {p.sese && (
        <g>
          <rect x={gx - 60} y={gy + 70} width="120" height="26" rx="6" fill="#B8BCC2" stroke="#5C6168" strokeWidth="2" />
          {[-42, -21, 0, 21, 42].map((dx) => (
            <circle key={dx} cx={gx + dx} cy={gy + 83} r="5" fill="#7A7F86" stroke="#E5E7EB" strokeWidth="1" />
          ))}
        </g>
      )}
      {/* Notched bridge */}
      <rect x={gx - 120} y={bridgeY - 12} width="240" height="26" rx="7" fill="#4A2A12" stroke="#241206" strokeWidth="2" />
      {order.map((s, i) => {
        const isLeft = s.side === "L";
        const idxOnSide = order.filter((o, j) => j < i && o.side === s.side).length;
        const sideCount = order.filter((o) => o.side === s.side).length;
        const spread = 104;
        // Lowest strings sit nearest the center of the notched bridge, rising outward
        const distFromCenter = isLeft ? sideCount - 1 - idxOnSide : idxOnSide;
        const off = 14 + ((distFromCenter + 0.5) / sideCount) * spread;
        const xTop = gx + (isLeft ? -off * 0.55 : off * 0.55);
        const xBot = gx + (isLeft ? -off : off);
        const pegY = neckTop + idxOnSide * ((bridgeY - neckTop - 60) / Math.max(1, sideCount));
        const c = fillFor(s);
        const lit = c.glow;
        // Big round tap pads stacked in a column outside each side of the neck (no overlap)
        const labelX = isLeft ? 40 : W - 40;
        const labelY = 100 + idxOnSide * 62;
        return (
          <g key={s.id} {...handlers(s)}>
            {/* tuning peg */}
            <rect
              x={isLeft ? gx - 22 - 46 : gx + 22}
              y={pegY - 6}
              width="46"
              height="12"
              rx="5"
              fill="#2A1608"
              stroke="#8A5A2B"
              strokeWidth="1.5"
            />
            <line x1={xTop} y1={pegY} x2={xBot} y2={bridgeY} stroke={lit ? c.fill : "#FBF3E0"} strokeWidth={lit ? 7 : 2.5 + (1 - s.rank / n) * 2.5} strokeLinecap="round" />
            <line x1={xBot} y1={bridgeY} x2={gx + (isLeft ? -14 : 14)} y2={gy + gr - 16} stroke={lit ? c.fill : "#F3E6CC"} strokeWidth="2" opacity="0.8" />
            {/* wide touch target */}
            <line x1={xTop} y1={pegY} x2={xBot} y2={bridgeY + 40} stroke="transparent" strokeWidth={Math.max(26, 200 / sideCount)} strokeLinecap="round" />
            <circle cx={labelX} cy={labelY} r="24" fill={c.fill} stroke={c.stroke} strokeWidth={c.sw} />
            <text x={labelX} y={labelY + 1} textAnchor="middle" dominantBaseline="middle" fill={textFor(s)} fontSize="14" fontWeight="800">
              {names[s.id]}
            </text>
            <text x={labelX} y={labelY + 15} textAnchor="middle" fill={textFor(s)} fontSize="9" fontWeight="700">
              {s.side} {s.shortcut}
            </text>
          </g>
        );
      })}
      <text x={gx - 150} y={bridgeY + 40} textAnchor="middle" fill="#C4B5FD" fontSize="15" fontWeight="700">
        Left
      </text>
      <text x={gx + 150} y={bridgeY + 40} textAnchor="middle" fill="#FCD34D" fontSize="15" fontWeight="700">
        Right
      </text>
    </svg>
  );
}

export default function App() {
  const theme = useGrokTheme();
  const referenceHz = useReferenceHz();
  const [appMode, setAppMode] = useState<"player" | "teacher">("player");
  const [view, setView] = useState<ViewId>("triangle");
  const [layout, setLayout] = useState<LayoutId>("10");
  const [tuningId, setTuningId] = useState<string>("wassoulou");
  const [rootPitch, setRootPitch] = useState<string>("E");
  const [voice1, setVoice1] = useState<VoiceId>("kamele");
  const [voice2, setVoice2] = useState<VoiceId>("donso");
  const [loudness, setLoudness] = useState<LoudnessMode>("loud");
  const [seseOn, setSeseOn] = useState<boolean>(true);
  const [sideways, setSideways] = useState<boolean>(false);
  const [grooveId, setGrooveId] = useState<string>("wassoulou");
  const [groove2Id, setGroove2Id] = useState<string>("wassoulou");
  const [linkGroove2, setLinkGroove2] = useState<boolean>(true);
  const [tuning2Id, setTuning2Id] = useState<string>("wassoulou");
  const [rootPitch2, setRootPitch2] = useState<string>("E");
  const [stage, setStage] = useState<StageId>("full");
  const [playing, setPlaying] = useState<boolean>(false);
  const [bpm, setBpm] = useState<number>(120);
  const [leadVol, setLeadVol] = useState<number>(100);
  const [accompVol, setAccompVol] = useState<number>(85);
  const [percVol, setPercVol] = useState<number>(70);
  const [dualBoards, setDualBoards] = useState<boolean>(true);
  const [active1, setActive1] = useState<Record<string, number>>({});
  const [active2, setActive2] = useState<Record<string, number>>({});
  const [stepIdx, setStepIdx] = useState<number>(0);
  const [lastPlayed, setLastPlayed] = useState<string>("Tap any string, or use keys 1-0 - =");
  const [audioStatus, setAudioStatus] = useState<string>("");
  const [preparedUrl, setPreparedUrl] = useState<string>("");
  const [viewport, setViewport] = useState<{ w: number; h: number }>({ w: 800, h: 600 });
  const [studyOpen, setStudyOpen] = useState<boolean>(false);

  const audioCtxRef = useRef<AudioContext | null>(null);
  const playSessionRef = useRef(0);
  const wavCacheRef = useRef<Record<string, string>>({});
  const lastTapRef = useRef<Record<string, number>>({});
  const songAudioElRef = useRef<HTMLAudioElement | null>(null);
  const songAudioRef = useRef<HTMLAudioElement | null>(null);
  const webSrcRef = useRef<AudioBufferSourceNode | null>(null);
  const webClockRef = useRef<{ start: number; totalSec: number } | null>(null);
  const watchdogRef = useRef<number | null>(null);
  const bpmRef = useRef<number>(bpm);
  const fullRef = useRef<HTMLDivElement | null>(null);
  const preparedRef = useRef<{ key: string; built: LoopBuild } | null>(null);
  const metaRef = useRef<{ built: LoopBuild | null }>({ built: null });

  const tuning = useMemo(() => TUNINGS.find((t) => t.id === tuningId) ?? TUNINGS[0], [tuningId]);
  const tuning2 = useMemo(() => TUNINGS.find((t) => t.id === tuning2Id) ?? TUNINGS[0], [tuning2Id]);
  const strings1 = useMemo(() => buildStrings(parseInt(layout, 10), tuning), [layout, tuning]);
  const strings2 = useMemo(() => buildStrings(parseInt(layout, 10), tuning2), [layout, tuning2]);
  const groove = GROOVES.find((g) => g.id === grooveId) ?? GROOVES[0];
  const effGroove2 = linkGroove2 ? grooveId : groove2Id;
  const groove2 = GROOVES.find((g) => g.id === effGroove2) ?? groove;
  const playStage: StageId = stage === "free" ? "full" : stage;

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
    return ctx;
  }, []);

  const pluck = useCallback(
    (spec: StringSpec, board: 1 | 2 = 1) => {
      const key = board + "-" + spec.id;
      const nowMs = Date.now();
      if (nowMs - (lastTapRef.current[key] ?? 0) < 45) return;
      lastTapRef.current[key] = nowMs;
      const t = board === 2 ? tuning2 : tuning;
      const r = board === 2 ? rootPitch2 : rootPitch;
      const v = board === 2 ? voice2 : voice1;
      const { freq, noteName } = stringFreq(t, r, spec);
      const ctx = ensureAudio();
      try {
        const ck = "r" + getReferenceHz().toFixed(1) + "-" + freq.toFixed(2) + "-" + (seseOn ? 1 : 0) + "-" + loudness + "-" + v;
        let url = wavCacheRef.current[ck];
        if (!url) {
          url = buildPluckWavUrl(freq, seseOn, loudness, v);
          wavCacheRef.current[ck] = url;
        }
        const a = new Audio(url);
        a.volume = 1;
        const pr = a.play();
        if (pr && typeof pr.catch === "function") pr.catch(() => {});
      } catch {
        if (ctx) {
          const now = ctx.currentTime;
          const osc = ctx.createOscillator();
          const g = ctx.createGain();
          osc.frequency.setValueAtTime(freq, now);
          g.gain.setValueAtTime(0.6, now);
          g.gain.exponentialRampToValueAtTime(0.001, now + 1.2);
          osc.connect(g);
          g.connect(ctx.destination);
          osc.start(now);
          osc.stop(now + 1.25);
        }
      }
      const stamp = Date.now();
      const setter = board === 2 ? setActive2 : setActive1;
      setter((prev) => ({ ...prev, [spec.id]: stamp }));
      setLastPlayed(
        "Ngoni " + board + " · " + (spec.side === "L" ? "Left" : "Right") + " hand string " + (spec.rank + 1) + " · " + noteName
      );
      window.setTimeout(() => {
        setter((prev) => {
          if (prev[spec.id] !== stamp) return prev;
          const next = { ...prev };
          delete next[spec.id];
          return next;
        });
      }, 220);
    },
    [tuning, tuning2, rootPitch, rootPitch2, voice1, voice2, seseOn, loudness, ensureAudio]
  );

  const stopAudio = useCallback(() => {
    playSessionRef.current += 1;
    if (watchdogRef.current !== null) {
      window.clearTimeout(watchdogRef.current);
      watchdogRef.current = null;
    }
    if (songAudioRef.current) {
      songAudioRef.current.pause();
      songAudioRef.current = null;
    }
    if (songAudioElRef.current && !songAudioElRef.current.paused) songAudioElRef.current.pause();
    if (webSrcRef.current) {
      try {
        webSrcRef.current.stop();
        webSrcRef.current.disconnect();
      } catch {
        // ignore
      }
      webSrcRef.current = null;
    }
    webClockRef.current = null;
    setPlaying(false);
    setAudioStatus("");
  }, []);

  const loopKey = [
    grooveId, effGroove2, playStage, layout, tuning.id, rootPitch, voice1, tuning2.id, rootPitch2, voice2,
    seseOn ? 1 : 0, loudness, leadVol, accompVol, percVol, "r" + referenceHz.toFixed(1),
  ].join("|");

  const buildNow = useCallback(
    (loud: LoudnessMode, lv: number, av: number, pv: number): LoopBuild =>
      buildGrooveLoop(
        groove, groove2, playStage, strings1, tuning, rootPitch, voice1,
        strings2, tuning2, rootPitch2, voice2, seseOn, loud, lv / 100, av / 100, pv / 100
      ),
    [groove, groove2, playStage, strings1, tuning, rootPitch, voice1, strings2, tuning2, rootPitch2, voice2, seseOn, referenceHz]
  );

  // Pre-render the groove loop in the background so Play starts instantly
  useEffect(() => {
    if (appMode !== "teacher") return;
    if (preparedRef.current?.key === loopKey) return;
    const timer = window.setTimeout(() => {
      const built = buildNow(loudness, leadVol, accompVol, percVol);
      const prev = preparedRef.current;
      if (prev && prev.built.url !== metaRef.current.built?.url) URL.revokeObjectURL(prev.built.url);
      preparedRef.current = { key: loopKey, built };
      setPreparedUrl(built.url);
    }, 15);
    return () => window.clearTimeout(timer);
  }, [appMode, loopKey, buildNow, loudness, leadVol, accompVol, percVol]);

  const startLoop = useCallback(
    (loud: LoudnessMode, lv: number, av: number, pv: number) => {
      const ctx = ensureAudio();
      void unlockAudioFromGesture(ctx);
      const playSession = ++playSessionRef.current;
      let built: LoopBuild;
      const key = [
        grooveId, effGroove2, playStage, layout, tuning.id, rootPitch, voice1, tuning2.id, rootPitch2, voice2,
        seseOn ? 1 : 0, loud, lv, av, pv, "r" + getReferenceHz().toFixed(1),
      ].join("|");
      if (preparedRef.current && preparedRef.current.key === key) {
        built = preparedRef.current.built;
      } else {
        built = buildNow(loud, lv, av, pv);
        preparedRef.current = { key, built };
        setPreparedUrl(built.url);
      }
      if (watchdogRef.current !== null) {
        window.clearTimeout(watchdogRef.current);
        watchdogRef.current = null;
      }
      if (webSrcRef.current) {
        try {
          webSrcRef.current.stop();
          webSrcRef.current.disconnect();
        } catch {
          // ignore
        }
        webSrcRef.current = null;
      }
      webClockRef.current = null;
      metaRef.current = { built };

      const fallback = () => {
        if (webSrcRef.current) {
          try {
            webSrcRef.current.stop();
            webSrcRef.current.disconnect();
          } catch {
            // ignore
          }
          webSrcRef.current = null;
          webClockRef.current = null;
        }
        const audio = songAudioElRef.current ?? new Audio(built.url);
        if (audio.getAttribute("src") !== built.url) {
          audio.src = built.url;
          audio.load();
        }
        audio.loop = true;
        audio.muted = false;
        audio.volume = 1;
        songAudioRef.current = audio;
        const pr = audio.play();
        if (pr && typeof pr.then === "function") {
          pr.then(() => {
            if (songAudioRef.current !== audio) return;
            setAudioStatus("Seamless loop");
            const rate = Math.max(0.35, Math.min(2.2, bpmRef.current / BASE_BPM));
            if (audio.readyState >= 2 && Math.abs(rate - 1) > 0.02) {
              try {
                audio.playbackRate = rate;
              } catch {
                // ignore
              }
            }
          }).catch(() => setAudioStatus("Tap the player below"));
        }
      };

      if (songAudioElRef.current && !songAudioElRef.current.paused) songAudioElRef.current.pause();
      songAudioRef.current = null;

      const startWeb = (): boolean => {
        if (!ctx || ctx.state !== "running" || playSession !== playSessionRef.current) return false;
        try {
          const buf = ctx.createBuffer(1, built.pcm.length, built.sampleRate);
          buf.getChannelData(0).set(built.pcm);
          const src = ctx.createBufferSource();
          src.buffer = buf;
          src.loop = true;
          src.loopStart = 0;
          src.loopEnd = buf.duration;
          src.playbackRate.value = Math.max(0.35, Math.min(2.2, bpmRef.current / BASE_BPM));
          src.connect(ctx.destination);
          src.start(0);
          webSrcRef.current = src;
          webClockRef.current = { start: ctx.currentTime, totalSec: buf.duration };
          setAudioStatus("Gapless loop");
          const t0 = ctx.currentTime;
          watchdogRef.current = window.setTimeout(() => {
            watchdogRef.current = null;
            if (webSrcRef.current !== src) return;
            if (ctx.state !== "running" || ctx.currentTime - t0 < 0.05) fallback();
          }, 350);
          return true;
        } catch {
          return false;
        }
      };

      if (ctx && ctx.state === "running" && startWeb()) {
        // started immediately
      } else if (ctx) {
        void unlockAudioContext(ctx).then((ok) => {
          if (playSession !== playSessionRef.current) return;
          if (ok && startWeb()) return;
          fallback();
        });
      } else {
        fallback();
      }
    },
    [ensureAudio, grooveId, effGroove2, playStage, layout, tuning, rootPitch, voice1, tuning2, rootPitch2, voice2, seseOn, buildNow, referenceHz]
  );

  const togglePlay = useCallback(() => {
    if (playing) {
      stopAudio();
      return;
    }
    startLoop(loudness, leadVol, accompVol, percVol);
    setStepIdx(0);
    setPlaying(true);
  }, [playing, stopAudio, startLoop, loudness, leadVol, accompVol, percVol]);

  const restartIfPlaying = (loud: LoudnessMode, lv: number, av: number, pv: number) => {
    if (playing) startLoop(loud, lv, av, pv);
  };

  useEffect(() => {
    wavCacheRef.current = {};
    if (playing) startLoop(loudness, leadVol, accompVol, percVol);
    // Live-retune a running groove without requiring Stop/Play.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [referenceHz]);

  const cycleLoudness = () => {
    const next: LoudnessMode = loudness === "normal" ? "loud" : loudness === "loud" ? "max" : "normal";
    setLoudness(next);
    restartIfPlaying(next, leadVol, accompVol, percVol);
  };

  const setMix = (lv: number, av: number, pv: number) => {
    setLeadVol(lv);
    setAccompVol(av);
    setPercVol(pv);
    restartIfPlaying(loudness, lv, av, pv);
  };

  useEffect(() => {
    bpmRef.current = bpm;
    if (!playing) return;
    const rate = Math.max(0.35, Math.min(2.2, bpm / BASE_BPM));
    if (webSrcRef.current) {
      try {
        webSrcRef.current.playbackRate.value = rate;
      } catch {
        // ignore
      }
    }
    const el = songAudioRef.current;
    if (el && el.readyState >= 2 && !el.paused && el.currentTime > 0 && Math.abs(el.playbackRate - rate) > 0.02) {
      try {
        el.playbackRate = rate;
      } catch {
        // ignore
      }
    }
  }, [bpm, playing]);

  // Light strings in time with the audio clock
  useEffect(() => {
    if (!playing) return;
    let last = -1;
    let fallbackSec = 0;
    let lastTick = Date.now();
    const id = window.setInterval(() => {
      const nowMs = Date.now();
      const dt = Math.min(0.15, (nowMs - lastTick) / 1000);
      lastTick = nowMs;
      const built = metaRef.current.built;
      if (!built || built.leadSteps.length === 0) return;
      const rate = Math.max(0.35, Math.min(2.2, bpmRef.current / BASE_BPM));
      fallbackSec += dt * rate;
      let clock = fallbackSec;
      const audio = songAudioRef.current;
      if (audio && !audio.paused && audio.currentTime > 0) clock = audio.currentTime;
      else if (webSrcRef.current && webClockRef.current && audioCtxRef.current) {
        clock = ((audioCtxRef.current.currentTime - webClockRef.current.start) * rate) % webClockRef.current.totalSec;
      }
      const total = built.leadSteps.length;
      const idx = Math.floor(clock / built.stepSec) % total;
      if (idx === last) return;
      last = idx;
      setStepIdx(idx);
      const flash = (ranks: number[], setter: (fn: (p: Record<string, number>) => Record<string, number>) => void) => {
        const stamp = Date.now();
        for (const r of ranks) {
          const sid = "s" + r;
          setter((a) => ({ ...a, [sid]: stamp }));
          window.setTimeout(() => {
            setter((a) => {
              if (a[sid] !== stamp) return a;
              const nx = { ...a };
              delete nx[sid];
              return nx;
            });
          }, 200);
        }
      };
      if (leadVol > 0) flash(built.leadSteps[idx] ?? [], setActive1);
      if (accompVol > 0) flash(built.accompSteps[idx] ?? [], setActive2);
    }, 30);
    return () => window.clearInterval(id);
  }, [playing, leadVol, accompVol]);

  useEffect(() => {
    const onKey = (e: globalThis.KeyboardEvent) => {
      if (e.repeat || e.metaKey || e.ctrlKey || e.altKey) return;
      const m = strings1.find((s) => s.shortcut === e.key);
      if (m) pluck(m, 1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [strings1, pluck]);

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
      if (watchdogRef.current !== null) window.clearTimeout(watchdogRef.current);
      if (songAudioRef.current) songAudioRef.current.pause();
      if (webSrcRef.current) {
        try {
          webSrcRef.current.stop();
        } catch {
          // ignore
        }
      }
    };
  }, []);

  // Targets (cyan) = next strings to play in the teaching stage
  const targets1 = useMemo(() => {
    const s = new Set<string>();
    if (appMode !== "teacher" || stage === "free") return s;
    const built = metaRef.current.built;
    const steps = built && playing ? built.leadSteps : null;
    const total = groove.steps.length;
    const idx = playing ? (stepIdx + 1) % total : 0;
    let ranks: number[];
    if (steps) ranks = steps[idx % steps.length] ?? [];
    else {
      for (let k = 0; k < total; k++) {
        const j = (idx + k) % total;
        const r = filterStage(groove.steps[j].lead.map((x) => x % strings1.length), playStage, strings1);
        if (r.length > 0) {
          ranks = r;
          for (const x of ranks) s.add("s" + x);
          return s;
        }
      }
      ranks = [];
    }
    for (const r of ranks) s.add("s" + r);
    return s;
  }, [appMode, stage, playing, stepIdx, groove, strings1, playStage]);

  const targets2 = useMemo(() => {
    const s = new Set<string>();
    if (appMode !== "teacher" || stage === "free") return s;
    const built = metaRef.current.built;
    const total = groove2.steps.length;
    const idx = playing ? (stepIdx + 1) % total : 0;
    if (built && playing) {
      for (const r of built.accompSteps[idx % built.accompSteps.length] ?? []) s.add("s" + r);
      return s;
    }
    for (let k = 0; k < total; k++) {
      const j = (idx + k) % total;
      const r = filterStage(groove2.steps[j].accomp.map((x) => x % strings2.length), playStage, strings2);
      if (r.length > 0) {
        for (const x of r) s.add("s" + x);
        return s;
      }
    }
    return s;
  }, [appMode, stage, playing, stepIdx, groove2, strings2, playStage]);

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

  const viewToggle = (
    <div style={{ display: "inline-flex", gap: 6, flexWrap: "wrap" }}>
      <button type="button" onClick={() => setView("triangle")} style={btn(view === "triangle", "#B45309", "#F59E0B")}>
        Triangle Thumb Layout (Kalimba-style)
      </button>
      <button type="button" onClick={() => setView("harp")} style={btn(view === "harp", "#92400E", "#D97706")}>
        Calabash Harp View
      </button>
    </div>
  );

  const loudLabel = loudness === "max" ? "Vol: MAX" : loudness === "loud" ? "Vol: Loud" : "Vol: Normal";

  const teacher = appMode === "teacher";
  const showDual = teacher && dualBoards;

  const boards = (
    <div
      style={{
        display: "grid",
        gridTemplateColumns: showDual ? "repeat(auto-fit, minmax(300px, 1fr))" : "1fr",
        gap: 12,
        justifyItems: "center",
      }}
    >
      <div style={{ width: "100%", maxWidth: view === "triangle" ? 820 : 560 }}>
        <NgoniBoard
          board={1}
          view={view}
          strings={strings1}
          tuning={tuning}
          root={rootPitch}
          active={active1}
          otherActive={teacher && !dualBoards ? active2 : undefined}
          targets={targets1}
          activeColor="#F5B72E"
          otherColor="#A855F7"
          sese={seseOn}
          title={teacher ? "Ngoni 1 · Lead" : "Kamele Ngoni"}
          onPluck={pluck}
        />
      </div>
      {showDual && (
        <div style={{ width: "100%", maxWidth: view === "triangle" ? 820 : 560 }}>
          <NgoniBoard
            board={2}
            view={view}
            strings={strings2}
            tuning={tuning2}
            root={rootPitch2}
            active={active2}
            targets={targets2}
            activeColor="#A855F7"
            sese={seseOn}
            title="Ngoni 2 · Accompaniment"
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
          overflow: "hidden",
          touchAction: "none",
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
          <button type="button" onClick={() => setView(view === "triangle" ? "harp" : "triangle")} style={{ ...btn(false, "", ""), minHeight: 34 }}>
            {view === "triangle" ? "Harp View" : "Triangle"}
          </button>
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
        <audio ref={songAudioElRef} playsInline loop preload="auto" src={preparedUrl || undefined} style={{ display: "none" }} />
      </div>
    );
  }

  return (
    <Page title="Playable Ngoni" summary="A playable West African Kamele Ngoni and Donso Ngoni with a thumb-friendly triangle layout, authentic tunings, and a teacher and groove station." width="wide">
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
            onClick={() => {
              stopAudio();
              setAppMode("player");
            }}
            style={{ ...btn(appMode === "player", "#B45309", "#F59E0B"), fontSize: 14, padding: "8px 16px" }}
          >
            Solo Player Mode
          </button>
          <button type="button" onClick={() => setAppMode("teacher")} style={{ ...btn(teacher, "#0891B2", "#06B6D4"), fontSize: 14, padding: "8px 16px" }}>
            Teacher &amp; Groove Station
          </button>
        </div>
        <button type="button" onClick={() => setSideways(true)} style={btn(false, "", "")}>
          Play Sideways (Full Screen)
        </button>
      </div>

      <Section
        heading={teacher ? "Ngoni Teacher & Groove Station" : "Solo Ngoni Player"}
        caption={tuning.label + " · Root " + rootPitch + " · " + lastPlayed}
      >
        <div style={{ marginBottom: 12 }}>{viewToggle}</div>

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
            <Select label="String Layout" value={layout} onChange={(v: string) => setLayout(v as LayoutId)} options={LAYOUT_OPTIONS} />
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
            <Select label="Sound Voice" value={voice1} onChange={(v: string) => setVoice1(v as VoiceId)} options={VOICE_OPTIONS} />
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
                {playing ? "■ STOP" + (audioStatus ? " (" + audioStatus + ")" : "") : "▶ PLAY " + groove.label.toUpperCase()}
              </button>
              <div style={{ display: "inline-flex", alignItems: "center", gap: 6, padding: "5px 8px", borderRadius: 10, background: theme.bg.elevated, border: "1px solid " + theme.border.strong, color: theme.text.primary, fontSize: 13, fontWeight: 700 }}>
                <button type="button" onClick={() => setBpm((b) => Math.max(50, b - 5))} style={btn(false, "", "")}>
                  − Slower
                </button>
                <span style={{ minWidth: 64, textAlign: "center" }}>{bpm} BPM</span>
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
              <audio
                ref={songAudioElRef}
                controls
                playsInline
                loop
                preload="auto"
                src={preparedUrl || undefined}
                onPlay={() => {
                  if (webSrcRef.current) {
                    try {
                      webSrcRef.current.stop();
                      webSrcRef.current.disconnect();
                    } catch {
                      // ignore
                    }
                    webSrcRef.current = null;
                    webClockRef.current = null;
                  }
                  songAudioRef.current = songAudioElRef.current;
                  if (!metaRef.current.built && preparedRef.current) metaRef.current = { built: preparedRef.current.built };
                  setPlaying(true);
                }}
                onPause={() => {
                  if (songAudioRef.current === songAudioElRef.current) setPlaying(false);
                }}
                style={{ height: 36, maxWidth: 240 }}
              />
            </div>

            <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginBottom: 10 }}>
              {GROOVES.map((g) => (
                <button
                  key={g.id}
                  type="button"
                  onClick={() => {
                    stopAudio();
                    setGrooveId(g.id);
                    if (linkGroove2) setGroove2Id(g.id);
                    setBpm(g.defaultBpm);
                    setStepIdx(0);
                  }}
                  style={btn(grooveId === g.id, "#B45309", "#F59E0B")}
                >
                  {g.label} ({g.meter})
                </button>
              ))}
            </div>
            <div style={{ color: theme.text.secondary, fontSize: 13, marginBottom: 10 }}>{groove.about}</div>

            <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginBottom: 12 }}>
              {STAGE_OPTIONS.map((s) => (
                <button
                  key={s.value}
                  type="button"
                  onClick={() => {
                    stopAudio();
                    setStage(s.value);
                    setStepIdx(0);
                  }}
                  style={btn(stage === s.value, "#0E7490", "#06B6D4")}
                >
                  {s.label}
                </button>
              ))}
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
                <div style={{ fontWeight: 800, color: "#D97706", marginBottom: 6 }}>Ngoni 1 · Lead · {leadVol}%</div>
                <PercentSlider aria-label="Ngoni 1 Lead volume" min={0} max={100} value={leadVol} onChange={(next) => setMix(next, accompVol, percVol)} accentColor="#D97706" />
                <Select label="String Layout" value={layout} onChange={(v: string) => setLayout(v as LayoutId)} options={LAYOUT_OPTIONS} />
                <Select label="Ngoni 1 Tuning" value={tuningId} onChange={(v: string) => setTuningId(v)} options={TUNINGS.map((t) => ({ value: t.id, label: t.label }))} />
                <Select label="Ngoni 1 Root" value={rootPitch} onChange={(v: string) => setRootPitch(v)} options={ROOT_OPTIONS} />
                <Select label="Ngoni 1 Sound" value={voice1} onChange={(v: string) => setVoice1(v as VoiceId)} options={VOICE_OPTIONS} />
              </div>
              <div>
                <div style={{ fontWeight: 800, color: "#A855F7", marginBottom: 6 }}>Ngoni 2 · Accompaniment · {accompVol}%</div>
                <PercentSlider aria-label="Ngoni 2 Accompaniment volume" min={0} max={100} value={accompVol} onChange={(next) => setMix(leadVol, next, percVol)} accentColor="#A855F7" />
                <Select
                  label="Ngoni 2 Groove (cross-tuning interlock)"
                  value={linkGroove2 ? "__link" : groove2Id}
                  onChange={(v: string) => {
                    stopAudio();
                    if (v === "__link") {
                      setLinkGroove2(true);
                      setGroove2Id(grooveId);
                    } else {
                      setLinkGroove2(false);
                      setGroove2Id(v);
                    }
                  }}
                  options={[{ value: "__link", label: "Same groove as Ngoni 1" }, ...GROOVES.map((g) => ({ value: g.id, label: g.label }))]}
                />
                <Select label="Ngoni 2 Tuning" value={tuning2Id} onChange={(v: string) => setTuning2Id(v)} options={TUNINGS.map((t) => ({ value: t.id, label: t.label }))} />
                <Select label="Ngoni 2 Root" value={rootPitch2} onChange={(v: string) => setRootPitch2(v)} options={ROOT_OPTIONS} />
                <Select label="Ngoni 2 Sound" value={voice2} onChange={(v: string) => setVoice2(v as VoiceId)} options={VOICE_OPTIONS} />
              </div>
              <div>
                <div style={{ fontWeight: 800, color: theme.text.primary, marginBottom: 6 }}>Calabash / Djembe · {percVol}%</div>
                <PercentSlider aria-label="Calabash Djembe volume" min={0} max={100} value={percVol} onChange={(next) => setMix(leadVol, accompVol, next)} accentColor="#10B981" />
                <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginTop: 10 }}>
                  <button type="button" onClick={() => setDualBoards(true)} style={btn(dualBoards, "#7C3AED", "#A855F7")}>
                    2 Separate Ngonis
                  </button>
                  <button type="button" onClick={() => setDualBoards(false)} style={btn(!dualBoards, "#7C3AED", "#A855F7")}>
                    1 Board
                  </button>
                </div>
                <div style={{ color: theme.text.secondary, fontSize: 12, marginTop: 10 }}>
                  Gold = Ngoni 1 playing · Purple = Ngoni 2 playing · Cyan = next string to play
                </div>
              </div>
            </div>
          </>
        )}

        {boards}

        <div style={{ color: theme.text.secondary, fontSize: 13, marginTop: 10 }}>
          Strings alternate between the left hand (L) and right hand (R), with the lowest bass string in the center. Tap the bars or press keys 1 2 3 4 5 6 7 8 9 0 - = on a keyboard.
        </div>
      </Section>

      <Section>
        <div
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
            <span style={{ color: theme.text.secondary, fontSize: 12, fontWeight: 700 }}>
              {studyOpen ? "Hide" : "Show"}
            </span>
          </button>
          {studyOpen && (
            <div style={{ padding: "0 12px 12px", display: "grid", gap: 14 }}>
              {STUDY_PIECES.map((piece) => (
                <div key={piece.id}>
                  <div style={{ fontSize: 13, fontWeight: 800, color: "#D97706", marginBottom: 4 }}>{piece.heading}</div>
                  <div style={{ color: theme.text.secondary, fontSize: 12.5, lineHeight: 1.45, marginBottom: 8 }}>{piece.intro}</div>
                  <ol style={{ margin: 0, paddingLeft: 18, display: "grid", gap: 8 }}>
                    {piece.videos.map((video) => (
                      <li key={video.url} style={{ color: theme.text.primary, fontSize: 13, lineHeight: 1.45 }}>
                        <a
                          href={video.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          style={{ color: "#F59E0B", fontWeight: 800, textDecoration: "underline" }}
                        >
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
          )}
        </div>
      </Section>
    </Page>
  );
}
