import { ROLE_SPLIT, buildHighLine, planRoles, rolesForCycle, maxVarying, type AudibleMbira } from "./orchestraRoles.ts";

let failures = 0;
function check(name: string, cond: boolean) {
  if (cond) console.log("ok " + name);
  else { failures++; console.log("FAIL " + name); }
}
const parts = ["kushaura", "kutsinhira", "duriro", "dongonda", "high_counter", "bass_interlock", "kushaura", "kutsinhira", "duriro", "dongonda", "high_counter", "bass_interlock", "solo"];
const group = (n: number): AudibleMbira[] => Array.from({ length: n }, (_, i) => ({ slot: i + 1, part: parts[i] }));
const count = (r: Record<number, string>, role: string) => Object.values(r).filter((x) => x === role).length;

for (let n = 2; n <= 13; n++) {
  const plan = planRoles(group(n), "auto", false, true);
  const slots = group(n).map((m) => m.slot);
  for (let c = 0; c < 8; c++) {
    const r = rolesForCycle(plan, c, slots);
    check(`n=${n} c=${c}: at least half core`, n === 3 ? count(r, "core") >= 1 : count(r, "core") >= Math.ceil(n / 2));
    check(`n=${n} c=${c}: no bass when bass off`, count(r, "bass") === 0);
    if (n === 2) check(`n=2 c=${c}: one core, one high`, count(r, "core") === 1 && count(r, "high") === 1);
  }
  const r0 = rolesForCycle(plan, 0, slots);
  const want = n === 2 ? 1 : 2;
  check(`n=${n}: auto high count ${want}`, count(r0, "high") === want);
  if (n >= 4) {
    check(`n=${n}: high lines stay at most two in a small mix or three later`, count(r0, "high") <= (n <= 5 ? 2 : 3));
  }
}
// 6 audible: third joins one cycle in four
{
  const plan = planRoles(group(6), "auto", false, true);
  const slots = [1, 2, 3, 4, 5, 6];
  const highs = [0, 1, 2, 3, 4, 5, 6, 7].map((c) => count(rolesForCycle(plan, c, slots), "high"));
  check("6 auto: high counts per cycle 2,2,2,3,...", highs.join(",") === "2,2,2,3,2,2,2,3");
  const pb = planRoles(group(6), "auto", true, true);
  const bass = [0, 1, 2, 3].map((c) => count(rolesForCycle(pb, c, slots), "bass"));
  check("6 auto + bass: bass on normal cycles, core when third joins", bass.join(",") === "1,1,1,0");
  const b3 = rolesForCycle(pb, 0, slots);
  check("bass player is not a high player", !Object.entries(b3).some(([s, r]) => r === "bass" && rolesForCycle(pb, 3, slots)[+s] === "high"));
}
// fixed stepper values: exactly that many, no join
for (const k of [1, 2, 3, 4] as const) {
  const plan = planRoles(group(10), k, false, true);
  const slots = group(10).map((m) => m.slot);
  const hs = [0, 1, 2, 3, 4].map((c) => count(rolesForCycle(plan, c, slots), "high"));
  const want = k === 4 ? 3 : k;
  check(`10 fixed ${k}: constant ${want}`, hs.every((h) => h === want));
}
{
  const plan = planRoles(group(6), 4, true, true);
  check("6 fixed 4 capped to 3 (half core)", plan.high === 3 && plan.capped && !plan.thirdJoins);
  const plan5 = planRoles(group(5), 4, true, true);
  check("5 fixed 4 capped to 2", plan5.high === 2 && plan5.capped);
  check("5 bass stays off (half core)", !plan5.bass);
}
check("solo flagged", planRoles(group(1), "auto", true, true).solo);
check("table present", ROLE_SPLIT[6].high === 2 && maxVarying(6) === 3);
// deterministic: muting recomputes
{
  const a = planRoles(group(6), "auto", false, true);
  const b = planRoles(group(6).filter((m) => m.slot !== 5), "auto", false, true);
  check("mute M5 recomputes to 5-audible split", a.audible === 6 && b.audible === 5 && !b.thirdJoins);
}

// High lines: density and rests
const keys = [
  ...["L7","L6","L5","L4","L3","L2","L1"].map((id, i) => ({ id, manual: "left-upper", degree: [1,0,6,5,3,4,0][i], octave: [2,2,1,1,1,1,1][i] })),
  ...["R1","R2","R3","R4","R5","R6","R7","R8"].map((id, i) => ({ id, manual: "right", degree: [2,0,1,2,3,4,5,6][i], octave: i === 0 ? 1 : 2 })),
];
const prog = [1, 3, 5, 1, 3, 6, 1, 4, 6, 2, 4, 6];
const chords = prog.map((chord) => ({ chord, rightHi: "R6", rightMid: "R2" }));
const base = Array.from({ length: 48 }, (_, i) => ({ phrase: Math.floor(i / 12) + 1, chordNum: prog[Math.floor(i / 4)], chordLabel: "", keyIds: ["R2", "L4"], hint: "" }));
const lines: ReturnType<typeof buildHighLine>[] = [];
for (let v = 0; v < 4; v++) lines.push(buildHighLine(base, chords, keys, 0, v, lines.slice()));
lines.forEach((ln, v) => {
  const sounding = ln.filter((s) => s.keyIds.length > 0).length;
  check(`voice ${v + 1}: sparse (${sounding}/48 sounding)`, sounding <= 22 && sounding >= 6);
  for (let p = 0; p < 4; p++) {
    const seg = ln.slice(p * 12, p * 12 + 12);
    check(`voice ${v + 1} phrase ${p + 1}: has rests`, seg.some((s) => s.keyIds.length === 0));
  }
  check(`voice ${v + 1}: single notes only`, ln.every((s) => s.keyIds.length <= 1));
  // descending: within each phrase successive notes do not climb overall
  for (let p = 0; p < 4; p++) {
    const notes = ln.slice(p * 12, p * 12 + 12).filter((s) => s.keyIds.length).map((s) => s.keyIds[0]);
    const pit = (id: string) => { const k = keys.find((x) => x.id === id)!; return k.degree + 7 * k.octave; };
    if (notes.length >= 2) check(`voice ${v + 1} phrase ${p + 1}: ends lower than it starts (${notes.join(" ")})`, pit(notes[notes.length - 1]) < pit(notes[0]));
  }
});
for (let a = 0; a < 3; a++) for (let b = a + 1; b < 3; b++) {
  let same = 0, both = 0;
  for (let i = 0; i < 48; i++) if (lines[a][i].keyIds.length && lines[b][i].keyIds.length) { both++; if (lines[a][i].keyIds[0] === lines[b][i].keyIds[0]) same++; }
  check(`voices ${a + 1} & ${b + 1}: never same key on same pulse`, same === 0);
  check(`voices ${a + 1} & ${b + 1}: not identical`, JSON.stringify(lines[a].map((s) => s.keyIds)) !== JSON.stringify(lines[b].map((s) => s.keyIds)));
}
if (failures) { console.error(failures + " failed"); process.exit(1); }
console.log("all orchestra role tests passed");
