import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildShareUrl, defaultMixShareState, encodeMixShare } from "./mixShare.ts";
import { encodeQrMatrix, QR_ERROR_CORRECTION, QR_MARGIN, type QrMatrix } from "./qrCode.ts";
import { detectQrOutlineFigures, outlineLeavesModuleCenters, outlineStrokeIsEdgeSafe } from "./qrOutlines.ts";
import { songFullscreenCredit } from "./songCredits.ts";

const require = createRequire(import.meta.url);
const jsQR = require("jsqr") as (
  data: Uint8ClampedArray,
  width: number,
  height: number,
  options?: { inversionAttempts?: "dontInvert" }
) => { data: string } | null;

const root = join(dirname(fileURLToPath(import.meta.url)), "../..");
const playable = readFileSync(join(root, "src/instruments/PlayableMbira.tsx"), "utf8");

let failed = 0;

function check(name: string, cond: boolean): void {
  if (!cond) {
    failed += 1;
    console.error(`FAIL ${name}`);
  } else {
    console.log(`ok ${name}`);
  }
}

function raster(matrix: QrMatrix, scale: number, figures = detectQrOutlineFigures(matrix), strokePx = 1): {
  data: Uint8ClampedArray;
  width: number;
  height: number;
} {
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
  const half = strokePx / 2;
  for (const figure of figures) {
    for (const edge of figure.edges) {
      const x1 = edge.x1 * scale;
      const y1 = edge.y1 * scale;
      const x2 = edge.x2 * scale;
      const y2 = edge.y2 * scale;
      const minx = Math.max(0, Math.floor(Math.min(x1, x2) - half - 1));
      const maxx = Math.min(dim, Math.ceil(Math.max(x1, x2) + half + 1));
      const miny = Math.max(0, Math.floor(Math.min(y1, y2) - half - 1));
      const maxy = Math.min(dim, Math.ceil(Math.max(y1, y2) + half + 1));
      for (let y = miny; y < maxy; y++) {
        for (let x = minx; x < maxx; x++) {
          const dx = x2 - x1;
          const dy = y2 - y1;
          const len2 = dx * dx + dy * dy || 1;
          let t = ((x - x1) * dx + (y - y1) * dy) / len2;
          t = Math.max(0, Math.min(1, t));
          const dist = Math.hypot(x - (x1 + t * dx), y - (y1 + t * dy));
          if (dist <= half) {
            const i = (y * dim + x) * 4;
            data[i] = 245;
            data[i + 1] = 158;
            data[i + 2] = 11;
            data[i + 3] = 255;
          }
        }
      }
    }
  }
  return { data, width: dim, height: dim };
}

function decode(image: { data: Uint8ClampedArray; width: number; height: number }): string | null {
  return jsQR(image.data, image.width, image.height, { inversionAttempts: "dontInvert" })?.data ?? null;
}

function centersUnchanged(matrix: QrMatrix, clean: Uint8ClampedArray, outlined: Uint8ClampedArray, scale: number): boolean {
  const dim = matrix.size * scale;
  const mid = Math.floor(scale / 2);
  for (let my = 0; my < matrix.size; my++) {
    for (let mx = 0; mx < matrix.size; mx++) {
      const x = mx * scale + mid;
      const y = my * scale + mid;
      const i = (y * dim + x) * 4;
      if (clean[i] !== outlined[i] || clean[i + 1] !== outlined[i + 1] || clean[i + 2] !== outlined[i + 2]) return false;
    }
  }
  return true;
}

function touchesReserved(matrix: QrMatrix, x: number, y: number): boolean {
  const margin = matrix.margin;
  const n = matrix.size - margin * 2;
  if (x < margin || y < margin || x >= margin + n || y >= margin + n) return true;
  const sx = x - margin;
  const sy = y - margin;
  const band = 8;
  return (sx < band && sy < band) || (sx >= n - band && sy < band) || (sx < band && sy >= n - band);
}

check("share QR now prefers error correction H", QR_ERROR_CORRECTION === "H");
check("outline strokes stay thinner than half a module", outlineStrokeIsEdgeSafe(0.18) && outlineStrokeIsEdgeSafe(0.34));
check("outline glow stays off module centers", outlineLeavesModuleCenters(0.18) && outlineLeavesModuleCenters(0.34));

const origin = "https://rudemeanguy-pixel.github.io/Mbira-app/preview-v6.0/";
const urls = [
  ["default mix", buildShareUrl(encodeMixShare(defaultMixShareState()), origin)],
  [
    "titled mix",
    (() => {
      const state = defaultMixShareState();
      state.title = "Midnight Mbavarira Groove";
      return buildShareUrl(encodeMixShare(state), origin);
    })(),
  ],
] as const;

for (const [name, url] of urls) {
  const matrix = encodeQrMatrix(url);
  const figures = detectQrOutlineFigures(matrix);
  const again = detectQrOutlineFigures(matrix);
  check(`${name} outline detection is deterministic`, JSON.stringify(figures) === JSON.stringify(again));
  check(`${name} finds at least one interior figure`, figures.length > 0);
  check(`${name} prefers larger figure windows when they score`, figures.every((figure) => figure.size >= 7) || figures.some((figure) => figure.size >= 7));
  check(
    `${name} figures stay out of the quiet zone and finders`,
    figures.every((figure) => {
      for (let y = figure.y; y < figure.y + figure.size; y++) {
        for (let x = figure.x; x < figure.x + figure.size; x++) {
          if (touchesReserved(matrix, x, y)) return false;
        }
      }
      return figure.edges.every((edge) => edge.x1 >= QR_MARGIN && edge.y1 >= QR_MARGIN);
    })
  );
  const clean = raster(matrix, 8, []);
  const outlined = raster(matrix, 8, figures, 3);
  check(`${name} clean QR still decodes`, decode(clean) === url);
  check(`${name} outlined QR still decodes`, decode(outlined) === url);
  check(`${name} outline strokes leave every module center intact`, centersUnchanged(matrix, clean.data, outlined.data, 8));
}

const mbavarira = songFullscreenCredit("mbavarira");
check("mbavarira fullscreen credit uses the repo song title", mbavarira.title === "Mbavarira (Mavembe)");
check("mbavarira fullscreen credit uses the repo masters list", mbavarira.people === "Forward Kwenda, Josephat Mandaza, Pasivillias Tandi, Ronald Musekiwa, Tute Chigamba");
check("Playable Mbira still lists those mbavarira masters", playable.includes("Forward Kwenda, Josephat Mandaza, Pasivillias Tandi, Ronald Musekiwa, Tute Chigamba"));

const nhemamusasa = songFullscreenCredit("nhemamusasa");
check("nhemamusasa credit names Paul Berliner from repo provenance", (nhemamusasa.note ?? "").includes("Paul Berliner"));

const unknown = songFullscreenCredit("not-a-song");
check("unknown songs do not invent people", unknown.people === null && unknown.title === "Mbira mix");
check("every credit keeps the Shona tradition line", mbavarira.tradition.includes("Shona mbira tradition") && unknown.tradition.includes("About & Sources"));

if (failed) {
  console.error(`${failed} failed`);
  process.exit(1);
}
console.log("qr outline tests passed");
