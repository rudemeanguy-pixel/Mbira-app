/** DSP helpers for crisper mbira tines and a clearer 6-board orchestra mix. */

export const DEFAULT_CLARITY = 68;

export function clampClarity(value: number): number {
  if (!Number.isFinite(value)) return DEFAULT_CLARITY;
  return Math.max(0, Math.min(100, value));
}

export function clarityUnit(clarity: number): number {
  return clampClarity(clarity) / 100;
}

export function onePoleAlpha(cutoffHz: number, sampleRate: number): number {
  const hz = Math.max(20, Math.min(sampleRate * 0.45, cutoffHz));
  return Math.exp((-2 * Math.PI * hz) / Math.max(1, sampleRate));
}

export class OnePoleHP {
  private x = 0;
  private y = 0;
  private readonly a: number;

  constructor(cutoffHz: number, sampleRate: number) {
    this.a = onePoleAlpha(cutoffHz, sampleRate);
  }

  process(x: number): number {
    const y = this.a * (this.y + x - this.x);
    this.x = x;
    this.y = y;
    return y;
  }
}

export class OnePoleLP {
  private y = 0;
  private readonly a: number;

  constructor(cutoffHz: number, sampleRate: number) {
    this.a = onePoleAlpha(cutoffHz, sampleRate);
  }

  process(x: number): number {
    this.y = (1 - this.a) * x + this.a * this.y;
    return this.y;
  }
}

/** Cheap RBJ peaking EQ, used for low-mid carving on the mix bus. */
export class PeakingEQ {
  private x1 = 0;
  private x2 = 0;
  private y1 = 0;
  private y2 = 0;
  private readonly b0: number;
  private readonly b1: number;
  private readonly b2: number;
  private readonly a1: number;
  private readonly a2: number;

  constructor(freqHz: number, q: number, gainDb: number, sampleRate: number) {
    const w0 = (2 * Math.PI * freqHz) / sampleRate;
    const cos = Math.cos(w0);
    const sin = Math.sin(w0);
    const A = Math.pow(10, gainDb / 40);
    const alpha = sin / (2 * Math.max(0.1, q));
    const b0 = 1 + alpha * A;
    const b1 = -2 * cos;
    const b2 = 1 - alpha * A;
    const a0 = 1 + alpha / A;
    const a1 = -2 * cos;
    const a2 = 1 - alpha / A;
    this.b0 = b0 / a0;
    this.b1 = b1 / a0;
    this.b2 = b2 / a0;
    this.a1 = a1 / a0;
    this.a2 = a2 / a0;
  }

  process(x: number): number {
    const y = this.b0 * x + this.b1 * this.x1 + this.b2 * this.x2 - this.a1 * this.y1 - this.a2 * this.y2;
    this.x2 = this.x1;
    this.x1 = x;
    this.y2 = this.y1;
    this.y1 = y;
    return y;
  }
}

export interface TineShaper {
  prev: number;
  hp: OnePoleHP;
  mud: OnePoleLP;
  sub: OnePoleHP;
}

export function createTineShaper(freq: number, sampleRate: number): TineShaper {
  const isBass = freq < 230;
  return {
    prev: 0,
    hp: new OnePoleHP(isBass ? 78 : freq < 420 ? 128 : 168, sampleRate),
    mud: new OnePoleLP(isBass ? 310 : 380, sampleRate),
    sub: new OnePoleHP(isBass ? 62 : 96, sampleRate),
  };
}

/**
 * Shape one tine sample: sharper attack, cleaner metallic presence, and a
 * gentle low-mid carve so stacked boards stay articulated.
 */
export function shapeTineSample(
  sample: number,
  t: number,
  freq: number,
  clarity: number,
  shaper: TineShaper
): number {
  const c = clarityUnit(clarity);
  const diff = sample - shaper.prev;
  shaper.prev = sample;
  const attackWin = t < 0.016 ? 1 - t / 0.016 : 0;
  let out = sample + c * (0.55 * attackWin + 0.1) * diff;

  const hp = shaper.hp.process(out);
  const presence = (freq < 230 ? 0.1 : 0.2) * c;
  out = out * (1 - presence) + hp * presence;

  const mud = shaper.mud.process(out);
  const mudAmt = (freq < 230 ? 0.14 : 0.24) * c;
  out -= mudAmt * mud;

  const sub = shaper.sub.process(out);
  out = out * (1 - 0.22 * c) + sub * (0.22 * c);
  return out;
}

export interface BuzzShaper {
  hp: OnePoleHP;
  lp: OnePoleLP;
}

export function createBuzzShaper(sampleRate: number): BuzzShaper {
  return {
    hp: new OnePoleHP(1750, sampleRate),
    lp: new OnePoleLP(5600, sampleRate),
  };
}

/** Band-limited bottle-cap / shell sizzle instead of raw broadband noise. */
export function shapeBuzzNoise(noise: number, shaper: BuzzShaper): number {
  return shaper.lp.process(shaper.hp.process(noise));
}

export function orchestraBoardCount(extraTrackCount: number): number {
  return Math.max(1, 2 + Math.max(0, extraTrackCount));
}

/** Keep headroom as more boards join the mix. 11–13 buzzing boards get a steeper cut. */
export function orchestraHeadroom(boardCount: number, clarity: number): number {
  const c = clarityUnit(clarity);
  const extra = Math.max(0, boardCount - 1);
  const perBoard = extra > 9 ? 0.22 + 0.26 * c : 0.18 + 0.22 * c;
  return 1 / Math.sqrt(1 + extra * perBoard);
}

/** Tighten overlapping tails when the orchestra is dense. */
export function densityDecayBoost(boardCount: number, clarity: number): number {
  const c = clarityUnit(clarity);
  return 1 + Math.max(0, boardCount - 2) * (0.07 + 0.1 * c);
}

export function densityDurationScale(boardCount: number, clarity: number): number {
  const c = clarityUnit(clarity);
  return Math.max(0.72, 1 - Math.max(0, boardCount - 2) * (0.035 + 0.045 * c));
}

export function mixDriveFor(loudness: "normal" | "loud" | "max", boardCount: number, clarity: number): number {
  const base = loudness === "max" ? 1.72 : loudness === "loud" ? 1.32 : 0.96;
  const c = clarityUnit(clarity);
  const densityEase = 1 - Math.max(0, boardCount - 2) * (0.045 + 0.035 * c);
  const floor = boardCount >= 11 ? 0.64 : 0.82;
  return Math.max(floor, base * densityEase);
}

/** Soft-knee saturator that keeps pluck transients instead of crushing them. */
export function softKneeClip(x: number, drive: number, knee = 0.72): number {
  const y = x * drive;
  const a = Math.abs(y);
  if (a <= knee) return y;
  const sign = y < 0 ? -1 : 1;
  const over = a - knee;
  const span = Math.max(0.08, 1 - knee);
  return sign * (knee + span * Math.tanh(over / span));
}

export function applyMixBusClarity(
  left: Float32Array,
  right: Float32Array,
  sampleRate: number,
  boardCount: number,
  clarity: number
): void {
  const c = clarityUnit(clarity);
  const mudCutDb = -(1.4 + 2.6 * c + Math.max(0, boardCount - 2) * (0.45 + 0.35 * c));
  const presenceDb = 0.6 + 1.5 * c;
  const mudL = new PeakingEQ(285, 0.85, mudCutDb, sampleRate);
  const mudR = new PeakingEQ(285, 0.85, mudCutDb, sampleRate);
  const airL = new PeakingEQ(3400, 0.7, presenceDb, sampleRate);
  const airR = new PeakingEQ(3400, 0.7, presenceDb, sampleRate);
  const subL = new OnePoleHP(48 + 18 * c, sampleRate);
  const subR = new OnePoleHP(48 + 18 * c, sampleRate);
  const n = Math.min(left.length, right.length);
  for (let i = 0; i < n; i++) {
    left[i] = airL.process(mudL.process(subL.process(left[i])));
    right[i] = airR.process(mudR.process(subR.process(right[i])));
  }
}

export function liveMasterSettings(clarity: number): {
  shaperDrive: number;
  threshold: number;
  knee: number;
  ratio: number;
  attack: number;
  release: number;
  makeup: number;
  mudHz: number;
  mudDb: number;
  presenceHz: number;
  presenceDb: number;
} {
  const c = clarityUnit(clarity);
  return {
    shaperDrive: 1.35 + 0.25 * (1 - c),
    threshold: -16,
    knee: 18,
    ratio: 3.4,
    attack: 0.01,
    release: 0.2,
    makeup: 1.18,
    mudHz: 280,
    mudDb: -(1.8 + 2.2 * c),
    presenceHz: 3300,
    presenceDb: 0.8 + 1.6 * c,
  };
}
