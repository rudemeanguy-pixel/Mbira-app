import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import {
  CROSS_TUNING_PRESET_COUNT,
  GROOVE_LOCK_LABEL,
  crossTuningDisclosureBadge,
  guitarDisclosureStatus,
  hoshoPatternDisclosureBadge,
  studiedSongOwnsGroove,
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
check("studied songs own their groove", studiedSongOwnsGroove("mawungira_enharira") && studiedSongOwnsGroove("mahororo_magaya_2010") && !studiedSongOwnsGroove("karigamombe"));
check("Mawungira cross-tuning summary uses the groove lock", crossTuningDisclosureBadge(true, CROSS_TUNING_PRESET_COUNT, "mawungira_enharira") === GROOVE_LOCK_LABEL);
check("Mahororo study cross-tuning summary uses the groove lock", crossTuningDisclosureBadge(true, CROSS_TUNING_PRESET_COUNT, "mahororo_magaya_2010") === GROOVE_LOCK_LABEL);
check("classic hosho stays compact in the summary", hoshoPatternDisclosureBadge("Classic Kushaura", "classic") === "Classic");
check("DisclosureTriangle defaults to collapsed", disclosure.includes("defaultOpen = false") && !disclosure.includes("defaultOpen = true"));
check("Playable Mbira uses the shared triangle component", playable.includes('from "../components/DisclosureTriangle"'));

for (const id of ["guitars", "cross-tuning", "study-notes", "hosho-patterns", "stereo-pan", "variations", "tuning-settings"]) {
  check(`disclosure ${id} is present`, playable.includes(`testId="${id}"`));
}

check("no disclosure is forced open on fresh load", !playable.includes("defaultOpen={true}") && !playable.includes("defaultOpen"));
check("guitar station stays mounted inside the Guitars triangle", playable.includes('data-guitar-station="true"') && playable.includes("GUITAR_LOCK_LABEL"));
check("Root control stays on the Mixing Station caption", playable.includes("<OrchestraRootControl"));
check("separate StudiedSongBox card is gone", !playable.includes("<StudiedSongBox") && !playable.includes('testId="studied-song"'));
check("untitled 2007 Mawungira Enharira entry sits in the main song list", playable.includes('id: "mawungira_enharira"') && playable.includes("Title unknown — Mawungira Enharira (2007, Mbira dzeNharira)"));
check("Mahororo 2010 study sits in the main song list", playable.includes('id: "mahororo_magaya_2010"') && playable.includes("Mahororo (Mhuri yekwa Magaya, 2010 study)"));
check("Mahororo variation selector stays on the main player", playable.includes("data-library-study-variation"));
check("Play button uses the untitled study name", playable.includes('return "TITLE UNKNOWN"') && playable.includes("playButtonSongName(songId)"));
check("studied-song cross-tuning presets stay locked", playable.includes("data-cross-tuning-groove-lock") && playable.includes("disabled={grooveLocked}"));
check("M1 song caption has no stray space before the progression", playable.includes('label ?? songId} ({SONG_LIST.find((x) => x.id === songId)?.prog ?? ""})'));
check("library study credits stay in the source", playable.includes("data-library-study-credit") && playable.includes("Credits & Study Notes"));
check("Mawungira honesty note stays available", playable.includes("studiedSongByLibraryId(songId)?.honesty"));
check("v5.6 README describes mbira dzavadzimu focus", readme.includes("mbira dzavadzimu") && readme.includes("other mbira types"));
check("README does not say other mbira types are not mbiras", !/aren.?t mbiras|are not mbiras/i.test(readme));

if (failed > 0) {
  throw new Error(`${failed} uiDisclosure test${failed === 1 ? "" : "s"} failed`);
}
console.log("uiDisclosure tests passed");
