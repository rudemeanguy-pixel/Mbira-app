/**
 * v5.3.0 song-loop goldens. The live comparison against the new renderer is
 * scripts/verify-loop-identity.mjs, which seeds Math.random the same way the
 * goldens were captured (LCG 0xC0FFEE) and checks 1/6/10 mbiras, High Lines
 * on/off, and guitars on/off.
 */
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const goldens = JSON.parse(
  readFileSync(join(dirname(fileURLToPath(import.meta.url)), "songLoopGoldens.v530.json"), "utf8")
) as Array<{
  mbiras: number;
  highLines: boolean;
  guitars: boolean;
  bytes: number;
  wavSha256: string;
  pcmSha256: string;
}>;

let failed = 0;
function check(name: string, cond: boolean) {
  if (!cond) {
    failed += 1;
    console.error("FAIL " + name);
  } else {
    console.log("ok " + name);
  }
}

check("twelve v5.3.0 golden loops", goldens.length === 12);
const keys = new Set(goldens.map((g) => `${g.mbiras}|${g.highLines}|${g.guitars}`));
for (const mbiras of [1, 6, 10]) {
  for (const highLines of [false, true]) {
    for (const guitars of [false, true]) {
      check(`golden present ${mbiras} mbiras highLines=${highLines} guitars=${guitars}`, keys.has(`${mbiras}|${highLines}|${guitars}`));
    }
  }
}
check(
  "every golden has wav and pcm hashes",
  goldens.every((g) => /^[0-9a-f]{64}$/.test(g.wavSha256) && /^[0-9a-f]{64}$/.test(g.pcmSha256) && g.bytes > 44)
);
check(
  "High Lines changes the rendered loop",
  goldens.find((g) => g.mbiras === 6 && !g.highLines && !g.guitars)?.pcmSha256 !==
    goldens.find((g) => g.mbiras === 6 && g.highLines && !g.guitars)?.pcmSha256
);
check(
  "guitars change the rendered loop",
  goldens.find((g) => g.mbiras === 6 && g.highLines && !g.guitars)?.pcmSha256 !==
    goldens.find((g) => g.mbiras === 6 && g.highLines && g.guitars)?.pcmSha256
);

if (failed) {
  console.error(`${failed} failed`);
  process.exit(1);
}
console.log("song loop identity goldens passed");
