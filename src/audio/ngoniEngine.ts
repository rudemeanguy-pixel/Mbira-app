/**
 * Live Kamale / Donso Ngoni engine.
 * Karplus-Strong nylon plucks + calabash body filters, scheduled on the audio clock
 * so 432/440 retunes, mix changes, and latched variations never restart playback.
 */

import { getPitchScale, getReferenceHz } from "../lib/referencePitch";
import type { NgoniStep, StringSpec, TuningDef, VariationConfig, VoiceId } from "../data/ngoniSongs";
import {
  applyVariation,
  midiForString,
  resolveHit,
  songById,
  stageFilter,
  type LessonStage,
} from "../data/ngoniSongs";

export type LoudnessMode = "normal" | "loud" | "max";

export type NgoniMix = {
  bassVol: number;
  leadVol: number;
  percVol: number;
  percOn: boolean;
  seseOn: boolean;
  loudness: LoudnessMode;
};

export type NgoniTransport = {
  songId: string;
  leadSongId: string;
  bpm: number;
  stage: LessonStage;
  variation: VariationConfig;
  strings: StringSpec[];
  tuning: TuningDef;
  root: string;
  voice: VoiceId;
};

type ScheduledFlash = { rank: number; at: number; hand: "L" | "R" };

const LOOKAHEAD_SEC = 0.12;
const TICK_MS = 25;

function loudGain(mode: LoudnessMode): number {
  return mode === "max" ? 1.35 : mode === "loud" ? 1.05 : 0.78;
}

function midiToConcertHz(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

function clamp(n: number, lo: number, hi: number): number {
  return Math.min(hi, Math.max(lo, n));
}

/** Extended Karplus-Strong: filtered noise burst, averaging loop, pick transient. */
export function renderNgoniPluck(
  freq: number,
  sampleRate: number,
  voice: VoiceId,
  sese: boolean
): Float32Array {
  const f = clamp(freq, 55, 1800);
  const bass = f < 196;
  const donso = voice === "donso";
  const duration = bass ? (donso ? 1.85 : 1.55) : donso ? 1.25 : 1.05;
  const n = Math.max(64, Math.floor(sampleRate * duration));
  const period = Math.max(2, Math.round(sampleRate / f));
  const delay = new Float32Array(period);

  let lp = 0;
  const bright = bass ? 0.28 : donso ? 0.38 : 0.46;
  for (let i = 0; i < period; i++) {
    const noise = Math.random() * 2 - 1;
    lp = lp + bright * (noise - lp);
    const pick = Math.sin((Math.PI * i) / period);
    delay[i] = lp * 0.82 + pick * (bass ? 0.18 : 0.28);
  }

  const out = new Float32Array(n);
  const decay = bass ? (donso ? 0.9972 : 0.9964) : donso ? 0.9948 : 0.9936;
  const blend = bass ? 0.54 : 0.5;
  let idx = 0;
  let prev = 0;
  for (let i = 0; i < n; i++) {
    const s = delay[idx];
    const nxt = delay[(idx + 1) % period];
    const avg = blend * s + (1 - blend) * nxt;
    const damped = avg * decay;
    delay[idx] = damped;
    const t = i / sampleRate;
    const attack = t < 0.0025 ? t / 0.0025 : 1;
    const pickClick = t < 0.008 ? (1 - t / 0.008) * (Math.random() * 2 - 1) * (bass ? 0.08 : 0.14) : 0;
    let v = (s * 0.92 + pickClick) * attack;
    if (sese && t < 0.42) {
      const buzz = (Math.random() * 2 - 1) * Math.exp(-t * (bass ? 7 : 10)) * (bass ? 0.07 : 0.045);
      v += buzz;
    }
    // Gentle body colour: keep the fundamental, soften glass-synth highs.
    prev = prev + 0.18 * (v - prev);
    out[i] = bass ? v * 0.72 + prev * 0.28 : v * 0.88 + prev * 0.12;
    idx = (idx + 1) % period;
  }

  // Short fade so buffer ends never click.
  const fade = Math.min(400, Math.floor(n * 0.08));
  for (let i = 0; i < fade; i++) {
    out[n - 1 - i] *= i / fade;
  }
  return out;
}

function renderNoiseBurst(sampleRate: number, seconds: number, decay: number, hp: number): Float32Array {
  const n = Math.max(32, Math.floor(sampleRate * seconds));
  const out = new Float32Array(n);
  let prev = 0;
  for (let i = 0; i < n; i++) {
    const t = i / sampleRate;
    const noise = Math.random() * 2 - 1;
    const high = noise - hp * prev;
    prev = noise;
    out[i] = high * Math.exp(-t * decay);
  }
  return out;
}

function renderCalabashSlap(sampleRate: number): Float32Array {
  const n = Math.floor(sampleRate * 0.18);
  const out = new Float32Array(n);
  let prev = 0;
  for (let i = 0; i < n; i++) {
    const t = i / sampleRate;
    const noise = Math.random() * 2 - 1;
    const hp = noise - 0.55 * prev;
    prev = noise;
    const thump = Math.sin(Math.PI * 2 * 118 * t) * Math.exp(-t * 26);
    out[i] = thump * 0.72 + hp * Math.exp(-t * 38) * 0.28;
  }
  return out;
}

function renderBara(sampleRate: number): Float32Array {
  const n = Math.floor(sampleRate * 0.22);
  const out = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const t = i / sampleRate;
    const skin = Math.sin(Math.PI * 2 * 92 * t) * Math.exp(-t * 18);
    const gourd = Math.sin(Math.PI * 2 * 168 * t) * Math.exp(-t * 22) * 0.35;
    out[i] = skin * 0.7 + gourd;
  }
  return out;
}

export class NgoniEngine {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private bassBus: GainNode | null = null;
  private leadBus: GainNode | null = null;
  private percBus: GainNode | null = null;
  private bodyLp: BiquadFilterNode | null = null;
  private bodyPeak: BiquadFilterNode | null = null;
  private bassShelf: BiquadFilterNode | null = null;
  private compressor: DynamicsCompressorNode | null = null;

  private playing = false;
  private timer: number | null = null;
  private nextStepTime = 0;
  private stepIndex = 0;
  private cycleIndex = 0;
  private transport: NgoniTransport | null = null;
  private requested: NgoniTransport | null = null;
  private pendingSongId: string | null = null;
  private pendingLeadSongId: string | null = null;
  private pendingVariation: VariationConfig | null = null;
  private pendingStage: LessonStage | null = null;
  private mix: NgoniMix = {
    bassVol: 100,
    leadVol: 100,
    percVol: 70,
    percOn: true,
    seseOn: true,
    loudness: "loud",
  };

  private pluckCache = new Map<string, AudioBuffer>();
  private shakerBuf: AudioBuffer | null = null;
  private slapBuf: AudioBuffer | null = null;
  private baraBuf: AudioBuffer | null = null;
  private flashes: ScheduledFlash[] = [];
  private pitchScale = getPitchScale();

  attach(ctx: AudioContext): void {
    if (this.ctx === ctx && this.master) return;
    this.disposeGraph();
    this.ctx = ctx;
    const master = ctx.createGain();
    const bassBus = ctx.createGain();
    const leadBus = ctx.createGain();
    const percBus = ctx.createGain();
    const bassShelf = ctx.createBiquadFilter();
    bassShelf.type = "lowshelf";
    bassShelf.frequency.value = 180;
    bassShelf.gain.value = 4.5;
    const bodyLp = ctx.createBiquadFilter();
    bodyLp.type = "lowpass";
    bodyLp.frequency.value = 4200;
    bodyLp.Q.value = 0.7;
    const bodyPeak = ctx.createBiquadFilter();
    bodyPeak.type = "peaking";
    bodyPeak.frequency.value = 240;
    bodyPeak.Q.value = 1.1;
    bodyPeak.gain.value = 3.2;
    const compressor = ctx.createDynamicsCompressor();
    compressor.threshold.value = -18;
    compressor.knee.value = 12;
    compressor.ratio.value = 3.2;
    compressor.attack.value = 0.004;
    compressor.release.value = 0.12;

    bassBus.connect(bassShelf);
    bassShelf.connect(bodyPeak);
    leadBus.connect(bodyPeak);
    percBus.connect(bodyPeak);
    bodyPeak.connect(bodyLp);
    bodyLp.connect(compressor);
    compressor.connect(master);
    master.connect(ctx.destination);

    this.master = master;
    this.bassBus = bassBus;
    this.leadBus = leadBus;
    this.percBus = percBus;
    this.bodyLp = bodyLp;
    this.bodyPeak = bodyPeak;
    this.bassShelf = bassShelf;
    this.compressor = compressor;
    this.applyMix();
    this.rebuildPercussion();
  }

  setMix(mix: Partial<NgoniMix>): void {
    this.mix = { ...this.mix, ...mix };
    this.applyMix();
  }

  setTransport(next: NgoniTransport): void {
    this.requested = next;
    if (!this.playing || !this.transport) {
      this.transport = next;
      return;
    }
    // Keep the sounding cycle intact; latch song / variation / stage on the next bar.
    this.transport = {
      ...this.transport,
      bpm: next.bpm,
      strings: next.strings,
      tuning: next.tuning,
      root: next.root,
      voice: next.voice,
    };
    if (next.songId !== this.transport.songId) this.pendingSongId = next.songId;
    if (next.leadSongId !== this.transport.leadSongId) this.pendingLeadSongId = next.leadSongId;
    if (next.stage !== this.transport.stage) this.pendingStage = next.stage;
    if (
      next.variation.style !== this.transport.variation.style ||
      next.variation.highLines !== this.transport.variation.highLines
    ) {
      this.pendingVariation = { ...next.variation };
    }
  }

  /** Live 432/440 retune: keep the clock, retune subsequent plucks. */
  setReferenceHz(_hz: number = getReferenceHz()): void {
    this.pitchScale = getPitchScale(_hz);
    this.pluckCache.clear();
  }

  start(ctx: AudioContext, transport: NgoniTransport, mix: NgoniMix): void {
    this.attach(ctx);
    this.transport = transport;
    this.requested = transport;
    this.mix = mix;
    this.applyMix();
    this.pendingSongId = null;
    this.pendingLeadSongId = null;
    this.pendingVariation = null;
    this.pendingStage = null;
    this.stepIndex = 0;
    this.cycleIndex = 0;
    this.playing = true;
    this.nextStepTime = ctx.currentTime + 0.04;
    this.startTicker();
  }

  stop(): void {
    this.playing = false;
    this.stopTicker();
    this.flashes = [];
    this.pendingSongId = null;
    this.pendingLeadSongId = null;
    this.pendingVariation = null;
    this.pendingStage = null;
  }

  isPlaying(): boolean {
    return this.playing;
  }

  getStepIndex(): number {
    return this.stepIndex;
  }

  getCycleIndex(): number {
    return this.cycleIndex;
  }

  consumeFlashes(now: number): ScheduledFlash[] {
    const due = this.flashes.filter((f) => f.at <= now + 0.03);
    this.flashes = this.flashes.filter((f) => f.at > now + 0.03);
    return due;
  }

  pluckLive(spec: StringSpec, tuning: TuningDef, root: string, voice: VoiceId, handBoost = 1): void {
    const ctx = this.ctx;
    if (!ctx || !this.master) return;
    const midi = midiForString(tuning, root, spec);
    const freq = midiToConcertHz(midi) * this.pitchScale;
    const when = ctx.currentTime;
    this.firePluck(spec, freq, voice, when, spec.side === "L" ? this.mix.bassVol : this.mix.leadVol, handBoost);
  }

  dispose(): void {
    this.stop();
    this.disposeGraph();
    this.ctx = null;
    this.pluckCache.clear();
  }

  private applyMix(): void {
    if (!this.bassBus || !this.leadBus || !this.percBus || !this.master) return;
    const loud = loudGain(this.mix.loudness);
    this.bassBus.gain.value = (this.mix.bassVol / 100) * 1.05;
    this.leadBus.gain.value = (this.mix.leadVol / 100) * 0.95;
    this.percBus.gain.value = this.mix.percOn ? (this.mix.percVol / 100) * 0.85 : 0;
    this.master.gain.value = loud;
  }

  private rebuildPercussion(): void {
    const ctx = this.ctx;
    if (!ctx) return;
    const toBuf = (pcm: Float32Array) => {
      const buf = ctx.createBuffer(1, pcm.length, ctx.sampleRate);
      buf.getChannelData(0).set(pcm);
      return buf;
    };
    this.shakerBuf = toBuf(renderNoiseBurst(ctx.sampleRate, 0.07, 62, 0.82));
    this.slapBuf = toBuf(renderCalabashSlap(ctx.sampleRate));
    this.baraBuf = toBuf(renderBara(ctx.sampleRate));
  }

  private startTicker(): void {
    this.stopTicker();
    const tick = () => {
      if (!this.playing) return;
      this.schedule();
      this.timer = window.setTimeout(tick, TICK_MS);
    };
    tick();
  }

  private stopTicker(): void {
    if (this.timer !== null) {
      window.clearTimeout(this.timer);
      this.timer = null;
    }
  }

  private currentSongSteps(): NgoniStep[] {
    const t = this.transport;
    if (!t) return [];
    const bassSong = songById(t.songId);
    const leadSong = songById(t.leadSongId || t.songId);
    const bassVar = applyVariation(bassSong.steps, t.variation, this.cycleIndex);
    const leadVar = applyVariation(leadSong.steps, t.variation, this.cycleIndex);
    const count = Math.max(bassVar.length, leadVar.length);
    const out: NgoniStep[] = [];
    for (let i = 0; i < count; i++) {
      const b = bassVar[i % bassVar.length];
      const l = leadVar[i % leadVar.length];
      out.push(
        stageFilter(
          {
            bass: b.bass,
            lead: l.lead,
            perc: b.perc || l.perc,
          },
          t.stage
        )
      );
    }
    return out;
  }

  private schedule(): void {
    const ctx = this.ctx;
    const t = this.transport;
    if (!ctx || !t || !this.playing) return;
    const song = songById(t.songId);
    const stepSec = 60 / Math.max(40, t.bpm) / Math.max(1, song.stepsPerBeat);
    while (this.nextStepTime < ctx.currentTime + LOOKAHEAD_SEC) {
      if (this.stepIndex === 0) {
        if (this.pendingSongId) {
          t.songId = this.pendingSongId;
          this.pendingSongId = null;
        }
        if (this.pendingLeadSongId) {
          t.leadSongId = this.pendingLeadSongId;
          this.pendingLeadSongId = null;
        }
        if (this.pendingVariation) {
          t.variation = this.pendingVariation;
          this.pendingVariation = null;
        }
        if (this.pendingStage) {
          t.stage = this.pendingStage;
          this.pendingStage = null;
        }
        if (this.requested) {
          t.bpm = this.requested.bpm;
          t.strings = this.requested.strings;
          t.tuning = this.requested.tuning;
          t.root = this.requested.root;
          t.voice = this.requested.voice;
        }
      }
      const liveSong = songById(t.songId);
      const liveStepSec = 60 / Math.max(40, t.bpm) / Math.max(1, liveSong.stepsPerBeat);
      const steps = this.currentSongSteps();
      const st = steps[this.stepIndex % steps.length];
      if (st) this.playStep(st, this.nextStepTime, t);
      this.stepIndex += 1;
      if (this.stepIndex >= steps.length) {
        this.stepIndex = 0;
        this.cycleIndex += 1;
      }
      this.nextStepTime += liveStepSec || stepSec;
    }
  }

  private playStep(st: NgoniStep, when: number, t: NgoniTransport): void {
    const high = t.variation.highLines || t.variation.style === "high";
    for (const hit of st.bass) {
      const spec = resolveHit(t.strings, hit, false);
      if (!spec) continue;
      const freq = midiToConcertHz(midiForString(t.tuning, t.root, spec)) * this.pitchScale;
      this.firePluck(spec, freq, t.voice, when, this.mix.bassVol, 1);
      this.flashes.push({ rank: spec.rank, at: when, hand: "L" });
    }
    for (const hit of st.lead) {
      const spec = resolveHit(t.strings, hit, high);
      if (!spec) continue;
      const freq = midiToConcertHz(midiForString(t.tuning, t.root, spec)) * this.pitchScale;
      this.firePluck(spec, freq, t.voice, when, this.mix.leadVol, 1);
      this.flashes.push({ rank: spec.rank, at: when, hand: "R" });
    }
    if (this.mix.percOn && this.mix.percVol > 0 && (st.perc === 1 || st.perc === 2 || st.perc === 3)) {
      this.firePerc(st.perc, when);
    }
  }

  private firePluck(
    spec: StringSpec,
    freq: number,
    voice: VoiceId,
    when: number,
    vol: number,
    boost: number
  ): void {
    const ctx = this.ctx;
    if (!ctx || vol <= 0.5) return;
    const buf = this.bufferFor(freq, voice);
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const g = ctx.createGain();
    const bass = spec.side === "L" || freq < 196;
    g.gain.value = (bass ? 0.95 : 0.78) * boost;
    src.connect(g);
    g.connect(bass ? this.bassBus! : this.leadBus!);
    src.start(when);
    src.stop(when + buf.duration + 0.02);
  }

  private firePerc(kind: 1 | 2 | 3, when: number): void {
    const ctx = this.ctx;
    if (!ctx || !this.percBus) return;
    const buf = kind === 2 ? this.slapBuf : kind === 3 ? this.baraBuf : this.shakerBuf;
    if (!buf) return;
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const g = ctx.createGain();
    g.gain.value = kind === 1 ? 0.45 : 0.8;
    src.connect(g);
    g.connect(this.percBus);
    src.start(when);
    src.stop(when + buf.duration + 0.02);
  }

  private bufferFor(freq: number, voice: VoiceId): AudioBuffer {
    const ctx = this.ctx!;
    const key = voice + "|" + (this.mix.seseOn ? 1 : 0) + "|" + freq.toFixed(2) + "|" + ctx.sampleRate;
    const hit = this.pluckCache.get(key);
    if (hit) return hit;
    const pcm = renderNgoniPluck(freq, ctx.sampleRate, voice, this.mix.seseOn);
    const buf = ctx.createBuffer(1, pcm.length, ctx.sampleRate);
    buf.getChannelData(0).set(pcm);
    this.pluckCache.set(key, buf);
    if (this.pluckCache.size > 96) {
      const first = this.pluckCache.keys().next().value;
      if (first) this.pluckCache.delete(first);
    }
    return buf;
  }

  private disposeGraph(): void {
    const nodes: Array<AudioNode | null> = [
      this.master,
      this.bassBus,
      this.leadBus,
      this.percBus,
      this.bodyLp,
      this.bodyPeak,
      this.bassShelf,
      this.compressor,
    ];
    for (const n of nodes) {
      try {
        n?.disconnect();
      } catch {
        // ignore
      }
    }
    this.master = null;
    this.bassBus = null;
    this.leadBus = null;
    this.percBus = null;
    this.bodyLp = null;
    this.bodyPeak = null;
    this.bassShelf = null;
    this.compressor = null;
  }
}

export const ngoniEngine = new NgoniEngine();
