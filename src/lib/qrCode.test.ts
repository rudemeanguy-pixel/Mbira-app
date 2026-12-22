import { createRequire } from "node:module";
import { buildShareUrl, defaultMixShareState, encodeMixShare, type MixShareState } from "./mixShare.ts";
import { encodeQrMatrix, QR_MARGIN, type QrMatrix } from "./qrCode.ts";

const require = createRequire(import.meta.url);
const jsQR = require("jsqr") as (
  data: Uint8ClampedArray,
  width: number,
  height: number,
  options?: { inversionAttempts?: "dontInvert" }
) => { data: string } | null;

let failed = 0;

function check(name: string, cond: boolean): void {
  if (!cond) {
    failed += 1;
    console.error(`FAIL ${name}`);
  } else {
    console.log(`ok ${name}`);
  }
}

function same(name: string, actual: unknown, expected: unknown): void {
  const a = JSON.stringify(actual);
  const b = JSON.stringify(expected);
  if (a !== b) {
    failed += 1;
    console.error(`FAIL ${name}\n  actual   ${a}\n  expected ${b}`);
  } else {
    console.log(`ok ${name}`);
  }
}

function raster(matrix: QrMatrix, scale: number): { data: Uint8ClampedArray; width: number; height: number } {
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
  return { data, width: dim, height: dim };
}

function decode(matrix: QrMatrix): string | null {
  const image = raster(matrix, 8);
  return jsQR(image.data, image.width, image.height, { inversionAttempts: "dontInvert" })?.data ?? null;
}

function quietZoneIsWhite(matrix: QrMatrix): boolean {
  const n = matrix.size;
  const m = matrix.margin;
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      const edge = x < m || y < m || x >= n - m || y >= n - m;
      if (edge && matrix.cells[y * n + x]) return false;
    }
  }
  return true;
}

const origin = "https://rudemeanguy-pixel.github.io/Mbira-app/";

function shareUrlFor(mutate?: (state: MixShareState) => void): string {
  const state = defaultMixShareState();
  mutate?.(state);
  return buildShareUrl(encodeMixShare(state), origin);
}

const plain = shareUrlFor();
const titled = shareUrlFor((state) => {
  state.title = "Midnight Mbavarira Groove";
});
const retuned = shareUrlFor((state) => {
  state.title = "Dawn Hosho";
  state.bpm = 128;
  state.referenceHz = 432;
  state.slots[1] = { ...state.slots[1], enabled: true, volume: 80, voice: "timbila" };
});

check("title changes the share url", plain !== titled && titled !== retuned);
check("share urls carry the mix query", plain.includes("mix=") && titled.includes("mix=") && retuned.includes("mix="));

for (const [name, url] of [
  ["default mix", plain],
  ["titled mix", titled],
  ["retuned mix", retuned],
] as const) {
  const matrix = encodeQrMatrix(url);
  check(`${name} quiet zone`, matrix.margin === QR_MARGIN && quietZoneIsWhite(matrix));
  same(`${name} qr decodes to the exact share url`, decode(matrix), url);
}

const again = encodeQrMatrix(titled);
same("same url keeps the same symbol", again.cells, encodeQrMatrix(titled).cells);
check("different urls paint different symbols", JSON.stringify(encodeQrMatrix(plain).cells) !== JSON.stringify(again.cells));

if (failed) {
  console.error(`${failed} failed`);
  process.exit(1);
}
console.log("qr code tests passed");
