import {
  KEYS_22,
  KEYS_23,
  KEYS_24,
  KEYS_26,
  KEYS_28,
  KEY_L8,
  KEY_R9,
  KEY_R10,
  KEY_R11,
  KEY_R12,
  KEY_R13,
  computeMbiraFrequency,
  isTraditionalLayout,
  keysForLayout,
  liftExtendedHighKeys,
  traditionalLayoutOr22,
  type MbiraTuningMath,
} from "./mbiraKeys.ts";
import {
  decodeMixShare,
  defaultMixShareState,
  encodeMixShare,
} from "./mixShare.ts";
import { compactIdsForTines, mapCompactNote } from "./midiEngine.ts";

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

const TUNINGS: Record<string, MbiraTuningMath> = {
  nyamaropa: {
    id: "nyamaropa",
    octaveOffset: 0,
    cents: [0, 162, 343, 516, 684, 852, 1030],
    etSemitones: [0, 2, 4, 5, 7, 9, 10],
  },
  gandanga: {
    id: "gandanga",
    octaveOffset: 0,
    cents: [0, 121, 297, 456, 652, 777, 953],
    etSemitones: [0, 1, 3, 5, 7, 8, 10],
  },
  nyabango: {
    id: "nyabango",
    octaveOffset: 0,
    cents: [0, 168, 336, 514, 684, 846, 1027],
    etSemitones: [0, 2, 4, 6, 7, 9, 11],
  },
  gandanga_mahealani: {
    id: "gandanga_mahealani",
    octaveOffset: 0,
    cents: [0, 110, 300, 512, 670, 808, 990],
    etSemitones: [0, 1, 3, 5, 7, 8, 10],
  },
  katsanzaira: {
    id: "katsanzaira",
    octaveOffset: 1,
    cents: [0, 168, 306, 510, 688, 860, 1022],
    etSemitones: [0, 2, 3, 5, 7, 9, 10],
  },
  dongonda: {
    id: "dongonda",
    octaveOffset: -1,
    cents: [0, 162, 343, 516, 684, 852, 1030],
    etSemitones: [0, 2, 4, 5, 7, 9, 10],
  },
};

const ROOTS = ["G", "A", "Bb", "B", "E", "F", "C", "Eb"] as const;

function freqOf(
  tuning: MbiraTuningMath,
  root: string,
  keyId: string,
  traditional: boolean,
  referenceHz: number
): number {
  const spec = KEYS_24.find((k) => k.id === keyId);
  if (!spec) throw new Error(`missing ${keyId}`);
  return computeMbiraFrequency(tuning, root, spec.degree, spec.octave, traditional, referenceHz).freq;
}

check("KEYS_22 still has 22 keys and ends at R8", KEYS_22.length === 22 && KEYS_22[KEYS_22.length - 1]?.id === "R8");
check("KEYS_22 numbering is unchanged", KEYS_22.map((k) => k.id).join(",") === "L7,L6,L5,L4,L3,L2,L1,B7,B6,B5,B4,B3,B2,B1,R1,R2,R3,R4,R5,R6,R7,R8");
check("R9 is degree 0 octave 3, matching R2 one octave up", KEY_R9.degree === 0 && KEY_R9.octave === 3);
check("R10 is degree 1 octave 3, matching R3 one octave up", KEY_R10.degree === 1 && KEY_R10.octave === 3);
check("23-key board adds only R9", keysForLayout("23").map((k) => k.id).join(",") === `${KEYS_22.map((k) => k.id).join(",")},R9`);
check("24-key board adds R9 and R10", keysForLayout("24").map((k) => k.id).join(",") === `${KEYS_22.map((k) => k.id).join(",")},R9,R10`);
check("22-key layout still returns KEYS_22", keysForLayout("22") === KEYS_22);
check("9-key layout is unchanged", keysForLayout("9").length === 9);
check("traditional layouts include 22/23/24/26/28", isTraditionalLayout("22") && isTraditionalLayout("23") && isTraditionalLayout("24") && isTraditionalLayout("26") && isTraditionalLayout("28") && !isTraditionalLayout("9"));
check("song playback lifts 9-key to 22 and keeps 23/24/26/28", traditionalLayoutOr22("9") === "22" && traditionalLayoutOr22("23") === "23" && traditionalLayoutOr22("24") === "24" && traditionalLayoutOr22("26") === "26" && traditionalLayoutOr22("28") === "28");
check("26-key board has 26 tines and adds R11/R12", KEYS_26.length === 26 && keysForLayout("26").map((k) => k.id).join(",") === `${KEYS_24.map((k) => k.id).join(",")},R11,R12`);
check("28-key board has 28 tines and adds L8/R13", KEYS_28.length === 28 && KEYS_28[0]?.id === "L8" && KEYS_28[KEYS_28.length - 1]?.id === "R13");
check("R11 is the octave of R4", KEY_R11.degree === 2 && KEY_R11.octave === 3);
check("R12 is the octave of R5", KEY_R12.degree === 3 && KEY_R12.octave === 3);
check("R13 is the octave of R6", KEY_R13.degree === 4 && KEY_R13.octave === 3);
check("L8 is the next left-upper step after L7", KEY_L8.degree === 2 && KEY_L8.octave === 2 && KEY_L8.manual === "left-upper");
check("22-key High Lines do not invent extra keys", liftExtendedHighKeys(["R2", "R8"], "22").join(",") === "R2,R8");
check("24-key High Lines can reach R9/R10", liftExtendedHighKeys(["R2", "R3"], "24").join(",") === "R2,R3,R9,R10");
check("26-key High Lines can reach R11/R12", liftExtendedHighKeys(["R4", "R5"], "26").join(",") === "R4,R5,R11,R12");
check("28-key High Lines can reach L8 and R13", liftExtendedHighKeys(["L7", "R6"], "28").join(",") === "L7,R6,L8,R13");

for (const [tuningId, tuning] of Object.entries(TUNINGS)) {
  for (const root of ROOTS) {
    for (const traditional of [false, true]) {
      for (const referenceHz of [432, 440]) {
        const r2 = freqOf(tuning, root, "R2", traditional, referenceHz);
        const r3 = freqOf(tuning, root, "R3", traditional, referenceHz);
        const r9 = freqOf(tuning, root, "R9", traditional, referenceHz);
        const r10 = freqOf(tuning, root, "R10", traditional, referenceHz);
        nearly(`${tuningId} ${root} cents=${traditional} A=${referenceHz} R9=2×R2`, r9 / r2, 2);
        nearly(`${tuningId} ${root} cents=${traditional} A=${referenceHz} R10=2×R3`, r10 / r3, 2);
        check(`${tuningId} ${root} R9 and R10 stay audible`, r9 > 0 && r10 > r9);
        const r4 = computeMbiraFrequency(tuning, root, 2, 2, traditional, referenceHz).freq;
        const r5 = computeMbiraFrequency(tuning, root, 3, 2, traditional, referenceHz).freq;
        const r6 = computeMbiraFrequency(tuning, root, 4, 2, traditional, referenceHz).freq;
        const r11 = computeMbiraFrequency(tuning, root, KEY_R11.degree, KEY_R11.octave, traditional, referenceHz).freq;
        const r12 = computeMbiraFrequency(tuning, root, KEY_R12.degree, KEY_R12.octave, traditional, referenceHz).freq;
        const r13 = computeMbiraFrequency(tuning, root, KEY_R13.degree, KEY_R13.octave, traditional, referenceHz).freq;
        nearly(`${tuningId} ${root} cents=${traditional} A=${referenceHz} R11=2×R4`, r11 / r4, 2);
        nearly(`${tuningId} ${root} cents=${traditional} A=${referenceHz} R12=2×R5`, r12 / r5, 2);
        nearly(`${tuningId} ${root} cents=${traditional} A=${referenceHz} R13=2×R6`, r13 / r6, 2);
      }
    }
  }
}

const magayaBb = TUNINGS.nyamaropa;
const r2Bb = computeMbiraFrequency(magayaBb, "Bb", 0, 2, false, 440).freq;
const r9Bb = computeMbiraFrequency(magayaBb, "Bb", 0, 3, false, 440).freq;
const r3Bb = computeMbiraFrequency(magayaBb, "Bb", 1, 2, false, 440).freq;
const r10Bb = computeMbiraFrequency(magayaBb, "Bb", 1, 3, false, 440).freq;
check("Bb Nyamaropa R2 sits near Mugove's ~474 Hz board", r2Bb > 450 && r2Bb < 500);
check("Bb Nyamaropa R9 is the octave above that R2", Math.abs(r9Bb - 2 * r2Bb) < 1e-6);
check("Bb Nyamaropa R10 is the octave above R3", Math.abs(r10Bb - 2 * r3Bb) < 1e-6);

const defaults = defaultMixShareState();
check("mix-share factory layout stays 22 so old ?mix= links keep the 22-key board", defaults.layout === "22");
const omitted = decodeMixShare(encodeMixShare(defaults));
check("omitted layout on a factory ?mix= link decodes as 22", omitted.ok && omitted.state.layout === "22");

const layout24 = defaultMixShareState();
layout24.layout = "24";
const decoded24 = decodeMixShare(encodeMixShare(layout24));
check("24-key layout round-trips on a share link", decoded24.ok && decoded24.state.layout === "24");

const layout23 = defaultMixShareState();
layout23.layout = "23";
const decoded23 = decodeMixShare(encodeMixShare(layout23));
check("23-key layout round-trips on a share link", decoded23.ok && decoded23.state.layout === "23");

const layout26 = defaultMixShareState();
layout26.layout = "26";
const decoded26 = decodeMixShare(encodeMixShare(layout26));
check("26-key layout round-trips on a share link", decoded26.ok && decoded26.state.layout === "26");

const layout28 = defaultMixShareState();
layout28.layout = "28";
const decoded28 = decodeMixShare(encodeMixShare(layout28));
check("28-key layout round-trips on a share link", decoded28.ok && decoded28.state.layout === "28");

const layout9 = defaultMixShareState();
layout9.layout = "9";
check("9-key layout still round-trips", decodeMixShare(encodeMixShare(layout9)).state.layout === "9");

const compact22 = compactIdsForTines(
  KEYS_22.map((k) => ({ id: k.id, midi: 60, manual: k.manual })),
  false
);
check("22-key compact MIDI still maps 22 tines ending at R8", compact22.length === 22 && compact22[21] === "R8" && mapCompactNote(69, compact22) === "R8");

const compact24 = compactIdsForTines(
  KEYS_24.map((k) => ({ id: k.id, midi: 60, manual: k.manual })),
  false
);
check("24-key compact MIDI adds R9 then R10 after R8", compact24.length === 24 && compact24[22] === "R9" && compact24[23] === "R10");
check("compact MIDI 70/71 reach R9/R10 on a 24-key board", mapCompactNote(70, compact24) === "R9" && mapCompactNote(71, compact24) === "R10");

const compact26 = compactIdsForTines(
  KEYS_26.map((k) => ({ id: k.id, midi: 60, manual: k.manual })),
  false
);
check("26-key compact MIDI adds R11 then R12 after R10", compact26.length === 26 && compact26[24] === "R11" && compact26[25] === "R12");

const compact28 = compactIdsForTines(
  KEYS_28.map((k) => ({ id: k.id, midi: 60, manual: k.manual })),
  false
);
check("28-key compact MIDI starts with L8 and ends at R13", compact28.length === 28 && compact28[7] === "L8" && compact28[27] === "R13");

const compact24bass = compactIdsForTines(
  [...KEYS_24.map((k) => ({ id: k.id, midi: 60, manual: k.manual })), { id: "B2x", midi: 46, manual: "left-lower" as const }],
  true
);
check("24-key + B2x compact MIDI is 25 keys ending at B2x", compact24bass.length === 25 && compact24bass[24] === "B2x");

if (failed > 0) {
  console.error(`${failed} check(s) failed`);
  process.exit(1);
}
console.log("all mbira key checks passed");
