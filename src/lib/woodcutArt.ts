import type { WoodcutMotifId } from "./songMeanings.ts";

export interface GrayImage {
  width: number;
  height: number;
  /** 0 = ink black, 255 = paper white. */
  data: Uint8Array;
}

function createPaper(size: number): GrayImage {
  return { width: size, height: size, data: new Uint8Array(size * size).fill(255) };
}

function setInk(image: GrayImage, x: number, y: number, value = 0): void {
  const px = Math.round(x);
  const py = Math.round(y);
  if (px < 0 || py < 0 || px >= image.width || py >= image.height) return;
  image.data[py * image.width + px] = value;
}

function fillRect(image: GrayImage, x: number, y: number, w: number, h: number, value = 0): void {
  const x0 = Math.max(0, Math.floor(x));
  const y0 = Math.max(0, Math.floor(y));
  const x1 = Math.min(image.width, Math.ceil(x + w));
  const y1 = Math.min(image.height, Math.ceil(y + h));
  for (let py = y0; py < y1; py++) {
    for (let px = x0; px < x1; px++) image.data[py * image.width + px] = value;
  }
}

function fillCircle(image: GrayImage, cx: number, cy: number, r: number, value = 0): void {
  const r2 = r * r;
  const x0 = Math.max(0, Math.floor(cx - r));
  const y0 = Math.max(0, Math.floor(cy - r));
  const x1 = Math.min(image.width - 1, Math.ceil(cx + r));
  const y1 = Math.min(image.height - 1, Math.ceil(cy + r));
  for (let y = y0; y <= y1; y++) {
    for (let x = x0; x <= x1; x++) {
      const dx = x - cx;
      const dy = y - cy;
      if (dx * dx + dy * dy <= r2) image.data[y * image.width + x] = value;
    }
  }
}

function fillEllipse(image: GrayImage, cx: number, cy: number, rx: number, ry: number, value = 0): void {
  const x0 = Math.max(0, Math.floor(cx - rx));
  const y0 = Math.max(0, Math.floor(cy - ry));
  const x1 = Math.min(image.width - 1, Math.ceil(cx + rx));
  const y1 = Math.min(image.height - 1, Math.ceil(cy + ry));
  for (let y = y0; y <= y1; y++) {
    for (let x = x0; x <= x1; x++) {
      const nx = (x - cx) / rx;
      const ny = (y - cy) / ry;
      if (nx * nx + ny * ny <= 1) image.data[y * image.width + x] = value;
    }
  }
}

function strokeLine(image: GrayImage, x1: number, y1: number, x2: number, y2: number, width: number, value = 0): void {
  const steps = Math.max(1, Math.ceil(Math.hypot(x2 - x1, y2 - y1)));
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    fillCircle(image, x1 + (x2 - x1) * t, y1 + (y2 - y1) * t, width / 2, value);
  }
}

function fillPoly(image: GrayImage, points: Array<[number, number]>, value = 0): void {
  if (points.length < 3) return;
  let minY = image.height;
  let maxY = 0;
  for (const [, y] of points) {
    minY = Math.min(minY, y);
    maxY = Math.max(maxY, y);
  }
  const y0 = Math.max(0, Math.floor(minY));
  const y1 = Math.min(image.height - 1, Math.ceil(maxY));
  for (let y = y0; y <= y1; y++) {
    const xs: number[] = [];
    for (let i = 0; i < points.length; i++) {
      const [xA, yA] = points[i];
      const [xB, yB] = points[(i + 1) % points.length];
      if ((yA <= y && yB > y) || (yB <= y && yA > y)) {
        xs.push(xA + ((y - yA) / (yB - yA)) * (xB - xA));
      }
    }
    xs.sort((a, b) => a - b);
    for (let i = 0; i + 1 < xs.length; i += 2) {
      const xa = Math.max(0, Math.floor(xs[i]));
      const xb = Math.min(image.width - 1, Math.ceil(xs[i + 1]));
      for (let x = xa; x <= xb; x++) image.data[y * image.width + x] = value;
    }
  }
}

function hatch(image: GrayImage, x: number, y: number, w: number, h: number, step = 5): void {
  for (let i = -h; i < w; i += step) {
    strokeLine(image, x + i, y, x + i + h, y + h, 1.4, 0);
  }
}

function woodcutGround(image: GrayImage): void {
  const s = image.width;
  hatch(image, 0, 0, s, s, 9);
  hatch(image, 0, s * 0.78, s, s * 0.22, 5);
}

function person(image: GrayImage, x: number, y: number, scale: number, arms: "down" | "out" | "up" = "down"): void {
  fillCircle(image, x, y - 18 * scale, 8 * scale);
  fillPoly(image, [
    [x - 10 * scale, y - 10 * scale],
    [x + 10 * scale, y - 10 * scale],
    [x + 13 * scale, y + 18 * scale],
    [x - 13 * scale, y + 18 * scale],
  ]);
  if (arms === "out") {
    strokeLine(image, x - 10 * scale, y - 6 * scale, x - 28 * scale, y + 2 * scale, 6 * scale);
    strokeLine(image, x + 10 * scale, y - 6 * scale, x + 28 * scale, y + 2 * scale, 6 * scale);
    fillCircle(image, x - 30 * scale, y + 3 * scale, 4 * scale);
    fillCircle(image, x + 30 * scale, y + 3 * scale, 4 * scale);
  } else if (arms === "up") {
    strokeLine(image, x - 8 * scale, y - 8 * scale, x - 18 * scale, y - 28 * scale, 5 * scale);
    strokeLine(image, x + 8 * scale, y - 8 * scale, x + 18 * scale, y - 28 * scale, 5 * scale);
  } else {
    strokeLine(image, x - 10 * scale, y - 4 * scale, x - 16 * scale, y + 14 * scale, 5 * scale);
    strokeLine(image, x + 10 * scale, y - 4 * scale, x + 16 * scale, y + 14 * scale, 5 * scale);
  }
  strokeLine(image, x - 5 * scale, y + 18 * scale, x - 8 * scale, y + 36 * scale, 5 * scale);
  strokeLine(image, x + 5 * scale, y + 18 * scale, x + 8 * scale, y + 36 * scale, 5 * scale);
}

function lion(image: GrayImage, x: number, y: number, scale: number): void {
  fillEllipse(image, x, y, 28 * scale, 15 * scale);
  fillCircle(image, x + 22 * scale, y - 8 * scale, 13 * scale);
  for (let i = 0; i < 14; i++) {
    const a = (Math.PI * 2 * i) / 14;
    fillCircle(image, x + 22 * scale + Math.cos(a) * 16 * scale, y - 8 * scale + Math.sin(a) * 16 * scale, 5.5 * scale);
  }
  fillCircle(image, x + 27 * scale, y - 10 * scale, 2 * scale, 255);
  strokeLine(image, x - 24 * scale, y, x - 40 * scale, y - 14 * scale, 4 * scale);
  strokeLine(image, x - 10 * scale, y + 12 * scale, x - 12 * scale, y + 26 * scale, 4 * scale);
  strokeLine(image, x + 10 * scale, y + 12 * scale, x + 12 * scale, y + 26 * scale, 4 * scale);
}

function drawBuilders(image: GrayImage): void {
  const s = image.width;
  woodcutGround(image);
  fillRect(image, s * 0.06, s * 0.68, s * 0.88, s * 0.08);
  person(image, s * 0.28, s * 0.34, s / 95, "down");
  person(image, s * 0.7, s * 0.32, s / 95, "out");
  fillRect(image, s * 0.38, s * 0.52, s * 0.24, s * 0.16);
  for (let i = 0; i < 8; i++) strokeLine(image, s * 0.41 + i * s * 0.024, s * 0.52, s * 0.41 + i * s * 0.024, s * 0.66, 3);
  fillEllipse(image, s * 0.5, s * 0.86, s * 0.22, s * 0.1);
  strokeLine(image, s * 0.22, s * 0.46, s * 0.4, s * 0.6, 5);
}

function drawJesus(image: GrayImage): void {
  const s = image.width;
  const cx = s * 0.5;
  const cy = s * 0.36;
  woodcutGround(image);
  for (let i = 0; i < 36; i++) {
    const a = (Math.PI * 2 * i) / 36;
    strokeLine(image, cx + Math.cos(a) * s * 0.14, cy + Math.sin(a) * s * 0.14, cx + Math.cos(a) * s * 0.48, cy + Math.sin(a) * s * 0.48, 3, 0);
  }
  fillCircle(image, cx, cy - s * 0.02, s * 0.13, 255);
  fillCircle(image, cx, cy - s * 0.02, s * 0.12);
  fillCircle(image, cx, cy - s * 0.02, s * 0.085, 255);
  person(image, cx, cy + s * 0.1, s / 78, "out");
  fillPoly(
    image,
    [
      [cx - s * 0.2, cy + s * 0.04],
      [cx + s * 0.2, cy + s * 0.04],
      [cx + s * 0.26, s * 0.8],
      [cx - s * 0.26, s * 0.8],
    ],
    0
  );
  person(image, s * 0.5, s * 0.78, s / 130, "up");
}

function drawLionPride(image: GrayImage): void {
  const s = image.width;
  woodcutGround(image);
  lion(image, s * 0.28, s * 0.34, s / 130);
  lion(image, s * 0.62, s * 0.46, s / 115);
  lion(image, s * 0.42, s * 0.7, s / 140);
}

function drawLionMukwasha(image: GrayImage): void {
  const s = image.width;
  woodcutGround(image);
  lion(image, s * 0.48, s * 0.42, s / 95);
  fillRect(image, s * 0.1, s * 0.7, s * 0.22, s * 0.14);
  fillPoly(image, [
    [s * 0.08, s * 0.7],
    [s * 0.21, s * 0.54],
    [s * 0.34, s * 0.7],
  ]);
}

function drawOxWagon(image: GrayImage): void {
  const s = image.width;
  woodcutGround(image);
  fillCircle(image, s * 0.3, s * 0.66, s * 0.14);
  fillCircle(image, s * 0.3, s * 0.66, s * 0.07, 255);
  fillCircle(image, s * 0.64, s * 0.66, s * 0.14);
  fillCircle(image, s * 0.64, s * 0.66, s * 0.07, 255);
  fillRect(image, s * 0.2, s * 0.4, s * 0.54, s * 0.2);
  fillPoly(image, [
    [s * 0.2, s * 0.4],
    [s * 0.74, s * 0.4],
    [s * 0.66, s * 0.24],
    [s * 0.28, s * 0.24],
  ]);
  person(image, s * 0.5, s * 0.2, s / 120, "down");
  fillEllipse(image, s * 0.12, s * 0.58, s * 0.1, s * 0.07);
  fillEllipse(image, s * 0.86, s * 0.58, s * 0.1, s * 0.07);
}

function drawShelter(image: GrayImage): void {
  const s = image.width;
  woodcutGround(image);
  fillPoly(image, [
    [s * 0.1, s * 0.58],
    [s * 0.5, s * 0.12],
    [s * 0.9, s * 0.58],
  ]);
  fillRect(image, s * 0.22, s * 0.58, s * 0.56, s * 0.24);
  strokeLine(image, s * 0.16, s * 0.52, s * 0.84, s * 0.52, 4, 255);
  strokeLine(image, s * 0.26, s * 0.38, s * 0.74, s * 0.38, 4, 255);
  fillRect(image, s * 0.45, s * 0.64, s * 0.1, s * 0.18, 255);
  person(image, s * 0.16, s * 0.62, s / 140);
}

function drawHunt(image: GrayImage): void {
  const s = image.width;
  woodcutGround(image);
  fillRect(image, s * 0.14, s * 0.22, s * 0.1, s * 0.58);
  fillCircle(image, s * 0.19, s * 0.2, s * 0.18);
  person(image, s * 0.48, s * 0.42, s / 100, "out");
  fillEllipse(image, s * 0.76, s * 0.6, s * 0.16, s * 0.09);
  fillCircle(image, s * 0.88, s * 0.54, s * 0.06);
}

function drawBull(image: GrayImage): void {
  const s = image.width;
  woodcutGround(image);
  fillEllipse(image, s * 0.48, s * 0.5, s * 0.32, s * 0.18);
  fillCircle(image, s * 0.76, s * 0.42, s * 0.11);
  strokeLine(image, s * 0.7, s * 0.34, s * 0.58, s * 0.18, 6);
  strokeLine(image, s * 0.82, s * 0.34, s * 0.94, s * 0.18, 6);
  strokeLine(image, s * 0.32, s * 0.64, s * 0.28, s * 0.84, 7);
  strokeLine(image, s * 0.58, s * 0.64, s * 0.62, s * 0.84, 7);
}

function drawRiver(image: GrayImage): void {
  const s = image.width;
  woodcutGround(image);
  fillRect(image, 0, s * 0.5, s, s * 0.36, 0);
  fillRect(image, s * 0.4, s * 0.46, s * 0.2, s * 0.44, 255);
  person(image, s * 0.24, s * 0.34, s / 100, "out");
  strokeLine(image, s * 0.32, s * 0.32, s * 0.5, s * 0.54, 6);
  person(image, s * 0.64, s * 0.58, s / 140);
  person(image, s * 0.78, s * 0.6, s / 140);
}

function drawPath(image: GrayImage): void {
  const s = image.width;
  woodcutGround(image);
  fillPoly(image, [
    [s * 0.38, s],
    [s * 0.62, s],
    [s * 0.78, s * 0.28],
    [s * 0.22, s * 0.28],
  ]);
  person(image, s * 0.3, s * 0.34, s / 100, "out");
  person(image, s * 0.7, s * 0.42, s / 110);
  strokeLine(image, s * 0.38, s * 0.32, s * 0.6, s * 0.24, 5);
}

function drawElders(image: GrayImage): void {
  const s = image.width;
  woodcutGround(image);
  person(image, s * 0.32, s * 0.38, s / 90, "out");
  person(image, s * 0.68, s * 0.46, s / 110);
}

function drawWaterHosho(image: GrayImage): void {
  const s = image.width;
  woodcutGround(image);
  fillEllipse(image, s * 0.5, s * 0.7, s * 0.42, s * 0.14, 0);
  fillCircle(image, s * 0.5, s * 0.54, s * 0.16);
  fillEllipse(image, s * 0.28, s * 0.34, s * 0.1, s * 0.14);
  fillEllipse(image, s * 0.72, s * 0.34, s * 0.1, s * 0.14);
  strokeLine(image, s * 0.28, s * 0.48, s * 0.28, s * 0.64, 5);
  strokeLine(image, s * 0.72, s * 0.48, s * 0.72, s * 0.64, 5);
}

function drawForestHunt(image: GrayImage): void {
  const s = image.width;
  woodcutGround(image);
  for (const x of [0.12, 0.26, 0.76, 0.9]) {
    fillRect(image, s * x, s * 0.2, s * 0.06, s * 0.58);
    fillCircle(image, s * x + s * 0.03, s * 0.18, s * 0.11);
  }
  person(image, s * 0.5, s * 0.42, s / 95, "out");
  fillEllipse(image, s * 0.64, s * 0.7, s * 0.14, s * 0.07);
}

function drawCeremony(image: GrayImage): void {
  const s = image.width;
  woodcutGround(image);
  fillCircle(image, s * 0.5, s * 0.22, s * 0.1);
  for (let i = 0; i < 10; i++) strokeLine(image, s * 0.16 + i * s * 0.07, s * 0.12, s * 0.14 + i * s * 0.07, s * 0.32, 3);
  person(image, s * 0.3, s * 0.52, s / 110, "up");
  person(image, s * 0.5, s * 0.48, s / 100, "up");
  person(image, s * 0.7, s * 0.52, s / 110, "up");
}

function drawSalt(image: GrayImage): void {
  const s = image.width;
  woodcutGround(image);
  person(image, s * 0.3, s * 0.4, s / 100);
  person(image, s * 0.66, s * 0.42, s / 105);
  fillRect(image, s * 0.42, s * 0.54, s * 0.16, s * 0.14);
}

function drawWake(image: GrayImage): void {
  const s = image.width;
  woodcutGround(image);
  fillCircle(image, s * 0.8, s * 0.18, s * 0.1);
  person(image, s * 0.28, s * 0.48, s / 100, "up");
  person(image, s * 0.5, s * 0.44, s / 95, "up");
  person(image, s * 0.72, s * 0.48, s / 100, "up");
  fillRect(image, s * 0.14, s * 0.78, s * 0.72, s * 0.08);
}

function drawPersistence(image: GrayImage): void {
  const s = image.width;
  woodcutGround(image);
  person(image, s * 0.34, s * 0.34, s / 85);
  person(image, s * 0.66, s * 0.48, s / 120, "up");
}

function drawChaminuka(image: GrayImage): void {
  const s = image.width;
  woodcutGround(image);
  person(image, s * 0.5, s * 0.28, s / 75, "out");
  strokeLine(image, s * 0.66, s * 0.12, s * 0.66, s * 0.72, 6);
  lion(image, s * 0.26, s * 0.74, s / 180);
}

function drawRhino(image: GrayImage): void {
  const s = image.width;
  woodcutGround(image);
  fillEllipse(image, s * 0.46, s * 0.52, s * 0.32, s * 0.16);
  fillCircle(image, s * 0.76, s * 0.46, s * 0.11);
  fillPoly(image, [
    [s * 0.8, s * 0.44],
    [s * 0.98, s * 0.36],
    [s * 0.82, s * 0.52],
  ]);
  strokeLine(image, s * 0.3, s * 0.64, s * 0.26, s * 0.84, 7);
  strokeLine(image, s * 0.58, s * 0.64, s * 0.62, s * 0.84, 7);
}

function drawDust(image: GrayImage): void {
  const s = image.width;
  woodcutGround(image);
  person(image, s * 0.3, s * 0.42, s / 100, "up");
  person(image, s * 0.5, s * 0.38, s / 95, "up");
  person(image, s * 0.7, s * 0.42, s / 100, "up");
  for (let i = 0; i < 24; i++) fillCircle(image, s * (0.16 + (i % 8) * 0.1), s * (0.7 + Math.floor(i / 8) * 0.07), 5 + (i % 3), 0);
}

function drawGrave(image: GrayImage): void {
  const s = image.width;
  woodcutGround(image);
  fillEllipse(image, s * 0.5, s * 0.72, s * 0.28, s * 0.1);
  fillRect(image, s * 0.46, s * 0.38, s * 0.08, s * 0.28);
  fillRect(image, s * 0.36, s * 0.46, s * 0.28, s * 0.07);
  person(image, s * 0.5, s * 0.22, s / 130, "out");
}

function drawGrass(image: GrayImage): void {
  const s = image.width;
  woodcutGround(image);
  for (let i = 0; i < 36; i++) {
    const x = (i / 35) * s;
    strokeLine(image, x, s * 0.94, x + ((i % 5) - 2) * 10, s * (0.12 + (i % 4) * 0.08), 4);
  }
}

const DRAW: Record<WoodcutMotifId, (image: GrayImage) => void> = {
  builders: drawBuilders,
  jesusHealing: drawJesus,
  lionPride: drawLionPride,
  lionMukwasha: drawLionMukwasha,
  oxWagon: drawOxWagon,
  branchShelter: drawShelter,
  huntBlood: drawHunt,
  bullCattle: drawBull,
  riverCrossing: drawRiver,
  showingWay: drawPath,
  eldersWarn: drawElders,
  waterHosho: drawWaterHosho,
  forestHunt: drawForestHunt,
  forestCeremony: drawCeremony,
  healingSalt: drawSalt,
  wakeAndGo: drawWake,
  persistence: drawPersistence,
  chaminukaKing: drawChaminuka,
  blackRhino: drawRhino,
  danceDust: drawDust,
  graveSpirit: drawGrave,
  tallGrass: drawGrass,
};

export function renderWoodcutArt(motif: WoodcutMotifId, size: number): GrayImage {
  const image = createPaper(Math.max(32, Math.round(size)));
  DRAW[motif](image);
  return image;
}

export function sampleGray(image: GrayImage, u: number, v: number): number {
  const x = Math.max(0, Math.min(image.width - 1, Math.floor(u * image.width)));
  const y = Math.max(0, Math.min(image.height - 1, Math.floor(v * image.height)));
  return image.data[y * image.width + x];
}

export function grayFromRgba(data: Uint8ClampedArray, width: number, height: number): GrayImage {
  const out = new Uint8Array(width * height);
  for (let i = 0; i < width * height; i++) {
    const o = i * 4;
    out[i] = Math.round(0.2126 * data[o] + 0.7152 * data[o + 1] + 0.0722 * data[o + 2]);
  }
  return { width, height, data: out };
}

export function bitmapAssetPath(slug: string): string {
  return `qr-art/${slug}.png`;
}
