/**
 * Live Web Audio vocal layer inspired by Shona Huro (high yodel / upper-register
 * overtone singing) and Mahon'era (deep syllabic vocal bass). The graph stays
 * alive while the host instrument is mounted so mix, style, and vowel changes
 * never restart the mbira loop.
 */

export type HuroStyleId = "huro" | "mahonera" | "call_response" | "full";
export type HuroVowelId = "ah" | "eh" | "oh" | "oo";
export type HuroLoudness = "normal" | "loud" | "max";

export type HuroStyleDef = {
  id: HuroStyleId;
  label: string;
  shortLabel: string;
  hint: string;
};

export const HURO_STYLES: readonly HuroStyleDef[] = [
  {
    id: "huro",
    label: "Traditional Huro Yodel",
    shortLabel: "Huro",
    hint: "High vocal yodel locked to the song cycle",
  },
  {
    id: "mahonera",
    label: "Mahon'era Chant",
    shortLabel: "Mahon'era",
    hint: "Deep rhythmic vocal bass on the pulse",
  },
  {
    id: "call_response",
    label: "Call & Response",
    shortLabel: "Call/Resp",
    hint: "Huro calls, Mahon'era answers across each phrase",
  },
  {
    id: "full",
    label: "Full Vocal Layer",
    shortLabel: "Full",
    hint: "High Huro and deep Mahon'era interlocking together",
  },
];

export const DEFAULT_HURO_STYLE: HuroStyleId = "full";
export const DEFAULT_HURO_VOL = 72;
export const DEFAULT_MAHONERA_VOL = 68;
export const DEFAULT_HURO_BRIGHTNESS = 55;

export type HuroEngineParams = {
  enabled: boolean;
  huroVol: number;
  mahoneraVol: number;
  style: HuroStyleId;
  brightness: number;
  loudness: HuroLoudness;
};

export type HuroSongLock = {
  playing: boolean;
  clockSec: number;
  stepSec: number;
  steps: ReadonlyArray<{ chordNum: number }>;
  freqFor: (degree: number, octave: number) => number;
};

type Formant = { f: number; q: number; g: number };

type VowelBank = Record<HuroVowelId, readonly [Formant, Formant, Formant]>;

const VOWELS: VowelBank = {
  ah: [
    { f: 730, q: 9.5, g: 1 },
    { f: 1090, q: 11, g: 0.72 },
    { f: 2440, q: 13, g: 0.28 },
  ],
  eh: [
    { f: 530, q: 10, g: 0.92 },
    { f: 1840, q: 12, g: 0.78 },
    { f: 2480, q: 13, g: 0.3 },
  ],
  oh: [
    { f: 570, q: 9, g: 1 },
    { f: 840, q: 11, g: 0.7 },
    { f: 2410, q: 12, g: 0.22 },
  ],
  oo: [
    { f: 300, q: 8.5, g: 1 },
    { f: 870, q: 10, g: 0.62 },
    { f: 2240, q: 12, g: 0.18 },
  ],
};

const VOWEL_ORDER: readonly HuroVowelId[] = ["oo", "oh", "ah", "eh"];

type PhraseHit = {
  voice: "huro" | "mahonera";
  tone: "root" | "third" | "fifth" | "octave";
  vowel: HuroVowelId;
  yodel: boolean;
  durSteps: number;
};

const HURO_PHRASE: readonly (PhraseHit | null)[] = [
  { voice: "huro", tone: "octave", vowel: "eh", yodel: false, durSteps: 1.6 },
  null,
  { voice: "huro", tone: "fifth", vowel: "ah", yodel: true, durSteps: 1.2 },
  null,
  { voice: "huro", tone: "octave", vowel: "oh", yodel: false, durSteps: 1.5 },
  null,
  { voice: "huro", tone: "third", vowel: "eh", yodel: true, durSteps: 1.1 },
  null,
  { voice: "huro", tone: "root", vowel: "ah", yodel: false, durSteps: 1.4 },
  { voice: "huro", tone: "fifth", vowel: "eh", yodel: true, durSteps: 0.9 },
  null,
  { voice: "huro", tone: "octave", vowel: "oh", yodel: false, durSteps: 1.3 },
];

const MAHONERA_PHRASE: readonly (PhraseHit | null)[] = [
  { voice: "mahonera", tone: "root", vowel: "oh", yodel: false, durSteps: 1.7 },
  null,
  null,
  { voice: "mahonera", tone: "fifth", vowel: "oo", yodel: false, durSteps: 0.9 },
  { voice: "mahonera", tone: "root", vowel: "oh", yodel: false, durSteps: 1.5 },
  null,
  null,
  { voice: "mahonera", tone: "root", vowel: "oo", yodel: false, durSteps: 0.85 },
  { voice: "mahonera", tone: "fifth", vowel: "oh", yodel: false, durSteps: 1.6 },
  null,
  { voice: "mahonera", tone: "root", vowel: "ah", yodel: false, durSteps: 0.8 },
  null,
];

function clamp(n: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, n));
}

function clampVol(n: number): number {
  if (!Number.isFinite(n)) return 0;
  return clamp(n, 0, 100);
}

function loudnessScale(mode: HuroLoudness): number {
  if (mode === "max") return 1;
  if (mode === "loud") return 0.78;
  return 0.56;
}

function chordDegree(chordNum: number, tone: PhraseHit["tone"]): number {
  const root = ((Math.round(chordNum) - 1) % 7 + 7) % 7;
  if (tone === "third") return (root + 2) % 7;
  if (tone === "fifth") return (root + 4) % 7;
  return root;
}

function octaveFor(voice: PhraseHit["voice"], tone: PhraseHit["tone"], yodel: boolean, brightness: number): number {
  if (voice === "mahonera") {
    return -1;
  }
  const brightLift = brightness >= 72 ? 1 : 0;
  if (tone === "octave") return 3 + brightLift;
  if (yodel) return 2 + brightLift;
  return 2 + brightLift;
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function vowelFromBrightness(brightness: number, hint: HuroVowelId): HuroVowelId {
  const b = clamp(brightness, 0, 100) / 100;
  if (b < 0.22) return "oo";
  if (b < 0.42) return hint === "eh" ? "oh" : hint === "ah" ? "oh" : hint;
  if (b > 0.82) return hint === "oo" ? "oh" : hint === "oh" ? "ah" : "eh";
  return hint;
}

function formantsFor(vowel: HuroVowelId, brightness: number, voice: PhraseHit["voice"]): readonly [Formant, Formant, Formant] {
  const base = VOWELS[vowel];
  const bright = clamp(brightness, 0, 100) / 100;
  const shift = lerp(0.86, 1.16, bright) * (voice === "huro" ? 1.08 : 0.92);
  const qScale = voice === "huro" ? 1.08 : 0.94;
  return [
    { f: base[0].f * shift, q: base[0].q * qScale, g: base[0].g },
    { f: base[1].f * shift, q: base[1].q * qScale, g: base[1].g * lerp(0.85, 1.15, bright) },
    { f: base[2].f * shift, q: base[2].q, g: base[2].g * lerp(0.7, 1.25, bright) },
  ];
}

function makeNoiseBuffer(ctx: AudioContext): AudioBuffer {
  const len = Math.max(1, Math.floor(ctx.sampleRate * 1.6));
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  let last = 0;
  for (let i = 0; i < len; i++) {
    const white = Math.random() * 2 - 1;
    last = last * 0.86 + white * 0.14;
    data[i] = last;
  }
  return buf;
}

function makeGlottalWave(ctx: AudioContext): PeriodicWave {
  const n = 32;
  const real = new Float32Array(n);
  const imag = new Float32Array(n);
  for (let i = 1; i < n; i++) {
    const tilt = 1 / Math.pow(i, 1.15);
    imag[i] = tilt * (i % 2 === 0 ? 0.72 : 1);
    real[i] = tilt * 0.08;
  }
  return ctx.createPeriodicWave(real, imag, { disableNormalization: false });
}

class VocalVoice {
  readonly output: GainNode;
  private readonly ctx: AudioContext;
  private readonly osc: OscillatorNode;
  private readonly oscDetune: OscillatorNode;
  private readonly breath: AudioBufferSourceNode;
  private readonly breathGain: GainNode;
  private readonly sourceMix: GainNode;
  private readonly formants: BiquadFilterNode[];
  private readonly formantGains: GainNode[];
  private readonly vowelMix: GainNode;
  private readonly env: GainNode;
  private readonly vibrato: OscillatorNode;
  private readonly vibratoGain: GainNode;
  private readonly kind: PhraseHit["voice"];
  private disposed = false;
  private currentFreq = 220;

  constructor(ctx: AudioContext, kind: PhraseHit["voice"], noise: AudioBuffer, wave: PeriodicWave) {
    this.ctx = ctx;
    this.kind = kind;
    const now = ctx.currentTime;

    this.osc = ctx.createOscillator();
    this.osc.setPeriodicWave(wave);
    this.osc.frequency.setValueAtTime(kind === "huro" ? 520 : 110, now);

    this.oscDetune = ctx.createOscillator();
    this.oscDetune.type = "triangle";
    this.oscDetune.frequency.setValueAtTime(kind === "huro" ? 523 : 111, now);
    const detuneGain = ctx.createGain();
    detuneGain.gain.value = kind === "huro" ? 0.18 : 0.12;

    this.breath = ctx.createBufferSource();
    this.breath.buffer = noise;
    this.breath.loop = true;
    this.breathGain = ctx.createGain();
    this.breathGain.gain.value = kind === "huro" ? 0.045 : 0.03;
    const breathFilter = ctx.createBiquadFilter();
    breathFilter.type = "bandpass";
    breathFilter.frequency.value = kind === "huro" ? 2800 : 900;
    breathFilter.Q.value = 0.7;

    this.sourceMix = ctx.createGain();
    this.sourceMix.gain.value = 1;

    this.formants = [0, 1, 2].map(() => {
      const bp = ctx.createBiquadFilter();
      bp.type = "bandpass";
      return bp;
    });
    this.formantGains = [0, 1, 2].map(() => ctx.createGain());
    this.vowelMix = ctx.createGain();
    this.vowelMix.gain.value = 1.15;

    this.env = ctx.createGain();
    this.env.gain.setValueAtTime(0.0001, now);

    this.output = ctx.createGain();
    this.output.gain.setValueAtTime(0.0001, now);

    this.vibrato = ctx.createOscillator();
    this.vibrato.type = "sine";
    this.vibrato.frequency.setValueAtTime(kind === "huro" ? 5.4 : 4.3, now);
    this.vibratoGain = ctx.createGain();
    this.vibratoGain.gain.setValueAtTime(kind === "huro" ? 7.5 : 3.2, now);

    this.osc.connect(this.sourceMix);
    this.oscDetune.connect(detuneGain);
    detuneGain.connect(this.sourceMix);
    this.breath.connect(breathFilter);
    breathFilter.connect(this.breathGain);
    this.breathGain.connect(this.sourceMix);

    for (let i = 0; i < 3; i++) {
      this.sourceMix.connect(this.formants[i]);
      this.formants[i].connect(this.formantGains[i]);
      this.formantGains[i].connect(this.vowelMix);
    }
    const body = ctx.createBiquadFilter();
    body.type = "lowpass";
    body.frequency.value = kind === "huro" ? 4200 : 1800;
    body.Q.value = 0.6;
    this.vowelMix.connect(body);
    body.connect(this.env);
    this.env.connect(this.output);

    this.vibrato.connect(this.vibratoGain);
    this.vibratoGain.connect(this.osc.frequency);
    this.vibratoGain.connect(this.oscDetune.frequency);

    this.applyFormants(formantsFor(kind === "huro" ? "eh" : "oh", DEFAULT_HURO_BRIGHTNESS, kind), now);

    this.osc.start(now);
    this.oscDetune.start(now);
    this.breath.start(now);
    this.vibrato.start(now);
  }

  setLevel(level: number, when: number): void {
    if (this.disposed) return;
    const g = Math.max(0.0001, level);
    this.output.gain.cancelScheduledValues(when);
    this.output.gain.setTargetAtTime(level <= 0.001 ? 0.0001 : g, when, 0.03);
  }

  setBrightness(brightness: number, vowel: HuroVowelId, when: number): void {
    if (this.disposed) return;
    this.applyFormants(formantsFor(vowel, brightness, this.kind), when);
    const breathAmt = this.kind === "huro" ? lerp(0.03, 0.07, brightness / 100) : lerp(0.02, 0.045, brightness / 100);
    this.breathGain.gain.setTargetAtTime(breathAmt, when, 0.05);
  }

  sing(freq: number, vowel: HuroVowelId, brightness: number, durSec: number, yodel: boolean, when: number): void {
    if (this.disposed) return;
    const safeFreq = clamp(freq, 55, 1400);
    const glide = yodel ? 0.028 : this.kind === "huro" ? 0.055 : 0.04;
    this.osc.frequency.cancelScheduledValues(when);
    this.oscDetune.frequency.cancelScheduledValues(when);
    this.osc.frequency.setTargetAtTime(safeFreq, when, glide);
    this.oscDetune.frequency.setTargetAtTime(safeFreq * (this.kind === "huro" ? 1.006 : 0.994), when, glide);
    this.currentFreq = safeFreq;
    this.applyFormants(formantsFor(vowel, brightness, this.kind), when);

    const attack = this.kind === "huro" ? 0.045 : 0.028;
    const release = this.kind === "huro" ? 0.09 : 0.06;
    const peak = this.kind === "huro" ? 0.92 : 1;
    const holdUntil = when + Math.max(0.08, durSec - release);
    this.env.gain.cancelScheduledValues(when);
    this.env.gain.setTargetAtTime(0.0001, when, 0.008);
    this.env.gain.setTargetAtTime(peak, when + 0.012, attack);
    this.env.gain.setTargetAtTime(0.0001, holdUntil, release);
  }

  rest(when: number): void {
    if (this.disposed) return;
    this.env.gain.cancelScheduledValues(when);
    this.env.gain.setTargetAtTime(0.0001, when, 0.04);
  }

  dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    const now = this.ctx.currentTime;
    try {
      this.env.gain.cancelScheduledValues(now);
      this.env.gain.setTargetAtTime(0.0001, now, 0.02);
      this.output.gain.setTargetAtTime(0.0001, now, 0.02);
    } catch {
      // Context may already be closed.
    }
    const stopAt = now + 0.05;
    for (const node of [this.osc, this.oscDetune, this.breath, this.vibrato]) {
      try {
        node.stop(stopAt);
      } catch {
        // already stopped
      }
    }
    window.setTimeout(() => {
      for (const node of [
        this.osc,
        this.oscDetune,
        this.breath,
        this.breathGain,
        this.sourceMix,
        this.vowelMix,
        this.env,
        this.output,
        this.vibrato,
        this.vibratoGain,
        ...this.formants,
        ...this.formantGains,
      ]) {
        try {
          node.disconnect();
        } catch {
          // ignore
        }
      }
    }, 80);
  }

  private applyFormants(forms: readonly [Formant, Formant, Formant], when: number): void {
    for (let i = 0; i < 3; i++) {
      const form = forms[i];
      this.formants[i].frequency.setTargetAtTime(clamp(form.f, 80, this.ctx.sampleRate * 0.45), when, 0.04);
      this.formants[i].Q.setTargetAtTime(form.q, when, 0.04);
      this.formantGains[i].gain.setTargetAtTime(form.g, when, 0.04);
    }
  }
}

function hitsForStyle(style: HuroStyleId, phrasePulse: number, phraseIndex: number): PhraseHit[] {
  const slot = ((phrasePulse % 12) + 12) % 12;
  const huroHit = HURO_PHRASE[slot];
  const mahHit = MAHONERA_PHRASE[slot];
  if (style === "huro") return huroHit ? [huroHit] : [];
  if (style === "mahonera") return mahHit ? [mahHit] : [];
  if (style === "call_response") {
    const call = phraseIndex % 2 === 0;
    if (call) return huroHit ? [huroHit] : [];
    return mahHit ? [mahHit] : [];
  }
  const out: PhraseHit[] = [];
  if (huroHit) out.push(huroHit);
  if (mahHit) out.push(mahHit);
  return out;
}

export class HuroSingingEngine {
  private ctx: AudioContext | null = null;
  private dest: AudioNode | null = null;
  private bus: GainNode | null = null;
  private analyser: AnalyserNode | null = null;
  private peakBuf: Uint8Array<ArrayBuffer> | null = null;
  private huroVoice: VocalVoice | null = null;
  private mahVoice: VocalVoice | null = null;
  private noise: AudioBuffer | null = null;
  private wave: PeriodicWave | null = null;
  private params: HuroEngineParams = {
    enabled: false,
    huroVol: DEFAULT_HURO_VOL,
    mahoneraVol: DEFAULT_MAHONERA_VOL,
    style: DEFAULT_HURO_STYLE,
    brightness: DEFAULT_HURO_BRIGHTNESS,
    loudness: "max",
  };
  private lock: HuroSongLock = {
    playing: false,
    clockSec: 0,
    stepSec: 0.285,
    steps: [],
    freqFor: () => 220,
  };
  private timer: number | null = null;
  private lastStep = -1;
  private lastCycle = -1;
  private running = false;
  private disposed = false;

  attach(ctx: AudioContext, dest: AudioNode): void {
    if (this.disposed) return;
    if (this.ctx === ctx && this.bus) {
      if (this.dest !== dest) {
        try {
          this.analyser?.disconnect();
        } catch {
          // ignore
        }
        this.analyser?.connect(dest);
        this.dest = dest;
      }
      return;
    }
    this.teardownGraph();
    this.ctx = ctx;
    this.dest = dest;
    this.noise = makeNoiseBuffer(ctx);
    this.wave = makeGlottalWave(ctx);
    this.bus = ctx.createGain();
    this.bus.gain.value = 0.0001;
    this.analyser = ctx.createAnalyser();
    this.analyser.fftSize = 512;
    this.peakBuf = new Uint8Array(new ArrayBuffer(this.analyser.fftSize));
    this.bus.connect(this.analyser);
    this.analyser.connect(dest);
    this.huroVoice = new VocalVoice(ctx, "huro", this.noise, this.wave);
    this.mahVoice = new VocalVoice(ctx, "mahonera", this.noise, this.wave);
    this.huroVoice.output.connect(this.bus);
    this.mahVoice.output.connect(this.bus);
    this.applyMix(ctx.currentTime);
  }

  setParams(next: Partial<HuroEngineParams>): void {
    if (this.disposed) return;
    this.params = {
      enabled: next.enabled ?? this.params.enabled,
      huroVol: clampVol(next.huroVol ?? this.params.huroVol),
      mahoneraVol: clampVol(next.mahoneraVol ?? this.params.mahoneraVol),
      style: next.style ?? this.params.style,
      brightness: clamp(next.brightness ?? this.params.brightness, 0, 100),
      loudness: next.loudness ?? this.params.loudness,
    };
    if (this.ctx) this.applyMix(this.ctx.currentTime);
    if (!this.params.enabled || !this.lock.playing) {
      this.silenceVoices();
    }
  }

  setSongLock(lock: HuroSongLock): void {
    if (this.disposed) return;
    const wasPlaying = this.lock.playing;
    this.lock = lock;
    if (!lock.playing) {
      this.lastStep = -1;
      this.silenceVoices();
      return;
    }
    if (!wasPlaying) this.lastStep = -1;
  }

  start(): void {
    if (this.disposed || this.running) return;
    this.running = true;
    this.tick();
    this.timer = window.setInterval(() => this.tick(), 28);
  }

  stop(): void {
    this.running = false;
    if (this.timer !== null) {
      window.clearInterval(this.timer);
      this.timer = null;
    }
    this.lastStep = -1;
    this.silenceVoices();
    if (this.bus && this.ctx) {
      const now = this.ctx.currentTime;
      try {
        this.bus.gain.cancelScheduledValues(now);
        this.bus.gain.setTargetAtTime(0.0001, now, 0.03);
      } catch {
        // ignore
      }
    }
  }

  dispose(): void {
    this.stop();
    this.disposed = true;
    this.teardownGraph();
    this.ctx = null;
    this.dest = null;
  }

  isActive(): boolean {
    return this.running && this.params.enabled && this.lock.playing;
  }

  getPeak(): number {
    if (!this.analyser || !this.peakBuf) return 0;
    this.analyser.getByteTimeDomainData(this.peakBuf);
    let peak = 0;
    for (let i = 0; i < this.peakBuf.length; i++) {
      peak = Math.max(peak, Math.abs(this.peakBuf[i] - 128) / 128);
    }
    return peak;
  }

  private applyMix(when: number): void {
    if (!this.bus || !this.huroVoice || !this.mahVoice) return;
    const live = this.params.enabled && this.lock.playing;
    const master = live ? 0.34 * loudnessScale(this.params.loudness) : 0.0001;
    try {
      this.bus.gain.cancelScheduledValues(when);
      this.bus.gain.setTargetAtTime(master, when, 0.035);
    } catch {
      // ignore
    }
    const style = this.params.style;
    const huroOn = live && style !== "mahonera";
    const mahOn = live && style !== "huro";
    this.huroVoice.setLevel(huroOn ? (this.params.huroVol / 100) * 0.95 : 0, when);
    this.mahVoice.setLevel(mahOn ? (this.params.mahoneraVol / 100) * 1.05 : 0, when);
    const bright = this.params.brightness;
    this.huroVoice.setBrightness(bright, vowelFromBrightness(bright, "eh"), when);
    this.mahVoice.setBrightness(bright, vowelFromBrightness(bright, "oh"), when);
  }

  private silenceVoices(): void {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    this.huroVoice?.rest(now);
    this.mahVoice?.rest(now);
    this.applyMix(now);
  }

  private tick(): void {
    if (this.disposed || !this.running || !this.ctx || this.ctx.state === "closed") return;
    if (this.ctx.state !== "running") return;
    const lock = this.lock;
    if (!this.params.enabled || !lock.playing || lock.steps.length === 0 || lock.stepSec <= 0) {
      if (this.lastStep !== -1) this.silenceVoices();
      this.lastStep = -1;
      return;
    }

    const exact = lock.clockSec / lock.stepSec;
    const stepCount = lock.steps.length;
    const idx = ((Math.floor(exact) % stepCount) + stepCount) % stepCount;
    const cycle = Math.floor(exact / stepCount);
    if (idx === this.lastStep && cycle === this.lastCycle) return;
    this.lastStep = idx;
    this.lastCycle = cycle;

    const step = lock.steps[idx];
    const chordNum = step?.chordNum && step.chordNum > 0 ? step.chordNum : 1;
    const phrasePulse = idx % 12;
    const phraseIndex = Math.floor(idx / 12);
    const hits = hitsForStyle(this.params.style, phrasePulse, phraseIndex);
    const now = this.ctx.currentTime + 0.012;
    const stepDur = lock.stepSec;

    let sangHuro = false;
    let sangMah = false;
    for (const hit of hits) {
      const degree = chordDegree(chordNum, hit.tone);
      const octave = octaveFor(hit.voice, hit.tone, hit.yodel, this.params.brightness);
      const freq = lock.freqFor(degree, octave);
      const vowel = vowelFromBrightness(this.params.brightness, hit.vowel);
      const dur = Math.max(0.09, hit.durSteps * stepDur);
      if (hit.voice === "huro") {
        this.huroVoice?.sing(freq, vowel, this.params.brightness, dur, hit.yodel, now);
        sangHuro = true;
      } else {
        this.mahVoice?.sing(freq, vowel, this.params.brightness, dur, false, now);
        sangMah = true;
      }
    }
    if (!sangHuro) this.huroVoice?.rest(now);
    if (!sangMah) this.mahVoice?.rest(now);
    this.applyMix(this.ctx.currentTime);
  }

  private teardownGraph(): void {
    this.huroVoice?.dispose();
    this.mahVoice?.dispose();
    this.huroVoice = null;
    this.mahVoice = null;
    if (this.analyser) {
      try {
        this.analyser.disconnect();
      } catch {
        // ignore
      }
    }
    if (this.bus) {
      try {
        this.bus.disconnect();
      } catch {
        // ignore
      }
    }
    this.analyser = null;
    this.peakBuf = null;
    this.bus = null;
    this.noise = null;
    this.wave = null;
  }
}

export function huroStyleById(id: HuroStyleId): HuroStyleDef {
  return HURO_STYLES.find((s) => s.id === id) ?? HURO_STYLES[0];
}
