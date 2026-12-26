import { BIRA_MOTIF_IDS, biraSceneFromSignature, biraSceneSignature } from "./biraScenes.ts";

let failed = 0;

function check(name: string, cond: boolean): void {
  if (!cond) {
    failed += 1;
    console.error(`FAIL ${name}`);
  } else {
    console.log(`ok ${name}`);
  }
}

check(
  "scene library includes every requested bira motif",
  [
    "mbiraDeze",
    "biraHut",
    "baobabMoon",
    "sunsetMoonrise",
    "circleDancers",
    "mothersChildren",
    "prayerOffering",
    "shumbaPride",
    "zebraHerd",
    "savannaTotems",
  ].every((id) => (BIRA_MOTIF_IDS as readonly string[]).includes(id))
);

const nhema = biraSceneFromSignature("nhemamusasa", "mix-a");
const nhemaAgain = biraSceneFromSignature("nhemamusasa", "mix-a");
const shumba = biraSceneFromSignature("shumba", "mix-a");
const shumbaYemukwasha = biraSceneFromSignature("shumbayemukwasha", "mix-a");
const otherMix = biraSceneFromSignature("nhemamusasa", "mix-b");

check("same song and mix keep the same bira scene", biraSceneSignature(nhema) === biraSceneSignature(nhemaAgain));
check("mbira and deze stay in every scene", nhema.featured.includes("mbiraDeze") && shumba.featured.includes("mbiraDeze"));
check("Shumba foregrounds the lion pride", shumba.featured.includes("shumbaPride"));
check("Shumba Yemukwasha foregrounds the lion pride", shumbaYemukwasha.featured.includes("shumbaPride"));
check("a different mix can rearrange the scene", biraSceneSignature(nhema) !== biraSceneSignature(otherMix) || nhema.featured.join() !== otherMix.featured.join());
check(
  "motifs stay in the outer orbit",
  nhema.motifs.every((motif) => motif.x <= 18 || motif.x >= 82 || motif.y <= 20 || motif.y >= 78 || motif.x <= 12 || motif.x >= 88)
);
check("scene opacities stay delicate", nhema.motifs.every((motif) => motif.opacity > 0.2 && motif.opacity < 0.7));

if (failed) {
  console.error(`${failed} failed`);
  process.exit(1);
}
console.log("bira scene tests passed");
