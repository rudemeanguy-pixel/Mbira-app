/**
 * Live Chladni standing-wave helpers for the Share Mix QR overlay.
 * Harmonic modes come from the active song / mix so each share link has a
 * stable acoustic signature. Drawing stays on the dark field around the QR.
 */

export const CYMATIC_OBSIDIAN = "#12100e";
export const CYMATIC_GOLD = "#d4a054";
export const CYMATIC_AMBER = "#f0c27a";
export const CYMATIC_BRONZE = "#8a5a28";

export interface CymaticMode {
  n: number;
  m: number;
  seed: string;
}

export interface CymaticPaintOptions {
  width: number;
  height: number;
  mode: CymaticMode;
  pulse?: number;
  hole?: { x: number; y: number; w: number; h: number } | null;
  motifs?: boolean;
}

const MODE_MIN = 2;
const MODE_MAX = 8;

export function hashSignature(text: string): number {
  let hash = 2166136261;
  for (let i = 0; i < text.length; i++) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

/** Square-plate Chladni interference: cos(nπx)cos(mπy) − cos(mπx)cos(nπy). */
export function chladniAmplitude(x: number, y: number, n: number, m: number): number {
  return Math.cos(n * Math.PI * x) * Math.cos(m * Math.PI * y) - Math.cos(m * Math.PI * x) * Math.cos(n * Math.PI * y);
}

export function cymaticModeFromSignature(songId: string | undefined | null, mixKey: string): CymaticMode {
  const seed = `${songId || "mix"}|${mixKey || "mbira"}`;
  const hash = hashSignature(seed);
  const span = MODE_MAX - MODE_MIN + 1;
  const n = MODE_MIN + (hash % span);
  let m = MODE_MIN + ((hash >>> 8) % span);
  if (m === n) m = n === MODE_MAX ? MODE_MIN : n + 1;
  return { n, m, seed };
}

export function cymaticPulse(timeMs: number, bpm: number, playing: boolean, reducedMotion: boolean): number {
  if (reducedMotion) return 1;
  const tempo = Math.max(40, Math.min(200, bpm || 105));
  const period = playing ? 60000 / tempo : 4200;
  const phase = ((timeMs % period) + period) % period;
  const wave = 0.5 + 0.5 * Math.sin((phase / period) * Math.PI * 2);
  return playing ? 0.82 + wave * 0.28 : 0.9 + wave * 0.12;
}

export function prefersReducedMotion(): boolean {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") return false;
  try {
    return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  } catch {
    return false;
  }
}

function clamp01(value: number): number {
  return Math.max(0, Math.min(1, value));
}

function mixChannel(a: number, b: number, t: number): number {
  return Math.round(a + (b - a) * t);
}

function insideHole(
  x: number,
  y: number,
  hole: { x: number; y: number; w: number; h: number } | null | undefined
): boolean {
  if (!hole) return false;
  return x >= hole.x && y >= hole.y && x < hole.x + hole.w && y < hole.y + hole.h;
}

/** Raster a dark Chladni field. Optional hole leaves the QR card untouched. */
export function rasterCymaticField(options: CymaticPaintOptions): Uint8ClampedArray {
  const width = Math.max(1, Math.floor(options.width));
  const height = Math.max(1, Math.floor(options.height));
  const data = new Uint8ClampedArray(width * height * 4);
  const pulse = options.pulse ?? 1;
  const { n, m } = options.mode;
  const sigma = 0.045 + (1 - clamp01(pulse)) * 0.02;
  for (let y = 0; y < height; y++) {
    const v = height === 1 ? 0.5 : y / (height - 1);
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * 4;
      if (insideHole(x, y, options.hole)) {
        data[i] = 18;
        data[i + 1] = 16;
        data[i + 2] = 14;
        data[i + 3] = 0;
        continue;
      }
      const u = width === 1 ? 0.5 : x / (width - 1);
      const amp = chladniAmplitude(u, v, n, m);
      const nodal = Math.exp(-(amp * amp) / (2 * sigma * sigma));
      const ring = 0.5 + 0.5 * Math.cos(Math.hypot(u - 0.5, v - 0.5) * Math.PI * (n + m) * 1.15);
      const glow = clamp01(nodal * 0.92 + ring * 0.08 * nodal) * pulse;
      data[i] = mixChannel(18, 232, glow * 0.78);
      data[i + 1] = mixChannel(16, 176, glow * 0.62);
      data[i + 2] = mixChannel(14, 84, glow * 0.38);
      data[i + 3] = 255;
    }
  }
  if (options.motifs !== false) paintSavannaMotifs(data, width, height, options.hole ?? null, pulse);
  return data;
}

function setPixel(data: Uint8ClampedArray, width: number, height: number, x: number, y: number, r: number, g: number, b: number, a: number): void {
  const px = Math.round(x);
  const py = Math.round(y);
  if (px < 0 || py < 0 || px >= width || py >= height) return;
  const i = (py * width + px) * 4;
  const srcA = a / 255;
  const dstA = data[i + 3] / 255;
  const outA = srcA + dstA * (1 - srcA);
  if (outA <= 0) return;
  data[i] = Math.round((r * srcA + data[i] * dstA * (1 - srcA)) / outA);
  data[i + 1] = Math.round((g * srcA + data[i + 1] * dstA * (1 - srcA)) / outA);
  data[i + 2] = Math.round((b * srcA + data[i + 2] * dstA * (1 - srcA)) / outA);
  data[i + 3] = Math.round(outA * 255);
}

function strokeLine(
  data: Uint8ClampedArray,
  width: number,
  height: number,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  hole: { x: number; y: number; w: number; h: number } | null,
  alpha: number
): void {
  const steps = Math.max(1, Math.ceil(Math.hypot(x2 - x1, y2 - y1)));
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const x = x1 + (x2 - x1) * t;
    const y = y1 + (y2 - y1) * t;
    if (insideHole(x, y, hole)) continue;
    setPixel(data, width, height, x, y, 212, 160, 84, alpha);
  }
}

function strokePolyline(
  data: Uint8ClampedArray,
  width: number,
  height: number,
  points: Array<[number, number]>,
  hole: { x: number; y: number; w: number; h: number } | null,
  alpha: number
): void {
  for (let i = 1; i < points.length; i++) {
    strokeLine(data, width, height, points[i - 1][0], points[i - 1][1], points[i][0], points[i][1], hole, alpha);
  }
}

/** Low-opacity savanna line art kept in the outer field, never on the QR hole. */
export function paintSavannaMotifs(
  data: Uint8ClampedArray,
  width: number,
  height: number,
  hole: { x: number; y: number; w: number; h: number } | null,
  pulse = 1
): void {
  const alpha = Math.round(78 * clamp01(pulse));
  const cx = width / 2;
  const cy = height / 2;
  const maxR = Math.min(width, height) * 0.48;
  for (let ring = 1; ring <= 7; ring++) {
    const radius = maxR * (0.42 + ring * 0.08);
    const steps = Math.max(48, Math.round(radius * 2.2));
    for (let i = 0; i < steps; i++) {
      const a = (i / steps) * Math.PI * 2;
      const x = cx + Math.cos(a) * radius;
      const y = cy + Math.sin(a) * radius * 0.92;
      if (insideHole(x, y, hole)) continue;
      setPixel(data, width, height, x, y, 196, 142, 72, Math.round(alpha * 0.55));
    }
  }

  const left = width * 0.08;
  const right = width * 0.92;
  const top = height * 0.08;
  strokePolyline(
    data,
    width,
    height,
    [
      [left, height * 0.42],
      [left + width * 0.04, height * 0.28],
      [left + width * 0.02, top],
      [left + width * 0.1, height * 0.16],
      [left + width * 0.16, height * 0.1],
      [left + width * 0.12, height * 0.2],
    ],
    hole,
    alpha
  );
  strokePolyline(
    data,
    width,
    height,
    [
      [right, height * 0.42],
      [right - width * 0.04, height * 0.28],
      [right - width * 0.02, top],
      [right - width * 0.1, height * 0.16],
      [right - width * 0.16, height * 0.1],
      [right - width * 0.12, height * 0.2],
    ],
    hole,
    alpha
  );

  const lionX = width * 0.12;
  const lionY = height * 0.38;
  strokePolyline(
    data,
    width,
    height,
    [
      [lionX, lionY + height * 0.08],
      [lionX + width * 0.03, lionY],
      [lionX + width * 0.07, lionY - height * 0.02],
      [lionX + width * 0.09, lionY + height * 0.03],
      [lionX + width * 0.06, lionY + height * 0.08],
      [lionX + width * 0.02, lionY + height * 0.1],
      [lionX, lionY + height * 0.08],
    ],
    hole,
    alpha
  );

  const zebraX = width * 0.82;
  const zebraY = height * 0.4;
  strokePolyline(
    data,
    width,
    height,
    [
      [zebraX, zebraY],
      [zebraX + width * 0.06, zebraY - height * 0.03],
      [zebraX + width * 0.1, zebraY + height * 0.02],
      [zebraX + width * 0.07, zebraY + height * 0.08],
      [zebraX + width * 0.02, zebraY + height * 0.07],
      [zebraX, zebraY],
    ],
    hole,
    alpha
  );
  for (let stripe = 0; stripe < 4; stripe++) {
    strokeLine(
      data,
      width,
      height,
      zebraX + width * 0.03 + stripe * 3,
      zebraY,
      zebraX + width * 0.035 + stripe * 3,
      zebraY + height * 0.06,
      hole,
      Math.round(alpha * 0.8)
    );
  }
}

export function paintCymaticCanvas(
  canvas: HTMLCanvasElement,
  options: {
    mode: CymaticMode;
    pulse: number;
    hole?: { x: number; y: number; w: number; h: number } | null;
  }
): void {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const width = canvas.width;
  const height = canvas.height;
  if (width < 2 || height < 2) return;
  const field = rasterCymaticField({
    width,
    height,
    mode: options.mode,
    pulse: options.pulse,
    hole: options.hole ?? null,
    motifs: true,
  });
  const image = ctx.createImageData(width, height);
  image.data.set(field);
  ctx.putImageData(image, 0, 0);
}
