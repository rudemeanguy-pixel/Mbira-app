import { applyBigGroupHighLines, bigGroupHighLinesActive, highLineSlotsForCycle, planBigGroupHighLines } from "./highLineGroup.ts";
import type { AudibleMbira } from "./orchestraRoles.ts";

let failures = 0;
function check(name: string, cond: boolean) {
  if (cond) console.log("ok " + name);
  else {
    failures++;
    console.log("FAIL " + name);
  }
}

const parts = ["kushaura", "kutsinhira", "duriro", "dongonda", "high_counter", "bass_interlock", "kushaura", "kutsinhira", "duriro", "dongonda"];
const group = (n: number): AudibleMbira[] => Array.from({ length: n }, (_, i) => ({ slot: i + 1, part: parts[i] }));

check("groups of 2-5 keep v5.2 High Lines on every mbira", [2, 3, 4, 5].every((n) => !bigGroupHighLinesActive(true, n)));
check("High Lines off never uses the big-group rule", [6, 7, 8, 9, 10].every((n) => !bigGroupHighLinesActive(false, n)));
check("six or more with High Lines uses the big-group rule", [6, 7, 8, 9, 10].every((n) => bigGroupHighLinesActive(true, n)));

for (const n of [6, 7, 8, 9, 10]) {
  const list = group(n);
  const plan = planBigGroupHighLines(list, "auto", false, true);
  const slots = list.map((m) => m.slot);
  const counts = [0, 1, 2, 3, 4, 5, 6, 7].map((c) => highLineSlotsForCycle(plan, c, slots).length);
  check(`n=${n} auto: two high-line players, third on every 4th cycle`, counts.join(",") === "2,2,2,3,2,2,2,3");
  check(`n=${n}: at least half stay core on a normal cycle`, n - counts[0] >= Math.ceil(n / 2));
}

{
  const core = Array.from({ length: 4 }, (_, i) => "core" + i);
  const varied = Array.from({ length: 4 }, (_, i) => "high" + i);
  const list = group(6);
  const plan = planBigGroupHighLines(list, "auto", false, true);
  const slots = list.map((m) => m.slot);
  const highSlots = highLineSlotsForCycle(plan, 0, slots);
  const coreSlot = slots.find((s) => !highSlots.includes(s))!;
  const highSlot = highSlots[0];
  const coreOut = applyBigGroupHighLines(core, varied, 4, coreSlot, plan, slots);
  const highOut = applyBigGroupHighLines(core, varied, 4, highSlot, plan, slots);
  check("core player holds the written part", coreOut.slice(0, 4).every((s, i) => s === core[i]));
  check("high-line player keeps the v5.2 high-line result", highOut.slice(0, 4).every((s, i) => s === varied[i]));
  check("third-player rotation stretches the loop to 4 cycles", coreOut.length === 16 && highOut.length === 16);
  const joinHigh = highLineSlotsForCycle(plan, 3, slots);
  check("cycle 4 has three high-line players", joinHigh.length === 3);
}

if (failures) {
  console.error(failures + " failed");
  process.exit(1);
}
console.log("high line group tests passed");
