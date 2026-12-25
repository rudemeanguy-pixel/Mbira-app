import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import {
  CROSS_TUNING_PRESET_COUNT,
  crossTuningDisclosureBadge,
  guitarDisclosureStatus,
  hoshoPatternDisclosureBadge,
  mixingStationDisclosureBadge,
  tuningMixDisclosureBadge,
} from "./uiDisclosure.ts";

const root = join(dirname(fileURLToPath(import.meta.url)), "../..");
const playable = readFileSync(join(root, "src/instruments/PlayableMbira.tsx"), "utf8");
const disclosure = readFileSync(join(root, "src/components/DisclosureTriangle.tsx"), "utf8");
const readme = readFileSync(join(root, "README.md"), "utf8");

let failed = 0;

function check(name: string, cond: boolean): void {
  if (!cond) {
    failed += 1;
    console.error(`FAIL ${name}`);
  } else {
    console.log(`ok ${name}`);
  }
}

const locked = guitarDisclosureStatus({
  available: false,
  reason: "Locked · Karigamombe only",
  electricOn: true,
  electricVol: 70,
  acousticOn: true,
  acousticVol: 70,
});
check("locked guitars keep the Karigamombe lock label", locked.badge === "Locked · Karigamombe only" && locked.active === false);

const off = guitarDisclosureStatus({
  available: true,
  reason: "",
  electricOn: false,
  electricVol: 70,
  acousticOn: false,
  acousticVol: 70,
});
check("unlocked idle guitars stay Off", off.badge === "Off" && off.active === false);

const electric = guitarDisclosureStatus({
  available: true,
  reason: "",
  electricOn: true,
  electricVol: 70,
  acousticOn: false,
  acousticVol: 70,
});
check("active electric guitar shows an on badge", electric.badge === "Electric on" && electric.active === true);

const both = guitarDisclosureStatus({
  available: true,
  reason: "",
  electricOn: true,
  electricVol: 55,
  acousticOn: true,
  acousticVol: 40,
});
check("both live guitar parts share one badge", both.badge === "Electric + Acoustic on" && both.active === true);

check("cross-tuning summary shows lock and pairing count", crossTuningDisclosureBadge(true) === `12-chord lock · ${CROSS_TUNING_PRESET_COUNT} pairings`);
check("tuning mix summary shows active count and tunings", tuningMixDisclosureBadge(4, 1, true) === "4 mbiras · 1 tuning · 12-chord lock");
check("tuning mix summary pluralizes tunings", tuningMixDisclosureBadge(7, 2, false) === "7 mbiras · 2 tunings");
check("classic hosho stays compact in the summary", hoshoPatternDisclosureBadge("Classic Kushaura", "classic") === "Off · Classic");
check("hosho summary shows saved level when the shaker is on", hoshoPatternDisclosureBadge("Classic Kushaura", "classic", true, 70) === "70% · Classic");
check(
  "mixing station summary includes stage, circle, BPM, and High Lines",
  mixingStationDisclosureBadge("Still", 4, "105", true) === "Still · 4 mbiras · 105 BPM · High Lines"
);
check(
  "mixing station summary omits High Lines when off",
  mixingStationDisclosureBadge("Breathing", 1, "112.4", false) === "Breathing · 1 mbira · 112.4 BPM"
);
check(
  "mixing station summary shows Holding when Hold Groove is on",
  mixingStationDisclosureBadge("Full Bira", 6, "105", true, true) === "Full Bira · 6 mbiras · 105 BPM · High Lines · Holding"
);
check("DisclosureTriangle defaults to collapsed", disclosure.includes("defaultOpen = false") && !disclosure.includes("defaultOpen = true"));
check("Playable Mbira uses the shared triangle component", playable.includes('from "../components/DisclosureTriangle"'));

for (const id of ["guitars", "ngoma", "cross-tuning", "study-notes", "hosho-patterns", "stereo-pan", "tuning-settings", "mixing-station"]) {
  check(`disclosure ${id} is present`, playable.includes(`testId="${id}"`));
}
check("standalone Variations disclosure is gone", !playable.includes('testId="variations"') && !playable.includes('testId="william-variations"'));
check("combined panel keeps High Lines and Set Beat", playable.includes('"high-lines"') && playable.includes('data-testid="set-beat-core"') && playable.includes('data-testid="combined-variations"'));
check("Spotlight pills sit with Hold Groove", playable.includes('data-testid="spotlight-focus"') && playable.includes("SPOTLIGHT_PILLS") && playable.includes('data-testid="hold-groove"'));
check("combined triangle is titled Mixing Station & Variations", playable.includes('title="Mixing Station & Variations"'));
check("Bira Flow row replaces the single Return to Core button", playable.includes('data-testid="bira-flow"') && playable.includes('data-testid="begin-bira"') && playable.includes('data-testid="gently-fade"') && playable.includes('data-testid="hard-return-to-core"') && playable.includes('data-testid="finish-song"') && !playable.includes(">Return to Core<"));
check("Hosho on/off and level live inside Hosho Patterns", playable.includes('testId="hosho-patterns"') && playable.includes('aria-label="Toggle Hosho Shaker"') && playable.includes('aria-label="Hosho volume"') && playable.includes("toggleHoshoPreservingVolume"));
check("rotary knobs and Hosho level share arrow-key slider roles", playable.includes('id="go-low-high"') && playable.includes('id="gone-with-them"') && playable.includes('aria-label="Hosho volume"'));
check("Hold Groove toggle is in the unified panel", playable.includes('data-testid="hold-groove"'));

check("no disclosure is forced open on fresh load", !playable.includes("defaultOpen={true}") && !playable.includes("defaultOpen"));
check("guitar station stays mounted inside the Guitars triangle", playable.includes('data-guitar-station="true"') && playable.includes("GUITAR_LOCK_LABEL"));
check("Root control stays on the Mixing Station caption", playable.includes("<OrchestraRootControl"));
check("separate studied-song card is gone", !playable.includes("<" + ["Studied", "Song", "Box"].join("")) && !playable.includes('testId="studied-song"'));
check("built-in Mahororo stays in the main song list", playable.includes('id: "mahororo"') && playable.includes('label: "Mahororo"'));
check("Mbavarira stays in the main song list", playable.includes('id: "mbavarira"'));
check("Karigamombe stays in the main song list", playable.includes('id: "karigamombe"'));
const removedSongId = ["mawungira", "enharira"].join("_");
const removedStudyId = ["mahororo", "magaya", "2010"].join("_");
check("video-study songs are absent", !playable.includes(removedSongId) && !playable.includes(removedStudyId) && !playable.includes("data-library-study-variation"));
check("M1 song caption has no stray space before the progression", playable.includes('label ?? songId} ({SONG_LIST.find((x) => x.id === songId)?.prog ?? ""})'));
check("Credits & Study Notes stays for built-in songs", playable.includes("Credits & Study Notes") && playable.includes("SONG_STUDY_NOTES[songId]"));
check("v5.6 README describes mbira dzavadzimu focus", readme.includes("mbira dzavadzimu") && readme.includes("other mbira types"));
check("README does not say other mbira types are not mbiras", !/aren.?t mbiras|are not mbiras/i.test(readme));

if (failed > 0) {
  throw new Error(`${failed} uiDisclosure test${failed === 1 ? "" : "s"} failed`);
}
console.log("uiDisclosure tests passed");
