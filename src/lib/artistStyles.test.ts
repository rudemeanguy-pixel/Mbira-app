import { ARTIST_STYLES, applyArtistStyleDensity } from "./artistStyles.ts";
import { parseVoiceCommand } from "./voiceControl.ts";
import { FACTORY_CLIPS } from "./clipSetups.ts";
import { detectPitchHz, matchSongFromPitchClasses } from "./localListen.ts";

let failed = 0;
function check(name: string, cond: boolean): void {
  if (!cond) {
    failed += 1;
    console.error("FAIL " + name);
  } else {
    console.log("ok " + name);
  }
}

check("five master styles are present", Object.keys(ARTIST_STYLES).length === 5);
check("styles are labeled as inspired approximations", Object.values(ARTIST_STYLES).every((style) => /inspired by/i.test(style.inspiredBy) && /not a transcription/i.test(style.inspiredBy)));
check("density changes the variation density value", applyArtistStyleDensity("forward_kwenda", "dense").density === 78);
check("factory clips cover the requested teaching songs", FACTORY_CLIPS.some((clip) => clip.songId === "nhemamusasa3") && FACTORY_CLIPS.some((clip) => clip.songId === "mbavarira"));
check("voice play command parses", parseVoiceCommand("please play")?.type === "play");
check("voice stop command parses", parseVoiceCommand("stop now")?.type === "stop");
check("voice mute command parses", parseVoiceCommand("mute")?.type === "mute");
check("voice song command parses", parseVoiceCommand("song karigamombe")?.type === "song");

const sampleRate = 44100;
const tone = new Float32Array(4096);
for (let i = 0; i < tone.length; i++) tone[i] = Math.sin((2 * Math.PI * 220 * i) / sampleRate);
const hz = detectPitchHz(tone, sampleRate);
check("local pitch detector finds a 220 Hz tone", hz != null && Math.abs(hz - 220) < 8);

const match = matchSongFromPitchClasses(
  [0, 0, 4, 4, 5, 2],
  [
    { id: "nhemamusasa3", label: "Nhemamusasa 3", prog: "P4", degrees: [4, 6, 1, 4] },
    { id: "nyamaropa", label: "Nyamaropa", prog: "P1", degrees: [1, 3, 5, 1] },
  ],
  "gandanga"
);
check("song matcher returns a confidence and song", Boolean(match && match.confidence > 0 && match.songId));

if (failed > 0) {
  throw new Error(`${failed} artist/listen/voice test${failed === 1 ? "" : "s"} failed`);
}
console.log("artist style, listen, and voice tests passed");
