import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { computeMbiraFrequency, type MbiraTuningMath } from "./mbiraKeys.ts";
import { concertNearestMidi } from "./midiEngine.ts";

const root = join(dirname(fileURLToPath(import.meta.url)), "../..");
const playable = readFileSync(join(root, "src/instruments/PlayableMbira.tsx"), "utf8");

let failed = 0;

function check(name: string, cond: boolean): void {
  if (!cond) {
    failed += 1;
    console.error(`FAIL ${name}`);
  } else {
    console.log(`ok ${name}`);
  }
}

function nearly(name: string, actual: number, expected: number, eps = 1e-9): void {
  check(`${name} (${actual} ≈ ${expected})`, Math.abs(actual - expected) <= eps);
}

const optionsMatch = playable.match(
  /const REGISTER_OPTIONS: Array<\{ value: number; label: string \}> = \[([\s\S]*?)\];/
);
check("PlayableMbira defines REGISTER_OPTIONS", optionsMatch !== null);

const optionBody = optionsMatch?.[1] ?? "";
const optionValues = [...optionBody.matchAll(/value:\s*(-?\d+)/g)].map((m) => Number(m[1]));
const optionLabels = [...optionBody.matchAll(/label:\s*"([^"]+)"/g)].map((m) => m[1]);

check("REGISTER_OPTIONS order is [1, 0, -1]", optionValues.join(",") === "1,0,-1");
check(
  "REGISTER_OPTIONS labels run high-to-low",
  optionLabels.join("|") === "Reg: +1 oct|Reg: Standard|Reg: −1 oct"
);
check("REGISTER_OPTIONS has exactly three entries", optionValues.length === 3 && optionLabels.length === 3);

const pickerMaps = playable.match(/\{REGISTER_OPTIONS\.map\(\(g\) => \(/g) ?? [];
check("Mbira 3/4 and extra boards share REGISTER_OPTIONS", pickerMaps.length === 3);
check("no other source lists −1 oct above +1 oct", !/Reg: −1 oct[\s\S]{0,80}Reg: \+1 oct/.test(playable));

check(
  "loop render multiplies frequency by 2^octaveShift",
  playable.includes("Math.pow(2, detuneCents / 1200) * Math.pow(2, octaveShift)")
);
check("loop render does not invert octaveShift", !playable.includes("Math.pow(2, -octaveShift)"));
check(
  "live pluck adds boardReg to key octave",
  playable.includes("spec.octave + boardReg")
);
check(
  "real_mbira srcStep follows target frequency",
  playable.includes("const srcStep = (freq / realSample.hz) * (realSample.sampleRate / sampleRate);")
);
check(
  "keyMidi adds register to key octave",
  playable.includes("spec.octave + reg")
);

const octaveShiftRatio = (octaveShift: number): number => Math.pow(2, octaveShift);
nearly("octaveShift -1 halves frequency", octaveShiftRatio(-1), 0.5);
nearly("octaveShift 0 leaves frequency unchanged", octaveShiftRatio(0), 1);
nearly("octaveShift +1 doubles frequency", octaveShiftRatio(1), 2);

const nyamaropa: MbiraTuningMath = {
  id: "nyamaropa",
  octaveOffset: 0,
  cents: [0, 162, 343, 516, 684, 852, 1030],
  etSemitones: [0, 2, 4, 5, 7, 9, 10],
};
const standard = computeMbiraFrequency(nyamaropa, "G", 0, 1, false, 440).freq;
const lower = computeMbiraFrequency(nyamaropa, "G", 0, 1 + -1, false, 440).freq;
const higher = computeMbiraFrequency(nyamaropa, "G", 0, 1 + 1, false, 440).freq;
nearly("register -1 halves computeMbiraFrequency", lower / standard, 0.5);
nearly("register +1 doubles computeMbiraFrequency", higher / standard, 2);

const midiBase = {
  rootMidi: 43,
  octaveOffset: 0,
  cents: nyamaropa.cents,
  etSemitones: nyamaropa.etSemitones,
  degree: 0,
  useTraditionalCents: false,
};
const midiStandard = concertNearestMidi({ ...midiBase, octave: 1 });
check("register -1 drops concert MIDI by 12", concertNearestMidi({ ...midiBase, octave: 1 + -1 }) === midiStandard - 12);
check("register +1 raises concert MIDI by 12", concertNearestMidi({ ...midiBase, octave: 1 + 1 }) === midiStandard + 12);

if (failed > 0) {
  console.error(`${failed} register option check(s) failed`);
  process.exit(1);
}
console.log("register option checks passed");
