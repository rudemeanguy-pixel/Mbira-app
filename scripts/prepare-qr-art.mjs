/**
 * Resize song-meaning woodcuts to lightweight grayscale PNGs and write a
 * browser-safe catalog with public source URLs.
 *
 *   node scripts/prepare-qr-art.mjs /tmp/song-meanings-bundle
 */
import { mkdirSync, readFileSync, writeFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const { PNG } = require("pngjs");

const bundleDir = process.argv[2] || "/tmp/song-meanings-bundle";
const outDir = new URL("../public/qr-art/", import.meta.url);
const catalogOut = new URL("../src/data/songMeaningsCatalog.json", import.meta.url);
const TARGET = 288;

mkdirSync(outDir, { recursive: true });
mkdirSync(new URL("../src/data/", import.meta.url), { recursive: true });

function resizeGray(png, size) {
  const out = new PNG({ width: size, height: size });
  for (let y = 0; y < size; y++) {
    const y0 = Math.floor((y * png.height) / size);
    const y1 = Math.max(y0 + 1, Math.floor(((y + 1) * png.height) / size));
    for (let x = 0; x < size; x++) {
      const x0 = Math.floor((x * png.width) / size);
      const x1 = Math.max(x0 + 1, Math.floor(((x + 1) * png.width) / size));
      let sum = 0;
      let count = 0;
      for (let py = y0; py < y1; py++) {
        for (let px = x0; px < x1; px++) {
          const i = (py * png.width + px) << 2;
          sum += png.data[i];
          count += 1;
        }
      }
      const v = Math.round(sum / count);
      const di = (y * size + x) << 2;
      out.data[di] = v;
      out.data[di + 1] = v;
      out.data[di + 2] = v;
      out.data[di + 3] = 255;
    }
  }
  return out;
}

const PUBLIC_FALLBACKS = [
  [/Tute Chigamba|Jennifer Kyker|Sekuru/i, "https://sekuru.org/nziyo/"],
  [/MBIRA|mbira\.org/i, "https://mbira.org/what-is-mbira/mbira-music/shona-mbira-music/"],
  [/Matiure/i, "https://researchspace.ukzn.ac.za/bitstreams/41d05d21-4cde-48af-abb9-9df6297779cc/download"],
  [/mbira\.online|Forward Kwenda/i, "https://www.mbira.online/"],
  [/Mugove|Chigwedere|Zimbabwe Mbira/i, "https://www.youtube.com/watch?v=zk-eShwNXnk"],
  [/Tinotenda/i, "https://tinotenda.org/pieces.htm"],
];

function publicSource(source) {
  const name = String(source.name || source.label || "").trim();
  const url = String(source.url || source.href || "").trim();
  const cleanLabel = name
    .replace(/, as compiled in song-ip-and-vadzimu-study\.md/gi, "")
    .replace(/, as recorded in song-ip-and-vadzimu-study\.md/gi, "")
    .replace(/, as noted in song-ip-and-vadzimu-study\.md/gi, "")
    .replace(/mbira-repertoire\.md, /gi, "")
    .replace(/, as listed in mbira-orchestra-research\.md/gi, "");
  if (/^https?:\/\//i.test(url)) return { label: cleanLabel, href: url };
  if (/Local study notes|Local research/i.test(name)) {
    return {
      label: name
        .replace(/Local study notes: \/workspace\/projects\/mbira\/song-ip-and-vadzimu-study\.md \(credits MBIRA, Tute Chigamba, Perminus Matiure, Jennifer Kyker\)/i, "Song-meaning study notes crediting MBIRA, Tute Chigamba, Perminus Matiure, and Jennifer Kyker")
        .replace(/Local research: \/workspace\/projects\/mbira\/mvavarira-research\.md/i, "Mbavarira research notes citing MBIRA, Tute Chigamba, and Perminus Matiure"),
      href: "https://mbira.org/what-is-mbira/mbira-music/shona-mbira-music/",
    };
  }
  for (const [pattern, href] of PUBLIC_FALLBACKS) {
    if (pattern.test(name)) return { label: cleanLabel, href };
  }
  return {
    label: name
      .replace(/Local study notes: \/workspace\/projects\/mbira\/song-ip-and-vadzimu-study\.md \(credits MBIRA, Tute Chigamba, Perminus Matiure, Jennifer Kyker\)/i, "Song-meaning study notes crediting MBIRA, Tute Chigamba, Perminus Matiure, and Jennifer Kyker")
      .replace(/Local research: \/workspace\/projects\/mbira\/mvavarira-research\.md/i, "Mbavarira research notes citing MBIRA, Tute Chigamba, and Perminus Matiure")
      .replace(/\/workspace\/projects\/mbira\/[^\s)]+/g, "")
      .trim() || "Mbira Bliss song-meaning research notes",
    href: "https://mbira.org/what-is-mbira/mbira-music/shona-mbira-music/",
  };
}

const artDir = join(bundleDir, "art");
let total = 0;
for (const file of readdirSync(artDir).filter((name) => name.endsWith(".png"))) {
  const png = PNG.sync.read(readFileSync(join(artDir, file)));
  const resized = resizeGray(png, TARGET);
  const bytes = PNG.sync.write(resized);
  writeFileSync(new URL(file, outDir), bytes);
  total += bytes.length;
  console.log(`${file} -> ${TARGET}x${TARGET} ${bytes.length} bytes`);
}

const catalog = JSON.parse(readFileSync(join(bundleDir, "catalog.json"), "utf8"));
const songs = catalog.songs.map((song) => ({
  id: song.id,
  slug: song.slug,
  title: song.title,
  shona_meaning: song.shona_meaning,
  story: song.story,
  visual_depiction: song.visual_depiction,
  motif_note: song.motif_note || null,
  in_app_song_list: song.in_app_song_list !== false,
  sources: (song.sources || []).map(publicSource),
}));

writeFileSync(
  catalogOut,
  JSON.stringify(
    {
      project: catalog.project,
      encoded_url: catalog.encoded_url,
      note: catalog.note,
      jesus_motif_song: catalog.jesus_motif_song,
      death_mourning_song: catalog.death_mourning_song,
      bangiza_note: catalog.bangiza_note,
      songs,
    },
    null,
    2
  ) + "\n"
);

console.log(`wrote ${songs.length} catalog songs and ${total} art bytes`);
