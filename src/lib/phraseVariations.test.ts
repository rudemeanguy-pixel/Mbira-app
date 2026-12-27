import { applyPhraseVariation, fallbackKeyForLayout } from "./phraseVariations.ts";
import { applyGradualHighPhrase, nextGradualStage } from "./gradualPath.ts";
import { restoreWrittenRests, sanitizeVariedAgainstWritten } from "../audio/interlockSanitize.ts";

let failed = 0;
function check(name: string, cond: boolean): void {
  if (!cond) {
    failed += 1;
    console.error("FAIL " + name);
  } else {
    console.log("ok " + name);
  }
}

const steps = Array.from({ length: 16 }, (_, i) => ({
  keyIds: i % 2 === 0 ? ["R2", "L3"] : [],
  hint: "written",
}));
const partner = Array.from({ length: 16 }, (_, i) => ({
  keyIds: i % 2 === 1 ? ["R5"] : [],
  hint: "partner",
}));

const octave = applyPhraseVariation(steps, partner, 1, "octave", "right");
check("octave variation is marked new", octave.generated && /new variation/.test(octave.label));
check("octave variation changes phrase 1 only", octave.steps[0].keyIds.includes("R9") && octave.steps[8].keyIds.includes("R2"));
check("octave variation keeps written rests", octave.steps[1].keyIds.length === 0);

const soft = applyPhraseVariation(
  steps.map((step, i) => (i === 0 ? { ...step, keyIds: ["B3", "L3"] } : step)),
  partner,
  1,
  "soften-bass",
  "left"
);
check("soften bass omits a bass note and keeps the other note", soft.steps[0].keyIds.join(",") === "L3");

check("22-key fallback maps R9 back to R2", fallbackKeyForLayout("R9", ["R1", "R2", "R3", "R8"]) === "R2");
check("gradual path advances from basic to one phrase", nextGradualStage("basic") === "high-one-phrase");

const taught = applyGradualHighPhrase(
  [
    { keyIds: ["R2", "R9"], hint: "p1" },
    { keyIds: ["R9"], hint: "p2" },
  ],
  "high-one-phrase",
  1
);
check("one-phrase teaching keeps extra high keys only in phrase 1", taught[0].keyIds.includes("R9"));

const written = [
  { keyIds: ["R5"], hint: "w" },
  { keyIds: [], hint: "rest" },
  { keyIds: ["B3"], hint: "bass" },
];
const varied = [
  { keyIds: ["R5", "R6"], hint: "v" },
  { keyIds: ["R6"], hint: "filled" },
  { keyIds: ["B3", "R6"], hint: "bass+high" },
];
const kept = sanitizeVariedAgainstWritten(written, varied, "kushaura");
check("sanitize restores a filled rest", kept[1].keyIds.length === 0);
check("sanitize blocks a new high on a bass-only pulse", !kept[2].keyIds.includes("R6"));
check("restoreWrittenRests clears filled rests", restoreWrittenRests(written, varied)[1].keyIds.length === 0);

const otherSong = sanitizeVariedAgainstWritten(
  [{ keyIds: ["R5", "R2"], hint: "written together" }],
  [{ keyIds: ["R5", "R2"], hint: "written together" }],
  "kutsinhira"
);
check("written simultaneous notes on other songs stay", otherSong[0].keyIds.includes("R5") && otherSong[0].keyIds.includes("R2"));

if (failed > 0) {
  throw new Error(`${failed} phrase variation test${failed === 1 ? "" : "s"} failed`);
}
console.log("phrase variation tests passed");
