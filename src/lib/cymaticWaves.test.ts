import { createRequire } from "node:module";
import { buildShareUrl, defaultMixShareState, encodeMixShare } from "./mixShare.ts";
import { encodeQrMatrix } from "./qrCode.ts";
import { detectQrOutlineFigures } from "./qrOutlines.ts";
import {
  chladniAmplitude,
  cymaticModeFromSignature,
  cymaticPulse,
  hashSignature,
  rasterCymaticField,
} from "./cymaticWaves.ts";
import {
  moduleCentersIntact,
  posterQrRegion,
  quietZoneWhite,
  rasterCymaticPoster,
  rasterPlainQr,
} from "./qrPoster.ts";

const require = createRequire(import.meta.url);
const jsQR = require("jsqr") as (
  data: Uint8ClampedArray,
  width: number,
  height: number,
  options?: { inversionAttempts?: "dontInvert" }
) => { data: string } | null;
const { PNG } = require("pngjs") as {
  PNG: {
    sync: {
      write: (png: { width: number; height: number; data: Buffer }) => Buffer;
      read: (buffer: Buffer) => { width: number; height: number; data: Buffer };
    };
  };
};

let failed = 0;

function check(name: string, cond: boolean): void {
  if (!cond) {
    failed += 1;
    console.error(`FAIL ${name}`);
  } else {
    console.log(`ok ${name}`);
  }
}

function decode(image: { data: Uint8ClampedArray; width: number; height: number }): string | null {
  return jsQR(image.data, image.width, image.height, { inversionAttempts: "dontInvert" })?.data ?? null;
}

function encodePng(image: { data: Uint8ClampedArray; width: number; height: number }): { data: Uint8ClampedArray; width: number; height: number } {
  const png = { width: image.width, height: image.height, data: Buffer.from(image.data) };
  const written = PNG.sync.write(png);
  const read = PNG.sync.read(written);
  return {
    data: new Uint8ClampedArray(read.data.buffer, read.data.byteOffset, read.data.byteLength),
    width: read.width,
    height: read.height,
  };
}

check("Chladni formula matches the requested interference", Math.abs(chladniAmplitude(0.25, 0.5, 2, 3) - (Math.cos(2 * Math.PI * 0.25) * Math.cos(3 * Math.PI * 0.5) - Math.cos(3 * Math.PI * 0.25) * Math.cos(2 * Math.PI * 0.5))) < 1e-12);
check("hash is deterministic", hashSignature("nhemamusasa") === hashSignature("nhemamusasa"));

const nhema = cymaticModeFromSignature("nhemamusasa", "mix-a");
const nhemaAgain = cymaticModeFromSignature("nhemamusasa", "mix-a");
const shumba = cymaticModeFromSignature("shumba", "mix-a");
const otherMix = cymaticModeFromSignature("nhemamusasa", "mix-b");
check("song/mix modes stay in a playable harmonic range", nhema.n >= 2 && nhema.m >= 2 && nhema.n <= 8 && nhema.m <= 8 && nhema.n !== nhema.m);
check("same song and mix keep the same cymatic signature", nhema.n === nhemaAgain.n && nhema.m === nhemaAgain.m);
check("a different song or mix can change the harmonic pair", nhema.n !== shumba.n || nhema.m !== shumba.m || nhema.n !== otherMix.n || nhema.m !== otherMix.m);
check("reduced motion freezes the pulse", cymaticPulse(1200, 105, true, true) === 1);
check("playback pulse stays in a gentle breathing range", cymaticPulse(0, 105, true, false) >= 0.8 && cymaticPulse(200, 105, true, false) <= 1.15);

const field = rasterCymaticField({ width: 64, height: 64, mode: nhema, pulse: 1, hole: { x: 20, y: 20, w: 24, h: 24 }, motifs: true });
check("cymatic field leaves a transparent QR hole", field[(32 * 64 + 32) * 4 + 3] === 0);
let darkOuter = 0;
let outerCount = 0;
for (let y = 0; y < 64; y++) {
  for (let x = 0; x < 64; x++) {
    if (x >= 20 && x < 44 && y >= 20 && y < 44) continue;
    const i = (y * 64 + x) * 4;
    outerCount += 1;
    if (field[i] < 90 && field[i + 1] < 80 && field[i + 2] < 70) darkOuter += 1;
  }
}
check("cymatic field paints the outer obsidian aura", field[3] === 255 && darkOuter / outerCount > 0.45);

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
  const clean = rasterPlainQr(matrix, 8, null);
  const outlined = rasterPlainQr(matrix, 8, figures);
  const poster = rasterCymaticPoster({
    matrix,
    figures,
    framed: true,
    cymatic: true,
    songId: "nhemamusasa",
    mixKey: url,
    scale: 8,
  });
  const posterQr = posterQrRegion(poster, matrix, 8);
  const png = encodePng(poster);
  check(`${name} outlined inline QR still decodes`, decode(outlined) === url);
  check(`${name} cymatic poster QR region still decodes`, decode(posterQr) === url);
  check(`${name} exported cymatic PNG still decodes`, decode(png) === url);
  check(`${name} outline strokes leave module centers intact`, moduleCentersIntact(matrix, clean, outlined, 8));
  check(`${name} cymatic poster leaves module centers intact`, moduleCentersIntact(matrix, clean, posterQr, 8));
  check(`${name} quiet zone stays white on the outlined QR`, quietZoneWhite(matrix, outlined, 8));
  check(`${name} quiet zone stays white on the cymatic poster`, quietZoneWhite(matrix, posterQr, 8));
}

if (failed) {
  console.error(`${failed} failed`);
  process.exit(1);
}
console.log("cymatic wave tests passed");
