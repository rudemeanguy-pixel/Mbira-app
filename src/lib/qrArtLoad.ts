import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { grayFromRgba, type GrayImage } from "./woodcutArt.ts";

const require = createRequire(import.meta.url);
const { PNG } = require("pngjs") as {
  PNG: { sync: { read: (buffer: Buffer) => { width: number; height: number; data: Buffer } } };
};

const root = join(dirname(fileURLToPath(import.meta.url)), "../..");

export function loadQrArtPng(slug: string): GrayImage {
  const png = PNG.sync.read(readFileSync(join(root, "public/qr-art", `${slug}.png`)));
  return grayFromRgba(new Uint8ClampedArray(png.data), png.width, png.height);
}
