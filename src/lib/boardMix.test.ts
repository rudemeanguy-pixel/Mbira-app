import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "../..");
const playable = readFileSync(join(root, "src/instruments/PlayableMbira.tsx"), "utf8");
const strip = readFileSync(join(root, "src/components/BoardMixStrip.tsx"), "utf8");

let failed = 0;
function check(name: string, cond: boolean): void {
  if (!cond) {
    failed += 1;
    console.error("FAIL " + name);
  } else {
    console.log("ok " + name);
  }
}

check("board mix strip component exists", strip.includes("export function BoardMixStrip"));
check("compact board mix keeps mute on the control row", strip.includes('gridTemplateAreas: `"name name toggle" "vol pan toggle"`'));
check("board mix pan readout has room for L100 and R100", strip.includes("minWidth: 36"));
check("board mix volume uses the shared slot setter", playable.includes("onVolume={(vol) => setSlotVol(n, vol)}"));
check("board mix pan uses the shared pan setter", playable.includes("onPan={(pan) => setSlotPan(n, pan)}"));
check("board mix mute uses the shared slot toggle", playable.includes("onToggle={() => toggleSlotOn(n)}"));
check("M1 board volume writes through the Mixing Station updater", playable.includes("if (n === 1) applyMixerUpdate(next, kutsinhiraVol, hoshoVol)"));
check("M2 board volume writes through the Mixing Station updater", playable.includes("else if (n === 2) applyMixerUpdate(kushauraVol, next, hoshoVol)"));
check("multi-board cards render a mix strip for each slot", playable.includes("{renderBoardMix(n, viewport.w < 760)}"));
check("single teaching board still has mix controls for the focused mbira", playable.includes("{appMode === \"teacher\" && renderBoardMix(focusMbira, viewport.w < 760)}"));
check("sideways play keeps a compact mix strip on the focused board", playable.includes("{renderBoardMix(focusMbira, true)}"));
check("existing Mixing Station stays below the boards", playable.includes('testId="mixing-station"') && playable.includes("Mixing Station & Variations"));
check("mixer M1 slider is unchanged", playable.includes('aria-label="M1 Kushaura volume"'));
check("mixer M2 slider is unchanged", playable.includes('aria-label="M2 Kutsinhira volume"'));
check("26-key and 28-key layouts are selectable", playable.includes('{ value: "26", label: "26-Key" }') && playable.includes('{ value: "28", label: "28-Key provisional" }'));
check("extended boards are labeled as learning variations, not a transcription", playable.includes("not a documented transcription of his layout or pitches"));
check("Huro singing engine stays absent", !/huro|mahon/i.test(playable));
check("FreePats guitar samples stay absent", !/freepats/i.test(playable));

if (failed > 0) {
  throw new Error(`${failed} board mix test${failed === 1 ? "" : "s"} failed`);
}
console.log("board mix tests passed");
