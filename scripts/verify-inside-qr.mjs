/**
 * Render Inside-QR halftone codes for every repertoire song and decode them
 * at full size and at 480px. Every code must return the exact preview-v6.3 URL.
 *
 *   node --experimental-strip-types scripts/verify-inside-qr.mjs
 */
import { createRequire } from "node:module";
import { writeFileSync, mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildShareUrl, defaultMixShareState, encodeMixShare } from "../src/lib/mixShare.ts";
import { cropQrRegion, downscaleRaster, rasterInsideQr } from "../src/lib/insideQrHalftone.ts";
import { REPERTOIRE_SONG_IDS, songMeaningFor } from "../src/lib/songMeanings.ts";
import { loadQrArtPng } from "../src/lib/qrArtLoad.ts";

const require = createRequire(import.meta.url);
const jsQR = require("jsqr");
const { PNG } = require("pngjs");

const origin = "https://rudemeanguy-pixel.github.io/Mbira-app/preview-v6.3/";
const outDir = join(dirname(fileURLToPath(import.meta.url)), "../tmp-inside-qr");
mkdirSync(outDir, { recursive: true });

function decode(image) {
  return jsQR(image.data, image.width, image.height, { inversionAttempts: "dontInvert" })?.data ?? null;
}

function writePng(path, image) {
  const png = new PNG({ width: image.width, height: image.height });
  png.data = Buffer.from(image.data);
  writeFileSync(path, PNG.sync.write(png));
}

function urlFor(song) {
  const state = defaultMixShareState();
  state.slots = state.slots.map((slot) => ({ ...slot, song }));
  return buildShareUrl(encodeMixShare(state), origin);
}

const results = [];
let failed = 0;

for (const songId of REPERTOIRE_SONG_IDS) {
  const url = urlFor(songId);
  const rendered = rasterInsideQr({ url, songId, art: loadQrArtPng(songId), modulePixels: 12, pulse: 0.5 });
  const crop = cropQrRegion(rendered);
  const small = downscaleRaster(crop, 480);
  const fullDecoded = decode(crop);
  const smallDecoded = decode(small);
  const meaning = songMeaningFor(songId);
  const ok = fullDecoded === url && smallDecoded === url && url.includes("/preview-v6.3/");
  if (!ok) failed += 1;
  writePng(join(outDir, `${songId}.png`), rendered.image);
  results.push({
    songId,
    title: meaning.title,
    motif: rendered.motif,
    version: rendered.matrix.version,
    mask: rendered.matrix.maskPattern,
    ec: rendered.matrix.errorCorrection,
    url,
    fullDecoded,
    smallDecoded,
    ok,
  });
  console.log(`${ok ? "ok" : "FAIL"} ${songId} v${rendered.matrix.version} mask ${rendered.matrix.maskPattern} full=${fullDecoded === url} 480=${smallDecoded === url}`);
}

const buildersUrl = buildShareUrl(encodeMixShare(defaultMixShareState()), origin);
const builders = rasterInsideQr({ url: buildersUrl, artworkStyle: "builders", art: loadQrArtPng("builders"), modulePixels: 12 });
const buildersCrop = cropQrRegion(builders);
const buildersOk = decode(buildersCrop) === buildersUrl && decode(downscaleRaster(buildersCrop, 480)) === buildersUrl;
if (!buildersOk) failed += 1;
console.log(`${buildersOk ? "ok" : "FAIL"} builders default mix`);

const jesus = rasterInsideQr({ url: urlFor("dande"), songId: "dande", artworkStyle: "jesus", art: loadQrArtPng("dande"), modulePixels: 12 });
const jesusCrop = cropQrRegion(jesus);
const jesusUrl = urlFor("dande");
const jesusOk = decode(jesusCrop) === jesusUrl && decode(downscaleRaster(jesusCrop, 480)) === jesusUrl;
if (!jesusOk) failed += 1;
console.log(`${jesusOk ? "ok" : "FAIL"} jesus healing dande`);

const lostUrl = buildersUrl;
const lost = rasterInsideQr({ url: lostUrl, artworkStyle: "todzungaira", art: loadQrArtPng("todzungaira"), modulePixels: 12 });
const lostCrop = cropQrRegion(lost);
const lostOk = decode(lostCrop) === lostUrl && decode(downscaleRaster(lostCrop, 480)) === lostUrl;
if (!lostOk) failed += 1;
console.log(`${lostOk ? "ok" : "FAIL"} todzungaira artwork`);

writeFileSync(join(outDir, "results.json"), JSON.stringify({ failed, results, buildersOk, jesusOk, lostOk }, null, 2));

if (failed) {
  console.error(`${failed} inside-QR scans failed`);
  process.exit(1);
}
console.log(`all ${results.length} repertoire songs plus builders and todzungaira decoded at full size and 480px`);
