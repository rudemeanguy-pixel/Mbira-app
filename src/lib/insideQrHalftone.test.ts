import { createRequire } from "node:module";
import { buildShareUrl, defaultMixShareState, encodeMixShare } from "./mixShare.ts";
import { encodeQrMatrix } from "./qrCode.ts";
import { isReservedQrModule } from "./qrReserved.ts";
import {
  CENTER_ANCHOR_FRACTION,
  centerAnchorsAreWide,
  cropQrRegion,
  dataCentersLocked,
  downscaleRaster,
  HALFTONE_DISAGREE_BLEND,
  prepareArtForQr,
  rasterInsideQr,
  reservedModulesStayCrisp,
} from "./insideQrHalftone.ts";
import { REPERTOIRE_SONG_IDS } from "./songMeanings.ts";
import { loadQrArtPng } from "./qrArtLoad.ts";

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

function decode(image: { data: Uint8ClampedArray; width: number; height: number }): string | null {
  return jsQR(image.data, image.width, image.height, { inversionAttempts: "dontInvert" })?.data ?? null;
}

const origin = "https://rudemeanguy-pixel.github.io/Mbira-app/preview-v6.4/";

function urlFor(song: string): string {
  const state = defaultMixShareState();
  state.slots = state.slots.map((slot) => ({ ...slot, song }));
  return buildShareUrl(encodeMixShare(state), origin);
}

const sample = urlFor("shumba");
const rendered = rasterInsideQr({ url: sample, songId: "shumba", art: loadQrArtPng("shumba"), modulePixels: 9, pulse: 0.4 });
check("disagreeing outer pixels follow the woodcut strongly enough to keep silhouettes", HALFTONE_DISAGREE_BLEND >= 0.8);
check("inside QR prefers error correction H", rendered.matrix.errorCorrection === "H");
check("inside QR chooses a mask in 0..7", rendered.matrix.maskPattern >= 0 && rendered.matrix.maskPattern <= 7);
check("reserved modules stay crisp", reservedModulesStayCrisp(rendered.matrix, rendered.image, rendered.qrOrigin.x, rendered.qrOrigin.y, 9));
check("every module center stays locked to the QR bit", dataCentersLocked(rendered.matrix, rendered.image, rendered.qrOrigin.x, rendered.qrOrigin.y, 9));
check("center anchors cover at least 46% of each module", CENTER_ANCHOR_FRACTION >= 0.46 && CENTER_ANCHOR_FRACTION <= 0.5);
check("center anchors stay pure across the wide scan square", centerAnchorsAreWide(rendered.matrix, rendered.image, rendered.qrOrigin.x, rendered.qrOrigin.y, 9));
check("quiet zone stays outside the glow paint", (() => {
  const crop = cropQrRegion(rendered);
  const mid = 4;
  for (let my = 0; my < rendered.matrix.size; my++) {
    for (let mx = 0; mx < rendered.matrix.size; mx++) {
      const edge = mx < rendered.matrix.margin || my < rendered.matrix.margin || mx >= rendered.matrix.size - rendered.matrix.margin || my >= rendered.matrix.size - rendered.matrix.margin;
      if (!edge) continue;
      const i = ((my * 9 + mid) * crop.width + (mx * 9 + mid)) * 4;
      if (crop.data[i] < 250) return false;
    }
  }
  return true;
})());

const crop = cropQrRegion(rendered);
check("full-size shumba inside QR decodes", decode(crop) === sample);
check("480px shumba inside QR decodes", decode(downscaleRaster(crop, 480)) === sample);

const reservedCount = (() => {
  const n = rendered.matrix.size - rendered.matrix.margin * 2;
  let count = 0;
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (isReservedQrModule(rendered.matrix.version, x, y)) count += 1;
  return count;
})();
check("version symbol has reserved finder/timing modules", reservedCount > 100);

const classic = encodeQrMatrix(sample);
check("classic encoder still builds a matrix", classic.cells.length === classic.size * classic.size);
const wagonArt = prepareArtForQr(loadQrArtPng("chemutengure"), 57);
let wagonDark = 0;
for (const value of wagonArt.data) if (value < 128) wagonDark += 1;
check("prepared wagon art keeps a solid dark mass", wagonDark / wagonArt.data.length > 0.12 && wagonDark / wagonArt.data.length < 0.55);
check("prepared wagon art is binary", wagonArt.data.every((value) => value === 0 || value === 255));

for (const songId of REPERTOIRE_SONG_IDS) {
  const url = urlFor(songId);
  check(`${songId} share url stays on preview-v6.4`, url.includes("/preview-v6.4/"));
}

if (failed) {
  console.error(`${failed} failed`);
  process.exit(1);
}
console.log("inside QR halftone tests passed");
