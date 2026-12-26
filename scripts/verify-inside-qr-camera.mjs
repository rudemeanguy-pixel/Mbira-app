/**
 * Phone-camera stress test for Inside-QR Art.
 * Renders each requested song, then degrades the image the way a phone camera
 * filming a screen often does: 300px downscale, slight blur, contrast shift, JPEG.
 *
 *   node --experimental-strip-types scripts/verify-inside-qr-camera.mjs
 */
import { createRequire } from "node:module";
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";
import { buildShareUrl, defaultMixShareState, encodeMixShare } from "../src/lib/mixShare.ts";
import { cropQrRegion, rasterInsideQr } from "../src/lib/insideQrHalftone.ts";
import { loadQrArtPng } from "../src/lib/qrArtLoad.ts";

const require = createRequire(import.meta.url);
const jsQR = require("jsqr");
const { PNG } = require("pngjs");

const origin = "https://rudemeanguy-pixel.github.io/Mbira-app/preview-v6.2/";
const songs = ["shumba", "chemutengure", "nhemamusasa", "mbavarira", "dande"];
const outDir = join(dirname(fileURLToPath(import.meta.url)), "../tmp-inside-qr-camera");
mkdirSync(outDir, { recursive: true });

function urlFor(song) {
  const state = defaultMixShareState();
  state.slots = state.slots.map((slot) => ({ ...slot, song }));
  return buildShareUrl(encodeMixShare(state), origin);
}

function writePng(path, image) {
  const png = new PNG({ width: image.width, height: image.height });
  png.data = Buffer.from(image.data);
  writeFileSync(path, PNG.sync.write(png));
}

function decodeJsQr(image) {
  return jsQR(image.data, image.width, image.height, { inversionAttempts: "dontInvert" })?.data ?? null;
}

function readPng(path) {
  const png = PNG.sync.read(require("node:fs").readFileSync(path));
  return {
    data: new Uint8ClampedArray(png.data.buffer, png.data.byteOffset, png.data.byteLength),
    width: png.width,
    height: png.height,
  };
}

const degradePy = `
import sys
from PIL import Image, ImageFilter, ImageEnhance
src, dst = sys.argv[1], sys.argv[2]
im = Image.open(src).convert("RGB")
im = im.resize((300, 300), Image.Resampling.LANCZOS)
im = im.filter(ImageFilter.GaussianBlur(radius=0.9))
im = ImageEnhance.Contrast(im).enhance(0.88)
im = ImageEnhance.Brightness(im).enhance(1.06)
im.save(dst, "JPEG", quality=62)
`;

function degrade(pngPath, jpegPath) {
  const result = spawnSync("python3", ["-c", degradePy, pngPath, jpegPath], { encoding: "utf8" });
  if (result.status !== 0) {
    throw new Error(result.stderr || "camera degradation failed");
  }
}

function decodeZbar(path) {
  const result = spawnSync("zbarimg", ["--quiet", "--raw", path], { encoding: "utf8" });
  if (result.status !== 0) return null;
  return (result.stdout || "").trim() || null;
}

function decodeOpenCv(path) {
  const py = `
import sys, cv2
img = cv2.imread(sys.argv[1])
# OpenCV 4.6 QRCodeDetector finds symbols but often returns empty payloads.
# WeChatQRCode is the OpenCV decoder that actually reads the URL.
if hasattr(cv2, "wechat_qrcode_WeChatQRCode"):
    det = cv2.wechat_qrcode_WeChatQRCode()
    data, _pts = det.detectAndDecode(img)
    print(data[0] if data else "")
else:
    det = cv2.QRCodeDetector()
    data, _pts, _ = det.detectAndDecode(img)
    print(data or "")
`;
  const result = spawnSync("python3", ["-c", py, path], { encoding: "utf8" });
  if (result.status !== 0) return null;
  return (result.stdout || "").trim() || null;
}

let failed = 0;
const report = [];

for (const songId of songs) {
  const url = urlFor(songId);
  const rendered = rasterInsideQr({
    url,
    songId,
    art: loadQrArtPng(songId),
    modulePixels: 12,
    pulse: 0,
  });
  const crop = cropQrRegion(rendered);
  const cleanPng = join(outDir, `${songId}-clean.png`);
  const cameraJpg = join(outDir, `${songId}-camera.jpg`);
  const cameraPng = join(outDir, `${songId}-camera.png`);
  writePng(cleanPng, rendered.image);
  writePng(join(outDir, `${songId}-crop.png`), crop);
  degrade(cleanPng, cameraJpg);
  spawnSync("python3", ["-c", "from PIL import Image; import sys; Image.open(sys.argv[1]).convert('RGBA').save(sys.argv[2])", cameraJpg, cameraPng]);

  const cleanJs = decodeJsQr(crop);
  const cameraRaster = readPng(cameraPng);
  const cameraJs = decodeJsQr(cameraRaster);
  const cleanZbar = decodeZbar(cleanPng);
  const cameraZbar = decodeZbar(cameraJpg);
  const cleanCv = decodeOpenCv(cleanPng);
  const cameraCv = decodeOpenCv(cameraJpg);
  const ok =
    cleanJs === url &&
    cameraJs === url &&
    cleanZbar === url &&
    cameraZbar === url &&
    cleanCv === url &&
    cameraCv === url;
  if (!ok) failed += 1;
  const row = {
    songId,
    version: rendered.matrix.version,
    urlLength: url.length,
    cleanJs: cleanJs === url,
    cameraJs: cameraJs === url,
    cleanZbar: cleanZbar === url,
    cameraZbar: cameraZbar === url,
    cleanCv: cleanCv === url,
    cameraCv: cameraCv === url,
    ok,
  };
  report.push(row);
  console.log(
    `${ok ? "ok" : "FAIL"} ${songId} v${rendered.matrix.version} len=${url.length} jsQR=${row.cleanJs}/${row.cameraJs} zbar=${row.cleanZbar}/${row.cameraZbar} opencv=${row.cleanCv}/${row.cameraCv}`
  );
}

writeFileSync(join(outDir, "results.json"), JSON.stringify({ failed, report }, null, 2));
if (failed) {
  console.error(`${failed} camera stress tests failed`);
  process.exit(1);
}
console.log("all phone-camera stress tests decoded");
