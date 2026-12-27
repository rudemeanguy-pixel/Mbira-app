import {
  applyInterlockHighLines,
  filledWrittenRests,
  pickBassSlots,
  pickHighLineSlots,
  pulseAllowsSideHigh,
  simultaneousRightHandHighs,
  type InterlockStep,
} from "./interlockHighLines.ts";

let failed = 0;
function check(name: string, cond: boolean): void {
  if (!cond) {
    failed += 1;
    console.error("FAIL " + name);
  } else {
    console.log("ok " + name);
  }
}

const step = (keyIds: string[], i: number): InterlockStep => ({
  phrase: Math.floor(i / 12) + 1,
  chordNum: 4,
  chordLabel: "P4",
  keyIds,
  hint: "written",
});

const kushaura3 = [
  ["R5"], ["L3"], ["R2"], ["L3"], ["R5"], ["L4"], ["R2"], ["L4"],
  ["R4"], ["L2"], ["R2"], ["L2"], ["R5"], ["L3"], ["R2"], ["L3"],
].map((keys, i) => step(keys, i));

const kutsinhira3 = [
  [], ["L3", "R5"], ["L4"], ["R5"], ["L1"], ["L4", "R2"], [], ["L3", "R4"],
  ["L4"], ["R7"], ["L1"], ["L2", "R6"], [], ["L3", "R5"], ["L4"], ["R5"],
].map((keys, i) => step(keys, i));

const duriro = kushaura3.map((st, i) => ({ ...st, keyIds: i % 2 === 0 ? st.keyIds.filter((k) => k.startsWith("R") || k.startsWith("L")) : st.keyIds }));
const dongonda = [
  ["B1"], [], ["B3"], ["R2"], ["B1"], [], ["B5"], [],
  ["B4"], [], ["B2"], ["R4"], ["B1"], [], ["B3"], [],
].map((keys, i) => step(keys, i));

check("kushaura side takes highs on odd pulses", pulseAllowsSideHigh("kushaura", 0) && !pulseAllowsSideHigh("kushaura", 1));
check("kutsinhira side takes highs on even pulses", pulseAllowsSideHigh("kutsinhira", 1) && !pulseAllowsSideHigh("kutsinhira", 0));

const players4 = [
  { slot: 1, part: "kushaura" },
  { slot: 2, part: "kutsinhira" },
  { slot: 3, part: "duriro" },
  { slot: 4, part: "dongonda" },
];
const high4 = pickHighLineSlots(players4, 2);
check("four-player mix picks one high-line player per side", high4.length === 2 && high4.includes(1) && high4.includes(2));

const players5 = [...players4, { slot: 5, part: "high_counter" }];
check("five-player mix keeps at most two high-line players", pickHighLineSlots(players5, 3).length === 2);

const players6 = [...players5, { slot: 6, part: "bass_interlock" }];
const high6 = pickHighLineSlots(players6, 3);
const bass6 = pickBassSlots(players6, high6);
check("six-player mix uses 2-3 high-line players", high6.length >= 2 && high6.length <= 3);
check("six-player mix uses 2-3 bass players", bass6.length >= 2 && bass6.length <= 3);

const m1 = applyInterlockHighLines(kushaura3, "kushaura", true, kushaura3, () => "R6");
const m2 = applyInterlockHighLines(kutsinhira3, "kutsinhira", true, kutsinhira3, () => "R6");
const m3 = applyInterlockHighLines(duriro, "kushaura", false, kushaura3, () => "R6");
const m4 = applyInterlockHighLines(dongonda, "kutsinhira", false, kutsinhira3, () => "R6");

check("High Lines does not fill M2 written rests", filledWrittenRests(kutsinhira3, m2) === 0);
check("High Lines does not fill M4 written rests", filledWrittenRests(dongonda, m4) === 0);
check("core M3 keeps its written rests and keys", filledWrittenRests(duriro, m3) === 0);
check(
  "kushaura and kutsinhira sides have zero simultaneous right-hand highs",
  simultaneousRightHandHighs(m1, m2) === 0
);
check(
  "kushaura-side M3 and kutsinhira-side M4 also stay off each other's high pulses",
  simultaneousRightHandHighs(m3, m4) === 0 && simultaneousRightHandHighs(m1, m4) === 0 && simultaneousRightHandHighs(m3, m2) === 0
);

const bassPulse = [step(["B3"], 0)];
const blocked = applyInterlockHighLines(bassPulse, "kushaura", true, [step(["R5"], 0)], () => "R6");
check("a bass strike blocks a newly added upper key", blocked[0].keyIds.join(",") === "B3");

const writtenBoth = [step(["B3", "R5"], 0)];
const kept = applyInterlockHighLines(writtenBoth, "kushaura", true, [step(["R2"], 0)], () => "R6");
check("a written bass-plus-upper pulse keeps the written upper key", kept[0].keyIds.includes("R5") && kept[0].keyIds.includes("B3"));

if (failed > 0) {
  throw new Error(`${failed} interlock High Lines test${failed === 1 ? "" : "s"} failed`);
}
console.log("interlock High Lines tests passed");
