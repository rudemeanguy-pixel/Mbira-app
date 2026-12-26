import { encodeQrMatrixWithBestArtMask, type QrMatrix } from "./qrCode.ts";
import { isReservedQrModule } from "./qrReserved.ts";
import type { RasterImage } from "./qrPoster.ts";
import { motifForSong, type ArtworkStyleId, type WoodcutMotifId } from "./songMeanings.ts";
import { renderWoodcutArt, sampleGray, type GrayImage } from "./woodcutArt.ts";

export const HALFTONE_SUBDIV = 3;
export const HALFTONE_AGREE_BLEND = 0.92;
export const HALFTONE_DISAGREE_BLEND = 0.85;
/** Phone cameras need a large pure center so glare and blur cannot wash the bit out. */
export const CENTER_ANCHOR_FRACTION = 0.48;
export const INSIDE_QR_CREAM = { r: 255, g: 255, b: 255 };
export const INSIDE_QR_WHITE = { r: 255, g: 255, b: 255 };

export interface InsideQrRenderOptions {
  url: string;
  songId?: string;
  artworkStyle?: ArtworkStyleId;
  art?: GrayImage | null;
  modulePixels?: number;
  glowPad?: number;
  pulse?: number;
}

export interface InsideQrRenderResult {
  image: RasterImage;
  matrix: QrMatrix;
  motif: WoodcutMotifId;
  qrOrigin: { x: number; y: number; size: number };
}

function clampByte(value: number): number {
  return Math.max(0, Math.min(255, Math.round(value)));
}

function mixChannel(qrDark: boolean, artValue: number, agree: boolean): number {
  const qr = qrDark ? 0 : 255;
  const blend = agree ? HALFTONE_AGREE_BLEND : HALFTONE_DISAGREE_BLEND;
  return clampByte(blend * artValue + (1 - blend) * qr);
}

/** Keep outer-ring artwork from crossing mid-gray so it never fights the center anchors. */
function clampArtForScan(qrDark: boolean, artValue: number): number {
  return qrDark ? Math.min(artValue, 64) : Math.max(artValue, 196);
}

export function binarizeArt(art: GrayImage, threshold = 168): GrayImage {
  const data = new Uint8Array(art.data.length);
  for (let i = 0; i < art.data.length; i++) data[i] = art.data[i] < threshold ? 0 : 255;
  return { width: art.width, height: art.height, data };
}

function softenArt(art: GrayImage, radius: number): GrayImage {
  if (radius <= 0) return art;
  const { width: w, height: h, data } = art;
  const tmp = new Float32Array(w * h);
  const out = new Uint8Array(w * h);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      let sum = 0;
      let count = 0;
      for (let dx = -radius; dx <= radius; dx++) {
        const xx = Math.max(0, Math.min(w - 1, x + dx));
        sum += data[y * w + xx];
        count += 1;
      }
      tmp[y * w + x] = sum / count;
    }
  }
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      let sum = 0;
      let count = 0;
      for (let dy = -radius; dy <= radius; dy++) {
        const yy = Math.max(0, Math.min(h - 1, y + dy));
        sum += tmp[yy * w + x];
        count += 1;
      }
      out[y * w + x] = Math.round(sum / count);
    }
  }
  return { width: w, height: h, data: out };
}

/** Average the woodcut onto the QR sub-pixel grid so hatching becomes solid shapes. */
export function prepareArtForQr(art: GrayImage, moduleCount: number, darkFraction = 0.38): GrayImage {
  const n = Math.max(24, Math.round(moduleCount) * HALFTONE_SUBDIV);
  const source = softenArt(art, Math.max(2, Math.round(art.width / 72)));
  const data = new Uint8Array(n * n);
  for (let y = 0; y < n; y++) {
    const y0 = Math.floor((y * source.height) / n);
    const y1 = Math.max(y0 + 1, Math.floor(((y + 1) * source.height) / n));
    for (let x = 0; x < n; x++) {
      const x0 = Math.floor((x * source.width) / n);
      const x1 = Math.max(x0 + 1, Math.floor(((x + 1) * source.width) / n));
      let dark = 0;
      let count = 0;
      for (let py = y0; py < y1; py++) {
        for (let px = x0; px < x1; px++) {
          count += 1;
          if (source.data[py * source.width + px] < 168) dark += 1;
        }
      }
      data[y * n + x] = dark / count >= darkFraction ? 0 : 255;
    }
  }
  const closed = new Uint8Array(data);
  for (let y = 1; y < n - 1; y++) {
    for (let x = 1; x < n - 1; x++) {
      if (data[y * n + x] === 0) continue;
      let neighbors = 0;
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) {
          if (dx === 0 && dy === 0) continue;
          if (data[(y + dy) * n + (x + dx)] === 0) neighbors += 1;
        }
      }
      if (neighbors >= 5) closed[y * n + x] = 0;
    }
  }
  return { width: n, height: n, data: closed };
}

export function artAgreementScore(matrix: QrMatrix, art: GrayImage): number {
  const n = matrix.size - matrix.margin * 2;
  let score = 0;
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      if (isReservedQrModule(matrix.version, x, y)) continue;
      const dark = matrix.cells[(y + matrix.margin) * matrix.size + (x + matrix.margin)] === true;
      const artDark = sampleGray(art, (x + 0.5) / n, (y + 0.5) / n) < 128;
      if (artDark === dark) score += 1;
    }
  }
  return score;
}

export function encodeInsideQrMatrix(url: string, art: GrayImage): QrMatrix {
  return encodeQrMatrixWithBestArtMask(url, (matrix) => artAgreementScore(matrix, art));
}

function paintModule(
  image: RasterImage,
  originX: number,
  originY: number,
  modulePixels: number,
  dark: boolean,
  reserved: boolean,
  art: GrayImage,
  u0: number,
  v0: number,
  u1: number,
  v1: number
): void {
  const pure = dark ? 0 : 255;
  const anchor = Math.max(1, Math.round(modulePixels * CENTER_ANCHOR_FRACTION));
  const anchor0 = Math.floor((modulePixels - anchor) / 2);
  const anchor1 = anchor0 + anchor;
  for (let py = 0; py < modulePixels; py++) {
    for (let px = 0; px < modulePixels; px++) {
      const x = originX + px;
      const y = originY + py;
      if (x < 0 || y < 0 || x >= image.width || y >= image.height) continue;
      const inAnchor = px >= anchor0 && px < anchor1 && py >= anchor0 && py < anchor1;
      let value = pure;
      if (!reserved && !inAnchor) {
        const u = u0 + ((px + 0.5) / modulePixels) * (u1 - u0);
        const v = v0 + ((py + 0.5) / modulePixels) * (v1 - v0);
        const artValue = clampArtForScan(dark, sampleGray(art, u, v));
        value = mixChannel(dark, artValue, (artValue < 128) === dark);
      }
      const i = (y * image.width + x) * 4;
      image.data[i] = value;
      image.data[i + 1] = value;
      image.data[i + 2] = value;
      image.data[i + 3] = 255;
    }
  }
}

function paintGlow(image: RasterImage, qrX: number, qrY: number, qrSize: number, pulse: number): void {
  const cx = qrX + qrSize / 2;
  const cy = qrY + qrSize / 2;
  const inner = qrSize / 2;
  const outer = Math.min(image.width, image.height) / 2 - 2;
  const strength = 0.35 + 0.45 * Math.max(0, Math.min(1, pulse));
  for (let y = 0; y < image.height; y++) {
    for (let x = 0; x < image.width; x++) {
      if (x >= qrX && y >= qrY && x < qrX + qrSize && y < qrY + qrSize) continue;
      const dx = x + 0.5 - cx;
      const dy = y + 0.5 - cy;
      const dist = Math.hypot(dx, dy);
      if (dist > outer) continue;
      const t = (dist - inner) / Math.max(1, outer - inner);
      const ring = Math.abs(Math.sin((dist - inner) * 0.18)) ** 6;
      const glow = (1 - t) * strength * (0.25 + 0.75 * ring);
      if (glow <= 0.02) continue;
      const i = (y * image.width + x) * 4;
      image.data[i] = clampByte(image.data[i] * (1 - glow) + 212 * glow);
      image.data[i + 1] = clampByte(image.data[i + 1] * (1 - glow) + 160 * glow);
      image.data[i + 2] = clampByte(image.data[i + 2] * (1 - glow) + 84 * glow);
    }
  }
}

export function rasterInsideQr(options: InsideQrRenderOptions): InsideQrRenderResult {
  const motif = motifForSong(options.songId, options.artworkStyle ?? "auto");
  const modulePixels = Math.max(3, Math.round((options.modulePixels ?? 9) / 3) * 3);
  const glowPad = options.glowPad ?? Math.round(modulePixels * 3.2);
  const sourceArt = options.art ?? renderWoodcutArt(motif, 288);
  const matrix = encodeInsideQrMatrix(options.url, prepareArtForQr(sourceArt, 48));
  const art = prepareArtForQr(sourceArt, matrix.size - matrix.margin * 2);
  const qrSize = matrix.size * modulePixels;
  const dim = qrSize + glowPad * 2;
  const data = new Uint8ClampedArray(dim * dim * 4);
  for (let i = 0; i < dim * dim; i++) {
    const o = i * 4;
    data[o] = INSIDE_QR_WHITE.r;
    data[o + 1] = INSIDE_QR_WHITE.g;
    data[o + 2] = INSIDE_QR_WHITE.b;
    data[o + 3] = 255;
  }
  const image: RasterImage = { data, width: dim, height: dim };
  const n = matrix.size - matrix.margin * 2;
  for (let my = 0; my < matrix.size; my++) {
    for (let mx = 0; mx < matrix.size; mx++) {
      const dark = matrix.cells[my * matrix.size + mx] === true;
      const inQuiet =
        mx < matrix.margin || my < matrix.margin || mx >= matrix.size - matrix.margin || my >= matrix.size - matrix.margin;
      const sx = mx - matrix.margin;
      const sy = my - matrix.margin;
      const reserved = inQuiet || isReservedQrModule(matrix.version, sx, sy);
      const u0 = inQuiet ? 0 : sx / n;
      const v0 = inQuiet ? 0 : sy / n;
      const u1 = inQuiet ? 0 : (sx + 1) / n;
      const v1 = inQuiet ? 0 : (sy + 1) / n;
      paintModule(
        image,
        glowPad + mx * modulePixels,
        glowPad + my * modulePixels,
        modulePixels,
        inQuiet ? false : dark,
        reserved,
        art,
        u0,
        v0,
        u1,
        v1
      );
    }
  }
  // Keep a solid white quiet zone. Decorative glow stays outside the QR crop.
  if ((options.pulse ?? 0) > 0 && glowPad > 0) {
    paintGlow(image, glowPad, glowPad, qrSize, options.pulse ?? 0);
  }
  return { image, matrix, motif, qrOrigin: { x: glowPad, y: glowPad, size: qrSize } };
}

export function cropQrRegion(result: InsideQrRenderResult): RasterImage {
  const { image, qrOrigin } = result;
  const data = new Uint8ClampedArray(qrOrigin.size * qrOrigin.size * 4);
  for (let y = 0; y < qrOrigin.size; y++) {
    for (let x = 0; x < qrOrigin.size; x++) {
      const si = ((qrOrigin.y + y) * image.width + (qrOrigin.x + x)) * 4;
      const di = (y * qrOrigin.size + x) * 4;
      data[di] = image.data[si];
      data[di + 1] = image.data[si + 1];
      data[di + 2] = image.data[si + 2];
      data[di + 3] = image.data[si + 3];
    }
  }
  return { data, width: qrOrigin.size, height: qrOrigin.size };
}

export function downscaleRaster(image: RasterImage, target: number): RasterImage {
  const data = new Uint8ClampedArray(target * target * 4);
  for (let y = 0; y < target; y++) {
    const y0 = Math.floor((y * image.height) / target);
    const y1 = Math.max(y0 + 1, Math.floor(((y + 1) * image.height) / target));
    for (let x = 0; x < target; x++) {
      const x0 = Math.floor((x * image.width) / target);
      const x1 = Math.max(x0 + 1, Math.floor(((x + 1) * image.width) / target));
      let r = 0;
      let g = 0;
      let b = 0;
      let count = 0;
      for (let py = y0; py < y1; py++) {
        for (let px = x0; px < x1; px++) {
          const i = (py * image.width + px) * 4;
          r += image.data[i];
          g += image.data[i + 1];
          b += image.data[i + 2];
          count += 1;
        }
      }
      const di = (y * target + x) * 4;
      data[di] = Math.round(r / count);
      data[di + 1] = Math.round(g / count);
      data[di + 2] = Math.round(b / count);
      data[di + 3] = 255;
    }
  }
  return { data, width: target, height: target };
}

export function reservedModulesStayCrisp(matrix: QrMatrix, image: RasterImage, originX: number, originY: number, modulePixels: number): boolean {
  const mid = Math.floor(modulePixels / 2);
  for (let my = 0; my < matrix.size; my++) {
    for (let mx = 0; mx < matrix.size; mx++) {
      const inQuiet =
        mx < matrix.margin || my < matrix.margin || mx >= matrix.size - matrix.margin || my >= matrix.size - matrix.margin;
      const reserved = inQuiet || isReservedQrModule(matrix.version, mx - matrix.margin, my - matrix.margin);
      if (!reserved) continue;
      const x = originX + mx * modulePixels + mid;
      const y = originY + my * modulePixels + mid;
      const i = (y * image.width + x) * 4;
      const dark = matrix.cells[my * matrix.size + mx] === true;
      const expect = inQuiet ? 255 : dark ? 0 : 255;
      if (image.data[i] !== expect || image.data[i + 1] !== expect || image.data[i + 2] !== expect) return false;
    }
  }
  return true;
}

export function centerAnchorsAreWide(
  matrix: QrMatrix,
  image: RasterImage,
  originX: number,
  originY: number,
  modulePixels: number,
  fraction = CENTER_ANCHOR_FRACTION
): boolean {
  const anchor = Math.max(1, Math.round(modulePixels * fraction));
  const anchor0 = Math.floor((modulePixels - anchor) / 2);
  const anchor1 = anchor0 + anchor;
  for (let my = 0; my < matrix.size; my++) {
    for (let mx = 0; mx < matrix.size; mx++) {
      const dark = matrix.cells[my * matrix.size + mx] === true;
      const expect = dark ? 0 : 255;
      for (let py = anchor0; py < anchor1; py++) {
        for (let px = anchor0; px < anchor1; px++) {
          const x = originX + mx * modulePixels + px;
          const y = originY + my * modulePixels + py;
          const i = (y * image.width + x) * 4;
          if (image.data[i] !== expect || image.data[i + 1] !== expect || image.data[i + 2] !== expect) return false;
        }
      }
    }
  }
  return true;
}

export function dataCentersLocked(matrix: QrMatrix, image: RasterImage, originX: number, originY: number, modulePixels: number): boolean {
  const mid = Math.floor(modulePixels / 2);
  for (let my = 0; my < matrix.size; my++) {
    for (let mx = 0; mx < matrix.size; mx++) {
      const x = originX + mx * modulePixels + mid;
      const y = originY + my * modulePixels + mid;
      const i = (y * image.width + x) * 4;
      const dark = matrix.cells[my * matrix.size + mx] === true;
      const expect = dark ? 0 : 255;
      if (image.data[i] !== expect) return false;
    }
  }
  return true;
}
