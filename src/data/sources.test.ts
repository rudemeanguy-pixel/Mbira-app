import { existsSync, readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import {
  ABOUT_COPY,
  ABOUT_THANK_YOU,
  ACKNOWLEDGMENTS,
  SONG_PROVENANCE,
  SOURCE_URLS,
  TUNING_PROVENANCE,
} from "./sources.ts";

let failures = 0;
function check(name: string, cond: boolean) {
  if (cond) console.log("ok " + name);
  else {
    failures++;
    console.log("FAIL " + name);
  }
}

const root = join(dirname(fileURLToPath(import.meta.url)), "../..");
const mbiraSrc = readFileSync(join(root, "src/instruments/PlayableMbira.tsx"), "utf8");
const sourcesSrc = readFileSync(join(root, "src/data/sources.ts"), "utf8");
const creditsSrc = readFileSync(join(root, "src/components/SourcesCredits.tsx"), "utf8");
const readme = readFileSync(join(root, "README.md"), "utf8");
const pkg = readFileSync(join(root, "package.json"), "utf8");

const songListMatch = mbiraSrc.match(/const SONG_LIST: Array<\{ id: SongId; label: string; prog: string \}> = \[([\s\S]*?)\];/);
const songList = songListMatch ? songListMatch[1] : "";
const songIds = [...songList.matchAll(/id: "([^"]+)"/g)].map((match) => match[1]);

const tuningsMatch = mbiraSrc.match(/const TUNINGS: TuningDef\[] = \[([\s\S]*?)\];/);
const tuningsBlock = tuningsMatch ? tuningsMatch[1] : "";
const tuningIds = [...tuningsBlock.matchAll(/id: "([^"]+)"/g)].map((match) => match[1]);

const provenanceIds = new Set(SONG_PROVENANCE.map((song) => song.id));
const kinds = new Set(SONG_PROVENANCE.map((song) => song.kind));
const tuningCatalogIds = new Set(TUNING_PROVENANCE.map((tuning) => tuning.id));

check("SONG_LIST parsed", songIds.length === 24);
check("every SONG_LIST id is in the provenance catalog", songIds.every((id) => provenanceIds.has(id)));
check("provenance catalog has no extra songs", SONG_PROVENANCE.length === songIds.length);
check("provenance kinds stay exact, audio-analysis, or algorithmic", [...kinds].every((kind) => kind === "exact" || kind === "audio-analysis" || kind === "algorithmic"));
check("five exact transcriptions", SONG_PROVENANCE.filter((song) => song.kind === "exact").map((song) => song.id).join(",") === "nhemamusasa,nhemamusasa2,nhemamusasa3,bukatiende,chemutengure");
check("one audio-analyzed song", SONG_PROVENANCE.filter((song) => song.kind === "audio-analysis").map((song) => song.id).join(",") === "mbavarira_mahealani");
check("eighteen algorithmic songs", SONG_PROVENANCE.filter((song) => song.kind === "algorithmic").length === 18);

const removedSongIds = [
  ["mahororo", "magaya", "2010"].join("_"),
  ["mawungira", "enharira"].join("_"),
  ["mare", "hwarehwa"].join(""),
];
for (const id of removedSongIds) {
  check(id + " is absent from provenance", !provenanceIds.has(id) && !sourcesSrc.includes(id) && !creditsSrc.includes(id));
}

check("TUNINGS parsed", tuningIds.length === 18);
check("every PlayableMbira tuning id is in the tuning catalog", tuningIds.every((id) => tuningCatalogIds.has(id)));
check("tuning catalog has no extra ids", TUNING_PROVENANCE.length === tuningIds.length);
check(
  "pending preset tunings stay honestly labeled",
  TUNING_PROVENANCE.filter((tuning) => tuning.citationStatus === "pending").every((tuning) =>
    tuning.citation.includes("citation pending") || tuning.citation.includes("to be documented")
  )
);

const requiredUrlBits = [
  "mbira.online",
  "sympathetic-resonances.org",
  "/view_piece/123",
  "/view_piece/654",
  "sgossner/VCSL",
  "Gv26W11BSZQ",
  "coNnSWdusiY",
  "mbira.org/what-is-mbira/mbira-music/shona-mbira-music",
  "ngomamusicanddance.art.blog/2020/06/02/type-of-ngoma-in-zimbabwe",
  "10.21504/amj.v10i3.2195",
  "tirikoti-family-hosho-and-ngoma-lessons",
  "zk-eShwNXnk",
  "GQfHAgLi8w4",
  "en.wikipedia.org/wiki/Mbira_dzeNharira",
  "mbirajunction.com/artist/dzenharira/member.htm",
  "tendayigahamadze.org/samaita-legacy",
  "musicinafrica.net/directory/nyamasvisva",
  "zimfest.org/festival/performers",
  "kutsinhira.org/ndangariro",
  "kutandara.org/visiting-artists",
  "mbira.org/what-is-mbira/mbira-music/the-role-of-mbira-in-shona-culture",
  "sekuru.org/nziyo",
  "tinotenda.org/pieces.htm",
  "mbirajunction.com/artist/garikai/e_top.htm",
  "playmbira.com/garikayi",
  "chrisberry.world",
  "mtosmt.org/issues/mto.10.16.4/mto.10.16.4.scherzinger.html",
  "musicinafrica.net/magazine/mbira-music-and-spirituality-zimbabwe-learning-living-tradition",
  "kalimbamagic.com/blog/item/the-system-of-the-mbira-part-1",
  "nkenne.com/blog/bira-shona-ceremony",
];
const catalogText = sourcesSrc + creditsSrc + readme;
for (const bit of requiredUrlBits) {
  check("required source bit present: " + bit, catalogText.includes(bit));
}

for (const [name, href] of Object.entries(SOURCE_URLS)) {
  check(name + " is https", href.startsWith("https://"));
  check(name + " looks like a URL", /^https:\/\/[^\s]+$/.test(href));
}

const removedModule = ["studied", "Songs"].join("");
const removedCard = ["Studied", "Song", "Box"].join("");
check("studied song module stays gone", !existsSync(join(root, "src/audio/" + removedModule + ".ts")));
check("studied song card stays gone", !existsSync(join(root, "src/components/" + removedCard + ".tsx")));
check("sources files do not introduce studied-song UI", !sourcesSrc.includes(removedCard) && !creditsSrc.includes(removedCard) && !sourcesSrc.includes(removedModule));
check("DEFAULT_MBIRA_SONG remains nhemamusasa3", mbiraSrc.includes('const DEFAULT_MBIRA_SONG: SongId = "nhemamusasa3"'));
check("study notes dropdown stays intact", mbiraSrc.includes('data-testid="study-notes"') || mbiraSrc.includes('testId="study-notes"'));
check("visible attribution comment points at sources.ts", mbiraSrc.includes("src/data/sources.ts") && mbiraSrc.includes("SourcesCredits.tsx"));
check("npm test runs sources.test.ts", pkg.includes("src/data/sources.test.ts"));
check("README credits Mbira Magic", readme.includes("https://mbira.online/") && readme.includes("Credits, Provenance"));
const WILLIAM_THANK_YOU =
  "Here's my thank you to the music in order of my exposure. Thank you world rhythm festival in Seattle where I first heard mbira. And thank you that whole Seattle crew or the whole pac norwest . Bira scene. Thank you Dumi Sanimarie . For bringing this music out of Africa. Thank you zim fest. For continually exposing the youth. Thank you Africa. Thank you Zimbabwe. Thank you to all the ancestors.  Thank you to all the mbira makers out there.  Thank you to all of the mbira players out there. For keeping the sacred tradition alive.  This music is older than we think or are told. I'm sure it's from before the great flood.  But they claim it's at least a thousand years. May it live on for the next thousand. ! Thank you mbira dzenharira . Your 2006 tour change my life! You know that I'm an mbira player now!   Thank you vadzimu! thank you God!";
check("William's thank-you is stored verbatim", ABOUT_THANK_YOU === WILLIAM_THANK_YOU && ABOUT_COPY.dedication === WILLIAM_THANK_YOU);
check(
  "William's thank-you is in About copy and the modal",
  sourcesSrc.includes(WILLIAM_THANK_YOU) &&
    creditsSrc.includes("ABOUT_COPY.dedication") &&
    creditsSrc.includes("about-dedication")
);
check(
  "dedication is in About copy and README",
  sourcesSrc.includes("Mbira dzeNharira") &&
    sourcesSrc.includes("ancestors who made this music") &&
    creditsSrc.includes("ABOUT_COPY.dedication") &&
    sourcesSrc.includes("sympathetic-resonances.org") &&
    readme.includes("Mbira dzeNharira") &&
    readme.includes(WILLIAM_THANK_YOU) &&
    readme.includes("https://sympathetic-resonances.org/")
);
check("no personal email is published in sources", !/@[a-z0-9.-]+\.[a-z]{2,}/i.test(sourcesSrc + creditsSrc));
{
  const ids = ACKNOWLEDGMENTS.map((item) => item.id);
  const andy = ids.indexOf("andy-fowler");
  const stefan = ids.indexOf("stefan-franke");
  const ancestors = ids.indexOf("ancestors-zimbabwe");
  const beforeSecondary = [
    "mbira-dzenharira",
    "nyamasvisva",
    "dumisani-maraire-pnw",
    "zimbabwean-masters-studied",
    "mbira-org-archives",
    "scholars-and-writers",
    "chigwedere-magaya",
    "chaka-chawasarira",
    "mahealani-uchiyama",
    "paul-berliner",
    "tracey-chigamba",
  ];
  check("acknowledgments begin with the ancestors, Africa, Zimbabwe, and mbira makers and players", ancestors === 0);
  for (const id of beforeSecondary) {
    const index = ids.indexOf(id);
    check(id + " appears before Andy Fowler / Mbira Magic", index >= 0 && andy >= 0 && index < andy);
    check(id + " appears before Stefan Franke / Sympathetic Resonances", index >= 0 && stefan >= 0 && index < stefan);
  }
  check("mbira.org archive links stay above secondary compilations", sourcesSrc.includes("mbira.org") && ids.indexOf("mbira-org-archives") < andy);
  check("sekuru.org archive link stays above secondary compilations", sourcesSrc.includes("sekuru.org") && ids.indexOf("mbira-org-archives") < andy);
  check("secondary teaching compilations stay last", andy === ids.length - 2 && stefan === ids.length - 1);
  check("Andy Fowler credit still keeps the updated-or-removed-on-request note", ACKNOWLEDGMENTS.find((item) => item.id === "andy-fowler")?.note.includes("updated or removed on request") === true);
}
check("guitar sound source stays honest", sourcesSrc.includes("Synthesized in software. The Chimurenga electric and Tuku-style acoustic patterns were written for Karigamombe"));
check("ngoma sound source stays honest", sourcesSrc.includes("Synthesized ngoma (no CC0 Zimbabwean ngoma recording available yet)"));
check("README ngoma note stays honest", readme.includes("placeholder — not a transcription") && readme.includes("no CC0 Zimbabwean ngoma recording available yet"));
check("npm test runs ngoma.test.ts", pkg.includes("src/audio/ngoma.test.ts"));

if (failures) {
  console.error(failures + " failed");
  process.exit(1);
}
console.log("sources tests passed");
