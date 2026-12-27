import { highLineSlotsForCycle, planBigGroupHighLines } from "../audio/highLineGroup.ts";
import type { AudibleMbira } from "../audio/orchestraRoles.ts";
import {
  addTuningMbira,
  canAddTuning,
  canRemoveTuning,
  removeTuningMbira,
  tuningMixCounts,
  tuningMixTotal,
  type TuningMixSlot,
} from "./tuningMix.ts";

let failures = 0;
function check(name: string, cond: boolean) {
  if (cond) console.log("ok " + name);
  else {
    failures += 1;
    console.log("FAIL " + name);
  }
}

function slot(n: number, tuningId: string, active: boolean, voice = "real_mbira"): TuningMixSlot {
  return {
    slot: n,
    active,
    tuningId,
    root: "A",
    voice,
    vol: active ? 70 : 0,
    pan: n / 10,
    song: "nhemamusasa3",
    linked: true,
  };
}

function ensemble(active: Array<[number, string, string?]>): TuningMixSlot[] {
  const bySlot = new Map(active.map(([n, tuning, voice]) => [n, { tuning, voice: voice ?? "real_mbira" }]));
  return Array.from({ length: 13 }, (_, i) => {
    const n = i + 1;
    const hit = bySlot.get(n);
    return slot(n, hit?.tuning ?? "gandanga", Boolean(hit), hit?.voice ?? "mbira_clean");
  });
}

const factory = ensemble([
  [1, "gandanga", "real_mbira"],
  [2, "gandanga", "real_mbira"],
  [3, "gandanga", "real_mbira"],
  [4, "gandanga", "real_mbira"],
]);

check("factory mix has 4 mbiras", tuningMixTotal(factory) === 4);

let mix = factory;
mix = removeTuningMbira(mix, "gandanga");
mix = removeTuningMbira(mix, "gandanga");
for (let i = 0; i < 5; i++) mix = addTuningMbira(mix, "nyamaropa", "G", "real_mbira");
const counts = tuningMixCounts(mix);
check("5 Nyamaropa + 2 Gandanga totals 7", tuningMixTotal(mix) === 7 && counts.nyamaropa === 5 && counts.gandanga === 2);
check("M1 stays the Gandanga anchor", mix[0].active && mix[0].slot === 1 && mix[0].tuningId === "gandanga");
check("existing M2 voice is preserved", mix[1].voice === "real_mbira" && mix[1].tuningId === "gandanga");
check("newly added Nyamaropa slots use the buzzer voice", mix.filter((s) => s.active && s.tuningId === "nyamaropa").every((s) => s.voice === "real_mbira"));

let capped = mix;
while (canAddTuning(capped)) capped = addTuningMbira(capped, "mahororo", "E", "real_mbira");
check("adding stops at 13 mbiras", tuningMixTotal(capped) === 13 && !canAddTuning(capped));
const stillThirteen = addTuningMbira(capped, "chakwi", "G", "real_mbira");
check("an extra add at the cap leaves 13", tuningMixTotal(stillThirteen) === 13);

let floor = ensemble([[1, "gandanga", "real_mbira"]]);
check("the last mbira cannot be removed", !canRemoveTuning(floor, "gandanga"));
floor = removeTuningMbira(floor, "gandanga");
check("floor stays at 1 and M1 stays active", tuningMixTotal(floor) === 1 && floor[0].active);

const preserved = ensemble([
  [1, "gandanga", "real_mbira"],
  [2, "gandanga", "timbila"],
  [3, "gandanga", "mbira_clean"],
]);
const afterRemove = removeTuningMbira(preserved, "gandanga");
check("remove drops the highest matching slot", !afterRemove[2].active && afterRemove[1].active);
check("untouched slots keep their voices", afterRemove[0].voice === "real_mbira" && afterRemove[1].voice === "timbila");

const parts = ["kushaura", "kutsinhira", "duriro", "dongonda", "high_counter", "bass_interlock", "kushaura"];
const audible: AudibleMbira[] = parts.map((part, i) => ({ slot: i + 1, part }));
const plan = planBigGroupHighLines(audible, "auto", false, true);
const high = highLineSlotsForCycle(plan, 0, audible.map((m) => m.slot));
check("7 active mbiras keep only 2 high-line players on a normal cycle", high.length === 2);
check("7 active mbiras may add a third high line only on the join cycle", highLineSlotsForCycle(plan, 3, audible.map((m) => m.slot)).length === 3);

if (failures) {
  console.error(failures + " failed");
  process.exit(1);
}
console.log("tuning mix tests passed");
