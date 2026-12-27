import { detectQrOutlineFigures, type QrOutlineFigure } from "./qrOutlines.ts";
import type { QrMatrix } from "./qrCode.ts";
import {
  cymaticModeFromSignature,
  rasterCymaticField,
  type CymaticMode,
} from "./cymaticWaves.ts";
import { songFullscreenCredit } from "./songCredits.ts";

export interface RasterImage {
  data: Uint8ClampedArray;
  width: number;
  height: number;
}

export interface QrPosterOptions {
  matrix: QrMatrix;
  figures?: QrOutlineFigure[] | null;
  cymatic?: boolean;
  framed?: boolean;
  songId?: string;
  mixKey?: string;
  mode?: CymaticMode;
  scale?: number;
}

const GOLD = { r: 245, g: 158, b: 11 };

export function rasterPlainQr(matrix: QrMatrix, scale: number, figures: QrOutlineFigure[] | null = null): RasterImage {
  const dim = matrix.size * scale;
  const data = new Uint8ClampedArray(dim * dim * 4);
  for (let y = 0; y < dim; y++) {
    const my = Math.floor(y / scale);
    for (let x = 0; x < dim; x++) {
      const dark = matrix.cells[my * matrix.size + Math.floor(x / scale)] === true;
      const i = (y * dim + x) * 4;
      const v = dark ? 0 : 255;
      data[i] = v;
      data[i + 1] = v;
      data[i + 2] = v;
      data[i + 3] = 255;
    }
  }
  if (figures && figures.length) stampOutlineFigures(data, dim, dim, figures, scale, 0, 0);
  return { data, width: dim, height: dim };
}

function stampOutlineFigures(
  data: Uint8ClampedArray,
  width: number,
  height: number,
  figures: QrOutlineFigure[],
  scale: number,
  originX: number,
  originY: number
): void {
  const stroke = Math.max(1, Math.round(0.2 * scale));
  const half = stroke / 2;
  for (const figure of figures) {
    for (const edge of figure.edges) {
      const x1 = originX + edge.x1 * scale;
      const y1 = originY + edge.y1 * scale;
      const x2 = originX + edge.x2 * scale;
      const y2 = originY + edge.y2 * scale;
      const minx = Math.max(0, Math.floor(Math.min(x1, x2) - half - 1));
      const maxx = Math.min(width, Math.ceil(Math.max(x1, x2) + half + 1));
      const miny = Math.max(0, Math.floor(Math.min(y1, y2) - half - 1));
      const maxy = Math.min(height, Math.ceil(Math.max(y1, y2) + half + 1));
      for (let y = miny; y < maxy; y++) {
        for (let x = minx; x < maxx; x++) {
          const dx = x2 - x1;
          const dy = y2 - y1;
          const len2 = dx * dx + dy * dy || 1;
          let t = ((x - x1) * dx + (y - y1) * dy) / len2;
          t = Math.max(0, Math.min(1, t));
          const dist = Math.hypot(x - (x1 + t * dx), y - (y1 + t * dy));
          if (dist > half) continue;
          const i = (y * width + x) * 4;
          data[i] = GOLD.r;
          data[i + 1] = GOLD.g;
          data[i + 2] = GOLD.b;
          data[i + 3] = 255;
        }
      }
    }
  }
}

function blit(dest: RasterImage, src: RasterImage, dx: number, dy: number): void {
  for (let y = 0; y < src.height; y++) {
    const ty = dy + y;
    if (ty < 0 || ty >= dest.height) continue;
    for (let x = 0; x < src.width; x++) {
      const tx = dx + x;
      if (tx < 0 || tx >= dest.width) continue;
      const si = (y * src.width + x) * 4;
      const di = (ty * dest.width + tx) * 4;
      dest.data[di] = src.data[si];
      dest.data[di + 1] = src.data[si + 1];
      dest.data[di + 2] = src.data[si + 2];
      dest.data[di + 3] = src.data[si + 3];
    }
  }
}

function fillRect(image: RasterImage, x: number, y: number, w: number, h: number, r: number, g: number, b: number): void {
  const x0 = Math.max(0, Math.floor(x));
  const y0 = Math.max(0, Math.floor(y));
  const x1 = Math.min(image.width, Math.ceil(x + w));
  const y1 = Math.min(image.height, Math.ceil(y + h));
  for (let py = y0; py < y1; py++) {
    for (let px = x0; px < x1; px++) {
      const i = (py * image.width + px) * 4;
      image.data[i] = r;
      image.data[i + 1] = g;
      image.data[i + 2] = b;
      image.data[i + 3] = 255;
    }
  }
}

/** Dark-framed poster that keeps the white QR quiet zone intact and scannable. */
export function rasterCymaticPoster(options: QrPosterOptions): RasterImage {
  const scale = options.scale ?? 8;
  const figures = options.figures ?? null;
  const qr = rasterPlainQr(options.matrix, scale, figures);
  if (!options.framed && !options.cymatic) return qr;

  const pad = Math.round(qr.width * 0.18);
  const footer = 96;
  const width = qr.width + pad * 2;
  const height = qr.height + pad * 2 + footer;
  const mode = options.mode ?? cymaticModeFromSignature(options.songId, options.mixKey ?? "");
  const hole = { x: pad - 8, y: pad - 8, w: qr.width + 16, h: qr.height + 16 };
  const field = options.cymatic
    ? rasterCymaticField({ width, height, mode, pulse: 1, hole, motifs: true })
    : null;
  const data = new Uint8ClampedArray(width * height * 4);
  for (let i = 0; i < width * height; i++) {
    const o = i * 4;
    if (field) {
      data[o] = field[o];
      data[o + 1] = field[o + 1];
      data[o + 2] = field[o + 2];
      data[o + 3] = 255;
    } else {
      data[o] = 18;
      data[o + 1] = 16;
      data[o + 2] = 14;
      data[o + 3] = 255;
    }
  }
  const poster: RasterImage = { data, width, height };
  fillRect(poster, pad - 10, pad - 10, qr.width + 20, qr.height + 20, 255, 255, 255);
  blit(poster, qr, pad, pad);
  return poster;
}

export function posterQrRegion(poster: RasterImage, matrix: QrMatrix, scale = 8): RasterImage {
  const qrSize = matrix.size * scale;
  const pad = Math.round(qrSize * 0.18);
  const data = new Uint8ClampedArray(qrSize * qrSize * 4);
  for (let y = 0; y < qrSize; y++) {
    for (let x = 0; x < qrSize; x++) {
      const si = ((pad + y) * poster.width + (pad + x)) * 4;
      const di = (y * qrSize + x) * 4;
      data[di] = poster.data[si];
      data[di + 1] = poster.data[si + 1];
      data[di + 2] = poster.data[si + 2];
      data[di + 3] = poster.data[si + 3];
    }
  }
  return { data, width: qrSize, height: qrSize };
}

export function moduleCentersIntact(matrix: QrMatrix, clean: RasterImage, painted: RasterImage, scale: number): boolean {
  if (clean.width !== painted.width || clean.height !== painted.height) return false;
  const mid = Math.floor(scale / 2);
  for (let my = 0; my < matrix.size; my++) {
    for (let mx = 0; mx < matrix.size; mx++) {
      const x = mx * scale + mid;
      const y = my * scale + mid;
      const i = (y * clean.width + x) * 4;
      if (clean.data[i] !== painted.data[i] || clean.data[i + 1] !== painted.data[i + 1] || clean.data[i + 2] !== painted.data[i + 2]) {
        return false;
      }
    }
  }
  return true;
}

export function quietZoneWhite(matrix: QrMatrix, image: RasterImage, scale: number): boolean {
  const mid = Math.floor(scale / 2);
  for (let my = 0; my < matrix.size; my++) {
    for (let mx = 0; mx < matrix.size; mx++) {
      const edge = mx < matrix.margin || my < matrix.margin || mx >= matrix.size - matrix.margin || my >= matrix.size - matrix.margin;
      if (!edge) continue;
      const x = mx * scale + mid;
      const y = my * scale + mid;
      const i = (y * image.width + x) * 4;
      if (image.data[i] < 250 || image.data[i + 1] < 250 || image.data[i + 2] < 250) return false;
    }
  }
  return true;
}

export function defaultPosterFigures(matrix: QrMatrix, outlinesOn: boolean): QrOutlineFigure[] | null {
  return outlinesOn ? detectQrOutlineFigures(matrix) : null;
}

export function posterCreditLine(songId: string | undefined): string {
  const credit = songFullscreenCredit(songId);
  return [credit.title, credit.people, credit.tradition].filter(Boolean).join(" · ");
}
