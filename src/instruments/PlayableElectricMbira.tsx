import {
  useState,
  useEffect,
  useRef,
  useMemo,
  useCallback,
  useGrokTheme,
  CSSProperties,
  PointerEvent as CanvasPointerEvent,
  ChangeEvent,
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
  loadInstrumentState,
  useDebouncedInstrumentPersist,
} from "../lib/instrumentStorage";

// ============================================================================
// CHRIS BERRY 37-KEY SPLIT-BODY ELECTRIC MBIRA
// Modeled directly from HD reference frames of his demo (ks1cTHeEzvk):
// - Vertically split oiled mahogany hardwood body with central bottom U-arch
//   and right-side pinky sound/finger hole
// - 7-bolt forged steel bridge crossbar (4 left / 3 right) & back split plate
// - 37 double-thick flared forged steel tines:
//     Left Half (22 keys -> Bass Amp / Mid): 8 Bass + 7 Lower-Mid + 7 Upper-Mid
//     Right Half (15 keys -> Guitar Amp / Lead): 15 Lead/Treble tines
// - Dual-channel Web Audio stereo amp chain (Bass Amp + Guitar Amp)
// ============================================================================

type RegisterId = "bass" | "mid" | "lead";
type TuningId = "g_nyamaropa" | "c_mahororo" | "e_mavembe" | "g_chromatic";
type LabelMode = "clean" | "notes" | "keys";
type MidRouting = "bass" | "both" | "guitar";

interface TineSpec {
  id: string;
  index: number;
  side: "left" | "right";
  register: RegisterId;
  tier: "bass" | "lowMid" | "upMid" | "leadInner" | "leadFan";
  tierOrder: number;
  xTop: number;
  xTip: number;
  yTop: number;
  yTip: number;
  topW: number;
  tipW: number;
  zIndex: number;
  hotkey?: string;
  isExtended: boolean;
  patinaSeed: number;
}

interface TuningPreset {
  id: TuningId;
  name: string;
  rootLabel: string;
  description: string;
  midi: number[];
}

interface GrooveStep {
  pulse: number;
  tines: string[];
  vel?: number;
}

interface GroovePreset {
  id: string;
  name: string;
  tuning: TuningId;
  bpm: number;
  description: string;
  steps: GrooveStep[];
}

const NOTE_NAMES = ["C", "C#", "D", "Eb", "E", "F", "F#", "G", "Ab", "A", "Bb", "B"];

function midiToNoteName(midiFloat: number): string {
  const rounded = Math.round(midiFloat);
  const name = NOTE_NAMES[((rounded % 12) + 12) % 12];
  const octave = Math.floor(rounded / 12) - 1;
  return name + String(octave);
}

function midiToFreq(midiFloat: number, transposeSemis: number): number {
  return midiToHz(midiFloat + transposeSemis);
}

// ============================================================================
// PHYSICAL 37-KEY GEOMETRY (ViewBox 940 x 650)
// ============================================================================

function buildTineSpecs(): TineSpec[] {
  const specs: TineSpec[] = [];
  let idx = 0;

  // 1) LEFT BASS TIER (8 keys: B1..B8)
  const bassHotkeys = ["z", "x", "c", "v", "b", "n", "m", ","];
  for (let i = 0; i < 8; i++) {
    const t = i / 7;
    const xTop = 128 + i * 54.5;
    const fanOffset = (t - 0.55) * 18;
    const xTip = xTop + fanOffset;
    const yTip = 412 + i * 19.5 + (i >= 6 ? (i - 5) * 8 : 0);
    specs.push({
      id: "B" + String(i + 1),
      index: idx++,
      side: "left",
      register: "bass",
      tier: "bass",
      tierOrder: i,
      xTop,
      xTip,
      yTop: 62,
      yTip,
      topW: 11.5,
      tipW: 27 + (i >= 6 ? 3 : 0),
      zIndex: 10 + i,
      hotkey: bassHotkeys[i],
      isExtended: i < 2 || i === 7,
      patinaSeed: (i * 37 + 11) % 100,
    });
  }

  // 2) LEFT LOWER-MID TIER (7 keys: M1..M7)
  const midHotkeys = ["a", "s", "d", "f", "g", "h", "j"];
  for (let i = 0; i < 7; i++) {
    const t = i / 6;
    const xTop = 152 + i * 53.5;
    const fanOffset = (t - 0.5) * 14;
    const xTip = xTop + fanOffset;
    const yTip = 338 + i * 15.5;
    specs.push({
      id: "M" + String(i + 1),
      index: idx++,
      side: "left",
      register: "mid",
      tier: "lowMid",
      tierOrder: i,
      xTop,
      xTip,
      yTop: 60,
      yTip,
      topW: 10.5,
      tipW: 24.5,
      zIndex: 20 + i,
      hotkey: midHotkeys[i],
      isExtended: i === 0 || i === 6,
      patinaSeed: (i * 53 + 29) % 100,
    });
  }

  // 3) LEFT UPPER-MID "KEYBOARD" TIER (7 keys: K1..K7)
  const kbHotkeys = ["q", "w", "e", "r", "t", "y", "u"];
  for (let i = 0; i < 7; i++) {
    const t = i / 6;
    const xTop = 136 + i * 53.5;
    const fanOffset = (t - 0.6) * 20;
    const xTip = xTop + fanOffset;
    const yTip = 278 + i * 13.5;
    specs.push({
      id: "K" + String(i + 1),
      index: idx++,
      side: "left",
      register: "mid",
      tier: "upMid",
      tierOrder: i,
      xTop,
      xTip,
      yTop: 58,
      yTip,
      topW: 10,
      tipW: 23,
      zIndex: 30 + i,
      hotkey: kbHotkeys[i],
      isExtended: i >= 2,
      patinaSeed: (i * 41 + 67) % 100,
    });
  }

  // 4) RIGHT LEAD GUITAR / TREBLE HALF (15 keys: R1..R15)
  const leadHotkeys = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "0", "-", "=", "i", "o", "p"];
  const rightLengths = [
    422, 356, 402, 342, 384, 328, 364, 314,
    346, 332, 318, 304, 290, 275, 258,
  ];

  for (let i = 0; i < 15; i++) {
    const t = i / 14;
    const isShortUpper = i < 8 && i % 2 === 1;
    const xTop = 562 + i * 17.8;
    const fanOut = t * t * 34 - (i === 0 ? 4 : 0);
    const xTip = xTop + fanOut;
    const yTip = rightLengths[i];
    specs.push({
      id: "R" + String(i + 1),
      index: idx++,
      side: "right",
      register: "lead",
      tier: isShortUpper ? "leadInner" : "leadFan",
      tierOrder: i,
      xTop,
      xTip,
      yTop: 62,
      yTip,
      topW: isShortUpper ? 7.8 : 8.5,
      tipW: isShortUpper ? 15.5 : (i < 6 ? 19 : 16.5 - (i - 6) * 0.25),
      zIndex: isShortUpper ? 35 + i : 15 + i,
      hotkey: leadHotkeys[i],
      isExtended: i >= 9,
      patinaSeed: (i * 29 + 73) % 100,
    });
  }

  return specs;
}

const TINE_SPECS: TineSpec[] = buildTineSpecs();
const TINE_MAP: Record<string, TineSpec> = Object.fromEntries(TINE_SPECS.map((t) => [t.id, t]));

// ============================================================================
// TUNING PRESETS
// ============================================================================

const TUNING_PRESETS: TuningPreset[] = [
  {
    id: "g_nyamaropa",
    name: "G Nyamaropa Extended",
    rootLabel: "G (Nyamaropa)",
    description: "Traditional G Nyamaropa 21-key core + inferred sub-bass & extended high lead register.",
    midi: [
      43.05, 42.0, 40.0, 38.05, 36.0, 35.0, 33.0, 31.05,
      55.05, 54.0, 52.0, 50.05, 48.0, 47.0, 45.0,
      67.05, 66.0, 64.0, 62.05, 60.0, 59.0, 57.0,
      59.0, 62.05, 64.0, 66.0, 67.05, 69.0, 71.0, 72.0, 74.05, 76.0, 78.0, 79.05, 81.0, 83.0, 86.05,
    ],
  },
  {
    id: "c_mahororo",
    name: "C Mahororo Extended",
    rootLabel: "C (Mahororo)",
    description: "Warm C-root mode with deep bass roots and bright guitar-amp lead range.",
    midi: [
      48.0, 47.0, 45.0, 43.05, 41.0, 40.0, 38.0, 36.0,
      60.0, 59.0, 57.0, 55.05, 53.0, 52.0, 50.0,
      72.0, 71.0, 69.0, 67.05, 65.0, 64.0, 62.0,
      64.0, 67.05, 69.0, 71.0, 72.0, 74.0, 76.0, 77.0, 79.05, 81.0, 83.0, 84.0, 86.0, 88.0, 91.05,
    ],
  },
  {
    id: "e_mavembe",
    name: "E Mavembe / Gandanga",
    rootLabel: "E (Mavembe)",
    description: "Hypnotic minor-inflected Mavembe/Gandanga scale across all 3 electric registers.",
    midi: [
      47.0, 45.0, 43.0, 41.08, 40.0, 38.0, 36.0, 33.0,
      59.0, 57.0, 55.0, 53.08, 52.0, 50.0, 48.0,
      71.0, 69.0, 67.0, 65.08, 64.0, 62.0, 60.0,
      60.0, 64.0, 65.08, 67.0, 69.0, 71.0, 72.0, 74.0, 76.0, 77.08, 79.0, 81.0, 83.0, 84.0, 88.0,
    ],
  },
  {
    id: "g_chromatic",
    name: "G Chromatic Electric",
    rootLabel: "G (Chromatic Ext.)",
    description: "Traditional G bass & mid core with chromatic color tones on extended upper/lead keys for Afro-funk & jazz.",
    midi: [
      43.0, 41.0, 40.0, 38.0, 36.0, 34.0, 33.0, 31.0,
      55.0, 53.0, 52.0, 50.0, 48.0, 46.0, 45.0,
      67.0, 65.0, 64.0, 63.0, 61.0, 58.0, 57.0,
      59.0, 62.0, 63.0, 65.0, 67.0, 69.0, 70.0, 72.0, 74.0, 75.0, 77.0, 79.0, 81.0, 82.0, 86.0,
    ],
  },
];

// ============================================================================
// 3-REGISTER STUDIO DEMO GROOVES (48-pulse cycles)
// ============================================================================

const GROOVE_PRESETS: GroovePreset[] = [
  {
    id: "electric_nyamaropa",
    name: "Electric Nyamaropa (3-Register)",
    tuning: "g_nyamaropa",
    bpm: 112,
    description: "48-pulse interlocking Shona cycle: deep Bass Amp roots, Mid Keyboard comping, and singing Guitar Amp lead.",
    steps: [
      { pulse: 0, tines: ["B8", "K1", "R5"], vel: 1.0 },
      { pulse: 2, tines: ["R9"], vel: 0.78 },
      { pulse: 3, tines: ["M4", "R7"], vel: 0.85 },
      { pulse: 4, tines: ["B6"], vel: 0.85 },
      { pulse: 6, tines: ["K3", "R10"], vel: 0.9 },
      { pulse: 8, tines: ["B4", "R5"], vel: 0.82 },
      { pulse: 9, tines: ["M6", "R12"], vel: 0.92 },
      { pulse: 10, tines: ["K6"], vel: 0.75 },
      { pulse: 12, tines: ["B5", "K5", "R8"], vel: 1.0 },
      { pulse: 14, tines: ["R10"], vel: 0.8 },
      { pulse: 15, tines: ["M3", "R5"], vel: 0.85 },
      { pulse: 16, tines: ["B4"], vel: 0.88 },
      { pulse: 18, tines: ["K4", "R9"], vel: 0.9 },
      { pulse: 20, tines: ["B7", "R6"], vel: 0.82 },
      { pulse: 21, tines: ["M7", "R11"], vel: 0.9 },
      { pulse: 22, tines: ["K2"], vel: 0.76 },
      { pulse: 24, tines: ["B8", "K1", "R12"], vel: 1.0 },
      { pulse: 26, tines: ["R9"], vel: 0.82 },
      { pulse: 27, tines: ["M1", "R7"], vel: 0.85 },
      { pulse: 28, tines: ["B6"], vel: 0.84 },
      { pulse: 30, tines: ["K5", "R8"], vel: 0.92 },
      { pulse: 32, tines: ["B5", "R5"], vel: 0.84 },
      { pulse: 33, tines: ["M5", "R10"], vel: 0.88 },
      { pulse: 34, tines: ["K3"], vel: 0.76 },
      { pulse: 36, tines: ["B4", "K4", "R9"], vel: 1.0 },
      { pulse: 38, tines: ["R11"], vel: 0.82 },
      { pulse: 39, tines: ["M2", "R6"], vel: 0.86 },
      { pulse: 40, tines: ["B3"], vel: 0.88 },
      { pulse: 42, tines: ["K3", "R14"], vel: 0.94 },
      { pulse: 44, tines: ["B7", "R12"], vel: 0.86 },
      { pulse: 45, tines: ["M6", "R9"], vel: 0.9 },
      { pulse: 46, tines: ["K6"], vel: 0.78 },
    ],
  },
  {
    id: "king_of_me_funk",
    name: "Afro-Funk Electric Trio",
    tuning: "g_chromatic",
    bpm: 104,
    description: "Punchy bass-amp ostinato + staccato mid-register keyboard chops + soaring right-side guitar lead.",
    steps: [
      { pulse: 0, tines: ["B8", "M1", "R5"], vel: 1.0 },
      { pulse: 3, tines: ["K6", "R7"], vel: 0.86 },
      { pulse: 4, tines: ["B8"], vel: 0.78 },
      { pulse: 6, tines: ["B6", "R9"], vel: 0.92 },
      { pulse: 8, tines: ["M5"], vel: 0.8 },
      { pulse: 9, tines: ["K2", "R11"], vel: 0.94 },
      { pulse: 11, tines: ["B4"], vel: 0.82 },
      { pulse: 12, tines: ["B5", "M5", "R8"], vel: 1.0 },
      { pulse: 14, tines: ["R10"], vel: 0.84 },
      { pulse: 15, tines: ["K1", "R12"], vel: 0.9 },
      { pulse: 18, tines: ["B4", "M4", "R9"], vel: 0.92 },
      { pulse: 20, tines: ["K6"], vel: 0.76 },
      { pulse: 21, tines: ["R7"], vel: 0.88 },
      { pulse: 22, tines: ["B7"], vel: 0.85 },
      { pulse: 24, tines: ["B8", "M1", "R12"], vel: 1.0 },
      { pulse: 26, tines: ["R14"], vel: 0.88 },
      { pulse: 27, tines: ["K2", "R11"], vel: 0.9 },
      { pulse: 30, tines: ["B6", "M6", "R9"], vel: 0.92 },
      { pulse: 32, tines: ["R7"], vel: 0.82 },
      { pulse: 33, tines: ["K1", "R5"], vel: 0.88 },
      { pulse: 36, tines: ["B4", "M4", "R9"], vel: 1.0 },
      { pulse: 39, tines: ["K6", "R11"], vel: 0.9 },
      { pulse: 40, tines: ["B5"], vel: 0.85 },
      { pulse: 42, tines: ["M3", "R12"], vel: 0.92 },
      { pulse: 44, tines: ["B6"], vel: 0.86 },
      { pulse: 45, tines: ["K2", "R9"], vel: 0.88 },
    ],
  },
  {
    id: "mavembe_midnight",
    name: "Mavembe Stereo Delay",
    tuning: "e_mavembe",
    bpm: 118,
    description: "Hypnotic 48-pulse Mavembe cycle showcasing deep sub-bass warmth against stereo-delayed treble.",
    steps: [
      { pulse: 0, tines: ["B5", "K5", "R2"], vel: 1.0 },
      { pulse: 2, tines: ["R6"], vel: 0.8 },
      { pulse: 3, tines: ["M5", "R9"], vel: 0.9 },
      { pulse: 5, tines: ["B8"], vel: 0.85 },
      { pulse: 6, tines: ["K3", "R4"], vel: 0.88 },
      { pulse: 9, tines: ["M2", "R12"], vel: 0.92 },
      { pulse: 10, tines: ["B7"], vel: 0.82 },
      { pulse: 12, tines: ["B7", "K7", "R7"], vel: 1.0 },
      { pulse: 14, tines: ["R10"], vel: 0.84 },
      { pulse: 15, tines: ["M7", "R2"], vel: 0.86 },
      { pulse: 18, tines: ["B6", "K6", "R8"], vel: 0.9 },
      { pulse: 21, tines: ["M4", "R11"], vel: 0.9 },
      { pulse: 24, tines: ["B5", "K5", "R9"], vel: 1.0 },
      { pulse: 26, tines: ["R13"], vel: 0.86 },
      { pulse: 27, tines: ["M1", "R6"], vel: 0.88 },
      { pulse: 30, tines: ["B8", "K2", "R12"], vel: 0.94 },
      { pulse: 33, tines: ["M5", "R9"], vel: 0.88 },
      { pulse: 36, tines: ["B4", "K4", "R3"], vel: 1.0 },
      { pulse: 38, tines: ["R7"], vel: 0.82 },
      { pulse: 39, tines: ["M6", "R11"], vel: 0.9 },
      { pulse: 42, tines: ["B7", "K7", "R14"], vel: 0.95 },
      { pulse: 45, tines: ["M3", "R9"], vel: 0.9 },
    ],
  },
];

// ============================================================================
// DUAL-CHANNEL STEREO WEB AUDIO ENGINE (BASS AMP + GUITAR AMP)
// ============================================================================

interface AmpSettings {
  bassVol: number;
  bassDrive: number;
  bassTone: number;
  bassMute: boolean;
  guitarVol: number;
  guitarDrive: number;
  guitarDelay: number;
  guitarReverb: number;
  guitarMute: boolean;
  midRouting: MidRouting;
  stereoWidth: number;
  damping: number;
}

function makeDriveCurve(amount: number): Float32Array<ArrayBuffer> {
  const n = 256;
  const curve = new Float32Array(new ArrayBuffer(n * 4));
  const k = Math.max(0.5, amount * 42);
  for (let i = 0; i < n; i++) {
    const x = (i * 2) / n - 1;
    curve[i] = ((3 + k) * x * 20 * (Math.PI / 180)) / (Math.PI + k * Math.abs(x));
  }
  return curve;
}

function createStudioImpulse(ctx: AudioContext, durationSec: number, decay: number): AudioBuffer {
  const len = Math.floor(ctx.sampleRate * durationSec);
  const buf = ctx.createBuffer(2, len, ctx.sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const data = buf.getChannelData(ch);
    for (let i = 0; i < len; i++) {
      const env = Math.pow(1 - i / len, decay);
      data[i] = (Math.random() * 2 - 1) * env * 0.55;
    }
  }
  return buf;
}

class SplitElectricMbiraAudio {
  private ctx: AudioContext | null = null;
  private bassIn: GainNode | null = null;
  private bassDriveNode: WaveShaperNode | null = null;
  private bassLPF: BiquadFilterNode | null = null;
  private bassPan: StereoPannerNode | null = null;
  private bassOut: GainNode | null = null;
  private bassAnalyser: AnalyserNode | null = null;

  private gtrIn: GainNode | null = null;
  private gtrDriveNode: WaveShaperNode | null = null;
  private gtrDelayWet: GainNode | null = null;
  private gtrReverbWet: GainNode | null = null;
  private gtrPan: StereoPannerNode | null = null;
  private gtrOut: GainNode | null = null;
  private gtrAnalyser: AnalyserNode | null = null;

  private init(settings: AmpSettings): AudioContext {
    if (this.ctx) {
      if (this.ctx.state === "suspended" || (this.ctx.state as string) === "interrupted") {
        void resumeAudioContext(this.ctx);
      }
      return this.ctx;
    }
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new AudioCtx();
    this.ctx = ctx;

    const master = ctx.createGain();
    master.gain.value = 0.88;
    const limiter = ctx.createDynamicsCompressor();
    limiter.threshold.value = -3;
    limiter.ratio.value = 8;
    master.connect(limiter);
    limiter.connect(ctx.destination);

    // --- CHANNEL A: BASS AMP ---
    const bassIn = ctx.createGain();
    const bassLowShelf = ctx.createBiquadFilter();
    bassLowShelf.type = "lowshelf";
    bassLowShelf.frequency.value = 115;
    bassLowShelf.gain.value = 6.5;

    const bassLPF = ctx.createBiquadFilter();
    bassLPF.type = "lowpass";
    bassLPF.frequency.value = 1600;
    bassLPF.Q.value = 0.8;

    const bassDriveNode = ctx.createWaveShaper();
    bassDriveNode.oversample = "2x";

    const bassComp = ctx.createDynamicsCompressor();
    bassComp.threshold.value = -16;
    bassComp.knee.value = 12;
    bassComp.ratio.value = 4.5;
    bassComp.attack.value = 0.008;
    bassComp.release.value = 0.16;

    const bassPan = ctx.createStereoPanner();
    const bassOut = ctx.createGain();
    const bassAnalyser = ctx.createAnalyser();
    bassAnalyser.fftSize = 256;

    bassIn.connect(bassLowShelf);
    bassLowShelf.connect(bassLPF);
    bassLPF.connect(bassDriveNode);
    bassDriveNode.connect(bassComp);
    bassComp.connect(bassOut);
    bassOut.connect(bassAnalyser);
    bassAnalyser.connect(bassPan);
    bassPan.connect(master);

    this.bassIn = bassIn;
    this.bassLPF = bassLPF;
    this.bassDriveNode = bassDriveNode;
    this.bassPan = bassPan;
    this.bassOut = bassOut;
    this.bassAnalyser = bassAnalyser;

    // --- CHANNEL B: GUITAR AMP ---
    const gtrIn = ctx.createGain();
    const gtrHPF = ctx.createBiquadFilter();
    gtrHPF.type = "highpass";
    gtrHPF.frequency.value = 150;

    const gtrPresence = ctx.createBiquadFilter();
    gtrPresence.type = "peaking";
    gtrPresence.frequency.value = 1950;
    gtrPresence.Q.value = 1.1;
    gtrPresence.gain.value = 3.8;

    const gtrDriveNode = ctx.createWaveShaper();
    gtrDriveNode.oversample = "2x";

    const gtrDelay = ctx.createDelay(1.0);
    gtrDelay.delayTime.value = 0.24;
    const gtrDelayFb = ctx.createGain();
    gtrDelayFb.gain.value = 0.34;
    const gtrDelayWet = ctx.createGain();

    const gtrReverb = ctx.createConvolver();
    gtrReverb.buffer = createStudioImpulse(ctx, 1.45, 2.8);
    const gtrReverbWet = ctx.createGain();

    const gtrPan = ctx.createStereoPanner();
    const gtrOut = ctx.createGain();
    const gtrAnalyser = ctx.createAnalyser();
    gtrAnalyser.fftSize = 256;

    gtrIn.connect(gtrHPF);
    gtrHPF.connect(gtrPresence);
    gtrPresence.connect(gtrDriveNode);
    gtrDriveNode.connect(gtrOut);
    gtrDriveNode.connect(gtrDelay);
    gtrDelay.connect(gtrDelayFb);
    gtrDelayFb.connect(gtrDelay);
    gtrDelay.connect(gtrDelayWet);
    gtrDelayWet.connect(gtrOut);
    gtrDriveNode.connect(gtrReverb);
    gtrReverb.connect(gtrReverbWet);
    gtrReverbWet.connect(gtrOut);

    gtrOut.connect(gtrAnalyser);
    gtrAnalyser.connect(gtrPan);
    gtrPan.connect(master);

    this.gtrIn = gtrIn;
    this.gtrDriveNode = gtrDriveNode;
    this.gtrDelayWet = gtrDelayWet;
    this.gtrReverbWet = gtrReverbWet;
    this.gtrPan = gtrPan;
    this.gtrOut = gtrOut;
    this.gtrAnalyser = gtrAnalyser;

    this.applySettings(settings);
    return ctx;
  }

  public applySettings(s: AmpSettings): void {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    if (this.bassOut) this.bassOut.gain.setTargetAtTime(s.bassMute ? 0 : s.bassVol, now, 0.02);
    if (this.bassLPF) this.bassLPF.frequency.setTargetAtTime(550 + s.bassTone * 2400, now, 0.03);
    if (this.bassDriveNode) this.bassDriveNode.curve = makeDriveCurve(s.bassDrive * 0.65);
    if (this.bassPan) this.bassPan.pan.setTargetAtTime(-s.stereoWidth * 0.55, now, 0.03);

    if (this.gtrOut) this.gtrOut.gain.setTargetAtTime(s.guitarMute ? 0 : s.guitarVol, now, 0.02);
    if (this.gtrDriveNode) this.gtrDriveNode.curve = makeDriveCurve(s.guitarDrive);
    if (this.gtrDelayWet) this.gtrDelayWet.gain.setTargetAtTime(s.guitarDelay * 0.45, now, 0.03);
    if (this.gtrReverbWet) this.gtrReverbWet.gain.setTargetAtTime(s.guitarReverb * 0.48, now, 0.03);
    if (this.gtrPan) this.gtrPan.pan.setTargetAtTime(s.stereoWidth * 0.55, now, 0.03);
  }

  public pluck(
    freq: number,
    register: RegisterId,
    velocity: number,
    settings: AmpSettings,
    when?: number
  ): void {
    const ctx = this.init(settings);
    if (ctx.state !== "running") {
      void unlockAudioContext(ctx).then((ok) => {
        if (ok && ctx.state === "running") this.pluck(freq, register, velocity, settings, when);
      });
      return;
    }
    const t0 = when ?? ctx.currentTime;
    const damp = settings.damping;

    const toBass =
      register === "bass" ||
      (register === "mid" && (settings.midRouting === "bass" || settings.midRouting === "both"));
    const toGuitar =
      register === "lead" ||
      (register === "mid" && (settings.midRouting === "guitar" || settings.midRouting === "both"));

    const voiceOut = ctx.createGain();
    voiceOut.gain.setValueAtTime(velocity * (register === "bass" ? 0.52 : register === "mid" ? 0.36 : 0.34), t0);

    if (toBass && this.bassIn) {
      const send = ctx.createGain();
      send.gain.value = register === "mid" && settings.midRouting === "both" ? 0.65 : 1.0;
      voiceOut.connect(send);
      send.connect(this.bassIn);
    }
    if (toGuitar && this.gtrIn) {
      const send = ctx.createGain();
      send.gain.value = register === "mid" && settings.midRouting === "both" ? 0.68 : 1.0;
      voiceOut.connect(send);
      send.connect(this.gtrIn);
    }

    const baseDecay =
      register === "bass"
        ? 1.75 - damp * 0.65
        : register === "mid"
          ? 1.25 - damp * 0.48
          : 1.05 - damp * 0.38;

    // 1) Fundamental
    const osc1 = ctx.createOscillator();
    osc1.type = register === "bass" ? "triangle" : "sine";
    osc1.frequency.setValueAtTime(freq * 1.004, t0);
    osc1.frequency.exponentialRampToValueAtTime(freq, t0 + 0.025);
    const g1 = ctx.createGain();
    g1.gain.setValueAtTime(0.0001, t0);
    g1.gain.linearRampToValueAtTime(0.85, t0 + 0.004);
    g1.gain.exponentialRampToValueAtTime(0.0008, t0 + baseDecay);
    osc1.connect(g1);
    g1.connect(voiceOut);
    osc1.start(t0);
    osc1.stop(t0 + baseDecay + 0.04);

    // 2) Sub-body for Bass Amp register
    if (register === "bass") {
      const sub = ctx.createOscillator();
      sub.type = "sine";
      sub.frequency.setValueAtTime(freq, t0);
      const gSub = ctx.createGain();
      gSub.gain.setValueAtTime(0.0001, t0);
      gSub.gain.linearRampToValueAtTime(0.6, t0 + 0.008);
      gSub.gain.exponentialRampToValueAtTime(0.0008, t0 + baseDecay * 1.12);
      sub.connect(gSub);
      gSub.connect(voiceOut);
      sub.start(t0);
      sub.stop(t0 + baseDecay * 1.15);
    }

    // 3) 2nd harmonic
    const osc2 = ctx.createOscillator();
    osc2.type = "sine";
    osc2.frequency.setValueAtTime(freq * 2.0, t0);
    const g2 = ctx.createGain();
    const g2Amp = (register === "lead" ? 0.34 : 0.24) * (1 - damp * 0.25);
    g2.gain.setValueAtTime(0.0001, t0);
    g2.gain.linearRampToValueAtTime(g2Amp, t0 + 0.003);
    g2.gain.exponentialRampToValueAtTime(0.0008, t0 + baseDecay * 0.48);
    osc2.connect(g2);
    g2.connect(voiceOut);
    osc2.start(t0);
    osc2.stop(t0 + baseDecay * 0.52);

    // 4) Forged double-thick steel bar overtone (tightly damped)
    const osc3 = ctx.createOscillator();
    osc3.type = "sine";
    osc3.frequency.setValueAtTime(freq * 2.82, t0);
    const g3 = ctx.createGain();
    const g3Amp = (register === "lead" ? 0.16 : 0.11) * (1 - damp * 0.55);
    const d3 = Math.max(0.045, 0.14 - damp * 0.08);
    g3.gain.setValueAtTime(0.0001, t0);
    g3.gain.linearRampToValueAtTime(g3Amp, t0 + 0.002);
    g3.gain.exponentialRampToValueAtTime(0.0008, t0 + d3);
    osc3.connect(g3);
    g3.connect(voiceOut);
    osc3.start(t0);
    osc3.stop(t0 + d3 + 0.02);

    // 5) Percussive thumb-nail pluck transient
    const clickLen = Math.floor(ctx.sampleRate * 0.014);
    const clickBuf = ctx.createBuffer(1, clickLen, ctx.sampleRate);
    const clickData = clickBuf.getChannelData(0);
    for (let i = 0; i < clickLen; i++) {
      clickData[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / clickLen, 3.2);
    }
    const clickSrc = ctx.createBufferSource();
    clickSrc.buffer = clickBuf;
    const clickFilter = ctx.createBiquadFilter();
    clickFilter.type = "bandpass";
    clickFilter.frequency.value = register === "bass" ? 420 : register === "mid" ? 1100 : 2100;
    clickFilter.Q.value = 1.4;
    const clickGain = ctx.createGain();
    clickGain.gain.setValueAtTime(0.28 * velocity, t0);
    clickSrc.connect(clickFilter);
    clickFilter.connect(clickGain);
    clickGain.connect(voiceOut);
    clickSrc.start(t0);
  }

  public prepare(settings: AmpSettings): AudioContext {
    const ctx = this.init(settings);
    void unlockAudioFromGesture(ctx);
    return ctx;
  }

  public getLevels(): { bass: number; guitar: number } {
    const readPeak = (an: AnalyserNode | null): number => {
      if (!an) return 0;
      const buf = new Uint8Array(an.fftSize);
      an.getByteTimeDomainData(buf);
      let max = 0;
      for (let i = 0; i < buf.length; i++) {
        const v = Math.abs(buf[i] - 128) / 128;
        if (v > max) max = v;
      }
      return Math.min(1, max * 2.4);
    };
    return {
      bass: readPeak(this.bassAnalyser),
      guitar: readPeak(this.gtrAnalyser),
    };
  }
}

// ============================================================================
// MAIN PLAYABLE 37-KEY ELECTRIC MBIRA COMPONENT
// ============================================================================

interface ElectricPersisted {
  tuningId: TuningId;
  transpose: number;
  labelMode: LabelMode;
  viewSide: "front" | "back";
  showAmpRack: boolean;
  amp: AmpSettings;
  grooveId: string;
  bpm: number;
  enabledRegs: { bass: boolean; mid: boolean; lead: boolean };
}

const ELECTRIC_FACTORY: ElectricPersisted = {
  tuningId: "g_nyamaropa",
  transpose: 0,
  labelMode: "notes",
  viewSide: "front",
  showAmpRack: true,
  amp: {
    bassVol: 0.85,
    bassDrive: 0.25,
    bassTone: 0.55,
    bassMute: false,
    guitarVol: 0.82,
    guitarDrive: 0.34,
    guitarDelay: 0.32,
    guitarReverb: 0.28,
    guitarMute: false,
    midRouting: "both",
    stereoWidth: 0.78,
    damping: 0.72,
  },
  grooveId: GROOVE_PRESETS[0].id,
  bpm: GROOVE_PRESETS[0].bpm,
  enabledRegs: { bass: true, mid: true, lead: true },
};

const ELECTRIC_TUNING_IDS = TUNING_PRESETS.map((t) => t.id);
const ELECTRIC_GROOVE_IDS = GROOVE_PRESETS.map((g) => g.id);

function sanitizeAmp(raw: unknown, fallback: AmpSettings): AmpSettings {
  const rec = asRecord(raw);
  if (!rec) return { ...fallback };
  return {
    bassVol: asNumber(rec.bassVol, fallback.bassVol, 0, 1),
    bassDrive: asNumber(rec.bassDrive, fallback.bassDrive, 0, 1),
    bassTone: asNumber(rec.bassTone, fallback.bassTone, 0, 1),
    bassMute: asBoolean(rec.bassMute, fallback.bassMute),
    guitarVol: asNumber(rec.guitarVol, fallback.guitarVol, 0, 1),
    guitarDrive: asNumber(rec.guitarDrive, fallback.guitarDrive, 0, 1),
    guitarDelay: asNumber(rec.guitarDelay, fallback.guitarDelay, 0, 1),
    guitarReverb: asNumber(rec.guitarReverb, fallback.guitarReverb, 0, 1),
    guitarMute: asBoolean(rec.guitarMute, fallback.guitarMute),
    midRouting: asEnum(rec.midRouting, ["bass", "both", "guitar"] as const, fallback.midRouting),
    stereoWidth: asNumber(rec.stereoWidth, fallback.stereoWidth, 0, 1),
    damping: asNumber(rec.damping, fallback.damping, 0, 1),
  };
}

function sanitizeElectricState(raw: unknown): ElectricPersisted {
  const rec = asRecord(raw);
  if (!rec) return { ...ELECTRIC_FACTORY, amp: { ...ELECTRIC_FACTORY.amp }, enabledRegs: { ...ELECTRIC_FACTORY.enabledRegs } };
  const regs = asRecord(rec.enabledRegs);
  return {
    tuningId: asId(rec.tuningId, ELECTRIC_TUNING_IDS, ELECTRIC_FACTORY.tuningId) as TuningId,
    transpose: asNumber(rec.transpose, ELECTRIC_FACTORY.transpose, -12, 12),
    labelMode: asEnum(rec.labelMode, ["clean", "notes", "keys"] as const, ELECTRIC_FACTORY.labelMode),
    viewSide: asEnum(rec.viewSide, ["front", "back"] as const, ELECTRIC_FACTORY.viewSide),
    showAmpRack: asBoolean(rec.showAmpRack, ELECTRIC_FACTORY.showAmpRack),
    amp: sanitizeAmp(rec.amp, ELECTRIC_FACTORY.amp),
    grooveId: asId(rec.grooveId, ELECTRIC_GROOVE_IDS, ELECTRIC_FACTORY.grooveId),
    bpm: asNumber(rec.bpm, ELECTRIC_FACTORY.bpm, 40, 200),
    enabledRegs: {
      bass: asBoolean(regs?.bass, ELECTRIC_FACTORY.enabledRegs.bass),
      mid: asBoolean(regs?.mid, ELECTRIC_FACTORY.enabledRegs.mid),
      lead: asBoolean(regs?.lead, ELECTRIC_FACTORY.enabledRegs.lead),
    },
  };
}

export default function Playable37KeyElectricMbira() {
  const theme = useGrokTheme();
  void theme;
  const referenceHz = useReferenceHz();
  const [boot] = useState<ElectricPersisted>(() =>
    loadInstrumentState(
      "electric-mbira",
      { ...ELECTRIC_FACTORY, amp: { ...ELECTRIC_FACTORY.amp }, enabledRegs: { ...ELECTRIC_FACTORY.enabledRegs } },
      sanitizeElectricState
    )
  );

  const audioRef = useRef<SplitElectricMbiraAudio | null>(null);
  if (!audioRef.current) audioRef.current = new SplitElectricMbiraAudio();

  const [tuningId, setTuningId] = useState<TuningId>(boot.tuningId);
  const [transpose, setTranspose] = useState<number>(boot.transpose);
  const [labelMode, setLabelMode] = useState<LabelMode>(boot.labelMode);
  const [viewSide, setViewSide] = useState<"front" | "back">(boot.viewSide);
  const [sideways, setSideways] = useState<boolean>(false);
  const [showAmpRack, setShowAmpRack] = useState<boolean>(boot.showAmpRack);
  const [lastPlucked, setLastPlucked] = useState<{ id: string; note: string; reg: RegisterId; amp: string } | null>(null);

  const [amp, setAmp] = useState<AmpSettings>({ ...boot.amp });

  const [grooveId, setGrooveId] = useState<string>(boot.grooveId);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [bpm, setBpm] = useState<number>(boot.bpm);
  const [currentPulse, setCurrentPulse] = useState<number>(0);
  const [enabledRegs, setEnabledRegs] = useState<{ bass: boolean; mid: boolean; lead: boolean }>({
    ...boot.enabledRegs,
  });

  const pluckTimesRef = useRef<Record<string, number>>({});
  const [vibFrame, setVibFrame] = useState<Record<string, { angle: number; glint: number }>>({});
  const [levels, setLevels] = useState<{ bass: number; guitar: number }>({ bass: 0, guitar: 0 });
  const isPointerDownRef = useRef<boolean>(false);
  const lastDragTineRef = useRef<string | null>(null);

  const tuning = useMemo(
    () => TUNING_PRESETS.find((t) => t.id === tuningId) ?? TUNING_PRESETS[0],
    [tuningId]
  );

  const activeGroove = useMemo(
    () => GROOVE_PRESETS.find((g) => g.id === grooveId) ?? GROOVE_PRESETS[0],
    [grooveId]
  );

  useDebouncedInstrumentPersist("electric-mbira", {
    tuningId,
    transpose,
    labelMode,
    viewSide,
    showAmpRack,
    amp,
    grooveId,
    bpm,
    enabledRegs,
  } satisfies ElectricPersisted);

  useEffect(() => {
    audioRef.current?.applySettings(amp);
  }, [amp]);

  const triggerTine = useCallback(
    (tineId: string, velocity = 0.92) => {
      const spec = TINE_MAP[tineId];
      if (!spec) return;
      const midiVal = tuning.midi[spec.index];
      const freq = midiToFreq(midiVal, transpose);
      audioRef.current?.pluck(freq, spec.register, velocity, amp);
      pluckTimesRef.current[tineId] = performance.now();

      const ampLabel =
        spec.register === "bass"
          ? "CH A · Bass Amp"
          : spec.register === "lead"
            ? "CH B · Guitar Amp"
            : amp.midRouting === "bass"
              ? "CH A · Bass Amp"
              : amp.midRouting === "guitar"
                ? "CH B · Guitar Amp"
                : "CH A+B · Stereo Split";

      setLastPlucked({
        id: spec.id,
        note: midiToNoteName(midiVal + transpose),
        reg: spec.register,
        amp: ampLabel,
      });
    },
    [tuning, transpose, amp, referenceHz]
  );

  useEffect(() => {
    let rafId = 0;
    let hadActive = false;
    const tick = () => {
      const now = performance.now();
      const nextVib: Record<string, { angle: number; glint: number }> = {};
      let anyActive = false;
      const map = pluckTimesRef.current;

      for (const id of Object.keys(map)) {
        const dt = (now - map[id]) / 1000;
        if (dt > 0.75) {
          delete map[id];
          continue;
        }
        anyActive = true;
        const spec = TINE_MAP[id];
        const freqHz = spec?.register === "bass" ? 26 : spec?.register === "mid" ? 36 : 46;
        const decay = Math.exp(-dt * 5.2);
        const angle = Math.sin(dt * freqHz * Math.PI * 2) * decay * (spec?.register === "bass" ? 1.85 : 1.45);
        const glint = Math.max(0, Math.exp(-dt * 4.4));
        nextVib[id] = { angle, glint };
      }

      if (anyActive || hadActive) {
        hadActive = anyActive;
        setVibFrame(nextVib);
      }

      const lv = audioRef.current?.getLevels() ?? { bass: 0, guitar: 0 };
      setLevels((prev) => {
        if (Math.abs(prev.bass - lv.bass) > 0.015 || Math.abs(prev.guitar - lv.guitar) > 0.015) {
          return lv;
        }
        return prev;
      });

      rafId = requestAnimationFrame(tick);
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, []);

  const triggerRef = useRef(triggerTine);
  triggerRef.current = triggerTine;
  const enabledRegsRef = useRef(enabledRegs);
  enabledRegsRef.current = enabledRegs;

  useEffect(() => {
    if (!isPlaying) return;
    let pulse = 0;
    const pulseMs = Math.max(55, Math.round(60000 / (bpm * 4)));
    const stepMap = new Map<number, GrooveStep[]>();
    for (const st of activeGroove.steps) {
      const list = stepMap.get(st.pulse) ?? [];
      list.push(st);
      stepMap.set(st.pulse, list);
    }

    const firePulse = (p: number) => {
      setCurrentPulse(p);
      const events = stepMap.get(p);
      if (!events) return;
      for (const ev of events) {
        for (const tid of ev.tines) {
          const spec = TINE_MAP[tid];
          if (!spec) continue;
          if (!enabledRegsRef.current[spec.register]) continue;
          triggerRef.current(tid, ev.vel ?? 0.88);
        }
      }
    };

    firePulse(0);
    const id = window.setInterval(() => {
      pulse = (pulse + 1) % 48;
      firePulse(pulse);
    }, pulseMs);

    return () => window.clearInterval(id);
  }, [isPlaying, bpm, activeGroove]);

  useEffect(() => {
    const onKeyDown = (e: globalThis.KeyboardEvent) => {
      if (e.repeat || e.metaKey || e.ctrlKey || e.altKey) return;
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === "INPUT" || tag === "SELECT" || tag === "TEXTAREA") return;
      const key = e.key.toLowerCase();
      if (key === " ") {
        e.preventDefault();
        setIsPlaying((p) => !p);
        return;
      }
      const match = TINE_SPECS.find((t) => t.hotkey === key);
      if (match) {
        e.preventDefault();
        triggerTine(match.id, 0.92);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [triggerTine]);

  useEffect(() => {
    const up = () => {
      isPointerDownRef.current = false;
      lastDragTineRef.current = null;
    };
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
    return () => {
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
    };
  }, []);

  const sortedTines = useMemo(
    () => [...TINE_SPECS].sort((a, b) => a.zIndex - b.zIndex),
    []
  );

  const sWrap: CSSProperties = {
    minHeight: "100vh",
    background: "radial-gradient(ellipse at 50% 18%, #261a14 0%, #140f0c 52%, #0a0807 100%)",
    color: "#e6ddd5",
    fontFamily: "system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif",
    padding: sideways ? "8px 10px" : "16px 18px 28px",
    boxSizing: "border-box",
    userSelect: "none",
    WebkitUserSelect: "none",
  };

  const sPanel: CSSProperties = {
    background: "linear-gradient(180deg, #1d1815 0%, #15110f 100%)",
    border: "1px solid #352b24",
    borderRadius: "10px",
    boxShadow: "0 10px 28px rgba(0,0,0,0.55), inset 0 1px 0 rgba(255,235,215,0.06)",
  };

  const sBtn = (active = false, accent = "#c98b4b"): CSSProperties => ({
    background: active
      ? "linear-gradient(180deg, #3a2a1f 0%, #261b14 100%)"
      : "linear-gradient(180deg, #241e1a 0%, #191411 100%)",
    color: active ? "#f5e6d3" : "#b8aba0",
    border: "1px solid " + (active ? accent : "#3a3029"),
    borderRadius: "6px",
    padding: "6px 11px",
    fontSize: "12px",
    fontWeight: 600,
    letterSpacing: "0.02em",
    cursor: "pointer",
    boxShadow: active ? "0 0 10px " + accent + "33, inset 0 1px 0 rgba(255,255,255,0.08)" : "inset 0 1px 0 rgba(255,255,255,0.04)",
  });

  const sSelect: CSSProperties = {
    background: "#171310",
    color: "#ece3da",
    border: "1px solid #3d322a",
    borderRadius: "6px",
    padding: "6px 10px",
    fontSize: "12px",
    fontWeight: 600,
    cursor: "pointer",
  };

  const handleSelectGroove = (e: ChangeEvent<HTMLSelectElement>) => {
    const g = GROOVE_PRESETS.find((x) => x.id === e.target.value);
    if (!g) return;
    setGrooveId(g.id);
    setTuningId(g.tuning);
    setBpm(g.bpm);
  };

  const buildTinePath = (t: TineSpec): string => {
    const halfTop = t.topW * 0.5;
    const halfBridge = t.topW * 0.46;
    const halfTip = t.tipW * 0.5;
    const yBridge = 118;
    const yFlareStart = yBridge + (t.yTip - yBridge) * 0.28;
    const xFlare = t.xTop + (t.xTip - t.xTop) * 0.28;
    const r = Math.min(5.5, halfTip * 0.45);

    return [
      "M " + (t.xTop - halfTop).toFixed(1) + " " + String(t.yTop),
      "L " + (t.xTop + halfTop).toFixed(1) + " " + String(t.yTop),
      "L " + (t.xTop + halfBridge).toFixed(1) + " " + String(yBridge),
      "L " + (xFlare + halfBridge * 1.05).toFixed(1) + " " + yFlareStart.toFixed(1),
      "L " + (t.xTip + halfTip).toFixed(1) + " " + (t.yTip - r).toFixed(1),
      "Q " + (t.xTip + halfTip).toFixed(1) + " " + t.yTip.toFixed(1) + " " + (t.xTip + halfTip - r).toFixed(1) + " " + t.yTip.toFixed(1),
      "L " + (t.xTip - halfTip + r).toFixed(1) + " " + t.yTip.toFixed(1),
      "Q " + (t.xTip - halfTip).toFixed(1) + " " + t.yTip.toFixed(1) + " " + (t.xTip - halfTip).toFixed(1) + " " + (t.yTip - r).toFixed(1),
      "L " + (xFlare - halfBridge * 1.05).toFixed(1) + " " + yFlareStart.toFixed(1),
      "L " + (t.xTop - halfBridge).toFixed(1) + " " + String(yBridge),
      "Z",
    ].join(" ");
  };

  const buildTineHighlight = (t: TineSpec): string => {
    const yMid = 132 + (t.yTip - 132) * 0.52;
    const xMid = t.xTop + (t.xTip - t.xTop) * 0.52;
    const hwTop = t.topW * 0.34;
    const hwTip = t.tipW * 0.36;
    return [
      "M " + (xMid - hwTop).toFixed(1) + " " + yMid.toFixed(1),
      "L " + (xMid + hwTop).toFixed(1) + " " + yMid.toFixed(1),
      "L " + (t.xTip + hwTip).toFixed(1) + " " + (t.yTip - 4).toFixed(1),
      "L " + (t.xTip - hwTip).toFixed(1) + " " + (t.yTip - 4).toFixed(1),
      "Z",
    ].join(" ");
  };

  return (
    <div style={sWrap}>
      <div style={{ maxWidth: sideways ? "1440px" : "1180px", margin: "0 auto" }}>
        {!sideways && (
          <div
            style={{
              ...sPanel,
              padding: "12px 16px",
              marginBottom: "12px",
              display: "flex",
              flexWrap: "wrap",
              alignItems: "center",
              justifyContent: "space-between",
              gap: "12px",
            }}
          >
            <div>
              <div style={{ display: "flex", alignItems: "center", gap: "10px", flexWrap: "wrap" }}>
                <span style={{ fontSize: "17px", fontWeight: 700, letterSpacing: "0.02em", color: "#f3e7da" }}>
                  37-Key Split-Body Electric Mbira
                </span>
                <span
                  style={{
                    fontSize: "11px",
                    fontWeight: 600,
                    color: "#c8a078",
                    border: "1px solid #4a3728",
                    borderRadius: "4px",
                    padding: "2px 7px",
                    background: "#211711",
                  }}
                >
                  CHRIS BERRY SPEC · 22L + 15R · STEREO SPLIT
                </span>
              </div>
              <div style={{ fontSize: "12px", color: "#9c8d80", marginTop: "3px" }}>
                Double-thick damped steel tines · Left half (Bass + Keyboard) → Bass Amp · Right half (Lead) → Guitar Amp · 16 extended keys are an inferred/customizable layout
              </div>
            </div>

            <div style={{ display: "flex", flexWrap: "wrap", gap: "7px", alignItems: "center" }}>
              <button
                type="button"
                style={sBtn(viewSide === "back")}
                onClick={() => setViewSide((v) => (v === "front" ? "back" : "front"))}
              >
                {viewSide === "front" ? "Inspect Back Plate" : "Back to Front Keys"}
              </button>
              <button
                type="button"
                style={sBtn(showAmpRack)}
                onClick={() => setShowAmpRack((s) => !s)}
              >
                {showAmpRack ? "Hide Amp Rack" : "Stereo Amp Rack"}
              </button>
              <button
                type="button"
                style={sBtn(sideways)}
                onClick={() => setSideways(true)}
              >
                Play Sideways
              </button>
            </div>
          </div>
        )}

        {/* COMPACT CONTROLS STRIP */}
        <div
          style={{
            ...sPanel,
            padding: sideways ? "7px 12px" : "10px 14px",
            marginBottom: "10px",
            display: "flex",
            flexWrap: "wrap",
            alignItems: "center",
            justifyContent: "space-between",
            gap: "10px",
          }}
        >
          <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "8px" }}>
            <label style={{ fontSize: "11px", color: "#9c8d80", fontWeight: 600 }}>TUNING</label>
            <select
              value={tuningId}
              onChange={(e: ChangeEvent<HTMLSelectElement>) => setTuningId(e.target.value as TuningId)}
              style={sSelect}
            >
              {TUNING_PRESETS.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </select>

            <div style={{ display: "flex", alignItems: "center", gap: "4px", marginLeft: "4px" }}>
              <button
                type="button"
                style={sBtn(false)}
                onClick={() => setTranspose((tr) => Math.max(-12, tr - 1))}
              >
                −
              </button>
              <span style={{ fontSize: "11px", color: "#cbbba9", minWidth: "56px", textAlign: "center", fontWeight: 600 }}>
                {transpose === 0 ? "0 st" : (transpose > 0 ? "+" : "") + String(transpose) + " st"}
              </span>
              <button
                type="button"
                style={sBtn(false)}
                onClick={() => setTranspose((tr) => Math.min(12, tr + 1))}
              >
                +
              </button>
            </div>

            <div style={{ display: "flex", gap: "4px", marginLeft: "4px" }}>
              {(["clean", "notes", "keys"] as LabelMode[]).map((m) => (
                <button
                  key={m}
                  type="button"
                  style={sBtn(labelMode === m)}
                  onClick={() => setLabelMode(m)}
                >
                  {m === "clean" ? "Clean Steel" : m === "notes" ? "Notes" : "Notes + Keys"}
                </button>
              ))}
            </div>
          </div>

          <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: "8px" }}>
            <select value={grooveId} onChange={handleSelectGroove} style={sSelect}>
              {GROOVE_PRESETS.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.name}
                </option>
              ))}
            </select>
            <button
              type="button"
              style={sBtn(isPlaying, "#d4914a")}
              onClick={() => {
                audioRef.current?.prepare(amp);
                setIsPlaying((p) => !p);
              }}
            >
              {isPlaying ? "■ Stop" : "▶ Play Groove"}
            </button>
            <div style={{ display: "flex", alignItems: "center", gap: "5px" }}>
              <input
                type="range"
                min={70}
                max={156}
                value={bpm}
                onChange={(e: ChangeEvent<HTMLInputElement>) => setBpm(Number(e.target.value))}
                style={{ width: "74px", accentColor: "#c98b4b" }}
              />
              <span style={{ fontSize: "11px", color: "#c2b3a4", minWidth: "52px", fontWeight: 600 }}>
                {bpm} BPM
              </span>
            </div>
            {sideways && (
              <button type="button" style={sBtn(true)} onClick={() => setSideways(false)}>
                Exit Sideways
              </button>
            )}
          </div>
        </div>

        {/* MAIN INSTRUMENT STAGE */}
        <div
          style={{
            ...sPanel,
            position: "relative",
            padding: sideways ? "8px 6px" : "14px 12px 10px",
            background: "radial-gradient(ellipse at 50% 35%, #241913 0%, #120d0a 68%, #0b0807 100%)",
            overflow: "hidden",
          }}
        >
          {/* Top telemetry & VU strip */}
          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              alignItems: "center",
              justifyContent: "space-between",
              gap: "10px",
              padding: "0 8px 8px",
              borderBottom: "1px solid #29201a",
              marginBottom: "6px",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
              <span style={{ fontSize: "11px", fontWeight: 700, color: amp.bassMute ? "#63564c" : "#8ab4c4", letterSpacing: "0.06em" }}>
                CH A · BASS AMP
              </span>
              <div style={{ width: "78px", height: "7px", background: "#0d0a09", borderRadius: "3px", border: "1px solid #2c241e", overflow: "hidden" }}>
                <div
                  style={{
                    width: String(Math.round(levels.bass * 100)) + "%",
                    height: "100%",
                    background: "linear-gradient(90deg, #3e7588 0%, #7cb8cc 75%, #d99b52 100%)",
                    transition: "width 45ms linear",
                  }}
                />
              </div>
              <button
                type="button"
                style={{ ...sBtn(enabledRegs.bass, "#6ca5b8"), padding: "3px 7px", fontSize: "11px" }}
                onClick={() => setEnabledRegs((r) => ({ ...r, bass: !r.bass }))}
              >
                Bass {enabledRegs.bass ? "ON" : "OFF"}
              </button>
              <button
                type="button"
                style={{ ...sBtn(enabledRegs.mid, "#b5966d"), padding: "3px 7px", fontSize: "11px" }}
                onClick={() => setEnabledRegs((r) => ({ ...r, mid: !r.mid }))}
              >
                Keyboard {enabledRegs.mid ? "ON" : "OFF"}
              </button>
            </div>

            <div style={{ fontSize: "12px", color: "#d6c8ba", fontWeight: 600, textAlign: "center", minWidth: "180px" }}>
              {lastPlucked ? (
                <span>
                  <span style={{ color: "#e8b478" }}>{lastPlucked.id}</span> · {lastPlucked.note} ·{" "}
                  <span style={{ color: "#9c8d80", fontWeight: 500 }}>{lastPlucked.amp}</span>
                </span>
              ) : (
                <span style={{ color: "#8c7d70" }}>Tap, drag-strum, or press keys (Z–, / A–J / Q–U / 1–P)</span>
              )}
            </div>

            <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
              <button
                type="button"
                style={{ ...sBtn(enabledRegs.lead, "#d4914a"), padding: "3px 7px", fontSize: "11px" }}
                onClick={() => setEnabledRegs((r) => ({ ...r, lead: !r.lead }))}
              >
                Lead {enabledRegs.lead ? "ON" : "OFF"}
              </button>
              <div style={{ width: "78px", height: "7px", background: "#0d0a09", borderRadius: "3px", border: "1px solid #2c241e", overflow: "hidden" }}>
                <div
                  style={{
                    width: String(Math.round(levels.guitar * 100)) + "%",
                    height: "100%",
                    background: "linear-gradient(90deg, #9c5b25 0%, #db9146 78%, #f0c27b 100%)",
                    transition: "width 45ms linear",
                  }}
                />
              </div>
              <span style={{ fontSize: "11px", fontWeight: 700, color: amp.guitarMute ? "#63564c" : "#d99b56", letterSpacing: "0.06em" }}>
                CH B · GUITAR AMP
              </span>
            </div>
          </div>

          {/* 37-KEY SPLIT-BODY ELECTRIC MBIRA SVG */}
          <svg
            viewBox="0 0 940 650"
            style={{
              width: "100%",
              maxHeight: sideways ? "78vh" : "640px",
              display: "block",
              margin: "0 auto",
              touchAction: "none",
            }}
          >
            <defs>
              <linearGradient id="mahoganyLeft" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#7a381f" />
                <stop offset="28%" stopColor="#612814" />
                <stop offset="65%" stopColor="#4c1d0d" />
                <stop offset="100%" stopColor="#331107" />
              </linearGradient>
              <linearGradient id="mahoganyRight" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#71321a" />
                <stop offset="35%" stopColor="#582311" />
                <stop offset="72%" stopColor="#43180a" />
                <stop offset="100%" stopColor="#2c0e05" />
              </linearGradient>
              <linearGradient id="woodSheen" x1="15%" y1="0%" x2="85%" y2="100%">
                <stop offset="0%" stopColor="#ffdec2" stopOpacity="0.16" />
                <stop offset="22%" stopColor="#e8a472" stopOpacity="0.06" />
                <stop offset="55%" stopColor="#000000" stopOpacity="0.0" />
                <stop offset="100%" stopColor="#000000" stopOpacity="0.34" />
              </linearGradient>
              <filter id="woodGrain" x="-5%" y="-5%" width="110%" height="110%">
                <feTurbulence type="fractalNoise" baseFrequency="0.08 0.008" numOctaves="4" seed="14" result="noise" />
                <feColorMatrix
                  type="matrix"
                  values="0.35 0 0 0 0.14  0.14 0 0 0 0.05  0.05 0 0 0 0.01  0 0 0 0.34 0"
                  in="noise"
                  result="coloredGrain"
                />
                <feComposite in="coloredGrain" in2="SourceGraphic" operator="atop" />
              </filter>

              <linearGradient id="steelBass" x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor="#3c342f" />
                <stop offset="18%" stopColor="#59504a" />
                <stop offset="55%" stopColor="#7d746d" />
                <stop offset="86%" stopColor="#9d938a" />
                <stop offset="100%" stopColor="#7a7068" />
              </linearGradient>
              <linearGradient id="steelMid" x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor="#423934" />
                <stop offset="22%" stopColor="#655b54" />
                <stop offset="60%" stopColor="#8e847b" />
                <stop offset="88%" stopColor="#b0a59b" />
                <stop offset="100%" stopColor="#887d74" />
              </linearGradient>
              <linearGradient id="steelLead" x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor="#473f39" />
                <stop offset="20%" stopColor="#6b6159" />
                <stop offset="62%" stopColor="#968b82" />
                <stop offset="90%" stopColor="#b8ada2" />
                <stop offset="100%" stopColor="#8f847b" />
              </linearGradient>
              <linearGradient id="backPlateSteel" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#7c7a76" />
                <stop offset="22%" stopColor="#a6a39e" />
                <stop offset="55%" stopColor="#8a8782" />
                <stop offset="84%" stopColor="#b2afa9" />
                <stop offset="100%" stopColor="#75736f" />
              </linearGradient>
              <linearGradient id="bridgeBar" x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor="#4f4640" />
                <stop offset="35%" stopColor="#26201d" />
                <stop offset="75%" stopColor="#14100e" />
                <stop offset="100%" stopColor="#332a25" />
              </linearGradient>
              <linearGradient id="tipSheen" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#ffffff" stopOpacity="0.34" />
                <stop offset="45%" stopColor="#f0dcc8" stopOpacity="0.12" />
                <stop offset="100%" stopColor="#000000" stopOpacity="0.18" />
              </linearGradient>

              <filter id="bodyShadow" x="-10%" y="-10%" width="120%" height="125%">
                <feDropShadow dx="0" dy="18" stdDeviation="16" floodColor="#000000" floodOpacity="0.78" />
              </filter>
              <filter id="tineShadowLow" x="-20%" y="-5%" width="150%" height="120%">
                <feDropShadow dx="4" dy="8" stdDeviation="4.5" floodColor="#000000" floodOpacity="0.68" />
              </filter>
              <filter id="tineShadowHigh" x="-20%" y="-5%" width="150%" height="125%">
                <feDropShadow dx="6" dy="12" stdDeviation="5.5" floodColor="#000000" floodOpacity="0.76" />
              </filter>
              <filter id="holeInner" x="-15%" y="-15%" width="130%" height="130%">
                <feDropShadow dx="2" dy="4" stdDeviation="3.5" floodColor="#000000" floodOpacity="0.9" />
              </filter>
            </defs>

            <ellipse cx="470" cy="600" rx="370" ry="34" fill="#000000" opacity="0.55" />

            {/* TWIN SHIELDED STEREO INSTRUMENT CABLES */}
            <g opacity="0.92">
              <path
                d="M 488 475 C 482 545, 455 595, 360 638"
                fill="none"
                stroke="#161413"
                strokeWidth="11"
                strokeLinecap="round"
              />
              <path
                d="M 488 475 C 482 545, 455 595, 360 638"
                fill="none"
                stroke={levels.bass > 0.08 ? "#52899c" : "#2f2a27"}
                strokeWidth="2.5"
                strokeLinecap="round"
                opacity="0.7"
              />
              <path
                d="M 556 475 C 562 545, 595 595, 688 638"
                fill="none"
                stroke="#161413"
                strokeWidth="11"
                strokeLinecap="round"
              />
              <path
                d="M 556 475 C 562 545, 595 595, 688 638"
                fill="none"
                stroke={levels.guitar > 0.08 ? "#cf8a42" : "#2f2a27"}
                strokeWidth="2.5"
                strokeLinecap="round"
                opacity="0.7"
              />
              <text x="348" y="636" textAnchor="end" fill="#6f8791" fontSize="11" fontWeight="600" letterSpacing="0.06em">
                OUT L → BASS AMP
              </text>
              <text x="700" y="636" textAnchor="start" fill="#b3814e" fontSize="11" fontWeight="600" letterSpacing="0.06em">
                OUT R → GUITAR AMP
              </text>
            </g>

            {/* FRONT VIEW */}
            {viewSide === "front" && (
              <g filter="url(#bodyShadow)">
                {/* LEFT HALF WOOD BODY */}
                <path
                  d="M 96 76 Q 96 62 112 62 L 534 62 Q 539 62 539 68 L 539 428 C 482 428, 438 468, 438 522 C 438 552, 450 578, 468 594 Q 473 600 462 602 L 154 602 Q 138 602 136 588 L 128 506 C 122 444, 96 410, 96 346 L 96 76 Z"
                  fill="url(#mahoganyLeft)"
                  stroke="#280e06"
                  strokeWidth="2.2"
                />
                <path
                  d="M 96 76 Q 96 62 112 62 L 534 62 Q 539 62 539 68 L 539 428 C 482 428, 438 468, 438 522 C 438 552, 450 578, 468 594 Q 473 600 462 602 L 154 602 Q 138 602 136 588 L 128 506 C 122 444, 96 410, 96 346 L 96 76 Z"
                  fill="#5a2412"
                  filter="url(#woodGrain)"
                  opacity="0.72"
                />
                <path
                  d="M 96 76 Q 96 62 112 62 L 534 62 Q 539 62 539 68 L 539 428 C 482 428, 438 468, 438 522 C 438 552, 450 578, 468 594 Q 473 600 462 602 L 154 602 Q 138 602 136 588 L 128 506 C 122 444, 96 410, 96 346 L 96 76 Z"
                  fill="url(#woodSheen)"
                />

                {/* RIGHT HALF WOOD BODY */}
                <path
                  d="M 551 68 Q 551 62 557 62 L 826 62 Q 842 62 842 76 L 842 292 C 842 356, 804 388, 796 456 L 786 588 Q 784 602 768 602 L 584 602 Q 574 600 580 592 C 602 568, 616 544, 616 516 C 616 462, 590 430, 551 428 Z"
                  fill="url(#mahoganyRight)"
                  stroke="#280e06"
                  strokeWidth="2.2"
                />
                <path
                  d="M 551 68 Q 551 62 557 62 L 826 62 Q 842 62 842 76 L 842 292 C 842 356, 804 388, 796 456 L 786 588 Q 784 602 768 602 L 584 602 Q 574 600 580 592 C 602 568, 616 544, 616 516 C 616 462, 590 430, 551 428 Z"
                  fill="#521f0f"
                  filter="url(#woodGrain)"
                  opacity="0.72"
                />
                <path
                  d="M 551 68 Q 551 62 557 62 L 826 62 Q 842 62 842 76 L 842 292 C 842 356, 804 388, 796 456 L 786 588 Q 784 602 768 602 L 584 602 Q 574 600 580 592 C 602 568, 616 544, 616 516 C 616 462, 590 430, 551 428 Z"
                  fill="url(#woodSheen)"
                />

                {/* VERTICAL SPLIT SEAM */}
                <rect x="539" y="61" width="12" height="368" fill="#090605" />
                <line x1="539.5" y1="62" x2="539.5" y2="428" stroke="#9e5a38" strokeOpacity="0.35" strokeWidth="1" />
                <line x1="550.5" y1="62" x2="550.5" y2="428" stroke="#9e5a38" strokeOpacity="0.28" strokeWidth="1" />

                {/* RIGHT-SIDE PINKY HOLE */}
                <g filter="url(#holeInner)">
                  <circle cx="718" cy="466" r="34" fill="#3a160a" stroke="#7d3b20" strokeWidth="2.5" />
                  <circle cx="718" cy="466" r="28" fill="#090605" />
                  <path
                    d="M 696 452 A 28 28 0 0 1 740 452"
                    fill="none"
                    stroke="#5c2814"
                    strokeWidth="3"
                    opacity="0.55"
                  />
                </g>

                <text x="275" y="582" textAnchor="middle" fill="#a86a48" opacity="0.45" fontSize="11" fontWeight="700" letterSpacing="0.16em">
                  BASS &amp; KEYBOARD · CH A
                </text>
                <text x="690" y="582" textAnchor="middle" fill="#a86a48" opacity="0.45" fontSize="11" fontWeight="700" letterSpacing="0.16em">
                  LEAD · CH B
                </text>

                {/* UPPER BACKING RAIL */}
                <rect x="104" y="84" width="430" height="12" rx="3" fill="#2a1108" opacity="0.85" />
                <rect x="556" y="84" width="278" height="12" rx="3" fill="#2a1108" opacity="0.85" />

                {/* ALL 37 FORGED STEEL TINES */}
                {sortedTines.map((t) => {
                  const vib = vibFrame[t.id];
                  const angle = vib?.angle ?? 0;
                  const glint = vib?.glint ?? 0;
                  const isHighTier = t.tier === "upMid" || t.tier === "leadInner";
                  const fillGrad =
                    t.register === "bass"
                      ? "url(#steelBass)"
                      : t.register === "mid"
                        ? "url(#steelMid)"
                        : "url(#steelLead)";
                  const noteName = midiToNoteName(tuning.midi[t.index] + transpose);

                  return (
                    <g
                      key={t.id}
                      transform={angle !== 0 ? "rotate(" + angle.toFixed(2) + " " + String(t.xTop) + " 118)" : undefined}
                      style={{ cursor: "pointer" }}
                      onPointerDown={(e: CanvasPointerEvent<SVGGElement>) => {
                        e.preventDefault();
                        isPointerDownRef.current = true;
                        lastDragTineRef.current = t.id;
                        triggerTine(t.id, 0.94);
                      }}
                      onPointerEnter={() => {
                        if (isPointerDownRef.current && lastDragTineRef.current !== t.id) {
                          lastDragTineRef.current = t.id;
                          triggerTine(t.id, 0.78);
                        }
                      }}
                    >
                      <path
                        d={buildTinePath(t)}
                        fill={fillGrad}
                        stroke="#1e1815"
                        strokeWidth="1.25"
                        filter={isHighTier ? "url(#tineShadowHigh)" : "url(#tineShadowLow)"}
                      />
                      <path d={buildTineHighlight(t)} fill="url(#tipSheen)" opacity={0.55 + glint * 0.45} />
                      <line
                        x1={t.xTop - t.topW * 0.16}
                        y1={124}
                        x2={t.xTip - t.tipW * 0.18}
                        y2={t.yTip - 5}
                        stroke="#ffffff"
                        strokeOpacity={0.14 + glint * 0.22}
                        strokeWidth="1"
                      />
                      <line
                        x1={t.xTop + t.topW * 0.18}
                        y1={124}
                        x2={t.xTip + t.tipW * 0.2}
                        y2={t.yTip - 5}
                        stroke="#000000"
                        strokeOpacity="0.26"
                        strokeWidth="1"
                      />
                      {glint > 0.04 && (
                        <path
                          d={buildTinePath(t)}
                          fill={t.side === "left" ? "#d6ecfa" : "#ffdfba"}
                          opacity={(glint * 0.34).toFixed(2)}
                        />
                      )}
                      <line
                        x1={t.xTip - t.tipW * 0.36}
                        y1={t.yTip - 1.5}
                        x2={t.xTip + t.tipW * 0.36}
                        y2={t.yTip - 1.5}
                        stroke="#e8ddd2"
                        strokeOpacity={0.42 + glint * 0.45}
                        strokeWidth="1.2"
                      />
                      {labelMode !== "clean" && (
                        <g pointerEvents="none">
                          <text
                            x={t.xTip}
                            y={t.yTip - (labelMode === "keys" && t.hotkey ? 15 : 8)}
                            textAnchor="middle"
                            fill="#18120e"
                            opacity="0.82"
                            fontSize={t.side === "right" ? "8.5" : "9.5"}
                            fontWeight="800"
                          >
                            {noteName}
                          </text>
                          {labelMode === "keys" && t.hotkey && (
                            <text
                              x={t.xTip}
                              y={t.yTip - 5}
                              textAnchor="middle"
                              fill="#2e241d"
                              opacity="0.72"
                              fontSize="8"
                              fontWeight="700"
                            >
                              {t.hotkey.toUpperCase()}
                            </text>
                          )}
                        </g>
                      )}
                    </g>
                  );
                })}

                {/* FORGED IRON BRIDGE CROSSBAR & 7 CLAMP BOLTS */}
                <g>
                  <rect x="98" y="120" width="742" height="10" rx="3" fill="#000000" opacity="0.58" />
                  <rect x="96" y="111" width="443" height="12" rx="3" fill="url(#bridgeBar)" stroke="#120e0c" strokeWidth="1.2" />
                  <rect x="551" y="111" width="291" height="12" rx="3" fill="url(#bridgeBar)" stroke="#120e0c" strokeWidth="1.2" />
                  <line x1="100" y1="113" x2="536" y2="113" stroke="#9e9288" strokeOpacity="0.35" strokeWidth="1.1" />
                  <line x1="554" y1="113" x2="838" y2="113" stroke="#9e9288" strokeOpacity="0.35" strokeWidth="1.1" />
                  {[148, 258, 368, 480, 608, 704, 796].map((bx, i) => (
                    <g key={i}>
                      <rect
                        x={bx - 5.5}
                        y={101}
                        width="11"
                        height="30"
                        rx="4.5"
                        fill="url(#steelMid)"
                        stroke="#14100d"
                        strokeWidth="1.3"
                      />
                      <line x1={bx - 1.5} y1="104" x2={bx - 1.5} y2="128" stroke="#ece3da" strokeOpacity="0.45" strokeWidth="1.5" />
                    </g>
                  ))}
                </g>
              </g>
            )}

            {/* BACK VIEW (2-Piece Brushed Steel Plate + 7 Recessed Hex Bolts) */}
            {viewSide === "back" && (
              <g filter="url(#bodyShadow)">
                <path
                  d="M 106 76 Q 106 62 122 62 L 391 62 Q 397 62 397 68 L 397 428 C 358 430, 332 462, 332 516 C 332 544, 346 568, 368 592 Q 374 600 364 602 L 180 602 Q 164 602 162 588 L 152 456 C 144 388, 106 356, 106 292 Z"
                  fill="url(#mahoganyRight)"
                  stroke="#280e06"
                  strokeWidth="2.2"
                />
                <path
                  d="M 409 68 Q 409 62 414 62 L 836 62 Q 852 62 852 76 L 852 346 C 852 410, 826 444, 820 506 L 812 588 Q 810 602 794 602 L 486 602 Q 475 600 480 594 C 498 578, 510 552, 510 522 C 510 468, 466 428, 409 428 Z"
                  fill="url(#mahoganyLeft)"
                  stroke="#280e06"
                  strokeWidth="2.2"
                />
                <rect x="397" y="61" width="12" height="368" fill="#090605" />
                <rect x="108" y="108" width="289" height="86" rx="2" fill="url(#backPlateSteel)" stroke="#242220" strokeWidth="1.6" />
                <rect x="409" y="108" width="441" height="86" rx="2" fill="url(#backPlateSteel)" stroke="#242220" strokeWidth="1.6" />
                {[160, 252, 344, 468, 578, 688, 796].map((bx, i) => (
                  <g key={i}>
                    <circle cx={bx} cy="148" r="18" fill="#181615" stroke="#474440" strokeWidth="1.6" />
                    <circle cx={bx} cy="148" r="11" fill="#0c0b0a" stroke="#2c2a28" strokeWidth="1.2" />
                    <polygon
                      points={
                        String(bx) + ",141 " +
                        String(bx + 6) + ",144.5 " +
                        String(bx + 6) + ",151.5 " +
                        String(bx) + ",155 " +
                        String(bx - 6) + ",151.5 " +
                        String(bx - 6) + ",144.5"
                      }
                      fill="#1d1b1a"
                    />
                  </g>
                ))}
                <circle cx="230" cy="466" r="32" fill="#090605" stroke="#5c2814" strokeWidth="3" />
                <rect x="444" y="378" width="38" height="58" rx="6" fill="#1a1817" stroke="#47423e" strokeWidth="1.5" />
                <circle cx="463" cy="404" r="12" fill="#0b0a09" stroke="#66605a" strokeWidth="2" />
                <text x="252" y="254" textAnchor="middle" fill="#d9c6b4" fontSize="14" fontWeight="700" letterSpacing="0.08em">
                  CHANNEL B · GUITAR AMP SIDE
                </text>
                <text x="252" y="274" textAnchor="middle" fill="#a88c74" fontSize="12">
                  15 Lead / Treble Keys · Isolated Pickup Half
                </text>
                <text x="630" y="254" textAnchor="middle" fill="#d9c6b4" fontSize="14" fontWeight="700" letterSpacing="0.08em">
                  CHANNEL A · BASS AMP SIDE
                </text>
                <text x="630" y="274" textAnchor="middle" fill="#a88c74" fontSize="12">
                  22 Bass + Keyboard Keys · Isolated Pickup Half
                </text>
              </g>
            )}
          </svg>
        </div>

        {/* STEREO AMP RACK */}
        {!sideways && showAmpRack && (
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(290px, 1fr))",
              gap: "12px",
              marginTop: "12px",
            }}
          >
            {/* CHANNEL A: BASS AMP */}
            <div style={{ ...sPanel, padding: "14px 16px" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "10px" }}>
                <div>
                  <div style={{ fontSize: "13px", fontWeight: 700, color: "#8ab4c4", letterSpacing: "0.06em" }}>
                    CH A · BASS AMP
                  </div>
                  <div style={{ fontSize: "11px", color: "#8f8175" }}>Left Half · 8 Bass + Mid-Bass</div>
                </div>
                <button
                  type="button"
                  style={sBtn(amp.bassMute, "#c45d4a")}
                  onClick={() => setAmp((a) => ({ ...a, bassMute: !a.bassMute }))}
                >
                  {amp.bassMute ? "MUTED" : "ACTIVE"}
                </button>
              </div>

              {[
                { label: "Level", val: amp.bassVol, set: (v: number) => setAmp((a) => ({ ...a, bassVol: v })) },
                { label: "Cabinet Tone", val: amp.bassTone, set: (v: number) => setAmp((a) => ({ ...a, bassTone: v })) },
                { label: "Warm Drive", val: amp.bassDrive, set: (v: number) => setAmp((a) => ({ ...a, bassDrive: v })) },
              ].map((ctrl) => (
                <div key={ctrl.label} style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "8px" }}>
                  <span style={{ fontSize: "11px", color: "#b5a699", width: "86px", fontWeight: 600 }}>{ctrl.label}</span>
                  <PercentSlider
                    aria-label={ctrl.label}
                    min={0}
                    max={100}
                    value={Math.round(ctrl.val * 100)}
                    onChange={(next) => ctrl.set(next / 100)}
                    accentColor="#6ca5b8"
                    height={88}
                  />
                  <span style={{ fontSize: "11px", color: "#8f8175", width: "32px", textAlign: "right" }}>
                    {Math.round(ctrl.val * 100)}
                  </span>
                </div>
              ))}
            </div>

            {/* CHANNEL B: GUITAR AMP */}
            <div style={{ ...sPanel, padding: "14px 16px" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "10px" }}>
                <div>
                  <div style={{ fontSize: "13px", fontWeight: 700, color: "#d99b56", letterSpacing: "0.06em" }}>
                    CH B · GUITAR AMP
                  </div>
                  <div style={{ fontSize: "11px", color: "#8f8175" }}>Right Half · 15 Lead / Treble Keys</div>
                </div>
                <button
                  type="button"
                  style={sBtn(amp.guitarMute, "#c45d4a")}
                  onClick={() => setAmp((a) => ({ ...a, guitarMute: !a.guitarMute }))}
                >
                  {amp.guitarMute ? "MUTED" : "ACTIVE"}
                </button>
              </div>

              {[
                { label: "Level", val: amp.guitarVol, set: (v: number) => setAmp((a) => ({ ...a, guitarVol: v })) },
                { label: "Tube Drive", val: amp.guitarDrive, set: (v: number) => setAmp((a) => ({ ...a, guitarDrive: v })) },
                { label: "Stereo Delay", val: amp.guitarDelay, set: (v: number) => setAmp((a) => ({ ...a, guitarDelay: v })) },
                { label: "Studio Reverb", val: amp.guitarReverb, set: (v: number) => setAmp((a) => ({ ...a, guitarReverb: v })) },
              ].map((ctrl) => (
                <div key={ctrl.label} style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "7px" }}>
                  <span style={{ fontSize: "11px", color: "#b5a699", width: "86px", fontWeight: 600 }}>{ctrl.label}</span>
                  <PercentSlider
                    aria-label={ctrl.label}
                    min={0}
                    max={100}
                    value={Math.round(ctrl.val * 100)}
                    onChange={(next) => ctrl.set(next / 100)}
                    accentColor="#d4914a"
                    height={88}
                  />
                  <span style={{ fontSize: "11px", color: "#8f8175", width: "32px", textAlign: "right" }}>
                    {Math.round(ctrl.val * 100)}
                  </span>
                </div>
              ))}
            </div>

            {/* SPLIT ROUTING & DOUBLE-THICK TINE PHYSICS */}
            <div style={{ ...sPanel, padding: "14px 16px" }}>
              <div style={{ fontSize: "13px", fontWeight: 700, color: "#d6c5b3", letterSpacing: "0.06em", marginBottom: "4px" }}>
                PICKUP SPLIT &amp; TINE PHYSICS
              </div>
              <div style={{ fontSize: "11px", color: "#8f8175", marginBottom: "10px" }}>
                {tuning.description}
              </div>

              <div style={{ marginBottom: "10px" }}>
                <div style={{ fontSize: "11px", color: "#b5a699", fontWeight: 600, marginBottom: "5px" }}>
                  Mid "Keyboard" Register Routing
                </div>
                <div style={{ display: "flex", gap: "6px" }}>
                  {(["bass", "both", "guitar"] as MidRouting[]).map((mr) => (
                    <button
                      key={mr}
                      type="button"
                      style={{ ...sBtn(amp.midRouting === mr), flex: 1, padding: "5px 6px", fontSize: "11px" }}
                      onClick={() => setAmp((a) => ({ ...a, midRouting: mr }))}
                    >
                      {mr === "bass" ? "Bass Amp" : mr === "both" ? "Stereo Split" : "Guitar Amp"}
                    </button>
                  ))}
                </div>
              </div>

              {[
                { label: "Thick-Tine Damp", val: amp.damping, set: (v: number) => setAmp((a) => ({ ...a, damping: v })) },
                { label: "Stereo Spread", val: amp.stereoWidth, set: (v: number) => setAmp((a) => ({ ...a, stereoWidth: v })) },
              ].map((ctrl) => (
                <div key={ctrl.label} style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "8px" }}>
                  <span style={{ fontSize: "11px", color: "#b5a699", width: "96px", fontWeight: 600 }}>{ctrl.label}</span>
                  <PercentSlider
                    aria-label={ctrl.label}
                    min={0}
                    max={100}
                    value={Math.round(ctrl.val * 100)}
                    onChange={(next) => ctrl.set(next / 100)}
                    accentColor="#b89572"
                    height={88}
                  />
                  <span style={{ fontSize: "11px", color: "#8f8175", width: "32px", textAlign: "right" }}>
                    {Math.round(ctrl.val * 100)}
                  </span>
                </div>
              ))}

              <div style={{ fontSize: "11px", color: "#7d6f64", marginTop: "6px" }}>
                Cycle pulse: <strong style={{ color: "#c9b8a8" }}>{isPlaying ? String(currentPulse + 1) + " / 48" : "Stopped"}</strong> · Spacebar toggles groove
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
