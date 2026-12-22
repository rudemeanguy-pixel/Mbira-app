/**
 * Song-loop goldens. High Lines off, and High Lines on with a single mbira,
 * match v5.2.0. High Lines on with 6 or 10 mbiras follows the 5.4 big-group
 * rule. Guitar cases keep the v5.3 accompaniment on top of that beat.
 * The live comparison is scripts/verify-loop-identity.mjs.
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

check("twelve golden loops", goldens.length === 12);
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
