import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "../..");
const playable = readFileSync(join(root, "src/instruments/PlayableMbira.tsx"), "utf8");

let failed = 0;
function check(name: string, cond: boolean): void {
  if (!cond) {
    failed += 1;
    console.error("FAIL " + name);
  } else {
    console.log("ok " + name);
  }
}

check(
  "teaching steps follow the focused Play-on-board slot",
  playable.includes("const focusedLessonSong: SongId") &&
    playable.includes("const focusedLessonPart: OrchestraPart") &&
    playable.includes("buildOrchestraSteps(focusedLessonSong, lessonStage, phraseFilter, focusedLessonPart)")
);
check(
  "lesson steps no longer stay locked to the leftover Kushaura/Kutsinhira partMode",
  !playable.includes("buildSongSteps(songId, lessonStage, partMode, phraseFilter)")
);
check(
  "playback teaching index follows the focused slot, including M2/M3 offsets",
  playable.includes("focusMbiraRef.current") &&
    playable.includes("if (focus === 2 && meta.kutsinhiraSteps.length > 0)") &&
    playable.includes("} else if (focus === 3)") &&
    playable.includes("setLessonStepIdx(teachIdx)")
);
check(
  "single teaching board lights only the assigned slot by default",
  playable.includes("Single teaching board lights only the assigned Play-on-board slot") &&
    playable.includes("let bActive = keysForSlot(bSlot)")
);
check(
  "Show all parts on board exists and starts off",
  playable.includes('data-testid="show-all-parts-on-board"') &&
    playable.includes("useState<boolean>(false)") &&
    playable.includes("Show all parts on board") &&
    playable.includes("setShowAllPartsOnBoard(false)")
);
check(
  "fresh startup and Factory Reset open the multi-board teaching grid",
  playable.includes("dualBoards: true") && playable.includes("setDualBoards(true)") && playable.includes("All Mbira Boards")
);
check(
  "empty exact Kutsinhira/Duriro parts fall back so M2–M4 boards still fire",
  playable.includes("single-player transcription can leave Kutsinhira as all rests") &&
    playable.includes("kuts.some((st) => st.keyIds.length > 0) ? kuts : exactSteps(exact.kushaura, stage, phraseFilter)")
);
check(
  "Huro singing engine is absent",
  !/huro|mahon/i.test(playable)
);
check(
  "Play on board for M1/M2 also syncs the teaching part",
  playable.includes('if (which === 1) setPartMode(part1 === "kutsinhira" ? "kutsinhira" : "kushaura")') &&
    playable.includes('if (which === 2) setPartMode(part2 === "kushaura" ? "kushaura" : "kutsinhira")')
);

if (failed > 0) {
  throw new Error(`${failed} board teaching test${failed === 1 ? "" : "s"} failed`);
}
console.log("board teaching tests passed");
