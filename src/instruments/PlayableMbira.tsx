import {
  Page,
  Section,
  Segmented,
  Select,
  Toggle,
  Text,
  useGrokTheme,
  useState,
  useRef,
  useEffect,
  useCallback,
  useMemo,
  type CSSProperties,
  type PointerEvent,
} from "grok/canvas";
import { resumeAudioContext, unlockAudioContext, unlockAudioFromGesture } from "../lib/audioGate";
import {
  attachHtmlLoopRecovery,
  configureLoopingBufferSource,
  htmlAudioNeedsLoopRestart,
  restartHtmlAudioLoop,
  revokeLoopUrlIfUnused,
  shouldRestartWebAudioLoop,
  startLoopingBufferSource,
  watchdogShouldFallbackToHtml,
  type LoopUrlGuard,
} from "../lib/songLoopPlayback";
import { getReferenceHz, hzToNearestMidi, setReferenceHz, useReferenceHz } from "../lib/referencePitch";
import { PercentSlider } from "../components/PercentSlider";
import { BoardMixStrip } from "../components/BoardMixStrip";
import {
  planRoles,
  rolesForCycle,
  type HighLineSetting,
  type RolePlan,
} from "../audio/orchestraRoles";
import {
  applyBigGroupHighLines,
  bigGroupHighLinesActive,
} from "../audio/highLineGroup";
import {
  applyInterlockHighLines,
  pickHighLineSlots,
  sideForSlot,
} from "../audio/interlockHighLines";
import { sanitizeVariedAgainstWritten } from "../audio/interlockSanitize";
import { applyPhraseVariation, fallbackKeyForLayout, type PhraseVariationId } from "../lib/phraseVariations";
import { applyGradualHighPhrase, gradualStageLabel, nextGradualStage, type GradualPathStage } from "../lib/gradualPath";
import { StyleClipPanel } from "../components/StyleClipPanel";
import { LocalListenPanel } from "../components/LocalListenPanel";
import {
  ARTIST_STYLES,
  applyArtistStyleDensity,
  type ArtistStyleId,
  type VariationDensityId,
} from "../lib/artistStyles";
import { loadLocalNotes, saveLocalNote, type ClipSetup } from "../lib/clipSetups";
import { startVoiceControl, speechRecognitionAvailable, type VoiceAction } from "../lib/voiceControl";
import { keysForLayout as keysForListenLayout, computeMbiraFrequency as listenFreq } from "../lib/mbiraKeys";
import { DisclosureTriangle } from "../components/DisclosureTriangle";
import { SongStudySourceLinks, SourcesCredits } from "../components/SourcesCredits";
import { ShareMixPanel } from "../components/ShareMixPanel";
import { OrchestraRootControl } from "../components/OrchestraRootControl";
import { isOrchestraRoot, semitoneDelta, transposeRoot } from "../lib/orchestraRoot";
import {
  asBoolean,
  asEnum,
  asId,
  asNumber,
  asRecord,
  clearInstrumentState,
  loadInstrumentState,
  saveInstrumentState,
  useDebouncedInstrumentPersist,
} from "../lib/instrumentStorage";
import { decodeMixShare, formatMixBpm, readMixPayloadFromLocation, type MixShareState, type MixSlotShare } from "../lib/mixShare";
import {
  BIRA_FLOW_LABEL,
  BEGIN_BIRA_CYCLES,
  biraFlowToggleAction,
  beginBiraBloomFlow,
  beginBiraBloomVariation,
  beginBiraLiveBlendState,
  beginBiraOpeningState,
  beginBiraPhraseBpm,
  beginBiraSchedule,
  beginBiraStateAtCycle,
  biraPhraseMs,
  captureVoiceGains,
  createBiraFlowController,
  fadeDurationMs,
  fadeOuterVoices,
  fadeToCoreComplete,
  finishDurationMs,
  finishRingMs,
  finishSongDropOuter,
  finishSongRestoredState,
  finishSongRingOut,
  hardReturnToCoreState,
  restoreVoiceSnapshot,
  type BiraFlowId,
  type VoiceGainSnapshot,
} from "../lib/biraFlow";
import { audibleHoshoVolume, toggleHoshoPreservingSettings } from "../lib/hoshoToggle";
import {
  SPOTLIGHT_PILLS,
  applySpotlightMode,
  callResponseHighLinesActive,
  callResponsePhaseMs,
  captureSpotlightSnapshot,
  nextCallResponseDirection,
  nextCallResponsePhase,
  restoreSpotlightSnapshot,
  type CallResponseDirection,
  type CallResponsePhase,
  type SpotlightMode,
  type SpotlightSnapshot,
} from "../lib/spotlight";
import { BpmControls } from "../components/BpmControls";
import { RotaryKnob } from "../components/RotaryKnob";
import {
  TARGETED_ACTIONS,
  WILLIAM_PRESETS,
  applyCircleSize,
  applyControlledRandomStep,
  applyCoordinatedHighCap,
  applyGoneWithThemStep,
  applyGoLowHigh,
  applyTargetedMutation,
  applyVariationOnLiveMix,
  buildVariationState,
  circleSizeFromState,
  coreCircleSize,
  clampCircleSize,
  clampFlow,
  clampGoLowHigh,
  clampVariationIndex,
  cloneWilliamPresetState,
  deleteWilliamSnapshot,
  goLowHighHint,
  goneWithThemBandHint,
  goneWithThemBandLabel,
  goneWithThemHopAllowed,
  goneWithThemIntervalMs,
  loadWilliamSnapshots,
  lockLiveAnchor,
  rebaseMixOntoLiveAnchor,
  registerOffsetsFromState,
  restorePureMbiraVoices,
  returnToCoreMix,
  saveWilliamSnapshot,
  snapshotState,
  variationBandLabel,
  type OneButtonActionId,
  type WilliamPresetId,
  type WilliamSnapshot,
} from "../lib/williamVariations";
import {
  clearGuitarSettings,
  forceMuteGuitarSettings,
  guitarAvailability,
  guitarBankReady,
  guitarStateKey,
  guitarsActive,
  loadGuitarBank,
  loadGuitarSettings,
  mixGuitarsIntoLoop,
  mixGuitarsIntoLoopGen,
  saveGuitarSettings,
  GUITAR_DEFAULT_VOLUME,
  GUITAR_LOCK_LABEL,
  type GuitarAvailabilityInput,
  type GuitarSettings,
} from "../audio/guitarParts";
import {
  NGOMA_FACTORY,
  NGOMA_HONEST_NOTE,
  NGOMA_PATTERN_LABEL,
  NGOMA_VOICE_LABELS,
  buildNgomaWavUrl,
  clearNgomaSettings,
  loadNgomaSettings,
  mixNgomaIntoLoop,
  ngomaDisclosureBadge,
  ngomaHitsAt,
  ngomaIsAudible,
  ngomaStateKey,
  saveNgomaSettings,
  type NgomaSettings,
  type NgomaVoice,
} from "../audio/ngoma";
import {
  CHEMUTENGURE_EXACT,
  CHEMUTENGURE_META,
  CHEMUTENGURE_SONG_ID,
  chemutengurePairingAllowed,
} from "../audio/chemutengure";
import { createSampleYielder, runLoopGenSliced, runLoopGenSync, type LoopGen } from "../audio/loopRenderSlice";
import { MidiKeyboardPanel } from "../components/MidiKeyboardPanel";
import {
  guitarDisclosureStatus,
  hoshoPatternDisclosureBadge,
  mixingStationDisclosureBadge,
  tuningMixDisclosureBadge,
} from "../lib/uiDisclosure";
import {
  TUNING_MIX_IDS,
  addTuningMbira,
  canAddTuning,
  canRemoveTuning,
  removeTuningMbira,
  tuningMixCounts,
  tuningMixTotal,
  tuningMixTuningCount,
  type TuningMixSlot,
} from "../lib/tuningMix";
import { concertNearestMidi } from "../lib/midiEngine";
import { useMbiraMidi } from "../lib/useMbiraMidi";
import {
  EXTRA_BASS_KEY,
  KEYS_22,
  KEYS_WITH_EXTRA,
  computeMbiraFrequency,
  findKeySpec,
  isTraditionalLayout,
  keysForLayout,
  liftExtendedHighKeys,
  traditionalLayoutOr22,
  type KeySpec,
  type MbiraLayout,
} from "../lib/mbiraKeys";
import {
  DEFAULT_CLARITY,
  OnePoleHP,
  PeakingEQ,
  applyMixBusClarity,
  clampClarity,
  createBuzzShaper,
  createTineShaper,
  densityDecayBoost,
  densityDurationScale,
  liveMasterSettings,
  mixDriveFor,
  orchestraBoardCount,
  orchestraHeadroom,
  shapeBuzzNoise,
  shapeTineSample,
  softKneeClip,
} from "../lib/mbiraClarity";

interface TuningDef {
  id: string;
  label: string;
  defaultRoot: string;
  octaveOffset: number;
  cents: [number, number, number, number, number, number, number];
  etSemitones: [number, number, number, number, number, number, number];
  note: string;
}

const ROOT_MIDI: Record<string, number> = {
  C: 48,
  "C#": 49,
  D: 50,
  Eb: 51,
  E: 40,
  F: 41,
  "F#": 42,
  G: 43,
  "G#": 44,
  A: 45,
  Bb: 46,
  B: 47,
};

const ROOT_OPTIONS = [
  { value: "G", label: "G (Marimba / Western)" },
  { value: "G#", label: "G# (Medium Low)" },
  { value: "A", label: "A" },
  { value: "Bb", label: "Bb (Magaya)" },
  { value: "B", label: "B (Workshop)" },
  { value: "C", label: "C" },
  { value: "C#", label: "C# (Bass)" },
  { value: "D", label: "D" },
  { value: "Eb", label: "Eb (Katsanzaira)" },
  { value: "E", label: "E (Dambatsoko)" },
  { value: "F", label: "F (Nemakonde)" },
  { value: "F#", label: "F#" },
];

const TUNINGS: TuningDef[] = [
  {
    id: "nyamaropa",
    label: "Nyamaropa (Mixolydian, Tracey cents)",
    defaultRoot: "G",
    octaveOffset: 0,
    cents: [0, 162, 343, 516, 684, 852, 1030],
    etSemitones: [0, 2, 4, 5, 7, 9, 10],
    note: "Most widespread Shona mbira tuning; bright Mixolydian character using Hugh Tracey's 1963 average cents.",
  },
  {
    id: "magaya",
    label: "Magaya Standard Nyamaropa (Bb)",
    defaultRoot: "Bb",
    octaveOffset: 0,
    cents: [0, 162, 343, 516, 684, 852, 1030],
    etSemitones: [0, 2, 4, 5, 7, 9, 10],
    note: "Cosmas Magaya standard Bb pitch Nyamaropa.",
  },
  {
    id: "dambatsoko",
    label: "Dambatsoko (Mujuru, Ionian-like)",
    defaultRoot: "E",
    octaveOffset: 0,
    cents: [0, 168, 352, 516, 690, 864, 1088],
    etSemitones: [0, 2, 4, 5, 7, 9, 11],
    note: "Low-pitched Mujuru clan tuning with a raised major seventh.",
  },
  {
    id: "mahororo",
    label: "Mahororo (Dambatsoko family)",
    defaultRoot: "E",
    octaveOffset: 0,
    cents: [0, 174, 360, 512, 694, 870, 1094],
    etSemitones: [0, 2, 4, 5, 7, 9, 11],
    note: "Close Dambatsoko relative with slightly wider lower-step spacing.",
  },
  {
    id: "gandanga",
    label: "Gandanga / Mavembe (Phrygian-like)",
    defaultRoot: "A",
    octaveOffset: 0,
    cents: [0, 121, 297, 456, 652, 777, 953],
    etSemitones: [0, 1, 3, 5, 7, 8, 10],
    note: "Measured from Tute Chigamba's Gandanga intervals; haunting Phrygian-inflected scale.",
  },
  {
    id: "gandanga_mahealani",
    label: "A Gandanga — Māhealani Uchiyama (measured)",
    defaultRoot: "A",
    octaveOffset: 0,
    cents: [0, 110, 300, 512, 670, 808, 990],
    etSemitones: [0, 1, 3, 5, 7, 8, 10],
    note: "Intervals measured from Māhealani Uchiyama's Mbavarira (The Sky That Covers Us All, 2013): A3 = 220.4 Hz, extra low bass B2x = Bb2 118.45 Hz. Always uses these measured cents.",
  },
  {
    id: "nemakonde",
    label: "Nemakonde (Low Gandanga, F)",
    defaultRoot: "F",
    octaveOffset: 0,
    cents: [0, 121, 297, 456, 652, 777, 953],
    etSemitones: [0, 1, 3, 5, 7, 8, 10],
    note: "Deep, resonant low-pitched Mavembe/Gandanga tuning popularized by Forward Kwenda.",
  },
  {
    id: "bass_nemakonde",
    label: "Bass Nemakonde (Deep C#)",
    defaultRoot: "C#",
    octaveOffset: 0,
    cents: [0, 121, 297, 456, 652, 777, 953],
    etSemitones: [0, 1, 3, 5, 7, 8, 10],
    note: "Extra-low bass register Nemakonde.",
  },
  {
    id: "katsanzaira",
    label: "Katsanzaira (High Dorian)",
    defaultRoot: "Eb",
    octaveOffset: 1,
    cents: [0, 168, 306, 510, 688, 860, 1022],
    etSemitones: [0, 2, 3, 5, 7, 9, 10],
    note: "Sweet, high-pitched Dorian tuning ('first gentle rain before a storm').",
  },
  {
    id: "mazingizi",
    label: "Mazingizi / Samsengere (Low Dorian)",
    defaultRoot: "Eb",
    octaveOffset: 0,
    cents: [0, 168, 306, 510, 688, 860, 1022],
    etSemitones: [0, 2, 3, 5, 7, 9, 10],
    note: "Low-register Dorian tuning an octave below Katsanzaira.",
  },
  {
    id: "dongonda",
    label: "Dongonda (Low-shifted Nyamaropa)",
    defaultRoot: "G",
    octaveOffset: -1,
    cents: [0, 162, 343, 516, 684, 852, 1030],
    etSemitones: [0, 2, 4, 5, 7, 9, 10],
    note: "Lower-register Dongonda voice in the Nyamaropa interval frame.",
  },
  {
    id: "saungweme",
    label: "Saungweme",
    defaultRoot: "A",
    octaveOffset: 0,
    cents: [0, 155, 330, 505, 680, 845, 1020],
    etSemitones: [0, 2, 4, 5, 7, 9, 10],
    note: "Traditional eastern Zimbabwean tuning with tightly balanced steps.",
  },
  {
    id: "nhemamusasa",
    label: "Nhemamusasa (Nyamaropa Workshop B)",
    defaultRoot: "B",
    octaveOffset: 0,
    cents: [0, 162, 343, 516, 684, 852, 1030],
    etSemitones: [0, 2, 4, 5, 7, 9, 10],
    note: "Classic B-pitch workshop Nyamaropa tuning used in standard Nhemamusasa lessons.",
  },
  {
    id: "nyunganyunga",
    label: "Nyunganyunga / Karimba (F)",
    defaultRoot: "F",
    octaveOffset: 0,
    cents: [0, 190, 385, 500, 700, 895, 1015],
    etSemitones: [0, 2, 4, 5, 7, 9, 10],
    note: "15-key Shona karimba/nyunganyunga F tuning adapted to the mbira layout.",
  },
  {
    id: "chakwi",
    label: "Chakwi (Orchestra rotation)",
    defaultRoot: "G",
    octaveOffset: 0,
    cents: [0, 181, 354, 522, 690, 868, 1038],
    etSemitones: [0, 2, 3, 5, 7, 9, 10],
    note: "Garikayi orchestra modal rotation of the Tracey interval frame.",
  },
  {
    id: "bangiza",
    label: "Bangiza (Orchestra rotation)",
    defaultRoot: "G",
    octaveOffset: 0,
    cents: [0, 173, 341, 509, 687, 857, 1019],
    etSemitones: [0, 1, 3, 5, 7, 8, 10],
    note: "Garikayi orchestra modal rotation starting on the third degree.",
  },
  {
    id: "nyabango",
    label: "Nyabango (Orchestra rotation)",
    defaultRoot: "G",
    octaveOffset: 0,
    cents: [0, 168, 336, 514, 684, 846, 1027],
    etSemitones: [0, 2, 4, 6, 7, 9, 11],
    note: "Lydian-inflected Garikayi orchestra modal rotation.",
  },
  {
    id: "taireva",
    label: "Taireva (Orchestra rotation)",
    defaultRoot: "G",
    octaveOffset: 0,
    cents: [0, 168, 346, 516, 678, 859, 1032],
    etSemitones: [0, 2, 4, 5, 7, 9, 10],
    note: "Garikayi orchestra modal rotation on the fifth degree.",
  },
];

// ---------------------------------------------------------------------------
// Cross-tuning compatibility (Shona mbira orchestra / cross-tuning)
// Sources: Claire Jones (GfM 2012) "the shared scale starts from a different key on
// each instrument"; Wikipedia "Mbira" (Tirikoti's seven tunings, each starting on a
// different interval of the same seven-note scale); Zimbabwe Mbira lesson
// "Nhemamusasa Kutsinhira 7, Different Mbiras Demo" (uLVt20j9fb8): the complement
// player looks for the SAME keys/pitches on the differently tuned mbira and plays
// the pattern from that position; Moyo Rainos Mutamba interview: family tunings
// (incl. Mujuru Dambatsoko) combine "starting in different places"; Mbira Zvakanaka:
// low Mahororo "shares same scale with standard tuning mbira"; mbira.org: Mazingizi
// is exactly an octave below Katsanzaira "and can be played together with it".
//
// Rule: two mbiras fit when they share one seven-note pitch set, and a cross-tuned
// partner plays the pattern relocated so its keys sound the same pitches as Mbira 1.
// ---------------------------------------------------------------------------

// Tunings that belong to the documented cross-tuning / orchestra system (modal
// members of one shared scale) or are register variants of it (Dongonda).
const CROSS_TUNING_IDS = new Set<string>([
  "nyamaropa",
  "magaya",
  "nhemamusasa",
  "dongonda",
  "taireva",
  "mahororo",
  "dambatsoko",
  "gandanga",
  "nemakonde",
  "bass_nemakonde",
  "nyabango",
  "chakwi",
  "bangiza",
  "katsanzaira",
  "mazingizi",
]);

function tuningPitchClasses(t: TuningDef, root: string): Set<number> {
  const base = ROOT_MIDI[root] ?? 43;
  return new Set(t.etSemitones.map((s) => (((base + s) % 12) + 12) % 12));
}

function samePitchSet(a: Set<number>, b: Set<number>): boolean {
  if (a.size !== b.size) return false;
  for (const x of a) if (!b.has(x)) return false;
  return true;
}

function sameIntervalFrame(a: TuningDef, b: TuningDef): boolean {
  return a.etSemitones.every((v, i) => v === b.etSemitones[i]);
}

/** Roots at which `partner` shares exactly Mbira 1's seven-note pitch set. */
function compatibleRoots(partner: TuningDef, ref: TuningDef, refRoot: string): string[] {
  const target = tuningPitchClasses(ref, refRoot);
  return ROOT_OPTIONS.map((o) => o.value).filter((r) =>
    samePitchSet(tuningPitchClasses(partner, r), target)
  );
}

/** Root that puts `partner` in Mbira 1's pitch set, closest in register to Mbira 1. */
function alignedRootFor(partner: TuningDef, ref: TuningDef, refRoot: string): string | null {
  const roots = compatibleRoots(partner, ref, refRoot);
  if (roots.length === 0) return null;
  const refMidi = ROOT_MIDI[refRoot] ?? 43;
  let best = roots[0];
  let bestDist = Infinity;
  for (const r of roots) {
    const d = Math.abs((ROOT_MIDI[r] ?? 43) - refMidi);
    if (d < bestDist) {
      bestDist = d;
      best = r;
    }
  }
  return best;
}

/** Partner tunings offered in the mixer: documented cross-tunings that can share Mbira 1's scale (plus Mbira 1's own tuning). */
function partnerTuningOptions(ref: TuningDef, refRoot: string): TuningDef[] {
  return TUNINGS.filter(
    (t) =>
      (CROSS_TUNING_IDS.has(t.id) || t.id === ref.id) &&
      alignedRootFor(t, ref, refRoot) !== null
  );
}

function keyMidi(t: TuningDef, root: string, keyId: string, reg: number): number | null {
  const spec = KEYS_22.find((k) => k.id === keyId);
  if (!spec) return null;
  const { freq } = computeFrequency(t, root, spec.degree, spec.octave + reg, false);
  return hzToNearestMidi(freq);
}

/**
 * Relocate a pattern written for Mbira 1 onto a cross-tuned partner so that every
 * key sounds the same pitch (pitch class) it has on Mbira 1 — "look for the keys
 * that we use to play Nhemamusasa here and locate them on the [other] mbira".
 * Same-interval partners at the same root (incl. Dongonda / octave registers) are unchanged.
 */
function alignCrossTunedSteps(
  steps: LessonStep[],
  ref: TuningDef,
  refRoot: string,
  partner: TuningDef,
  partnerRoot: string,
  partnerReg: number = 0
): LessonStep[] {
  if (steps.length === 0) return steps;
  if (!samePitchSet(tuningPitchClasses(ref, refRoot), tuningPitchClasses(partner, partnerRoot))) {
    return steps;
  }
  const cache = new Map<string, string>();
  const mapKey = (keyId: string): string => {
    const hit = cache.get(keyId);
    if (hit) return hit;
    const src = KEYS_22.find((k) => k.id === keyId);
    const target = keyMidi(ref, refRoot, keyId, 0);
    if (!src || target === null) return keyId;
    const here = keyMidi(partner, partnerRoot, keyId, partnerReg);
    if (here !== null && ((here - target) % 12 + 12) % 12 === 0) {
      cache.set(keyId, keyId);
      return keyId;
    }
    const tp = ((target % 12) + 12) % 12;
    const srcIdx = src.degree + 7 * src.octave;
    let best: string = keyId;
    let bestScore = Infinity;
    for (const c of KEYS_22) {
      const m = keyMidi(partner, partnerRoot, c.id, partnerReg);
      if (m === null || ((m % 12) + 12) % 12 !== tp) continue;
      const score =
        Math.abs(c.degree + 7 * c.octave - srcIdx) * 100 + Math.abs(m - target);
      if (score < bestScore) {
        bestScore = score;
        best = c.id;
      }
    }
    cache.set(keyId, best);
    return best;
  };
  return steps.map((st) => ({ ...st, keyIds: st.keyIds.map(mapKey) }));
}

function crossTuningNote(partner: TuningDef, partnerRoot: string, ref: TuningDef, refRoot: string): string {
  if (sameIntervalFrame(partner, ref)) {
    return partnerRoot === refRoot
      ? "Same tuning and key as Mbira 1"
      : "Same tuning, different key — normally not played together";
  }
  return `Cross-tuned: ${partnerRoot} ${partner.label.split(" (")[0]} shares ${refRoot} ${ref.label.split(" (")[0]}'s scale; pattern relocated to the same pitches`;
}

// KEYS_22 stays the standard 22-key board. R9 (octave of R2) and R10 (octave of R3)
// live on the 23-key and 24-key layouts. 26-key and 28-key learning boards add further
// high nhetete keys with that same octave rule. Extra low bass B2x stays optional and separate.
const EXTRA_BASS_TUNINGS = new Set<string>(["gandanga", "nemakonde", "bass_nemakonde", "gandanga_mahealani"]);

interface LessonStep {
  phrase: number; // 1..4
  chordNum: number; // 1..7 (Andy Fowler 7-note system)
  chordLabel: string;
  keyIds: string[]; // keys to tap on this step
  hint: string;
}

type SongId =
  | "bangiza"
  | "nyamaropa"
  | "nhemamusasa"
  | "taireva"
  | "mahororo"
  | "karigamombe"
  | "chakwi"
  | "nyamamusango"
  | "bukatiende"
  | "shumba"
  | "marenje"
  | "dande"
  | "mbavarira"
  | "chaminuka"
  | "nhemamusasa2"
  | "nhemamusasa3"
  | "mbavarira_mahealani"
  | "chipembere"
  | "nhimutimu"
  | "karimugomba"
  | "shumbayemukwasha"
  | "guruswa"
  | "nhemamusasayepasi"
  | "chemutengure";
type PartMode = "kushaura" | "kutsinhira";

const SONG_LIST: Array<{ id: SongId; label: string; prog: string }> = [
  { id: "bangiza", label: "Bangiza", prog: "P7" },
  { id: "nhemamusasa", label: "Nhemamusasa (Exact)", prog: "P4" },
  { id: "nhemamusasa2", label: "Nhemamusasa 2 (Exact)", prog: "P4" },
  { id: "nhemamusasa3", label: "Nhemamusasa 3 (Exact)", prog: "P4" },
  { id: "nyamaropa", label: "Nyamaropa", prog: "P1" },
  { id: "karigamombe", label: "Karigamombe", prog: "P1" },
  { id: "mahororo", label: "Mahororo", prog: "P1" },
  { id: "chaminuka", label: "Chaminuka ndi Mambo", prog: "P1" },
  { id: "chakwi", label: "Chakwi", prog: "P2" },
  { id: "mbavarira", label: "Mbavarira (Mavembe)", prog: "P2" },
  { id: "taireva", label: "Taireva", prog: "P3" },
  { id: "nyamamusango", label: "Nyamamusango", prog: "P5" },
  { id: "marenje", label: "Marenje / Nemakonde", prog: "P6" },
  { id: "dande", label: "Dande", prog: "P6" },
  { id: "bukatiende", label: "Bukatiende (Exact)", prog: "P6" },
  { id: "shumba", label: "Shumba", prog: "P1+" },
  { id: "mbavarira_mahealani", label: "Mbavarira (Māhealani Uchiyama)", prog: "P2" },
  { id: "chipembere", label: "Chipembere", prog: "P1" },
  { id: "nhimutimu", label: "Nhimutimu", prog: "P1" },
  { id: "karimugomba", label: "Karimugomba", prog: "P3" },
  { id: "shumbayemukwasha", label: "Shumba Yemukwasha", prog: "P3" },
  { id: "guruswa", label: "Guruswa", prog: "P3" },
  { id: "nhemamusasayepasi", label: "Nhemamusasa Yepasi", prog: "P5" },
  { id: "chemutengure", label: "Chemutengure", prog: "P1" },
];

const DEGREE_COLORS = [
  "#EF4444", // 1 (Root)
  "#F97316", // 2
  "#EAB308", // 3
  "#22C55E", // 4
  "#3B82F6", // 5
  "#6366F1", // 6
  "#A855F7", // 7
];

interface ChordSlot {
  phrase: number;
  chord: number;
  bass: string;
  fifth: string;
  rightHi: string;
  rightMid: string;
}

const CHORD_VOICINGS: Record<number, { bass: string; fifth: string; rightHi: string; rightMid: string }> = {
  1: { bass: "B1", fifth: "L2", rightHi: "R6", rightMid: "R2" },
  2: { bass: "B7", fifth: "L4", rightHi: "R7", rightMid: "R3" },
  3: { bass: "B2", fifth: "L5", rightHi: "R4", rightMid: "R1" },
  4: { bass: "B3", fifth: "L6", rightHi: "R5", rightMid: "R2" },
  5: { bass: "B4", fifth: "L7", rightHi: "R6", rightMid: "R3" },
  6: { bass: "B5", fifth: "L1", rightHi: "R7", rightMid: "R4" },
  7: { bass: "B6", fifth: "L3", rightHi: "R8", rightMid: "R5" },
};

function makeProgressionChords(seq: number[]): ChordSlot[] {
  return seq.map((chord, idx) => ({
    phrase: Math.floor(idx / 3) + 1,
    chord,
    ...CHORD_VOICINGS[chord],
  }));
}

const SONG_CHORDS: Record<SongId, ChordSlot[]> = {
  // Verified Andy Fowler 7 Master Chord Progressions + Raised P1 (Shumba)
  nyamaropa: makeProgressionChords([1, 3, 5, 1, 3, 6, 1, 4, 6, 2, 4, 6]), // Prog. 1
  karigamombe: makeProgressionChords([1, 3, 5, 1, 3, 6, 1, 4, 6, 2, 4, 6]), // Prog. 1
  mahororo: makeProgressionChords([1, 3, 5, 1, 3, 6, 1, 4, 6, 2, 4, 6]), // Prog. 1
  chakwi: makeProgressionChords([2, 4, 6, 2, 4, 7, 2, 5, 7, 3, 5, 7]), // Prog. 2
  taireva: makeProgressionChords([3, 5, 7, 3, 5, 1, 3, 6, 1, 4, 6, 1]), // Prog. 3
  nhemamusasa: makeProgressionChords([4, 6, 1, 4, 6, 2, 4, 7, 2, 5, 7, 2]), // Prog. 4
  nyamamusango: makeProgressionChords([5, 7, 2, 5, 7, 3, 5, 1, 3, 6, 1, 3]), // Prog. 5
  bukatiende: makeProgressionChords([6, 1, 3, 6, 1, 4, 6, 2, 4, 7, 2, 4]), // Prog. 6
  bangiza: makeProgressionChords([7, 2, 4, 7, 2, 5, 7, 3, 5, 1, 3, 5]), // Prog. 7
  shumba: makeProgressionChords([2, 3, 5, 1, 3, 6, 1, 4, 6, 2, 4, 7]), // Raised Prog. 1
  marenje: makeProgressionChords([6, 1, 3, 6, 1, 4, 6, 2, 4, 7, 2, 4]), // Prog. 6 (Mavembe/Nemakonde)
  dande: makeProgressionChords([6, 1, 3, 6, 1, 4, 6, 2, 4, 7, 2, 4]), // Prog. 6 (Gandanga/Mavembe)
  mbavarira: makeProgressionChords([2, 4, 6, 2, 4, 7, 2, 5, 7, 3, 5, 7]), // Prog. 2 (Gandanga/Mavembe)
  chaminuka: makeProgressionChords([1, 3, 5, 1, 3, 6, 1, 4, 6, 2, 4, 6]), // Prog. 1 (Nyamaropa family)
  nhemamusasa2: makeProgressionChords([4, 6, 1, 4, 6, 2, 4, 7, 2, 5, 7, 2]), // Prog. 4
  nhemamusasa3: makeProgressionChords([4, 6, 1, 4, 6, 2, 4, 7, 2, 5, 7, 2]), // Prog. 4
  mbavarira_mahealani: makeProgressionChords([2, 4, 6, 2, 4, 7, 2, 5, 7, 3, 5, 7]), // Prog. 2 (A Gandanga, measured)
  chipembere: makeProgressionChords([1, 3, 5, 1, 3, 6, 1, 4, 6, 2, 4, 6]), // Prog. 1
  nhimutimu: makeProgressionChords([1, 3, 5, 1, 3, 6, 1, 4, 6, 2, 4, 6]), // Prog. 1
  karimugomba: makeProgressionChords([3, 5, 7, 3, 5, 1, 3, 6, 1, 4, 6, 1]), // Prog. 3
  shumbayemukwasha: makeProgressionChords([3, 5, 7, 3, 5, 1, 3, 6, 1, 4, 6, 1]), // Prog. 3
  guruswa: makeProgressionChords([3, 5, 7, 3, 5, 1, 3, 6, 1, 4, 6, 1]), // Prog. 3
  nhemamusasayepasi: makeProgressionChords([5, 7, 2, 5, 7, 3, 5, 1, 3, 6, 1, 3]), // Prog. 5
  chemutengure: makeProgressionChords([1, 3, 4, 3, 1, 3, 5, 3, 1, 3, 4, 3]), // closest 12-slot harmonic summary
};

// Lesson-version master lists catalogued from public mbira.online pages.
// Visible UI attribution lives in src/data/sources.ts and SourcesCredits.tsx.
const SONG_STUDY_NOTES: Partial<Record<SongId, { tuning: string; masters: string; note?: string }>> = {
  bangiza: { tuning: "Nyamaropa", masters: "Ambuya Tembo, Bezil Makombe, Chartwell Dutiro, Forward Kwenda, Gift Mugwidi, Leonard Chiyanike, Muda Magaya, Nyamasvisva, Tute Chigamba, William Chitauro +7 more" },
  nhemamusasa: { tuning: "Nyamaropa", masters: "Ambuya Tembo, Bezil Makombe, Forward Kwenda, Muda Magaya, Leonard Chiyanike, Ronald Musekiwa +9 more" },
  nhemamusasa2: { tuning: "Nyamaropa", masters: "Ambuya Tembo, Bezil Makombe, Forward Kwenda, Muda Magaya, Leonard Chiyanike, Ronald Musekiwa +9 more", note: "Exact transcription: Paul Berliner" },
  nhemamusasa3: { tuning: "Nyamaropa", masters: "Ambuya Tembo, Bezil Makombe, Forward Kwenda, Muda Magaya, Leonard Chiyanike, Ronald Musekiwa +9 more", note: "Exact transcription: Paul Berliner" },
  nyamaropa: { tuning: "Nyamaropa", masters: "Bezil Makombe, Forward Kwenda, Nyamasvisva, William Chitauro" },
  karigamombe: { tuning: "Nyamaropa", masters: "Gift Mugwidi, Simboti" },
  mahororo: { tuning: "Nyamaropa / Dindinyongwe", masters: "Ambuya Tembo, Forward Kwenda, Pasivillias Tandi, Caution Shonhai, William Chitauro" },
  chaminuka: { tuning: "Nyamaropa", masters: "Ambuya Tembo, Nyamasvisva, Tute Chigamba" },
  chakwi: { tuning: "Nyamaropa (Bb)", masters: "Bezil Makombe, Forward Kwenda, Fungai Gahadzikwa, Leonard Chiyanike, Ronald Musekiwa, Simboti, William Chitauro, Japhet Matamba" },
  mbavarira: { tuning: "Nemakonde / Gandanga-Mavembe", masters: "Forward Kwenda, Josephat Mandaza, Pasivillias Tandi, Ronald Musekiwa, Tute Chigamba" },
  taireva: { tuning: "Nyamaropa", masters: "Chartwell Dutiro, Chiedza Madamombe, Forward Kwenda, James Matanda, Killian Mujuru, Nyamasvisva" },
  nyamamusango: { tuning: "Nemakonde", masters: "Bezil Makombe, Chartwell Dutiro, Leonard Chiyanike, Pasivillias Tandi, Simboti, Tute Chigamba +2 more" },
  marenje: { tuning: "Gandanga/Mavembe, Nemakonde", masters: "Forward Kwenda, Pasivillias Tandi, Caution Shonhai, Ronald Musekiwa, William Chitauro" },
  dande: { tuning: "Dindinyongwe, Gandanga", masters: "Bezil Makombe, Chartwell Dutiro, Muda Magaya, Nyamasvisva, Simboti, Tute Chigamba, William Chitauro" },
  bukatiende: { tuning: "Nyamaropa, Nemakonde", masters: "Bezil Makombe, Forward Kwenda, Leonard Chiyanike, Muda Magaya, Pasivillias Tandi, William Chitauro +4 more", note: "Exact transcription: Andy Fowler / Mbira Magic" },
  shumba: { tuning: "Nyamaropa", masters: "Bezil Makombe, Forward Kwenda, Andy Fowler, Gift Mugwidi, Nyamasvisva, Tute Chigamba +2 more", note: "Raised Prog 1" },
  chipembere: { tuning: "Nyamaropa, Nemakonde, Gandanga/Mavembe, Dindinyongwe", masters: "Bezil Makombe, Chartwell Dutiro, Forward Kwenda, Josephat Mandaza, Tute Chigamba, William Chitauro +3 more", note: "Prog 1 in most versions; Chiedza Madamombe & Gift Mugwidi versions are Prog 2" },
  nhimutimu: { tuning: "Nyamaropa; Gandanga/Mavembe, Dindinyongwe", masters: "Muda Magaya, Samson Bvure, William Chitauro" },
  karimugomba: { tuning: "Nyamaropa; Dindinyongwe, Gandanga/Mavembe", masters: "Chartwell Dutiro, Forward Kwenda, Nyamasvisva, William Chitauro" },
  shumbayemukwasha: { tuning: "Nyamaropa; Dindinyongwe, Gandanga/Mavembe", masters: "Leonard Chiyanike, Muda Magaya, Tute Chigamba, William Chitauro", note: "A different song from Shumba / Shumba Huru" },
  guruswa: { tuning: "Nemakonde, Gandanga/Mavembe", masters: "Forward Kwenda", note: "Uses the Taireva structure" },
  nhemamusasayepasi: { tuning: "Nyamaropa", masters: "Muda Magaya", note: "Nhemamusasa Yekutanga / Yepasi variant" },
  mbavarira_mahealani: { tuning: "A Gandanga (measured from her recording)", masters: "Māhealani Uchiyama", note: "The Sky That Covers Us All (2013)" },
  chemutengure: CHEMUTENGURE_META,
};


function songChordRootPcs(songId: SongId, t: TuningDef, root: string): number[] {
  const base = ROOT_MIDI[root] ?? 43;
  return SONG_CHORDS[songId].map((c) => (((base + t.etSemitones[c.chord - 1]) % 12) + 12) % 12);
}

/** True when two (song, tuning, root) combinations share the same 7-note scale AND lock chord-for-chord across all 12 chords (48 pulses). */
function songsHarmonicallyMatch(
  s1: SongId,
  t1: TuningDef,
  r1: string,
  s2: SongId,
  t2: TuningDef,
  r2: string
): boolean {
  if (!samePitchSet(tuningPitchClasses(t1, r1), tuningPitchClasses(t2, r2))) return false;
  const c1 = songChordRootPcs(s1, t1, r1);
  const c2 = songChordRootPcs(s2, t2, r2);
  if (c1.length !== c2.length) return false;
  for (let i = 0; i < c1.length; i++) if (c1[i] !== c2[i]) return false;
  return true;
}

/** Companion songs on partner (tP, rP) whose native 12-chord progression locks 100% with Mbira 1. */
function compatibleSongsForPartner(
  s1: SongId,
  t1: TuningDef,
  r1: string,
  tP: TuningDef,
  rP: string
): Array<{ id: SongId; label: string; prog: string }> {
  const matches = SONG_LIST.filter(
    (s) =>
      (s.id !== "mbavarira_mahealani" || s1 === "mbavarira_mahealani") &&
      chemutengurePairingAllowed(s1, s.id) &&
      songsHarmonicallyMatch(s1, t1, r1, s.id, tP, rP)
  );
  if (matches.length > 0) return matches;
  const fallback = SONG_LIST.find((s) => s.id === s1);
  return fallback ? [fallback] : [SONG_LIST[0]];
}

/** Choose the most idiomatic companion song for a partner tuning given Mbira 1's song/tuning. */
function bestCompanionSong(
  s1: SongId,
  t1: TuningDef,
  r1: string,
  tP: TuningDef,
  rP: string
): SongId {
  const matches = compatibleSongsForPartner(s1, t1, r1, tP, rP);
  if (sameIntervalFrame(tP, t1) && matches.some((m) => m.id === s1)) return s1;
  const isMavembe = tP.id === "gandanga" || tP.id === "nemakonde" || tP.id === "bass_nemakonde";
  const isMahororo = tP.id === "mahororo" || tP.id === "dambatsoko";
  const prefs: SongId[] = isMavembe
    ? ["marenje", "mbavarira", "dande", "bukatiende", "taireva", "nyamamusango", "bangiza", "nhemamusasa"]
    : isMahororo
      ? ["karigamombe", "mahororo", "nyamaropa", "nhemamusasa", "nyamamusango", "bangiza", "bukatiende", "taireva"]
      : ["nyamamusango", "karigamombe", "mahororo", "marenje", "mbavarira", "taireva", "bangiza", "nhemamusasa"];
  for (const p of prefs) {
    if (matches.some((m) => m.id === p)) return p;
  }
  const diff = matches.find((m) => m.id !== s1);
  return (diff ?? matches[0]).id;
}

/**
 * Resolve partner steps for playback & key lighting:
 * - If the partner's native song already locks chord-for-chord with Mbira 1 on its cross-tuned
 *   instrument (e.g. G Nyamaropa Nhemamusasa + C Mahororo Karigamombe, or + E Mavembe Marenje),
 *   play the companion song NATIVELY on the partner's own keys with zero remapping.
 * - Otherwise (e.g. Raised P1 Shumba on a rotated mode), relocate keys to Mbira 1's pitches.
 */
function resolvePartnerSteps(
  steps: LessonStep[],
  s1: SongId,
  t1: TuningDef,
  r1: string,
  sP: SongId,
  tP: TuningDef,
  rP: string,
  regP: number = 0
): LessonStep[] {
  if (songsHarmonicallyMatch(s1, t1, r1, sP, tP, rP)) return steps;
  return alignCrossTunedSteps(steps, t1, r1, tP, rP, regP);
}

// ---------------------------------------------------------------------------
// Exact key-by-key transcriptions from sympathetic-resonances.org (Stefan Franke's
// Free Mbira Learning Platform), mapped onto KEYS_22 (L1..L7, B1..B7, R1..R8).
// Each part is a 48-pulse cycle; each pulse lists the keys struck on that pulse.
// Source pieces:
//   /view_piece/123  Nhemamusasa (transcribed by Paul Berliner, "The Soul of Mbira")
//   /view_piece/654  Bhuka Tiende Variations (Andy Fowler / Mbira Magic, "Mbira Song Book 1")
// ---------------------------------------------------------------------------
interface ExactPart {
  label: string;
  pulses: string[][];
}
interface ExactSong {
  source: string;
  credit: string;
  kushaura: ExactPart;
  kutsinhira: ExactPart;
  middle?: ExactPart; // M3 Duriro slot
  bass?: ExactPart; // M4 Dongonda slot
}
const EXACT_SONGS: Partial<Record<SongId, ExactSong>> = {
  mbavarira_mahealani: {
    source: "https://youtu.be/Gv26W11BSZQ",
    credit: "Māhealani Uchiyama, Mbavarira (The Sky That Covers Us All, 2013) — combined two-hand pattern transcribed from the recording by audio analysis",
    kushaura: { label: "Māhealani combined solo (both hands)", pulses: [["B2x", "B6", "B7", "L7"], ["L7"], ["B7", "L3"], ["B3", "B5", "L3", "R5"], ["B3", "B5", "L3", "L4"], ["B5", "L1", "L6"], ["B3", "L1"], ["B3", "L1", "R5"], ["L1", "L3"], ["B5", "L3", "R4"], ["B5", "L3", "L4"], ["B5", "B7", "L3", "L7"], ["B2x", "B5"], ["L7", "R5"], ["B7", "L3", "L7"], ["B3", "B5"], ["B3", "B5", "L3", "L4"], ["L1", "L6"], ["B3", "L1"], ["B3", "R5"], ["L1", "L5"], ["B6"], ["B6", "L5"], ["B6", "B7", "L7"], ["B2x", "B6", "B7", "L7"], [], ["L3"], ["B4", "B6", "L3"], ["B4", "B6", "L3", "L5"], ["B6", "B7", "L5"], ["B6", "B7"], ["B6", "R5"], ["B7", "L3"], ["B6", "L3", "R5"], ["B6", "L3", "L5", "R1"], ["B6", "L5", "R1", "R4"], ["B2", "B6", "R1", "R4"], ["R1", "R4"], ["L2", "R1"], ["B4", "B6", "R4"], ["B4", "B6", "L5"], ["B4", "B6", "B7", "L7"], ["B6", "B7"], ["R5"], ["B7", "L3"], ["B6", "R5"], ["B6", "L3", "L5", "R5"], ["B6", "B7", "L5", "L7"]] },
    kutsinhira: { label: "(single-player recording: whole pattern is on the Kushaura part)", pulses: [[], [], [], [], [], [], [], [], [], [], [], [], [], [], [], [], [], [], [], [], [], [], [], [], [], [], [], [], [], [], [], [], [], [], [], [], [], [], [], [], [], [], [], [], [], [], [], []] },
  },
  nhemamusasa: {
    source: "https://sympathetic-resonances.org/view_piece/123",
    credit: "Paul Berliner, The Soul of Mbira (via sympathetic-resonances.org)",
    kushaura: { label: "Kushaura 1", pulses: [["R5"], ["L3"], ["R2"], ["B3"], ["R5"], ["L4"], ["R2"], ["B5"], ["R4"], ["L2"], ["R2"], ["B4"], ["R5"], ["L3"], ["R2"], ["B3"], ["R5"], ["L4"], ["R2"], ["B5"], ["R4"], ["L4"], ["R3"], ["B5"], ["R5"], ["L3"], ["R2"], ["B3"], ["R5"], ["L5"], ["R3"], ["B6"], ["R5"], ["L4"], ["R3"], ["B5"], ["R6"], ["L2"], ["R3"], ["B4"], ["R6"], ["L5"], ["R3"], ["B6"], ["R5"], ["L4"], ["R3"], ["B5"]] },
    kutsinhira: { label: "Kutsinhira 1 \"KwePamusoro NePasi\"", pulses: [[], ["R2"], ["B3"], ["R5"], ["L4"], ["B2", "R4"], [], ["R2"], ["B2"], ["R4"], ["L2"], ["B2", "R4"], [], ["R2"], ["B3"], ["R5"], ["L4"], ["B2", "R4"], [], ["R2"], ["B2"], ["R4"], ["L4"], ["B1", "R3"], [], ["R2"], ["B3"], ["R5"], ["L4"], ["B3", "R5"], [], ["R3"], ["B3"], ["R5"], ["L4"], ["B3", "R5"], [], ["R3"], ["B4"], ["R6"], ["L5"], ["B3", "R5"], [], ["R3"], ["B3"], ["R5"], ["L4"], ["B3", "R5"]] },
    middle: { label: "Kushaura 3", pulses: [["R5"], ["L3"], ["R2"], ["L3"], ["R5"], ["L4"], ["R2"], ["L4"], ["R4"], ["L2"], ["R2"], ["L2"], ["R5"], ["L3"], ["R2"], ["L3"], ["R5"], ["L4"], ["R2"], ["L4"], ["R4"], ["L4"], ["R3"], ["L4"], ["R5"], ["L3"], ["R2"], ["L3"], ["R5"], ["L5"], ["R3"], ["L5"], ["R5"], ["L4"], ["R3"], ["L4"], ["R6"], ["L2"], ["R3"], ["L2"], ["R6"], ["L5"], ["R3"], ["L5"], ["R5"], ["L4"], ["R3"], ["L4"]] }, // Kushaura 3 (upper-manual version)
    bass: { label: "Kutsinhira 2 left hand \"KwePasi\"", pulses: [[], ["B3", "R2"], ["L1"], ["R2"], ["L1"], ["B5", "R7"], [], ["B5", "R7"], ["L1"], ["R7"], ["L1"], ["B4", "R6"], [], ["B3", "R5"], ["L1"], ["R5"], ["L1"], ["B5", "R4"], [], ["B5", "R4"], ["B7"], ["R4"], ["B7"], ["B5", "R3"], [], ["B3", "R2"], ["L1"], ["R2"], ["L1"], ["B6", "R8"], [], ["B6", "R8"], ["B7"], ["R8"], ["B7"], ["B5", "R7"], [], ["B4", "R6"], ["B7"], ["R6"], ["B7"], ["B6", "R5"], [], ["B6", "R5"], ["B7"], ["R4"], ["B7"], ["B5", "R3"]] }, // Kutsinhira 2, left hand KwePasi
  },
  nhemamusasa2: {
    source: "https://sympathetic-resonances.org/view_piece/123",
    credit: "Paul Berliner, The Soul of Mbira (via sympathetic-resonances.org)",
    kushaura: { label: "Kushaura 2", pulses: [["R3"], ["L3"], ["R2"], ["L1"], ["R7"], ["L4"], ["R7"], ["B5"], ["R7"], ["L1"], ["R6"], ["L2"], ["R6"], ["L3"], ["R5"], ["L1"], ["R5"], ["L4"], ["R4"], ["B5"], ["R4"], ["B7"], ["R3"], ["L4"], ["R3"], ["L3"], ["R2"], ["L1"], ["R8"], ["L5"], ["R8"], ["B6"], ["R8"], ["B7"], ["R7"], ["L4"], ["R7"], ["L2"], ["R6"], ["B7"], ["R6"], ["L5"], ["R5"], ["B6"], ["R5"], ["B7"], ["R4"], ["L4"]] },
    kutsinhira: { label: "Kutsinhira 2 left hand \"KwePasi\"", pulses: [[], ["B3", "R2"], ["L1"], ["R2"], ["L1"], ["B5", "R7"], [], ["B5", "R7"], ["L1"], ["R7"], ["L1"], ["B4", "R6"], [], ["B3", "R5"], ["L1"], ["R5"], ["L1"], ["B5", "R4"], [], ["B5", "R4"], ["B7"], ["R4"], ["B7"], ["B5", "R3"], [], ["B3", "R2"], ["L1"], ["R2"], ["L1"], ["B6", "R8"], [], ["B6", "R8"], ["B7"], ["R8"], ["B7"], ["B5", "R7"], [], ["B4", "R6"], ["B7"], ["R6"], ["B7"], ["B6", "R5"], [], ["B6", "R5"], ["B7"], ["R4"], ["B7"], ["B5", "R3"]] },
    middle: { label: "Kushaura 3", pulses: [["R5"], ["L3"], ["R2"], ["L3"], ["R5"], ["L4"], ["R2"], ["L4"], ["R4"], ["L2"], ["R2"], ["L2"], ["R5"], ["L3"], ["R2"], ["L3"], ["R5"], ["L4"], ["R2"], ["L4"], ["R4"], ["L4"], ["R3"], ["L4"], ["R5"], ["L3"], ["R2"], ["L3"], ["R5"], ["L5"], ["R3"], ["L5"], ["R5"], ["L4"], ["R3"], ["L4"], ["R6"], ["L2"], ["R3"], ["L2"], ["R6"], ["L5"], ["R3"], ["L5"], ["R5"], ["L4"], ["R3"], ["L4"]] }, // Kushaura 3 (upper-manual version)
    bass: { label: "Kutsinhira 2 left hand \"KwePasi\"", pulses: [[], ["B3", "R2"], ["L1"], ["R2"], ["L1"], ["B5", "R7"], [], ["B5", "R7"], ["L1"], ["R7"], ["L1"], ["B4", "R6"], [], ["B3", "R5"], ["L1"], ["R5"], ["L1"], ["B5", "R4"], [], ["B5", "R4"], ["B7"], ["R4"], ["B7"], ["B5", "R3"], [], ["B3", "R2"], ["L1"], ["R2"], ["L1"], ["B6", "R8"], [], ["B6", "R8"], ["B7"], ["R8"], ["B7"], ["B5", "R7"], [], ["B4", "R6"], ["B7"], ["R6"], ["B7"], ["B6", "R5"], [], ["B6", "R5"], ["B7"], ["R4"], ["B7"], ["B5", "R3"]] }, // Kutsinhira 2, left hand KwePasi
  },
  nhemamusasa3: {
    source: "https://sympathetic-resonances.org/view_piece/123",
    credit: "Paul Berliner, The Soul of Mbira (via sympathetic-resonances.org)",
    kushaura: { label: "Kushaura 3", pulses: [["R5"], ["L3"], ["R2"], ["L3"], ["R5"], ["L4"], ["R2"], ["L4"], ["R4"], ["L2"], ["R2"], ["L2"], ["R5"], ["L3"], ["R2"], ["L3"], ["R5"], ["L4"], ["R2"], ["L4"], ["R4"], ["L4"], ["R3"], ["L4"], ["R5"], ["L3"], ["R2"], ["L3"], ["R5"], ["L5"], ["R3"], ["L5"], ["R5"], ["L4"], ["R3"], ["L4"], ["R6"], ["L2"], ["R3"], ["L2"], ["R6"], ["L5"], ["R3"], ["L5"], ["R5"], ["L4"], ["R3"], ["L4"]] },
    kutsinhira: { label: "Kutsinhira 3", pulses: [[], ["L3", "R5"], ["L4"], ["R5"], ["L1"], ["L4", "R2"], [], ["L3", "R4"], ["L4"], ["R7"], ["L1"], ["L2", "R6"], [], ["L3", "R5"], ["L4"], ["R5"], ["L1"], ["L4", "R2"], [], ["L3", "R5"], ["L4"], ["R7"], ["L3"], ["L4", "R3"], [], ["L3", "R5"], ["L4"], ["R5"], ["L3"], ["L5", "R3"], [], ["L3", "R5"], ["L5"], ["R5"], ["L3"], ["L4", "R3"], [], ["L2", "R6"], ["L5"], ["R6"], ["L2"], ["L5", "R3"], [], ["L3", "R5"], ["L5"], ["R5"], ["L3"], ["L4", "R3"]] },
    middle: { label: "Kushaura 1", pulses: [["R5"], ["L3"], ["R2"], ["B3"], ["R5"], ["L4"], ["R2"], ["B5"], ["R4"], ["L2"], ["R2"], ["B4"], ["R5"], ["L3"], ["R2"], ["B3"], ["R5"], ["L4"], ["R2"], ["B5"], ["R4"], ["L4"], ["R3"], ["B5"], ["R5"], ["L3"], ["R2"], ["B3"], ["R5"], ["L5"], ["R3"], ["B6"], ["R5"], ["L4"], ["R3"], ["B5"], ["R6"], ["L2"], ["R3"], ["B4"], ["R6"], ["L5"], ["R3"], ["B6"], ["R5"], ["L4"], ["R3"], ["B5"]] }, // Kushaura 1
    bass: { label: "Kutsinhira 2 left hand \"KwePasi\"", pulses: [[], ["B3", "R2"], ["L1"], ["R2"], ["L1"], ["B5", "R7"], [], ["B5", "R7"], ["L1"], ["R7"], ["L1"], ["B4", "R6"], [], ["B3", "R5"], ["L1"], ["R5"], ["L1"], ["B5", "R4"], [], ["B5", "R4"], ["B7"], ["R4"], ["B7"], ["B5", "R3"], [], ["B3", "R2"], ["L1"], ["R2"], ["L1"], ["B6", "R8"], [], ["B6", "R8"], ["B7"], ["R8"], ["B7"], ["B5", "R7"], [], ["B4", "R6"], ["B7"], ["R6"], ["B7"], ["B6", "R5"], [], ["B6", "R5"], ["B7"], ["R4"], ["B7"], ["B5", "R3"]] }, // Kutsinhira 2, left hand KwePasi
  },
  bukatiende: {
    source: "https://sympathetic-resonances.org/view_piece/654",
    credit: "Andy Fowler / Mbira Magic, Mbira Song Book 1 (via sympathetic-resonances.org)",
    kushaura: { label: "Lead Variation 1b / Full", pulses: [["L4"], ["R1", "R4"], ["L4"], [], ["L2", "R6"], [], ["R2"], ["L2", "R6"], [], ["R2"], ["L2", "R6"], [], ["L5"], ["R1", "R4"], ["L4"], [], ["L2", "R6"], [], ["R2"], ["L3", "R6"], [], ["R2"], ["L3", "R5"], [], ["L4"], ["R1", "R4"], ["L4"], [], ["L4", "R7"], [], ["R3"], ["L3", "R7"], [], ["R2"], ["L3", "R5"], [], ["L5"], ["R5"], ["L5"], [], ["L4", "R7"], [], ["R3"], ["L3", "R7"], [], ["R2"], ["L3", "R5"], []] },
    kutsinhira: { label: "Bass Variation 1b / Full", pulses: [["L4"], ["B5", "R1", "R4"], ["B2"], ["R4"], ["L2", "R6"], ["B4"], ["B1", "R2"], ["R6"], ["L5"], ["B6", "R1"], ["B2", "R6"], [], ["L4"], ["B5"], ["L1"], [], ["L2", "R6"], [], ["B1", "R2"], ["R6"], ["L4"], ["B5", "R2"], ["B3", "R5"], [], ["L4"], ["B5", "R1", "R4"], ["B7"], ["R4"], ["L4", "R7"], [], ["B1", "R3"], ["R7"], ["L4"], ["B5", "R2"], ["B3", "R5"], [], ["L5"], ["B6", "R5"], ["B3"], ["R5"], ["L4", "R7"], [], ["B1", "R3"], ["R6"], ["L4"], ["B5", "R2"], ["B3", "R5"], []] },
    middle: { label: "Middle Variation 1a / Full", pulses: [["R1", "R4"], ["L4"], [], ["L4"], ["R1", "R4"], ["L2", "R2"], [], ["R2"], ["R1", "R4"], ["L5"], ["R2"], ["L5"], ["R1", "R4"], ["L4"], [], ["L4"], ["R1", "R4"], ["L2", "R2"], [], ["R2"], ["L3", "R5"], ["L4"], ["R5"], ["L4"], ["L3", "R4"], ["L4"], ["R4"], ["L4"], ["L3", "R5"], ["L4"], ["R4"], ["R3"], ["L3", "R2"], ["L6"], ["R2"], ["L6"], ["L3", "R5"], ["L5"], ["R5"], ["L5"], ["L3", "R5"], ["L4"], ["R4"], ["R3"], ["L4", "R2"], ["L6"], ["R2"], ["L6"]] }, // Middle Variation 1a / Full
    bass: { label: "Bass Variation 2b / Full", pulses: [["R1"], ["L4", "R7"], ["L4"], ["R7"], ["L2"], ["R6"], ["L1"], ["R2"], ["R1"], ["B6"], ["L5"], ["R6"], ["R1"], ["L4", "R7"], ["L4"], ["R7"], ["L2"], ["R7"], ["L1"], ["R2", "R7"], ["L3"], ["L1", "R6"], ["L3"], ["R5"], ["R1"], ["L4", "R7"], ["L4"], ["R7"], ["L3"], ["R7"], ["B7"], ["R7"], ["L3"], ["L1", "R6"], ["L3"], ["R5"], ["L5"], ["B6", "R5"], ["B6"], ["R5"], ["L3", "R5"], [], ["B7", "R4"], ["R3"], ["L3"], ["L1", "R2"], ["R2"], ["R2"]] }, // Bass Variation 2b / Full
  },
  chemutengure: CHEMUTENGURE_EXACT,
};

function isExactSong(songId: SongId): boolean {
  return EXACT_SONGS[songId] !== undefined;
}

// One LessonStep per transcribed pulse, so the loop length and pulse grid match the source.
function exactSteps(
  part: ExactPart,
  stage: LessonStage,
  phraseFilter: number
): LessonStep[] {
  const base = phraseFilter > 0 ? (phraseFilter - 1) * 12 : 0;
  const pulses = phraseFilter > 0 ? part.pulses.slice(base, base + 12) : part.pulses;
  return pulses.map((keys, i) => {
    const abs = base + i;
    let keyIds = keys;
    if (stage === "left") keyIds = keys.filter((k) => k.startsWith("L") || k.startsWith("B"));
    else if (stage === "right") keyIds = keys.filter((k) => k.startsWith("R"));
    return {
      phrase: Math.floor(abs / 12) + 1,
      chordNum: 0,
      chordLabel: "Pulse " + (abs + 1) + " · " + part.label,
      keyIds,
      hint:
        keyIds.length > 0
          ? part.label + " · pulse " + (abs + 1) + ": " + keyIds.join(" + ")
          : part.label + " · pulse " + (abs + 1) + ": rest",
    };
  });
}

type LessonStage = "off" | "chords" | "left" | "right" | "both";

function buildSongSteps(
  songId: SongId,
  stage: LessonStage,
  partMode: PartMode,
  phraseFilter: number // 0 = all 4 phrases, 1..4 = single phrase drill
): LessonStep[] {
  if (stage === "off") return [];
  const exact = EXACT_SONGS[songId];
  if (exact) {
    const chosen = partMode === "kutsinhira" ? exact.kutsinhira : exact.kushaura;
    const steps = exactSteps(chosen, stage, phraseFilter);
    // A single-player transcription can leave Kutsinhira as all rests. Keep the partner
    // board firing by interlocking a derived line from the recorded Kushaura part.
    if (partMode === "kutsinhira" && !steps.some((st) => st.keyIds.length > 0)) {
      return exactSteps(exact.kushaura, stage, phraseFilter).map((st, i) => {
        const keyIds = i % 2 === 1 ? st.keyIds : [];
        return {
          ...st,
          keyIds,
          hint: keyIds.length > 0 ? "Kutsinhira interlock · " + st.hint : "Kutsinhira rest",
        };
      });
    }
    return steps;
  }
  const allChords = SONG_CHORDS[songId];
  const chords =
    phraseFilter > 0
      ? allChords.filter((c) => c.phrase === phraseFilter)
      : allChords;
  const partTag = partMode === "kutsinhira" ? "Kutsinhira" : "Kushaura";

  if (stage === "chords") {
    return chords.map((c) => ({
      phrase: c.phrase,
      chordNum: c.chord,
      chordLabel: `P${c.phrase} · Chord ${c.chord}`,
      keyIds: [partMode === "kutsinhira" ? c.fifth : c.bass],
      hint:
        partMode === "kutsinhira"
          ? `${partTag} upper fifth: ${c.fifth} (Chord ${c.chord})`
          : `${partTag} bass root: ${c.bass} (Chord ${c.chord})`,
    }));
  }
  if (stage === "left") {
    const out: LessonStep[] = [];
    for (const c of chords) {
      const first = partMode === "kutsinhira" ? c.fifth : c.bass;
      const second = partMode === "kutsinhira" ? c.bass : c.fifth;
      out.push({
        phrase: c.phrase,
        chordNum: c.chord,
        chordLabel: `P${c.phrase} · Chord ${c.chord}`,
        keyIds: [first],
        hint: `${partTag} left 1: ${first}`,
      });
      out.push({
        phrase: c.phrase,
        chordNum: c.chord,
        chordLabel: `P${c.phrase} · Chord ${c.chord}`,
        keyIds: [second],
        hint: `${partTag} left 2: ${second}`,
      });
    }
    return out;
  }
  if (stage === "right") {
    const out: LessonStep[] = [];
    for (const c of chords) {
      const first = partMode === "kutsinhira" ? c.rightMid : c.rightHi;
      const second = partMode === "kutsinhira" ? c.rightHi : c.rightMid;
      out.push({
        phrase: c.phrase,
        chordNum: c.chord,
        chordLabel: `P${c.phrase} · Chord ${c.chord}`,
        keyIds: [first],
        hint: `${partTag} right 1: ${first}`,
      });
      out.push({
        phrase: c.phrase,
        chordNum: c.chord,
        chordLabel: `P${c.phrase} · Chord ${c.chord}`,
        keyIds: [second],
        hint: `${partTag} right 2: ${second}`,
      });
    }
    return out;
  }
  // "both": 48-pulse 6/8 interlocking cycle (4 pulses per chord = 12 pulses per phrase)
  const out: LessonStep[] = [];
  for (const c of chords) {
    const seq =
      partMode === "kutsinhira"
        ? [
            { id: c.fifth, label: `${partTag} upper: ${c.fifth}` },
            { id: c.rightMid, label: `${partTag} right mid: ${c.rightMid}` },
            { id: c.bass, label: `${partTag} bass: ${c.bass}` },
            { id: c.rightHi, label: `${partTag} right high: ${c.rightHi}` },
          ]
        : [
            { id: c.bass, label: `${partTag} bass: ${c.bass}` },
            { id: c.rightHi, label: `${partTag} right high: ${c.rightHi}` },
            { id: c.fifth, label: `${partTag} upper: ${c.fifth}` },
            { id: c.rightMid, label: `${partTag} right mid: ${c.rightMid}` },
          ];
    for (const item of seq) {
      out.push({
        phrase: c.phrase,
        chordNum: c.chord,
        chordLabel: `P${c.phrase} · Chord ${c.chord}`,
        keyIds: [item.id],
        hint: item.label,
      });
    }
  }
  return out;
}

type HoshoHit = "rest" | "shake" | "accent" | "slap";
type HoshoPatternId = "classic" | "driving" | "cross" | "halftime";

type HoshoPatternDef = {
  id: HoshoPatternId;
  label: string;
  shortLabel: string;
  hint: string;
  hits: readonly HoshoHit[];
};

// Four 12-pulse Shona hosho grooves. Each phrase repeats across the 48-pulse mbira cycle
// (4 pulses per chord, 12 pulses per phrase) with triple-feel shake / slap / accent dynamics.
const HOSHO_PATTERNS: readonly HoshoPatternDef[] = [
  {
    id: "classic",
    label: "Classic Kushaura",
    shortLabel: "Classic",
    hint: "chaka-CHA triple-feel forward pulse",
    hits: ["shake", "shake", "accent", "shake", "shake", "accent", "shake", "shake", "accent", "shake", "shake", "accent"],
  },
  {
    id: "driving",
    label: "Driving / Double",
    shortLabel: "Driving",
    hint: "Dense continuous 12-pulse interlocking groove",
    hits: ["accent", "shake", "slap", "accent", "shake", "slap", "accent", "shake", "slap", "accent", "shake", "slap"],
  },
  {
    id: "cross",
    label: "Cross-Rhythm",
    shortLabel: "3:4",
    hint: "3-against-4 cross-pulse with off-beat accents",
    hits: ["accent", "shake", "shake", "slap", "accent", "shake", "slap", "shake", "accent", "slap", "shake", "shake"],
  },
  {
    id: "halftime",
    label: "Half-Time / Spacious",
    shortLabel: "Half-Time",
    hint: "Open breathing pulse with space for dense mixes",
    hits: ["accent", "rest", "rest", "shake", "rest", "rest", "accent", "rest", "rest", "shake", "rest", "rest"],
  },
];

const DEFAULT_HOSHO_PATTERN: HoshoPatternId = "classic";

function hoshoPatternById(id: HoshoPatternId): HoshoPatternDef {
  return HOSHO_PATTERNS.find((p) => p.id === id) ?? HOSHO_PATTERNS[0];
}

function hoshoHitAt(patternId: HoshoPatternId, pulseIdx: number): HoshoHit {
  const hits = hoshoPatternById(patternId).hits;
  const len = hits.length || 12;
  return hits[((pulseIdx % len) + len) % len] ?? "rest";
}

function HoshoPatternSelector({
  value,
  onChange,
  compact = false,
}: {
  value: HoshoPatternId;
  onChange: (id: HoshoPatternId) => void;
  compact?: boolean;
}) {
  return (
    <div
      role="radiogroup"
      aria-label="Hosho beat pattern"
      data-hosho-pattern-selector="true"
      data-hosho-pattern={value}
      style={{
        display: "inline-flex",
        flexWrap: "wrap",
        alignItems: "center",
        gap: 4,
        minHeight: compact ? 28 : 32,
        maxWidth: "100%",
      }}
    >
      {HOSHO_PATTERNS.map((pattern) => {
        const active = pattern.id === value;
        return (
          <button
            key={pattern.id}
            type="button"
            role="radio"
            aria-checked={active}
            aria-label={`${pattern.label}: ${pattern.hint}`}
            title={`${pattern.label} — ${pattern.hint}`}
            data-hosho-pattern-option={pattern.id}
            onClick={() => onChange(pattern.id)}
            style={{
              padding: compact ? "4px 8px" : "5px 9px",
              minHeight: compact ? 26 : 30,
              minWidth: compact ? 62 : 78,
              borderRadius: 8,
              border: active ? "1px solid #10B981" : "1px solid rgba(16,185,129,0.55)",
              background: active ? "#059669" : "rgba(6, 78, 59, 0.55)",
              color: "#ECFDF5",
              fontSize: compact ? 10 : 11,
              fontWeight: 700,
              cursor: "pointer",
              lineHeight: 1.15,
              whiteSpace: "nowrap",
            }}
          >
            {compact ? pattern.shortLabel : pattern.label}
          </button>
        );
      })}
    </div>
  );
}

// Hosho noise shaping: buzz=true keeps the current harsh high-passed chick;
// buzz=false low-passes the same burst so the rhythmic gourd body remains.
function shapeHoshoNoise(
  n: number,
  prev: number,
  buzz: boolean,
  hp = 0.72
): { sample: number; prev: number } {
  if (buzz) {
    return { sample: n - hp * prev, prev: n };
  }
  const lp = prev + 0.34 * (n - prev);
  return { sample: lp * 1.7, prev: lp };
}

function buildHoshoWavUrl(hit: Exclude<HoshoHit, "rest">, buzz = true): string {
  const sampleRate = 22050;
  const accent = hit === "accent";
  const slap = hit === "slap";
  const duration = accent ? 0.14 : slap ? 0.055 : 0.08;
  const numSamples = Math.floor(sampleRate * duration);
  const buffer = new ArrayBuffer(44 + numSamples * 2);
  const view = new DataView(buffer);
  const writeStr = (offset: number, str: string) => {
    for (let i = 0; i < str.length; i++) view.setUint8(offset + i, str.charCodeAt(i));
  };
  writeStr(0, "RIFF");
  view.setUint32(4, 36 + numSamples * 2, true);
  writeStr(8, "WAVE");
  writeStr(12, "fmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeStr(36, "data");
  view.setUint32(40, numSamples * 2, true);

  // High-passed crisp gourd shaker burst; slap is shorter and brighter than a shake.
  let prev = 0;
  for (let i = 0; i < numSamples; i++) {
    const t = i / sampleRate;
    const attack = t < (slap ? 0.004 : 0.008) ? t / (slap ? 0.004 : 0.008) : 1;
    const env = Math.exp(-t * (accent ? 22 : slap ? 52 : 36));
    const n = Math.random() * 2 - 1;
    const shaped = shapeHoshoNoise(n, prev, buzz, slap ? 0.84 : 0.72);
    prev = shaped.prev;
    const gain = accent ? 0.42 : slap ? 0.34 : 0.2;
    const s = Math.max(-1, Math.min(1, shaped.sample * attack * env * gain));
    view.setInt16(44 + i * 2, Math.round(s * 32767), true);
  }
  return URL.createObjectURL(new Blob([buffer], { type: "audio/wav" }));
}

function computeFrequency(
  tuning: TuningDef,
  rootName: string,
  degree: number,
  octave: number,
  useTraditionalCents: boolean
): { freq: number; noteName: string } {
  const { freq, noteName } = computeMbiraFrequency(tuning, rootName, degree, octave, useTraditionalCents);
  return { freq, noteName };
}

type LoudnessMode = "normal" | "loud" | "max";
type InstrumentVoice =
  | "mbira_clean"
  | "real_mbira"
  | "timbila"
  | "mbira"
  | "marimba"
  | "balafon"
  | "kora"
  | "guitar"
  | "rhodes"
  | "synth"
  | "steelpan";

/** Fresh startup and Factory Reset: Mbira (With Buzzer), with the machachara buzz on. */
const DEFAULT_MBIRA_VOICE: InstrumentVoice = "real_mbira";
const DEFAULT_MBIRA_BUZZ_ON = true;
/** Fresh startup and Factory Reset: Nhemamusasa 3 (Exact) on Gandanga A, with M1–M4 linked. */
const DEFAULT_MBIRA_SONG: SongId = "nhemamusasa3";
const DEFAULT_MBIRA_TUNING = "gandanga";
const DEFAULT_MBIRA_ROOT = "A";

const INSTRUMENT_OPTIONS: Array<{ value: InstrumentVoice; label: string }> = [
  { value: "mbira_clean", label: "Mbira (No Buzzer)" },
  { value: "real_mbira", label: "Mbira (With Buzzer)" },
  { value: "timbila", label: "Chopi Timbila (Wooden Xylophone)" },
  { value: "mbira", label: "Shona Mbira (Classic Synth)" },
  { value: "marimba", label: "Zimbabwean Marimba" },
  { value: "balafon", label: "Balafon (Gourd Buzz)" },
  { value: "kora", label: "Kora / Ngoni Harp" },
  { value: "guitar", label: "Sungura / Acoustic Guitar" },
  { value: "rhodes", label: "Rhodes Electric Piano" },
  { value: "synth", label: "Warm Analog Synth" },
  { value: "steelpan", label: "Steelpan / Crystal Bell" },
];

/** Selecting a named mbira preset also sets the machachara toggle to match. */
function buzzAfterVoiceChange(voice: InstrumentVoice, currentBuzz: boolean): boolean {
  if (voice === "mbira_clean") return false;
  if (voice === "real_mbira") return true;
  return currentBuzz;
}

interface RealMbiraSampleDef {
  id: string;
  hz: number;
  asset: string;
  b64: string;
}

interface DecodedRealMbiraSample {
  id: string;
  hz: number;
  pcm: Float32Array;
  sampleRate: number;
  buffer: AudioBuffer;
  startOffsetSec: number;
}

// 10 verified CC0 studio single-tine recordings of a real Zimbabwean Mbira dzaVadzimu (VCSL)
// Mapped strictly by measured fundamental frequency (hz), NOT filename note labels.
const REAL_MBIRA_SAMPLES: RealMbiraSampleDef[] = [
  { id: "mbira_real_01", hz: 124.7, asset: "asset:mbira_real_01.mp3", b64: "SUQzBAAAAAAAIlRTU0UAAAAOAAADTGF2ZjYxLjcuMTAzAAAAAAAAAAAAAAD/84TAAAAAAAAAAAAASW5mbwAAAA8AAAA9AAAugAAIDAwQFBQYGBwhISUlKS0tMTE1OTk9QkJGRkpOTlJSVlpaXl5jZ2drb29zc3d7e4CAhIiIjIyQlJSYmJyhoaWpqa2tsbW1ubm9wsLGxsrOztLW1tra3uPj5+fr7+/z8/f7+/8AAAAATGF2YzYxLjE5AAAAAAAAAAAAAAAAJALQAAAAAAAALoAP+qL+AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAD/84TEACfMInghQVgAh4xjHGMY5AAimOQAAebm5u+DQ0plJm5uf2GhuO8d47ye40NDRcoDwCIWD2BGCOYADgTjrtm98G5+DQ0NGSSw8DsOSbm5u97GMqXpm5uTDQ4qN4IYD8dagIYI5PuGM/2MYxn/8MYzZXN/DHv////YzeaHGf///vf+xiBocp5oaHKl73//sYzYxn/DHvff/ve+/9j7//////+GMqUDjAxJqhQ1aEASmz0hALsbHTyosBvSOXz/84TEEyxa+uLLmHgAfpIlAErh/6H44ZETgQ1TgJhyvSl5tbfvo8zXW+9QNNsytTFbHsm32TkQhkj4iK4tEJYG4Woc7Q5Wa04q8a199wfW1T3XVpZfAi/Wl2tslb0xNLS9bSbkkmXEesSJamv76/pTW3ufLXf9b6zLiDf7m3D+fj53rf/x4md+l4Ppauaf4tbfxCuMF2pgIig+c/KE0Gz42zaWeExhbgEYLG0VHvYGSQgAzBIyJMZTDFgTVjRN43j/84TEFCWh8tpZz3gAxmwryaxCpCexq414cNziYkiVzeSEcxyq6FH/ruDTK5B+Gk3o5hYFe6SyF4Q2dJwYj5Xbr74+oclbVkq8jT0jvZ3W9Zn/3b6hxX1ryzYlvrMaSfGIDRUkBEg6Bwyxoo8gRHh9h5yDCzaxINb9aXTUTsAY82GJhk4fHJtFlbSk1oenqtUdxgn+VCrCxZ4cb9LY7uvqpcpJmGRGtpt/uW8NTRdMcP6zpvldbi5q/fQM03Bn15X/84TEMDDULsYAw8z9SsQDu2RtXut0WaN76pUq1uOpSyZeTQbyrqNLhlcYqsjvrq6O5KheUsBuQ1gQuzBBYnFSWZHZ1MqjgIHnGig6jxJ0AtHntZS9dsKNgtLAGcNQtS/OSSWUiWXFloZ4oHqge5mINyHbxja/v6V6eo27zlotzysxFzMmTdmVTcy7Ov/vbP69Va0Sq02d1tLKszpFWyOR1RS2SAIDvlg7p00l/D7NeYtY4V7NrYUC1OzT7tc7l9v/84TEHy3kFsIwwkdx3vG1h8aocMuVu42qvMMO83llag1NyAMLkjhCeC5sXvoSNolEjzJY0nd8ZbEsSSI+VwUJEoFCkyDUFkD11iU+QrwWELJKClTpgUl9RIGkUUaVovDZedNW2yqYQYSPtQwUBSNoyxVUohWQQJ2DnR7SytI9GJWfLOlTbBLuEBnEVcwwgCWG4wMmHZ2VdEvAZNJg6WRCuTBJpCW1GrYEBH9KhWLPdV7T1+VamU/luhyoBhDfcmr/84TEGifawsJAw9LRxppNbrCi4jPbetp7RsRolvi2NZm1KyjhYN7GNoEyCTGM2eciXnJWvOaqE80rEFmmYH4Nd6fdBqZ1CypMz0lpLCI1JeRZ6VOZqlF4Zj7z568a9VkadHWmm4ypZqORldblbnjOTpg1VW32O360X2fdZ8efjB1X8b3Fjc7eLu5prChPBf0yUUoOaAQhI35UO51i92Y3ZrzVqcu4fygEImgZ1p+l7vHVTKvXwx3U5jugv9oYrhn/84TELSYDTr5IwkVw/zfMtfXxZtajMFVXNmjEppW41J2XNtEsklyOEKVZkzhp44QF3lRHgoVnFgrs11IJo57eXNNeRLGGxVqvs6z6VHbY+FqMhtJQ7IYz8tiJPMmqe35t0be7qpVGOAINqDgnrMutTaPJTTkkeukJygQkhx6WCt/b13Pl7s1flX65dlIqVoOVPutWy/Ia0Z6iy8FO35W0Z3e+7PWbqMJqds9XnX952kq9syewPQwsypbjMoXedff/84TESCXTVr5Cwwr92qsNRuuV9qrs83C5A/1nGloCFGjkE5Gqoqwmilu8g8W2q9HDtBrmso5J3UjKhqO07rOn/7/1M+r1IPEd7o49/FOYGzIfd1HOTnBDr8fvKqoJWgZJGAXCWMJVzBotF07q8zWWGAymvoFJRJRvB0FNdUHpko/YhHTxDbRrgvFoHnlHFMDUkd5cNMx21IMYyoqiXlhz5UKeOVxczF7OFZaz2KubQYzLXsNmJUPQg45Ifh+RYW3/84TEYx8aBr5Sg9BMIGbBIDpW0knp6hEoJ68NIalmxexdVaHi0lUBug0kB10qJfPP79fV7Kgi+GV3fagiMv6zUuTXPv3DooR0tCVZGt27Zq8xOFWIovJsm0hsn1v5d1U4epLkphtzS10VGj8QLDy4iJGyAYQkwkNiCL3MZrc2dUEhFQQBHYUUKMKZV5D2c6OWFs4hZrbk5H3OQUurG/00XqjK25UOjslDjVYVe05h+lv2+3eDzcTFWp3a5i2qASb/84TEmSWLYrYqwkT9gBWUHLZYO0PX36mEhsPQt6NRf62qQRmeTMppKhgnOF1JeLS/Vih+lWqrYTyOxvAyjc+7mYk5efsXTQ86IEApxnlrRjekanA80kKAIEC6RckXBFpMWXhyyJrLl47otfOJBketQAB5jmI2qSGHAZYx5cRN100VxE1SDxGlRV+kY0rGFQnFXBouOcOXTEFNRTMuMTABXAUk4SkVNPbp7Em5HHOq45XMKohKs3IUraaV/zpyWyD/84TEtSL6FrbiwkzQo3STddLUMfu+sqEB65QqGVFys4qJZBEV3qMoD0SYyUQT12vYaZZiUodXspE80z0119WyTWLyZbIazym0AxGAhZSBULJKKNNNirglbeMB83Uj0ute5hMTRkTm2MLH1sMpe/Lqn0M7UgAaCA10knJhtbv1ML3Jhb0Xym6GpHwRel3QRm1atdocsqamxT3QyevdyftlWvedcQ2cpaSYsOXakB2JU8wTGcfgfeQji5VHMhphLPj/84TE1CH5/rJAlhIwSEJIrWkuNDK8CwfCqE6wSBDHgBgeGoM6JEASlsB76syIBWSIQlHdl+rY4z18ppOcf6sw57TyKQGnHFQetBTF1GW8ZhadsyvijcVneJ8FNn/fXan/TuEHTmkSZ7tpkJgfSsMO/LZ8/XrwlT1qUobMztF854gAyAQgYbKjVa6+79epZxmoVjMXaG1KgoJV1k6dV1r19StVY6WK2m0zub+Wi/L88vXPyclg6vj3WdbqrWqUNJf/84TE/zADYp4gyw0dgWrfPhI1tA5fq8vQK7HZcFLA2CQmDIdUH0CoYtkXKuevAURiKBuKrnwZQ5isKjcGE1JrJwx+TcjQGyxVo+y+FOpXbzPnOL015sbC7ue+6j9z3V1cs2//vpSfqty5VWR/886WVML//v8mJVIhM4GihumdRQD4BGDhkSPTZy3P1KkUdxmEH5ZYVs5gV04mck7MW+3c8O19m77aKeVjcfJ8sdsTa0ZsNSPzSzPOOoeKBE9MUIH/84TE8ixriqpAwxLdYwQgwVFLBGTZi2FyJAKiInD5IGBUNhUnFA0EFTyM0RLEqcg0hiTlSEww83iObKSeaVR5ezkEjtX4xBRAQfUMCjmsD0siZ1OwOdL2LOzn+5m9J7SwRz1lYKSciXNDCCJByy+VICiz1rlOPPcpAOgGQP+VFpZXc7VPUuUkEQvHC5NVZaXfSxyjN3HO61eOFlycrT3J602/tvMuQYnsuQ9MXVjcDzUXLa1evKtOlMCoWnSCkK7/84TE8yrzhqZAwkccVgqfmza9bSE+SLHRrGkRQVM3kIIFJkgniZIT0asyKgrJQMA6MsPj0kOhokKJqHjcWlVEYWa7MLo8pqvaJr9bZfFzWYfp3d9cd3dRwk9VxFTyxFHJRo0X6qOlftKscOd9OqHrkjFvKmCqRykDwgO3SRcrJ+vfwuXOTUH6udmaSOimLW8JT/9zpvOO42pZTz214r7Gs1iQYV3+qtcrkyMzpngNrzaki7QpiZWF9pUqVXJ+GvL/84TE+ixzlqZAwxD8ImomEGz0dtjLDysvT+LlDNGMvv+zH6criTIyiWMSCV7CrERKPGERcNjjAVtYjFIRKvhloVH5RM1JhAwlCJJM0RjLesRrakq+eXJ+xZkqzj9xjJw2/SX374w8qn5MptTyWPjPFObTr7uu1LelbKV1U/ubG/v/u4ZOWRvb7/kthVbrlADmBiDXvlhKMd27bp7ly5QSLGY3VrWkcEsr0W3Y5vveat41jtWPIJdWz1tyatwUgWT/84TE+zJ8LpmAy9L8BU+xXW0aRcWcP0b9nLoS2JKZYbDiYE8eR3XQwsIzGyphMXBpKofg1D0ExGG4cCKPiwqnCkTmx/ILR4dulBIpTwuSvfl9+O+MsVqzixAwcx5i3RpBYiFY+dGHRWpxTB4bYoppcHDLHxKXVenT98KkGTQ+2HSMGMAqWePqYyjziSKL1Tqevj//TqiFRV0zww5Tx9UA6k1eYFUaiOVft6tGr+oV25hrKVEMqDdBrufOmloIL27/84TE5DCL5qJAwxEdjap1r2rLNdr8G87DR1ZY+fuz0O5e02rWxqhnhuTlsNiyZIUeVSw2StuickLRJEd80DtIU2B1Qi4PlmlbzKw8CAQYAV4buHCiQQ1gNTHQxBx0CFSChgIUAMXCrHD4uMxO+DCBmXvl//xulxihMtWkTMOZyIzJewgRGAmNFOpZWlMBBcwBbxyFABgFaQeVSwkoNjd1XuZd299JnWoKvE8ksLRdYzsZ5K0ElTy4cmmkTaqzjV7/84TE1CnjiqYgwwb8zl5VcuR4MlPBm1SpK1Wsod1mKANNBMEREuQu2LpNxYPqCpG0DdBgCJd0HQgF404VFQdApc1FEoopBVkZCnSK4xp2arrVVJpijpFQ+iEpyqG3G0HLQ1/Vu+u7Zrn//+PaOdv+GskFSeUBonQ8GyNWA0gZSwCO2Ne5GRT3SQ2TL5dH+Xrk9nQyLf2qSMvCQwWI5TPfy3nlX/HC1y8/2ON9VlZK4wkZ2S9PiaWJmjBVc00iDAX/84TE3yjzVp5CwlDc2kp69JgiRnKENCIMj4mUJKyVEKrLYmQgyoBQIiEE8GiWm0DkpNDC6iBQhRQnsdQoRDG1EUlh+BuDE72NfW16WUmqwaQRnsszdeg5tkQcbfIi13s0v3TvOz9DDxyokg7AoIIDPI96GBExFMyKWzn5KcjX6f+LepsBgwMoWVOlPqWA7z/00jtXXvyrR2CcMzYUnHIJV+ept2948lnpJLGRwqkPrtdzTlNeo0yRIUNehn0GnJL/84TE7iyEGozA0kc9l0DPxwUSrPUISwyPQKCE+1A9RpWe2YPoEKIrSUTsvQ4lOS9A/EZoFHSjcRBYXEEGwGqHAji4SBGLY4SvZJciQet5EwZUm2cblqU/KRbLzdtbs+8pxcdz9rUfDc1C/Wh0osC5AsHLyahQ1q17lsp63/74+/du/iPb4j8rk3EBxF2Tlg0mqk83ZnOz2d1z71arNyqChFkrFjKuZb/LfN/otFIiOuj5Lbifu9Tr7rRPabaxpAr/84TE7y40IomAwxD94DiB9k1atGoJNMkoMgSfJVKV7aSO1DEpMBcKEcmDzTIWFRMekiI2E2mBWkQg9ZYDhAStoI4FopbUFenAWQpYwiBD7DMgw59tc2EubE8pFVhqR5fOx7/9ZGKMYLgPcKxDZqKFAcPNOl2g7kReG0D7MkSGWgGBAA/NISOlK2cFzsf7Cr8rc/eqCPSqUGfEPUReI2LGVNbrVpqzs5nSDFFXGy7ssT1LMRwHThqSkdSR57qZUWX/84TE6So7bo1gykccMQ2KLD1cWn/TIZwVyo6N7FS10rUvyevVsuojWXTkpU+Zwn9FpYqVTipSW1bSE8gmKs0RpiwcnhzSCB136zhwTyLIWh5s5BBRGjVdBdmskEsagnUkvkTrbLPD/727Y3fNba/07Wj6QHBJiTQMTI+zWZ5jfXZ8mdfO/7Oz4z7/M+YxmizWDALCRLTyZD0otbuzk5nF7V1z8rGUxjHRD1SNoTWN0dk9sKjlV6LYRuE8981q6Br/84TE8zFELoGgyw0dpCcgR1YLOdqhdMzMynjhOU4y1cdA9UoZisCCIR4fyN5JGKMHSI4qOJyJKQMC9Dxhg93EyqZNvFvPzaP3CL22nNcp3vya9MmP9KXq5+/vbR/YkqY79HP62x1yn37/8Zkf++s0LnGpqjAvuqOJk72oLfJ14bkd+Zb7nJXEbsNmVuNPyDCNUl6lmLHL1vR3snKdxa4yvrCx/5yEulcpuW9bI8lNxg5IEBaouNS1LHL0JW+Vi6T/84TE4SUSrpGCwZDN2yZmBu69aj6N5x5zVcZfk/Un3vR5g+qF46tHRgkEBG68Qj4bE0+JtTM2eVQNRQuIQ0pdhRaGsQsiobFimLJiVii4FxFlRGWSVg06THtJi+p2u+uxvBESmQ1CDMiG0uzwIQxVMmjqgbS3/1skce9y0ffFxHW7aXJa1QGCfFSBEpWkdDB0ORuL5wWs/s1MwHLnSMTgaejMe53/+zhWtzlS/vD71NeVkGR7X5d29TeI6gMzBqH/84TE/zEMNnxAyxEcQG/KAfxZ6xSx18gOySPh0Sy0c69VqydY1a0Z28sqWC4QCuOlbHZgpM7mtqHLalIuVKQhJ6wncPrFD4zQKM91Of1t2H5enpenvh9/dSXcRsU+arAobsCrkRskN+7+Zm391nOLuxi2EaCVcNdr28NDzLM87N5mnP3uWokQipcXcgAoBSUOpIUpykVB8mp6eXzUtY9lKrmVqYBvlIW529hP0/8xmcMW60qtSrMV4qu355Q/7TP/84TE7S4sLn1gywc86QtQP5jb5fTWbKWQXYYTI5NK7vmqd3Y9XdxhgQMTbuM0m2pXJC9U0KZrjQoERDyQlghmwza2NfPvDLNOZGaiiLWbyNTrus5rLan+f9+5Pn25deCnMMrZs2mZF4hpg8b/f3znu98OWVpQW1UAhD+zxKWNlUdNCYcidHlQv3S1ZqCMIBMV8eZk8M5ZYcrXK97HaneOJ6DNY91d1aTW/R1cM6pFbnvH0JaWnNm4kTVI6oTMQ+L/84TE5yebkopCwkcdMXJFtqdXnk8f0gUn7OrIaGpeXI9qX61ZPjteNxO4uJE4nko2TElOuWlTIa37sp5uRWB1IWqhmYGFDuLLaOwMtDeO5nkdFOMfP8zcztKnr34xlVekMhjI5wuEzAqfJ0rScMX6qomLA6oIkIbkxUIj26IRZ5H7fevfoXz3hblE48YApoVzF6XUPMZu9jLsu1scI3rdD+6fmVnXO451rfMJTQdh2OY2oRYxh3GpS2o9Z5duf9f/84TE+yvbcn1gywccoGat8ZHDlVEsoTYcUS600W0MrNiQH5MJ6zGRJK6Y+NVRURHZ2+jMlAcARPBNIFyvVMaKGV9tu2+tatfYTr4FtmGWIlUC11Z1UJZC5CNUiDDmI6mRTGEyoio7x/aXQ70K7DzEYQEcaGUO5CnZXoaxWSy5mqWf91odIwxXYYKnE3oDgQobipACTpU9aTPo+9L8EvPncuwXjGjIMHoqKJf9XHDeFX/W348+WJnIIEKbd7T+Xs//84TE/jKkOnTg0wusD7smvXP5XKLQ2wk2xS01lyETVKxc65HdhAQyTkqdOmJQqthqoaL0LRygumLykmJEExUljySMzEsj47qY9cHW2o3M3oCziAgFHZojlAUoQETkViIRjkeEUcbZEZUY5Wu+Z7PYlHVH6Ms0SMOLGF0duxR0ZUQX90qM3+1en9xosIoAwkZRDSZI1Wl8kljzyWW/QtnpO2I/bbIIZjKK9aW2t6w1XsWcqDnKbm6+95x23dN61jz/84TE5iyj4nmAywsd0eirw+Vbfd9bEWHF7ZA3Cj6rvJ6N8DuEC8bdqt68+3t6+iwUk/jkxctOLyAmNLbcuX7fKkcw0dTJfUKUEBUXYVtlULJGhbg6xe+JrVrv09f71fRYO9VpK31g2hMCNntRwXcc6ndtLlwo6RVeZFVx6wD7ojeZV9Vbar/cwR33eUbTl8QrIQowAoAZ2gRtZI/qnj067kzO1Zt15S1ugpM5aNHK0T0z//9/Dta9k30s0ssmyqr/84TE5i4jznWA08c9/a07uZl90wmrG4imjDLs038R5ucXiMtHodabT511yb7l/bK19ZR+eO5ksKDr80xao7FwWQLxreJttO7ocVJjp+Igu6mkNmKpxnpecHGna7SN0sZy5KdlemrPXar1RdlJYu3rv19LOlWdqO/7FKOyi0AKAGIxdnTVx7tQNylsLgGQ8g2FutKOwxUZ6VbqmNNKct91SUkzn32L161TOGIwWQqm49vFDp0tXCDA0PK6BvoFpAf/84TE4CdEJn7AwwsdKtMVYI0s8yQA3HYaKxpOUF5/jR6YGI0FBKilaFwZH4mnhk8Jw/tmwFHTuBeZtJDMAcluAgB8QqRrHTpSzVirL4wcOUWMVWFXce6xjNBpZKniEIMW1PcTGQ0DjktxESbjqONJloWIioGTWh5ltRRg5GtDrl0uKtn4uuuBi12/ML2s6QlWOEVGDaIqUBSgBmSSACY50OKYHleSZWQXCCfJ3nappficTEVcyKvvN6xnCe8B/TH/84TE9jMUMm5A0xEcbVjoYleXrVHtnv/rGdMiFlh9VCSq4q+64lgvSCdquNkmup7pPDAjKXUpQ4reTgkIPEryHrngqMVs+c6L6Tudbk3eroRkZLcQoR1ldudSx0MCGaqa7zvZs/8MbRZD9vRdGeutnV1kdLulmp2GaOklEACACR0PTLAx76mjnvdekN6C2WWmVTNPadIReJrUses7/mspVb7lXWZaYR6lci+xqOMrH/X+eNpUZsqfMmvtuWok9aT/84TE3CXsMosUegVVWHbfl7GWsSGtQ8xvV83bcdRY2mdhXSvgGErmxf80iXVWZ1yvrpjirZ0Q1YOaE4lCuozpSpx6mHGFeFdvyQrOQYNigaQyDqPBk8fFi46aoP6PZHOpqqRHNYTQOiobjt4SapuIi5qZiJWRDHWIVGCyP93NzVfb3FPPbqy6yPp+l7iiP4re7GIgDgWrSynYGUfpYhnGPkHJl+oamamVWkAqEWLcps1rt6x83dq8+eg/R1euHUz/84TE9zJsNnLgy9EcM1pMzM0liGtkdrPzalvbet8OffqENdHCu7tszMLFf7bI3HteSRvpVsEMGIoGGtBFDqCSziG62VC+w+PDrxmr+Cs9LRJCxdQMZzHYSEKERrI4uindBwaFyMzPZEVmk/33UqWe7AIE3jUZpSqmIEQjXvRk3gdbahARgBIK6L+qrk4UamPhUYkGDYU1cHkrUlK+oXrRppnZrWbeedRTCkt57MzOHVTxKhNw43Pfv7WjVG2PljH/84TE4CiTcnpAwwUcpxfBC49TVEc7dKhnJx/U6nHqmKsHN+qXbtj3XGXXOKxb5U05EaxLgodZvE1I5VsJKiEnXbtRiM+QkMwg1qnYGBwBDgrQylFDqCIZ5OyqMQg2Ys/J4bS9Q+QqRnnaSuuo2v+WdbP/y5mcyIdbL1Cz+0v2ejUADAIIDtwUxAPml+V9oD+Szr0upDcsm8co+YlY0fOPHGmvQ1N/t55zeOfO/VbNqq4LZuWvPfkbOWelkx2yfDH/84TE8CwsOnLgywcc5A7KKX4D6rL3Sc1et10ONZi6K51DCVFq+DVClmJ0ukthMFr5cJSxaT6QpDCtj9tw/QegF12Tu7qKnkZUyzFjxdQoq2PY94bVTVOKN3o6cYo6rKinYbaLEJ91prEpt3etVjpkY11/zW99cV99+Ix5Q7CNUVA2CsLKAAoCb0HQddkA2VMQxfa/I34wfF6WDtPicrlUaBjxMVSxbPf6tx9ZMv+4vvaD+Epup2WWzVbaZ/L9Wf//84TE8i2b3mpgyxEcr1GFc8odX0W9dxtzFWIcq+p3v98TlbvzU6quTLV7Du823SVkZYHhGuJM2B06XpkzMa16S/7TiAsiSPwacJTsXRQiiRxwvHpCQVVcJKMVfwQhXJgVjvGutP29Tq+UpeD3Ow18uGf+f/656VGQaQzPshe3z5mDOgDAVDiEspU3hKqXxWC29fRyYdaSvWloa0NRqcCsSZl+OdfaNVqWCE/pPu3b7NxXEEsjEsFJEaoyr3WtO2v/84TE7iwkOm5Iywccwy9uOZ3JG5srt7Vq3tA+o6HeZ/813lq/G5i0rPu0tHNI0zj/4rPHlDlFJAnmxrjKatILIiIDU4nX4qtrr4pf0iV8TzStmdRnUGV5Sm9Z3Dy9n3LeJpcQBgFQrwOb11yFMqXck9S3Xu/kL8vpaJUhi0Keg92m9vqqAIBnSM5YgQHtduSN75im5JZztagrYxkGlRZnoNjVi3ZpaRM9pmpm0/TNDoMjg6Tbe66ZmemlbTSkOxf/84TE8C0Ssm3Iyx8Z89Y8W2nPYm+c0WbYxtPn362bjtWKtWMvRQ+9z8Y9Y0hoS/38dExlJDjCkvI1Q57o4LHkr19cF5BQ7hJ3KMMBkiuIUtuSiKRLv1DUxKJOT88/nySH8zyJ9MggEpxc4mg1DgBDBc4goK9glNUACgEMYYPDQqMUfSD5e5sMX7T1uxD0GX6tWSiDVddSV1sc/1ddGvhbr/rNF9TUUKFRmJzUP+/vFoDqmLSyx9baoDJD1Dh4jxL/84TE7ilranHAwwccsS57OLp5JiJm+d6zFZMarq6QWmdsaockLa+/QyK3wImFRRUA23DHTMBxP25fWxD3M3I73UO79jfzmsq2wOUJ7ZRNkojITLIoSRNSnpJ8tY82CrQTW1y3arn92nlHtelU/8ZZm8LILbP//HS7N39W2sRXJmrzG+//W3N/mbY1GdUADgFIpAcFB2HEX5XjL5fDHc5K6nXqu3dVkFEYr0W3fx/8Mrf/M9M4XBzWCVa5iqVTMzP/84TE+zHUMmZgy80d+Wvaq73rb01/ZjY1Uv6KyFHdzVnRfavu1q9mdChIzu7N86Cj65f2zA8ceB0jWXH9jtOvufHh3FFHAxtsEFkZCukc05yhg4shkVUFmEBo9iLTGGOLuPKz/azbMxEP9F1NZRQhbd2dltVLOVklVBrlHNGy33hzSgAIBG+O0hMWLICDqN3IPeyPT1p8YRdpsO0cBDpo9VLTV617uHyup+W/5rdR07FPEalHNZz3///+7NTdmEb/84TE5iob2m5gwwsd7Et+htxGJP9XuWaGj+5OyWYe+vUt5a5nTTeVitNbz1e+ek+N2x38bcxOx+xZjOo9FaCMDIo9KvnH9u2IhS00jiHKem7Xuz8vzeyYmneM0qXYSxYHOF1Akgg5o4YUz+7kOVKJOkc+dtq3bfO/Kqc3M/v4X4cO1lf5kfLXG5kds8M9ZF+Pj0Wq4q/sEzxtABgCENZBElhEUnEmuZWpfUt25XDmO9XOcXsox3UqkNfPk0safej/84TE8DJr/mJA3g0dL2QQyESQcKCiVPL06l5e78lKJleT8dp1AbS64Ta9cg9Z5EEf2i+rRKM1u6ZIg3zUtTTJI+xWcL5qbqQN6TJmyDu6S2a9nUYKM1KZSWi1AyRUh9A46TOizf771W9fVvex5f/tfvuu9NBJnUyjB8nwyTJKCNAWoYcygejg6JzcC3IP3JYRew7hVhkdxYjhK8qtnHW96lPL6hxW+9/uPTWrPoGqx495Y8rbdLN6txFexWR/Lqr/84TE2SXb8nJqwhr88bmRrxduX0FHtqHvecQ/9t0Te7RijgONrZptivFiSRmZwTOcxQsTjtXLO57UTWq4xVxFKlpcPVqO3opFGcmmoWcSQNsgoredlkxoXY0fsbPTlNyiR9oFbD/xtN22t8Jrif4qOXj4iFM25/SLRLP/vzNz/OfSOmTceX8F/O+997/qB0FaWAAsY2E2zxAo/KKXc9yRYRGTY/dq8zR5Y/Yk/MuZ6XYyed3FTJoZm5BouKOg6aL/84TE9DCEOlzgy80cfw8Wru3H20WuyjD5EE4mKiP25tH6tAlEw96HzzKixw2OgkdwT5igaOYHGNTjlEuG7F6ZGKzafTUmlqQsg6U8mzL+ixoYom2zOiXDc0WfRTPLs+u7dTbWdDT0VoXKKvr8xtpva1K8xWfWySbtc63B9CnVAFgEIBmlIZvC8QS/hwBusDMVpU+42ouohWm6teXRIQLkDozD1WXYd3/452cO/eqat83vu+6pM7uP4XabLO/lBtL/84TE5SjcBm200hr87yx+XR57rs12RWZ+kxi2ElkExMY7pd87S9zsYWcNU0bjqnrEF0FTWXN14zUsyvDBx4q/Yhi8sz2QR/GSSKCIej8WfW3O/DMf69sCeCjibexhrjWGiALhOPyyQ8c65QXNcPDGqsQgkE4s5xQsI1tzMTwvE93ta/TLF04tOAtV3XH15Vrymi9LQ4ZbFRj6sddS5kz1r1RKKgBIBoXAV1CScRghYW77oP86/IVlL1EL1PcrY1D/84TE9DXMNlZA1hEcGjlQX41bvf+X3r+quMe1sy2tJjG4mtWxvGdUvTKOh2z9N+o1bZZPH+cbgprWNw6/F66zH3b0n0pEDeC5R8eTHte2L4N3GBAEtI3a1nqjFHI7Y8N5dsvFsJMdBzxZ0iB0GqJHGmUosjlGskwZMr3Eg1RYoobmVt/TLf5WsYgjKBbJ3TjZ0LS9zlkc/b8o5r96KBoAVgWp4Ads7HjRgM1JNdy7czdft+YBVpzxuXPjIhRRJtD/84TEzyt0Dl5I08sdQst9SUPF/mRtOxZl9pY1d2HlPjakEJiPGZQ+KEEaMVx3BuRSVs9clUowi3FYGzQK5qtAsnD7LZR1AgBWLgFYHAiTZ4vMbCtyMPLHQQqCjh06asYqa6KKGpOtc8YJnq2ZKiaLRSL9Rs7ImRbpN1eyrKurZfQZklVWMHcjlLOtd1qzg5TBJYYV8VjEEhdNACgEh2gHoGhm4RFmR1Xhkb3zd+9SosW8M6tLExAbZPcq4b///Xf/84TE1CtrmlpQyiTc//+N6juO40K7Feb/6vM/jY9kPxr69dLEWlVdp1rGabPONJfGvn/Wc0pqSNgskDSFHxuuYWMUi0gth6WqPWHZlcwn+JVApnDZnPmqtPrUVrnTDTWuOUqXdi+tnHQyYrDhikGcyLkZq0/e+r71zTZlFMHOz0tes7NevRZ3T/y9E+5KAEgCDkABNFrDCgIKACGyXk7JWrSWHpa0keBZytdmZVkBAImDrzVf///t8TdRWLLEq9n/84TE2SmsDlZQ088cQtY8uwEhw+vPGCK/ABYNqh7BOC5mC89VbzCdbD3FMGjLBPlxNRgUjyKBqmWY1CqiEokFMCYJ4nC9HcT5aUK2Hk3Lq0lMyS0U3RWbLWkb0lKLikzarscLSbnCinPvUdUt7J0ENu6lbWetFS9VFaJggx1W60lP02o2qdrL0U3r29E0FrUNIwKCLgYfSl5EgBoSclxYTL696pEWKWe8yryQVKIK3hvX//////9a8K3rJeXT3Gv/84TE5S28Ck5S2ibcFdXgYjXohPtNv+TW86QUk89/1yakGrS8+oUa1sQ8/xI+iycct13PPfNkRq1bwW8z5KBKDGdMzw12GEZJs9IDT1mFRv9nJ5KYikEH3GrNY1FZp5hyCY9yxAEmkj3cUsps51sa/c9v0erLR6lVHdkVbXM5ru9ER69Wmtptea132rl1AYEuAQPBmAGZB+gDTojSPHYTZTOHSmHhNpwpIGoZUKATZnb/+p7LdrI23RYzUjJ9ro3/84TE4SukOkmI288czAzPTEmGXWaLMRs0T6qajZaps726PbWbbj57W2bg1piG3srM5APSIy2tUaE/LFNOiTRS2p6Y/cVlUioHZwQzcWNLzzBQbiohaVmERSyvRffdE003SQz2Y4yOJniORKjGpI7nKbVtFmhN6oAbhWAGFgsCYIBEaxZIeyLaGxEHKrJiYpMkxFRug0IoXtJpav/9JLX1cWvmtYkuqSvq99nxnx5b8Q0Zr51E8yBjtsSFbyzV8H//84TE5SbbXkmKo8vE+v6mw4TQsw79hSTx7ESk7fcnSiVIWsWhN5Vw9SmdmCby2eg5hfwW1ltjvoNYVekE+rgp68UWA9lFRhgPAnUFhKsuOjHGD10dCeJqHKrSqpWlkdYc69u3Mxq3Y9p+fGDsTP9H+C3TWy/q/xZnCjVV7MGjUEI4OTSY6m7LVaWyvo9qgYcCJTamXRgxpRhQGiwjdQcj////+lxOIZ0wNvY3xDiXxQt01dWnjYUUZs1eJGiarV7/84TE/C2DojQIq9FXzX/rNhdGp9vodYNVpUsNluPDerpDng5Sa7rBUjYzsB/SJAR4eTKwusxJWODH+4OLN1LXiNMKLWs2Iz7M31mNmPM1tkV7AraTFs4lk3nE1b2xDifeKZxj+/vuDiff+fJe243xLIzZ+NwSrNJYDOUZFyMXe6h4AjgDaG1RAYUSAlE1JQ6XFTSYvIW5KdlYQnu0uos2AZJQKC2Rsj2ey9m9FHu7/0UVk4pJJJbrZGdElU9NR83/84TE+S7zligA4J7QQRowYNtilrLfmfuzqYTz6jLjPTna+UjL0TRAPql33DNEMDWFN5g+Kh3K0dG+gpn5Ba9Hn0OVjVWmTHmN2+Vrt3DlxMhrKQJWK3dr05L7UuTs3g/Pz/zfn+RHLEfflp29crvs52Vd2XVjAWJDHuaCtjGCX4dqOP5Tam45nsONKg4baAWlGhFIuULApGhAzSVZQ1qUyQxcOHQJiyq3rZm9Xdc9JiPW9USiXPnjpuiEH5QVhRX/84TE8CxTmhwg41jaLTjpys9lZPB0YTltTSw6BJrYSSJmQGExMTMoUbB4UrFhU0s0rOprf/J+ayzabOZcirlpSalmJhUyWWbchUfSRNOMKjtUs+kSsfCUo3G47fvrIs1/rwlPY5uztDUY5mpSS4zdkTPxDXKYm31bXzU4UsZPHBoHLbERZVVWYtkw9dUtWSr2lkNHMyBhJiiokVgamUKcZBpDIhhC5Z3qIxS6kMafaWpsyko9VR6G6WbcimMtVUX/84TE8SrroggA2dLdrVWEoAVKFVKlVxie1ivK3dDTWYsGp2ULXitA6AsHws3BylDB4ciqFOSYuSHvodKrRTHXTKsjBa2lWJqSTeRVmWihZmO+GdVJNJhlWpNKFaZmlDm+JFa2soPuGdalrJokVhuIaLX6+LhpJQwhoV/nfMobfmnkEXgJ2IKVM3SJehryIBQlhSwSlYkoSnDpeYsH1zE8AlErImEi6ciYk5sAxSTmwSLzmwk8sSdF5hJ5bXp5anT/84TE+C1b7ewA0lDVW3nWjVOidlU6LU8ui2vLVOvLVMtTVMtU5UtU41PLy1OqtmjcqnRO306q2cOytdE5ZuOidsyyRG5k5ZuNRy5yqNipOWblbOTlabhK503K2cOutnDtnDsJXOHbMTh1z60jaOVpsVtbLVpsJUxBTUUzLjEwMFVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVX/84TE9Sr8ObwMywxQVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVVU=" },
  { id: "mbira_real_02", hz: 153.7, asset: "asset:mbira_real_02.mp3", b64: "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" },
  { id: "mbira_real_03", hz: 186.1, asset: "asset:mbira_real_03.mp3", b64: "SUQzBAAAAAAAIlRTU0UAAAAOAAADTGF2ZjYxLjcuMTAzAAAAAAAAAAAAAAD/84TAAAAAAAAAAAAASW5mbwAAAA8AAABBAAAxgAAHCwsPExMXGxsfIiImKiouMjI2Ojo+PkFFRUlNTVFVVVldXWBkZGhsbHBwdHh4fICAg4eHi4+Pk5eXm5+foqKmqqqusrK2urq+wcHFycnN0dHV1dnd3eDk5Ojs7PD09Pj8/P8AAAAATGF2YzYxLjE5AAAAAAAAAAAAAAAAJANgAAAAAAAAMYD2WPpMAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAD/84TEACBRomAHSGAAIFCInLu7p7u9kBwAuAuAuDcXdA4AUAmBMG4jk8zfssMzMzJYlmZmfv0pSk3ve8z03Xr1/tv/SlO1eYGBgeHBgeRNmBgYGCykzRtevv+U66xYscpE4IAgCAIAmfUCDvBwMCcHw+AAQBAMeIAfP4Jh+CDv/4OHBPWCDvif/8QAg6oEFaZHmrRvgyPaoABUEhEQggHUORlNaMjUFgkXAWWtFvEm2AP5fgG7HWBgskkEQXXO45D/84TEMTPT1t7/mHgB0IkMEsXhGwATqgm2h8+tUVzE92mG9mi0aYavnvvgyRoF6eNR4Hve99+lNPNb+Ya7eIa5xNQFJVqUOLv3kTTPijhSm5Y13cFSzXpSeZrhxL+990/pr3UklmSkuK7g7zTdN0+M+X7fx9f334mvv+nhwta3e8Oan3/8xsQ8Vpf/f+MV1////////Smv/vW4/zj0975+svdwUOK5992QDuaVIkqhAXxCuGVpmfUeY08vjPmZoEv/84TEFCh7itJBz1gBn39sgsBOIEuszHbufL2IGqSaR9it1eys1BMJRsytG2KUiugckppKWPsehya5BD6meNWjw10mh1Q4y4SQmaL31L2unpRY6hNmh3Zs4P2crQU49P9z309m1ke96aKDJk9uqZuGNm1O5p81U22D0zxuZxMVTocecxz4m4axrbu/P5l59T3wnyvPtlRpt8qP9oNmoATpmIKqRJlA6QM1MJiyR08xmxcdJFCfE1KSCyNWr0t4183/84TEJS7z9sogg80d8vJJN5nfbprHj2a6x47fLEl1M+hOtwYMe7NIrHB45Q4dG5Em+qz8I5FNyffx9bmxvDZf6ce1szFBcIGqxk/DZ2ObTlezZFu3vrVgt94Mr+plbtJ3Zl8ukNXcmIuFl9aMn02tdRLltaGszIiUyi4m3d89m+FRBklOe7oIvdOmXUvbYuIvtBqeey7L25vfUk2Y+GRCnj/ZzsPapkziDkRPcF2w2i1hQ4mIkaJXFbTbuGsOGOb/84TEHCs8BtIgewzdilHXWavUreZlTbGPzb2llCcWI+aitBNvfPbqVKAlrRMerW/csQW8Kx6Hqy7JpjNhIElZVWcZQONIOyddk5kW5cASFdWzZl5V4a0VfFpRWIQXZcdJunEl/ZnZlCqLuelvz5sGnhVkSkH9I+Y9QlR7mFQxkE2Y4w2Ni+9/Fb1vP+eZtPbz7MrLOJVRUWUeCqVXL8NtYkjv70LzVnrbhxw9iOGIclYU0D618wSttmr9i2ayE8j/84TEIigz7tZAekcdJ3zcvUc/3e4oVq4TitjSbLCMhRxUdE+3ywwiukZChDLYeFRETNXsmeV89tZLHxfazblMggTcyocevkLTlkrj0TeuFOhSpiIZ1hTElqG2KM+/wmY6z2khGCbuxAusoJZfYDQUGJ0XgYggdXkaiHSuZ/YclI7YfCbElNZXuevkjcLs1K1DOK4GPvfgyVxVV0xmFB1r28HcBeQmWCrI6QPQtRqw6MHTx1FVSOU15tUcPgtKGQ3/84TENCQj8tZIegcdMG8RY5UH0QByDCxDLg8OReHSd2ZGMy+IiZkmxKUNmUEJs+okdcVBPE3nR8KgKatlDzenD9MyvEnm1M9jLWmthGREZN+jSrU7pKs1x0/5sf/1a3llkMwTZV/jT4HFgnyDdTUKaklBuatDbSwHgn1JCxvLx9SLDoigZzg52tRbde7vLp/GVlx5y43CrrG1ng39BbmPVKqcJGXAIiUPFATjCRCooWCiZA8FoDIyPaizZTdKKSL/84TEViPzvtroeYbdtQctqZiYxTZU/Teu5A1rosT/O8uTTflshBkIibzzHIXYnHEXPPbyaz2USfSKl7ZCrre4xUqoaciOmYGak/IhikSgR/yvzdLAstxfE6xYpG2/tXJaG6VQe6bSKSd+/mpetM3/Gxt9/bZNzmYyN2RaJrxmLJcpFx5IDhMTGw7UoUAxQ6mO1CiwaRxhbnEEiTjOxG4QfgOJAYI5id0fqGcaB3csTKR+0l2FG8VVUlDIW0pE5GT/84TEeSU78tLIeYbdfGvEB5Lq5Ty1eQjWP1oefbtDvEJRdETH0L/QGGGWUnEjCurZFcvhEsbJmJhyp7VhwcUWhib045KthGdYR7VrI6iFplubYhqWC/g8eVqhhbjN4OC6lHCCw2waA7JwsVRKDoOFe+dF09WFiXCiQjAAIKUV+5kwI8hX8JWudOneVCD53n7GWa9u3kUBIXTjWawx1SPTwSfMTNg6BxfKp/5IiF3N3YtIY2i5Nyb4lYK4VPC1iHz/84TElyPbatboegbdFHa56ynh4G4ltPtR7b3HzvW6yvaR/7Kv1HeO3m7v+30lrTzYMwhKfn16QNlVE8JYLL5NUw2PNISJ60z6emoYtP4gabgpUFtfSjBRIaKJtBENd3NTGpGVKf95RcQPOECbCqthxsltAVYszQ8hYQ0fiz9iIoeZur7bBRq4RplAyo4l1Poa7B5VnQiZUeId/tbVYHhSjIFdfI9vZfalA1T9J29oFX0KJrbyn+VfVnKpzjtw8s3/84TEuiWTmtLAekb9uEbe+spac5Y3CbSDc3JxWRq4hXkHItMKqI3kILEB8VY4ysjMIFbc6ePlJJNipOQtk9CEgIGhAgyJhnNXQwqiJ8rrb1w5DQ8LA1GdaqmSzd2UxW6htyT8c65lOLBEjpiDt3GJw6g2bbhAr7WkTllpOKxGOcDlgcXZuJvDFYJ+ZIzuXAiu7ytx4MbCeZBmvMGzdAivbfOdY+dabVJommrRwSqcvDNyO1UEcIM79u5p1r8N1ZL/84TE1iej7s7gekb9IdLGRs2KBNJMsqA8oDYYFdoD5MxhGzFGSjeCVORc5CCAoToxcqmQoV6MErGSOJnEDml16ctpdxkTUM64Uc1mqKc2xnuxO931Cry4y5SqecaTJ3en61azZ6bOae1GF4k19jshIlkVJxhebuu22ayFUyimKdzZp/rlMDkisWGqgCVRdmDHg5Ee/zJEh1hp2DeryNBmwbXlu/VY5FpEgya0ILRhbHyMtrUp7JRuppX2ZEhtsjL/84TE6i0MBsYgek0dQ9R9mAVQpDyJCLgMyCKZoCpk7lQWNLx1FFwcmBHnkm5VuOFF/RB5kFsTv7rn5KVCRi/lFXeaXcU3toRzUcSY9BSD2lFF7TtVtdNBS0kFZk+Kw1hrNzYK2yn2n8TFmw8ka3FmPDy+Vu/03ONytba/9bm6+y36uOakYBoyqJGa30Edr/CViQcnzlePR5hthOW5Yv+val7IqYW9+/svGS8NlGHuCnKVcJrtoUXYMIzqzLDhol3/84TE6CtEGsbAekzdsqY6AXmNCcUnjQLol4YpuJG05wI5kSJlzZaDJXG2qi+9hIyygkjUsu+K10tVFcsEmUyrxChhW0NkZY8JIrDNmXZggUCCdRyixHTOsh4oocN2DDjM+JdGLInke9VPyTWriGNDYSLUw4pHCo4ZcDlWtSt6cMKfWW5VGUr9sm7M6ttEt4s8us/1Oq2sYhotmjNcTs1melu3famNLGbzRuJ+uJ5OPscqaPOG0LpTXHZwVi6eAsL/84TE7im8FsLgekcde46boflRAhqxq1ZzBZfudLVfysuhSZB5uQAPYnVHisljSBDUOTp7Ky4VUxoK9FVWp1LR695aETJjGr9T85Bk8vNuMczJXOw+noWao1LXOel7J6CWw2IpYSntT108Lt/OUjGFQ2p9/tqkK+yqYlaoC2AynsY4eiumbmbHSymZS8s+5s55SZTNS2RSXx26sDdPthlv9QZYVNxYcJsxLmZ/e79u3aPEizwlPHVbE4KA81dPEZL/84TE+iyMFsLAewz9IjS4JM6Uq1PSFuG2ZjHTAmyxRmb5YWlPx2rL+IuW14xQ70iT0gJ2XKtZbK6C3T5tBh4axvaREmwgbBxXJEmsL+OtcTswpklXllEzpyqRx6lbGr1oR5DWIDQokRDui2pnmDsCjurVj9ctzNLR05SFwpTGon6pMuDHO7cx7tBwWKUWdaG2ZATc4dAvOeWQ4lz/TDS+aajN7icMfR6wx5W2VwNAmlgEjRglUsPQPgsFvBRpa+b/84TE+jIcHrYgg80dhTXGPnu48gsB3cpkU3PLl+gdiWSA5Y0vjoPDIZOEYRHhoRFkSDyOA9NxILj4gQOHjNXmEdD86hdRkgsvxJyQjpG+pWvN6s7b/rDm0jjgOzC61fEhr4l3Pf7UWTMdZp/R9tV+fPvpqRelvr8VHMimCVlbXo3ckPosciM5O0zj1bxvzbzraQ7bXrd9Mfit0lP/rekXUbCMNo11VeLG7Av2d3iZuPzTtPfb523zOxSyu3jcvUH/84TE5DKUCrYggZh9vGles1Lq2tVz+0sy3zXWxlpeyorr9F6Ge3rlkWXixE4rSn7D/GriEVDomD4JItKolrhzJxfLRueOQrimTjF9Dd8wYOYDl05TrcYZZFA1EMUvCSl6TMC51OnNyy9iH0iXVvmFtgFZRBUKK5qDeu2My2U3I08tmoFGyzo7L9q2n+5PZ5g72whySV82PMxU7EMks5rlFfbJ1KzUSz8dC/dQxXKmnWNSzARz88hceoFlDvKji/f/84TEzC70JrIgwwz9Kk/dNfq0v15/HKcwncc95VqMpN2jFLw7MU3q30E2b7LL7sJSvayZ4b6hsOpVL6x+r6AblksiX5qJUYjFYSm7G4+EljzRayOJTiSFw6Ki1UhlN1QZcfEk1qpVRwLzytG26JFLDUrHu4mgMspKVYyjMUis0jhhdKaf5b/eccn4q8Y2chpeZflPmxbvuXaXNvygxT+yWQVKpMycktnq+QT3Gtrb98TLk2bqk4OsrBRyVUB2g2n/84TEwy+kFqpAww0df3fuhyMaSDIHXHFsIGTnf7MGgYchK5MO4SDgximFU58YSsK6qpBDjR6oQQMwlVSbSZy5nEhXFmBUnRFLKMPVodFZgwTWoyZOqmUKuEK3YVZTGGzhDA2l5239jkWe2Wv06tRYnco23nmoF+Uoa+rGzxQ3/6/ZxxzdPv1ZJKl8hiCrKgNH+2zoL86+u2rIadZV3W1izeNpb5V0Dl2qK5E3Xv40cBXa9Sv9Spat9r/hh3CrSXb/84TEtyVyYrLAwNKdfUtBK/OU1J/YsQvJpdu4LsPKYtGTMZSLytnYTWTDCDUKiw4IWRmzA7JNAPIUGFOuXVIN07BbDKDGnPZRoUSNKUjKFVWL0CHFUqkQxmrEofiM9CMKXjnk3mUtzs8zbJT5rw8lzy7krrdqrL7Uyg4yR//MyKvJafSzboIok6U+0h4qAelrDKqKwOA8eKRHhzz9y7N1EyaEPLq0FoKTekx5VmPHG5/GpYtqid5s+yobuSWmExj/84TE1ChMJq5AwkccV7GQWqplHG0A9ZOGgqMgkAkpCYLGFQMiINJMgywm2Wxhb8io8yhI2hMkfcWRvaJcZSivFspKVqJq3WdpKMG6hNKfzYbVlqxiTChtZiiL0bMm0Mu6WNzNChsdWUtrmhLDhQMRuXCdfGJFpx59KLyWvi5otcl/KkBHaEx3vprn/NULv1s7naWeiuuzOGdLuru5bWGqDvMe80XHi/NcOOrY/8+cPa3c/D2wRFc+hJWDJk9Vhlf/84TE5SnUBqpAikc9zyFCbYaSuhqeNgTFtYtHIoGBCi/HBAQlIyHk5PmlHs0SqRYH8FsPJhkhBM+SHkdk8WSZH1SsRRjIUecTk5F6Rq5btb/rWoWm1MwtkppZeOnlTyo4mkNLVqSsHXsW5f3fjtb25rLKNZZppXKldJqIla3Jw87gy0UaUuEMyrW9Rixe4idcaljKbp7GH75h7yzYd3cqgxXb009Ll75XhUr7Xn7lzPc8nxAr/3LUa8LECamN4k3/84TE8DI0Op4gw9L85vmsLw90pl9vH1KxPY87ZjW7UiteYEsSskNRvVYTBnWYsNXvHy0zML1uokdTnakMJlhLYxIIgCBXMSlk1cinUV4VB6+2zsOZb5Xuffp/GXC2vW3+N3YNpf3M9Z80um7a3bw39r3/6ZOt4v+ug3rqfy3/L3Ppxw+vQVXUakW27greqgDbLa/8LghjYxqR2Py27dhEt5yzytq1lnf3TTsrTzHJZfh68czDD9d69M+etVbHDer/84TE2ioTuqYow8zdnOLQuOU/IXcYRsz8J8qsfxgQZZMicgnWOF9EkK5eliM1xScppMqqeJh3qGKEXjiF2NUK5eGBRFjSH34k2aRb3utu0+RPO763a/3nI3lpS2o69MuNys+en/VDtG+2BGISlKM4k331iX37y2/k/eW773rvcb+X9PtWw/TygM1rCOGOF0sO3ytHZTFLs1K69y0/sZ3jXovzxxw/epbpHpfLgn9vYvrI7W5lpNyYg0wo/yg0lAv/84TE5Cr0HqIgwwz8oHsl1lJL0ZBEpMAgGAIQONIj/BexVEMUyZFSFEYLIzRI2VXOg9OXICODBMwNpP159nwtVpysJulBqCDrAjkI/RTHN5ubRuBh75xVRBl2rGaa2PFh8OPobqAEju1Ex6oo2LvLCUhWAhBQqPPfG54vXyiu9iBI1AT3CvYEG7n6mZDOSm/Gt2d0m5v7lPhLcN4/vGRX81lRWvc5b2m62ddga+0LXNLbrY096sUPo9aetQ/9G9H/84TE6yqzuqJAwkcdWGpK4WwaBSckIvCMfKTcRy2XF5aOj05OyCuc9l6BIJZVWHm2XJXVy1FA9AZXsny+v0JXsQs0ifPtj8NzNLNQ75Ta5LUn/ff6Vy0YSo1op11E177ZGPtpdt6D+5SwkavteJmom67v82l4Y9jvTbvX8eXvlwUWf/K+WDl6YChkIP48xANMOVpTFZbVtwd3vaC7LZ+RQNl+Ff9aqxjGMcwy1YyvatMQumcZcpWlFdX4HIjlUaL/84TE8y6kFppAww0d7XmWI3Woeo88c4XERJLgvA0OlDwxD4RYR0MBWWqkZMNbxJOi2WIj0Zj4eFw6Hu6GrWkS56cm7p6hw9AxRWvSss2XS03D0Jdjtj8UtMvM/2asx7etr8lU/cKP0VfbfEciW2HLLQzNaLONmJd0jAuQoiOItI/2tIlin/8mqq8EH+dvt23ehffUsQpklvqSjXYhvKUIZigAB2TNCKkgWjqRfM3kcTxQJJMiCk0TtdiqovBZuo7/84TE6zG0HppAww09T+fcqMYeFQqs01HY7KpQ2e2tlJFHpLLaIkZoMgTDCIJzLIAWDSFWCqO10S1kpQ6Llw+IjGcOmH3mpncTn2dmmrqrTsxlwkqkMZOlbJ/mRlVpFErL+wCh2kXn3OEuZfDI+lw1NugeTygmYPlPuUmDCi/M40hdxlMDMEJCqmC4lQDz69c2qv/qzAksmez+8rE1arY1obmpdu/ru9T/Lnc7Wt/a701mWaWj+KmpGF7TLzBzNzz/84TE1yfj6qJAikcc0+pC8cuQPJEGNtxOnWYvH9g+YPmk7MBcVKWj5ATvKEZ+UiSMlsAkCGyRVJNiIB07G7Ghromqb7McBkWW9TuZjF++qXJbbmZtP5W81zZYMwlb3sQEZF4xJjk2aFyU2ZDNHmQmRQEjsY3BKhl5oVEUgOTKwrCXMcPQ7ThA74P93aEWWB3llgdEzl/GdnLN3sYq5XKt+7h2myv/zmX8mq09DfZ48tu2r08uqzl/x45G1upTTy//84TE6i1r+ppAwwc9FzsqROjWpTsfo3nx7Piq6bCAteznHjGyY7NjmHj6r1KMvGr9TZKMC+XTVIqiIJJXrFrT+0dakyahOaXagQP2Vc6ptD27R8zfdc5670jC8qqmVGLMTefEQVFu7Z8ZidvjudWFHGwAsIsY57YliG9vWEoxjKzxfz7m+YnebGY3f8jyCoImlCXD8KnQda/avzksvXdUPf7N2q+9QntbuX96S7nLq1KpxjJEmtFd1fb9Qibbm2j/84TE5y1cIpYgww0do3ksu6J73qswY6BHB+ko0iRHossERSCROFmFkxHBE1z55VUbEbrChIWDI8VNDoRJTS4iJJOa7PmKgpodd7muIrm5uW+Wq/qXz0dZqbr2vSa545hVSd5qJ5d4JGvmsJW1/p/jhrAnWtgcKHeJ3i6GTEFhur1P1ldDQ4U83SQ5hdza9vfyudqdwo6+PbmHNbv1fnllrS9XZjm22b+ermawbL6azeI9537Tfa2Y6yJDaJZSquH/84TE5Cfzfp5IwlD91dhUb1TsSIS8PigHLjqeFI8HaN3Vy9olnxcHda6Px1ZaduqGL+fTqmebal3Km58ww61ahMCiBCDHc59JyJdPhCNYjqppLiFnwqdNqLxRx0CnbRusaCAdbLFHqzFnKJWVHP1kAE8DVwWpCBpMCP1NiYJxExkitOYkyTBkYlwxMmZBJSK03mxOI1GrOlTdKG+hQYskOBCuxIZXGmWkr+1K3Zpm/LhMzOb+Cq0Qhghw8rNCRRv/84TE9So7zpogwwccaqmaqn8pzodKRggp49md+2vVtUIjatfrKgY53NaZIG5J+2vctkeCvvYPZo+0LKiRcO7EQpKHFnUbEzVxXVJErco1xSDS3n3SVH1CFutbSlG+3RyuHYqK0KBCdQ87M4HXEazwK0/QsRMOzaaQP2th1J6SQdvNoIZcIOsabAjxjfqzFJ+7Evz/DW60orTuN6zhlvfa3MdsrJuT21LrGYsGrrO8QXrUvxXCdufR4+dx4OcbjW//84TE/zA0BpGgm9FVhuhYbk40D9cBiNpvqmzQ3PdKaKk1zFuWxUPGREMVHx/Oahgsr5MwV0abLK9XDxifQceJp7doVmcxfmI5KacZU5gZZ1/Wu1r09+0FvSRUznWg2xe6xaG0hN12/8Q31LG/Ypi0YGWmRJpuRUfaPxqN/xSsdFXV8vFugVDLMnYUeJftTEFNRTMuMTAwAMskiOtIC5m2uYCJSRAXinHGziUXhey5tsqizGQY61mLm+6uJesXdWj/84TE8S+z4pJAw80dciDNkrM7qShg4VIMUWEwNhCFg6eRUVQRTaPZS1OUO+xzCgoKiUVg8LFK7CEJ9edKUdXPcX+nTXF3UV/PDPC+scpxHtbu1tdRCWzRP1PH/zLzY/dZllqiWNmRR9RZwq1hiajj8SsjUgAzJBrOoAB0LTmZgUCfM0CrOoGZ48mZqqTZdNZrn3e2NZcbYmfXnfbpSNa9r3VyMks9ebhqVWKtyo2tWYtplVmMW5TnsumMWgRNTqL/84TE3CP7cp5AkZA8zXCkhZXK7R5dUa0v0APUxxmd6XJDkmqJ4XU6cNuDO1ptxYm2LtUwpFbe71dMmpmKHWSatemmWRKWglp9+uY0eJldo61Y/zWzT47IeJ5ft/8l5amrC6h8H3+NYGJWE2pCyPn8/IJ8bJUq/SmfWRr53Z+nNWg6TTKtANhiAP/Vjx1Lbz3QSqT0tiX0/9u16Clp6XmuZ4/hvuGrVf4i1rW8DM+b7zrx5N2hwqVniTsj3V2yNI//84TE/zDsHo4gm80dHr+K/pmHd8unrK2MJMke5OkNguUFjVrOYJpligMqoPFiZjokc04/X10dz9bO55Cjp1ZZX7bCfzajM8BrXDG83HcN3So/SJDbXuxdXaUFSzb4aUEimbMhdZ2/8HLy9umve8ZXrxbMn7FvLmC0LWhhPcm6r7LM7bE54vFPPxJ7hu7Ya9whaGpgOswNVudA4TcxOF4rSqTRMqcwZJObOam5m1OexvLjZlbCzfJo5Ssu5es5Z2L/84TE7jAcCo5Aw80dV0XX2qynwUu2xFbdvFG7G0DXFiEam4lJD9CUrT3AXEgwVkUSlYeIcThyrqX1yv9jQC08xJ07Bbbo7NY5RfX5vTF7A7EVFI1YSTK9cgYIOjQ33PUUIM2KLnvpn684X/cckIHhmzGI9WOYbPpyxRVJcB6qcVytoT8IajqANGwGTXA2zuiUiuPbGpqtU4bLMXJxFBSaExn05s1kldbxrHt7PpoeFbFfyPfhtPGBNEkZoD2BRgf/84TE4CmjrpZAgwcd+YER0p1xkyIyIP1zPJDkLMRmizKRWH7l6uC/C3nEiDeOxVJtctxNXSuPUu6VmTxrnml4U7Ydb2+48GVhjZqr5rOMR/DhaJKksJjy4EESElkrZx57DKTW2hho7Jk9Byx0qlVKIXHxGkWSsErJYwVGh5IvbO3bHjw7HBfROnuiWF7gP06ovNOV4sPmdrjkaTJXHKpBz+WNfVOBqXw1tzm5dY3lkzGWa6k3lihGJSnUfC0Ub97/84TE7DKUFoogm9EdvpKC2pdxu9lnSvIxvWtH/tqgVWnIw+PPKx84lo1WNiJESHDErZAwdJkyxCLNDxahuux2X3pBWm/SV1a5eLO7snnRFMtrl5frVV9969fDvbH4zvMQX/7dJFE2GKZp+T/Mvqr9OgyeKt/77xy9TEGAPW6srmOhCeXxuNy+HJjGUv3Kp2dp7VStzn5Y1u712zYVupYcfXxRTTUL7Td3d6rLMcXrsve7DXTV2LNYfaie4lERG0L/84TE1CMqNp5AeZi9OBcfLLjVGyxCqOgtPXoFobRIIkE4+hWEhYli1ovHWH3RMpqu6t9nFz1mYZgtdD7KfoOYykiUbISxQj0zLVM0Y0KHbpnenSI8yd2KRQonDsKYKTQUxIDUIdJu/56XCLRvnnO6FXEtqkDXQB+VuqOUq1YZlrzT2VmxewuSuXyrK3L5TjMQRP86pBYv7aib3r4yw/DyV7us+HK80Y+LZmhdIuWnuX18RNM142F0iCWnoVZVJI3/84TE+CrLipYgwwcdBS5hLT+AfsRjaztEKdJ4rUiZpchysLm/TiWVrGr286UYIEzYnEhmC1NpwfiAestTWyX8iqUNTTTQrxiliM22ykpCSFqeZCSl+eyulchtzm5vb31Pd/hKN/FqcikXJuJFkiqc3MJ2+F/ZZ/CcbuCSa7GJo6hKMahsO1q2+knt2lT1ukxBTUVhqp1pwxmegOHMPTM57u8VtveWaNmd3rMKT+/ratOjh37NX3be5S1Vn5M5Atr/84TE/zNkIomgw9L91ms/SO1/2Yth2XnnSknJKeIebvQX9hDaWOh0bE9iJUgJPeLjp9Ccq19l48wZpAhAjIVBZVOPku8VXqCFFxxN6RaRN6WeV8/8on9/7/fv8+ZZBTC6GFWRCSQ2dB1q9ooFW55FJUMxlQClHqrY6A+nYxciaSR4tuXSdLpcNb3Y1M56ZH3cou+KaVYrBjq9TDBxNzrxuHB6ou1Cw8tWJqt6/8XyvdN1x6QwhOwqSlEf8lQ/2FX/84TE4CTbWppIewcYFYnEsHSYJYCC0FR+cEcyPmWW1RBdKwgj8eqjJlpFiaym7DjTjr1Ipa2yU/WAwZuYpCZjYyPreWrGd/T23Wlj/Z3vbPniP93+MzzJurJB/ukymw3lapqRqNeXc/DPH8LtloM06zbudt3mITIqFiEsjQR/0uwsezhlbjee5C3l3Gkwou3dZ53a1JXyZ3benmdTSb3r+25ocWj6JfMKAwQZW6eFSjFDc/FjW8ZstBYVyhicJlb/84TE/y48Ho4gkw0dJ8gVQWsSNFdTadrabSh3HInyaO3amckC3s794+X8vWBhEMgG548eCkTEtAjiR+O6lle2HSo/hxBsY5oo4/jOfuKR5apiulFOh/FJK0miX6z18VE0S7uaJzRUkVIqiZvSWpZSPubVu3UoYGcau/c1hq6yrVVCKJ1RmZAAwTaJJDljvRlQjy66Dl03RoaJya+/NAe4pBYKZ1XHyyZszPYLDHzq12RTMl5oLZm7fHhworhSlMP/84TE+S5Lzo5Aw9D9a1otyjHKWwdAFov6FvV9gqp0PfRzDLiTZyYEUuTHVymNFecmU5nJctCKaDQGMkME0BSZKoy8yyJmqVudJxTYaXxpNNGhaU7kMovaqmth54inLK9ZubA3Kl19yoZu1cPleH+e+rU9oRlRORNIW7cl1owfsJ+eyfXqqr4hl41dRvfK/tzr5bagn50hyLpP7SAGuqqRTqN55mbds2TsaWbP/hQT+3xGxMM7X5+frDZ+NrbbLNb/84TE8jH0GooAk9L9pwdUc195Wt6zD1+76sLTqBkwI91aodtcPTv24ToxKoSiA6JasfzM4MYoXmLur7VN1AVmmmW1G1EtW1lo7tsf9pAzJMmfMtjNmbm5njY9ff9bU9qvT7/u/7///2/a9s/WBwKZpKYNmO15//8bXi/vM0wjFnrpraLqS+uD93OgJX3qk3I7ONLRY4Z6llHV7lbyypo0XMDGt41lrxbVN/G4WpYkJzntA1VzOF/vMK7XmVrhzw7/84TE3ShbypIgewz8fEmHN84x4z9bRAwBLOTSkEa+fvXq5T5/KujOoFEhkWyqXVC/IzyxF9+7TIwITFgFhrESIYKgCbCALKjjG1pW8FJHLHxfBINaz29XGbu/7/68b6Mb1K87x2/bz93372mMRANrIhyyytczdql58f+9f1nKjH2n/eMj/+9+/0jlaOQAut1Af+GIQX6SpQ35bXuW9VbVJNRfWWNntq53D6xbeJ6Yxnf3bEfEbbysKNmP7WkVzuT/84TE7i7EIomAw8z9jWhYZr63XGcU0+foUxqCGaZhmYQ1ukYLuEKeGrUxkkTCdyMXF20ec6ec3zfGiKl0saBiJiiXAkUZhZJIp4DoxsTc8zmOWlAgtXe7r53h/b7ndv/35VzV5sd629//3/G9PraWeAgwyzNX0aaKedV+3rt2bO2XNJmjSJ91Xa60ntRVYEajZQfinBpfXgt6y2Qp6+FCYrtU337y5cd6tB1uBuWtcVri2Nw5IW5YWqasrLed5SP/84TE5izLzo5Aw8z9S6pCv4lPe23sGz83EJdHYWa3EePI3a4VnqpWzheJ1Zvl64qPcZhgvJGp5AhIglrLeOvcRmt17xmn8fJgiDAoZQJJed+R0+LvzTOb+RFz//8+fbEsChw24OBdeyvft+g1CiHVHAqKRq31Py5JuRVARowAfqn4LJs6mqGxRZYUmu8uWq1ff3Ks9Xr6fd5olZYELHz7ZdZfwbPFZuLSHRjVqGPXWnrl4eou9ZvBx4EU4UQWNIH/84TE5SfTspJCeYfh6C6EjIpHLlXKaAztz1OJADCYaFoBDB5K9zPtQKqOxyQjRPyEnVQIIKA7FpLHiwoMUwq4ehC6GyJx9W8kwYooVJYjuou+ie28LffpUoQj0yW9VXdfPc0/KNrEwHMC9Gg1iS6Q8sdMy8K/zFaQfd2ICR7xy0fHxNzI1dp21SArXUD/18iY1bGtJZBRV6OGZuCKempuRm/yrXwoIO47yE8r+3vq+9L5fxI0Fg8kC2cyYiqJgbH/84TE+DAUGopAw9D97CjOcSO8xvGs6fRWpqVaGRDLbCfnERaqjP2FirRuZh8LpWqEbL5LIaSmBBRC2srzefiFQNq4hSHOG5aVqmJWeI8OM5dNWek2Xz7O1XmyJsw+obGd2+5PWyuYZcstkVNtunvrif5/6/l0RUS5cmoZJBLDVrnInDiuidPOT6n9TuJQczQlZ1w7iVqrrz3jqSB21UH9ZEj8waCIRIjAvi0HYwK1VP6bfrWX1vetYE1pa6iZnwL/84TE6jHUCopAw9b9/IaZP1incji69qz1sSwWg6KqO+Vt+1a5MzxmPQHB/OzC47RPNMsromhOIgRnzqYSzAqiyxTTmzG0RxrHFSlbrrEfPLPvU+czL79vk88bEiRUrB+HnkWlF/qzsxKKZ1qa9v6rS1WOQKHqAgsGucOCCkOLXZ/9rD0nRDUXb8f+6WGZVUxBTUUhWDZ4fxZAV+okJcl4dNUVZ1/lXQIVP/5I1Ye30e+0abmX7Ufcj/5rNJ++Xqr/84TE1SjTupJAewsdL9kNPu8jpNLNdztIXzFwsKhxAikZeetfZ8sj1Aa8YiU0iLrFl+2pG3FazStxE63dPnOXsfTkX/8zOUqqEOhkUUZ5UMroa2rvrbbp/V/0X5LuQKhlciDnQSWy7+9IPM7UU7FmG6iUBGCpXFqci4DIJGRkSo2DqROIom1abNK6SKBbTY7QTLiRWNnPsyLXMm2zqkk2rStsbq2b9PeHTbnK8kqzs8JkPNXrCRnux0lePIjGdLf/84TE4CT75oooewUclMdSdWl0wIcmo6nY1c5Q2SAy5jOnqxEU7g5QIMKVznVjY3R6afbrCNRjmhLndrldOjjVVw/2oR14b+avvdHs0/+N+f/N31cf58TiA6cGEXokJNY/F7k+P/m+pp3KiXOUnYSbZCMNoFYiJOAOaptAL8EPC9dO2kxDWVHjzlW5fs19f/yW1hlhqorawXa6j+enxebHzjs1aYm+lRplzFe2jq6Hp9Ad4esLqE/WZ7HwdakHChz/84TE/yzz3n4gk81wyyPnLcOxmqJnmLaRSOH2oSUq7fbTQnZk52Ria0fhsYler1fO4rKVZ5Eg9iLC2xM+sXep0svL0QSxLkeXut0Jsx8BKesXvgv+b89innxrdnz92x3r/sOJ0k1GlsdkJkdxpQf5X13Sf0jj8gFFZoZ35t7r7s/6XSWWAZdkQUPlqkACHjxXOKEbkq8+YsV18SJWTOlLF3Zqg7zG42rSaZ2ZFb+yteydzOhm1ZmsLy6awpH6zzj/84TE/jC0GnYgw80dqjO1iNkgE96Pb7F1fJOD8SUA+QlLhN1MS33f88vzIiQwIZyL8gaHN2Jc4srtWLR3omj9PlqdDwljPnz3CedmxtZf/FR3mK8m39bf/X+4h++b/SfiwpBpNIUWpG/TP+8f+rjnXbfUEpo0+Mf23yfnTQAHcQDAHOQ4uQ5bXOp5mEL8m6lEwH85ZHmmZtfgd5+2tUlntXFk1eD2s8/XB519zkc4XYnOB8HvArDuKXG1WZVywtj/84TE7iqr3npIew0djCpxdWLEeCyq2MzQSMmI0v4omF9No5GWI+P80XbaFSgClVbxzGnClfg0UfShQb1Ing62N1MLORfxoC4o4rUojReZYi70xXKtHjJNWv0FI+9j6DzvIbtuWkil6pygtnjynSdFDZ5n59Yq7q/Mynr1apevyT5ywlKomQ7pFbBi5dgpNx0vN5q9SdkIlM3DzN04NXNqJGXqsKLM4v2ZQv+2u4cVIAV7TuAc1Nv4bMRjCkchzKP/84TE9jkUJl5Qy9kdte6303HiabBrlWGITO9s8orPNqcYVnmNeDuGcDK9gocK1cYtEiQ9IlknfLtOfVX7lvrhDdbqisYptVbzZQrG4sUa1vcspq1b5M2iFmrIVEWeE1IIxpNPzMPCbTGPFnvsmLTH8AhcbGWNCa6a2Kv7AQ12gq7oR5Xi1Km6v1Cbew1qJUOPhgjo35DVySvh7a4O18O+j9+nTWpDEsY8iHLXY+75n4O16xtKiw/3vKoiyia7Hg3/84TExDK0JmZQw9ccvl1+pf56XQA+k3AGGD/uQBfyaTzbdG0i1bdFv8IMc2ch1lTx8/Bqlrt2kX/g+ueg/r4q8tvizoKkGrniz5sccQcjpm9oMa1W4xt/B85rjecZgMyh+pW5azpIpX5gklcaWSEsSEuWVx+wjP8EwjhdaoW9insepxRsN4nD3wiZoy/bjJz+kjzIkuuoHkzdrDhvlTvUJ/6B6JQP7nDsLvVJ1dEVa+Dv6X8Lzwtcapl20NjvJEP/84TErDKEGl2ww9ccU9yUXzPHRd8GBDTBcIzuXkK7kEY9aJEZe4t/k7EUAG/izdjLcwvxC6VU7CHNt65S9x+JS39WlMp6zcZFtRJIIh9tLgnW6EfkDq7ua6glVtIhf+VXw0ftuWFttf1dmsXOmvOPgXY8bZyjYvof8+LKdK/LwBamtUn2c6hoxQ6hK1Ha8AKlVd8LqTX5eEupuq6nriGoc1kakK+YC1Tf39YsrtfLc71jL7X5PlVnDWy51abfzjf/84TElTHkFkmAwt709+Dr/2/7FG/li2+RbVTjKSZsbpD1/XX+2XX0ukK1uZOxfprVOPc6XHysWsbgM2/4MWJVIAuQCosfCxEA9IARclhWxVSpGz6SLTEnW1raiyU6Sb09oye5pc1/bXPms7UrCNHOrdrj0PfhKi/WVvThl3zq12anTssmLv4dX/tJKm2JwBVcUJNpOnMVrwCU/WSsBJQ9aE9zF0N+3m8mmeAbCNcB0H1N61yT818NriCC1LkVFbn/84TEgCp8AijygxEcoq14v4v9v5X9a5GA2H6q0MUd//r/lHcAqADH1YrUDRVLxBAVHQxR0i0kAWqoCTJWAMGRQ8x0dEKnIyQtyoJGmuEjRlMll/9bL/ZbL/ZbP/+/8WWofkdks+yyX/zVZflYGDBOsV8KCQ0aCotiwu7iv8V9TflhYm7BYKiN0Ub/ULVBIVYsVkxBTUUzLjEwMKqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqr/84TEiRax/a2WQEZYqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqo=" },
  { id: "mbira_real_04", hz: 251.2, asset: "asset:mbira_real_04.mp3", b64: "SUQzBAAAAAAAIlRTU0UAAAAOAAADTGF2ZjYxLjcuMTAzAAAAAAAAAAAAAAD/84TAAAAAAAAAAAAASW5mbwAAAA8AAABBAAAxgAAHCwsPExMXGxsfIiImKiouMjI2Ojo+PkFFRUlNTVFVVVldXWBkZGhsbHBwdHh4fICAg4eHi4+Pk5eXm5+foqKmqqqusrK2urq+wcHFycnN0dHV1dnd3eDk5Ojs7PD09Pj8/P8AAAAATGF2YzYxLjE5AAAAAAAAAAAAAAAAJANgAAAAAAAAMYAPzk3VAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAD/84TEACKr0pi1SUABCMGAm6IBQwuKydIEw2Tz857BGjb3whkxQcWDcP7IMLAUAUBoZTlu9e7u9w7uLvomlfwlOKJ+gohYNA8pz3+SBQUMpxcXP93d7/3d39Bd7//d//93d/+He//3d3d34d3f//+XfQXF3ggUFEkUFBREr3RERP3REr/0Sv/0T/3///cwRn+YA4PD/Dw8egASU7YwBI2QAIAAKD74U9wcKSYilwUlZWyl2WV80t8ezeuN0quQjcP/84TEKDIbutpVj3gBhneqd6qPrCRfMdXJumgsqoiTYYr+8eJAy3POwK1x+b95XPV6zAyuIFzWoukxeBFdqCajQjKObBEm3TCGuMsVvu1Zg3gvYb/y1hV3aaPEp8Zxq2bQsa3fFb1cHs9JqRYkB7bXxv398Y3WBN6Zljy1pND186vX++aQ7zVxTFvu9a5vrX1/un/+d/P+t6k3SHndMSx/FPR4wOZZW5WWYQQg0TWgKs0A2YWGC9Bki8vWfOILhC3/84TEEicD5tJBz0ABS598Y9nU1vGHOODwWAKCo261iO0NaI6mrqzBq1ZVwwhISqsVFqpLyyCYGo1mDwfcUPYY13FtJoori0QIQsebkiCI80gijovm6i4kck8NI67aWhdImYff0lfl1Rjuzo2U1amYWoS7peuamo9SYuZpR0RL7LVTKXd1yrxaNM31Hd3cSalX4ooBPP3aoCgcCtVq3ZohaUYt42uzU9R4c3Vpq+NSzlle3d+1rGnOBtlATzyEW8X/84TEKTB8OsIgwk0c8uDeeDiq9OIk4wJ4ksiNO0YpJzkHLExkIMmidaK4FiphCIlDScESeprMvA9Q8KSIn0TgEKotBfUZ1cqDai7D0RUUbsKKtwE6uMYjT3la6MI0Ta6P3UlqMwLAzEp05FlS5vlUQ/LeCJmmE5PopU/Xpr2CCaR9C6OMeiztOPRTiCecpTGZ/KMxSXyCmir+8yW2zkOVVcqFoW/U4ElcAFei1vyqMopexpsJqLYZQTHZ+JWMrOf/84TEGivsFsZAwlD9nTYcuMNoujONooyy8alt+UNr03cm1ZWk1DYYyhyMcpx3YkgdXIUDU0R+11oAUSRDyDTCFDcyQlxhxIWC8Bp8xw7tEhGWIxxNmMjDUJLKgRJqBVXXnMpCoZJqJSw9bQ4t7o8TCKwdDkRnd5qZaL0H1Kx3PUdQOpyfPKgpixeHPJtPtiDZlDURurea05+nudm9Z5LQ5wndwDTiKLGZhSDqgyE1uoyPrpG5w2LlTotTRZ0USNL/84TEHSccHspAkkc5kNw0NUDxe6/p0t81q9w1WfplKZy7S7/rkmmIQJ5r1GpMvXSZZKENcj6PZpSWdGlyrAprDqUG2f2YrpdDxJk/l3rWbKrzsQq9O4Pd0IjNhwcFyEFENrPaGdxR4TQ5HZUt8zBaNkqNvkrORdGRqacIdBoZbNDz75kfzmSemOgdtIqRB0SUsqRmbPgqQR2sxspJ3vNbQPJE38Qt33abSMWectNeP9yWfxHrHczJLd7UVp0S8WT/84TEMyKLWtLgeYb8deTSZh5b4YEXnVBjq5W5l6Wd4IaD27EANuvi0HDihCMwdaCK06jlpPm8/+1WmrK+JSkU9FNO5nT5Y2Ec1Okf+TrR8ijIRA4CBhbYuGQTFCu3ctq9YM20VexbHSTlPU3KZjZWjPeVfUisfjlZlWfbNrlzK59wuCZ9FJLasZ+0u3+dsadd0oQctkpqfppxqMYwBuEhZZpuSLVJ+jWUhh7QccXPAgGQbU7CSRw8qhAgQUJJhbD/84TEWyaj3spAwYb9gUa5HL2vCGBOVnOO6ERFaOopyqkREmeUBR7vBBFDxjbaJggox5ZnDAgYuHk+H+mDR/t5nzzOnA/zuUnNz3IvpfhnYwTn21XpErCjt7eKLSn2Dg6CNhOM617qRKHSC9axCotlyZCXDQ7fvNLOZajYsUOLKSxOI6C6XiUMHHPYkDmlF1U88tMgecWHlB6PkoaJjxzDzslLDpR0alMVEaxMW83NqzPXajh5tdrWlnPC9nNO3w//84TEcyd0EsZAwZBN7Le02qNQglP/NWsxBqdjHZSpKbdVWLiIuphn2du1+eLdZjarrhRjYJj3bXAKtbwBMUlv8oIKG57hMSfF7mbsTztZSbO3J7kxSWOd/HmONtGrf5efvH+586HzEma+h8jN03DynGCj1nlnhBHSUxI5RAgomb6gn1iNwjVscuSyYETJAZI/anDMYxBhk42Rvb80B0IWimXmIjkAE8nCquRGR+dshZW4tiplcvhYgpDOnuxt/jT/84TEiCa0KsrgwYcd7WmG/OQl1f/PLy43o5nmdQHz6XEGhZiiYGj4eQKrLMxOgSKGZIkLCBVosQNMpZW1yqOWI0Ld70taNxx7FjuybYv+TiraqGjRMJWFHJGIHM3QsE402lHjkvUeWJSyR90DogSRixxVjj6FXQzKGHlWY8SYYPemWd/n9Xn+JzbmafGToNPS2WNJ+VbdZmz17jT0+FtImhlRNLR0nppZeMs+p9n1xDSP20592dpQCGNwlZncNwH/84TEoCWrbsrgglBZUprIpw8LKvIuWTLUiicP+v5LhQafEZhaoTeGTfN+NnhoSgpndOKzn3ZFGRlp6aS0tnQg5jiwGz7ypt3VEy4oGUphvabe7DIZWHm8i9mzn3Pjz5/+Ffs24+zNOgjGZc72rzDa/bz41+8TC2Sa2bf/8rlQ8XuvkPaOI/SRwnnHsb7eZ+9UbyJ7Ov4i4HtkSUKPD+ApAeOspSAwIyNaG2s2olN6b5t+OVNPER3MKLeijaHvVrf/84TEvCSzasbgiwxF82PS4JaGqkmj0vNcKh/scLkn7GiYZFjUlnNNiEkQoIQq5ODgRRZRWhWrZQZkpArBF1PEf25rYthw5w1thkZmTGHNWYcyMpc/f2ud0T5/7+ZFTLshg1Z/kDVhPzBJVz316rvy6z3aiW3Vw90DLWfcyxoizbzkOc1AtFV+rXo8Zmp2rY/m/1SVYZ3GEVv1u89+Zaj/9Ro6Lizkx2c8xSpfQNWofoaaNCdJ7h8fhwiOSecq32r/84TE3CRLgsZAegb91T2A/NLFlWMcYVa8a1knEx1GdEqMGxZVHzO1PjeqG7q1OpWx8igdvk+vGeMQCB96m5k3xTFDtSURkpRxVyjpTeWOOV3bpJNrwR+Z2tmotUNyMsVHj4knm9KMCXeSJTE828PcnOdqvLXJHM3N/rT4yem1KoNbAZegCXAWKaOSKJNHqaCSZ0sl4nXQdN0lmBePmCZx1cxR5yevejXUa7KwSYxNRrVy2B5w9dfh07kuvG8p0o7/84TE/S8cIrGAww0ca4ysREetHL7ziVx9u7Z08mXwPoz60LrToOlo+EtOfJ1dz5epSj/VK9D2wxve9B2sQP7wuipX3ot0OSFZLdkNlIjVqV0XfCsilqtNZPnw7LNb/Zey2RFI7uH1Ixk2MFnWbJKSH2mOgv4nub9nc2OhEuVsf9c1TvTrbNR24DqtEzLydYR4W13NUjIul5bIF40sasZFZW4qNtaxjlHz3XKKTWUX88gkmsRzrVozUW8V2qTlHWr/84TE8y60NrGAmw0cTEhKaJlRdCROQkKbrLqTRHWmCaWTElcSkY7OudIlXyR0bxw86bPphSGkbQe7VuZ6xp1ipfG5rWbFnVhKZUXjU85b/589w6pxzs26f/4+a5pvTSQQQY1syTX95Lm7unMhN67+r9f+fubm/axcZW1El4rZVUXMNplhNYVzx51liFRtHoIlsC+tP6l1vvQQ2osLTC2XeZQqe7U7i2kLZPXlhwws9Vfsp481MX1mWFLpTYC82CP/84TE6yqMHrogkkz9XupgoFGMIBiiH81OT9ksEMvJay8Vy4TC+ST3ANpD01sAKrNigSXn1S0vvsxmSi1qKTQ8e+UOl1lLIjrJLTh6udVKmXCSisqK1j2Jf7HOPn87SE7mCjj7z7ba2sSdCWrKTstc/dIizzs/VLco+ZLHojx+qr20vHixJAcqHs1ikU/Trztegbhtzd64eWpSNbLzE1yjquA67ATJiyYQSFHPpIxqy5uEBJK60/I/mZdGWwIbdzv/84TE8zTcNqlgDRgA9z2spt7a8a9tLmmS7Vxl0n9MnQGnW4Tis48iehJXkSmEabJFYfJDSZ9xMwhGkZshIKBEsGhghIxYyXGloEG0YlGlalNaFzncFMubMGZO89xBBOVo2Kigp6VJxgrkmJ2r4sfWNjJAht0fCO74f61dY3r7w7p90qWgpnaYnu7kjdStKp+5XVT8vVXO7hP3Kko5h9WDmi53CHQOOXDIqnC+WzaxgtaCjtz3N0iqLYdWpbu5aVH/84TE0iw8DrYgmZJYv1o4vmdPWdV3fPrIatgutrfmx2hXlGfLUJkmnMTK+QqWDu2IRKiYs1jRwKDu8qHwt4Ay8mNBKwfsNBFMSCZUnyIVPpJl4HHiAfZ1LSyOtS6FWKzNwNuRZE8vrh+UkOuYf8ZISVZXrZuTVqRllOXRp+nztXxvF2Z0mzFgtIuMWaGUR1LJzam7Wz5HaDyrUu/w/Tctlyj0E0GQkuhVxbVMhNj3j8I1EAyBnOhOgo5spnOu1Bf/84TE1DEEOq1gmxL4J7GZQIRxRaIGuEb8HJvedP+n1GMtrLhA0XJhwwx0ba0EYogpCssFAtnQwsOD9IHKRLj4XYgXCNxCETNHConBoHQgmCkuXZAjCTtaUxzntYNgc7Ec2toiZbTDncqMkXGHNJbpZQ9e2Qm5iKvx6VMmR6zPFPQ9Z74sYhMyNWUT3rWzkWqRqSGLmS5daun/EV1Mlm9KwD0MRbrMcJAV0FIolM2L5garMj61nzVAl1IvjoMB1ED/84TEwyibwrWgkZCd26uSylo3q7nvPguBEqPWYXsmXdR7IEzLhI0x8qyOIcj0XUOJA8qYaCmDUsQpJZiKJ6gQCcbdgxOCWEC+C8ntNfV3rVV2BXexSS0eEkFODBGRHKSrRsm+Qp3/7kPqnIc3cSHfw58VdQzQhnPcKEruQIsTeyORTvK1oARoE1TMJiDUwMuVjmZqSSQWbEkYmpuaokTrrZnLMXHDL9ftdnqy25z0t9At1p3rawjtjOVRUZY09ij/84TE0yXbprpAgYb9lNUqQ6J7MLTZifQwulhd5kXGjz8vp6nPVRfXDBIvOSyUjtM9q3C0fXfOnnobIfpit/Uz5nycvZiiR+ZqFpakluyo6lkHacEJNB2eXqOV6eIjref/89GybA5kXR1Etq12WklSvjwlmIdHnFM33/x8efka+fG2ZnIOM0rApQA/2p3MlIK6aS53d3lmpvcxhUm8pFG5Zqt/7ylGccJlISuTNInM4iUyCu19kNXrSDnLjE0seNr/84TE7i0cIq4gmw0dclTsYKiQXNl5PsCSEqjRIAWaFZs6iFSIQFQQOgKFagNaSIgSOFxWCBkPGpGTSzTLE0p2psYkHja2/3zhWHNyMhhKCJgTXLlxQLt9kD0cxHLkpJHCpRvDtm39FbF1bowTSPEh6A7sjVQWmddeNub33WZM6kjIo/LkcgdpGwVDExBaoCj2UWToiKBSGTxw+xZPm55jA6aIJu6BrVlWzeo4UhlUajqex7a8b1ePniJHNptuNVv/84TE7C5zvqWgyk0dFlbEK9xxfLceftOdUQyy/2ftJlDCZZoVrjKNcjpyryiy5lgTCgCUhTIioxgitOlFkJCeuxVao7Ck9KWFdzBCEhU/8l5NShGfYfN2JjejZIVCCUQXVCBBvnB3wdOT/xadC0U1Zj733cACJAXJNSjnWdFJaWVLWpvlrusK7u0lXHHdrLe8MrlNsXmtCUaT9M3LtM1dJPQyTk2a0uwkslUnyWRL4XbBaWtyeTQfOaeO5hCemhP/84TE5SYraqoAokb9JMQTHqemJWeXaZKoxONEQNEZpMmaE5GSUVPI2KEXpYmQpNJRs3Za00m5oTbbI9Z8HKAnc3OC5EZXuKWcRXjxT0yPNk1v5c+bm5oyERZHcWGtILCSKJqjGaEnOFRum/e2d+2IGvmdOebNDSZoppWgADA1m1/yOp7lMp5qQ3MZQO/QlRlclQzeTe3/UK/RUkLE75SampD1SLLWXaLsMuJmjlKpbslkLcUhhwjvEEWxUPCAUHH/84TE/y5T9pog0k0dmYCiBEfPpB6AzRMA22KGAZKsHpChAyODZQgGtYsAwiQCBvjraIsmGVyJBaP1Ll4IEbE0lpGImZ8B1IC8Yy7c0DKHCOSJhkxDWGcnUq7oPvpe1czYYrcqgueMJZhokFiImbJUE1lCFSOZ17mjc61d9esWUe6cZIL3JwKSwHHrVB21YAUoGI1t8zKopPdYwWWWMtrRFj0SWp6rmeYsoCMJpzqTTLoiBxK/SR1KiAxw5T5qhzH/84TE+DFj/pIAfpIFDOg1kcXYwU4LiA8KPIIk6G3yRCG2ewPDBCFsaIgqi4pB4oKiUQCDCxUO3IEw2YIhFlxsGRdtC10PLILMoQ7HEesIICihgeuMhO6poSVek95neeKqLa9B7sPSpIgcYQJhGyma+V44Z9b+9qm7QZqVU/2+qNsKjYAIT/eEaUjRPdeNRTHFFKEKEOnEc6XhJbP5oVm9YJoMsK3Uk0pzt6ybLk7fieKj08iko3RU+JxpeRptRCT/84TE5Smb5p4gyZBVjci5SRGuaExZFCcYkQLBYMrpzIWUSRCJCMwEUASRwDQujJnk54RtiX4tO0QqYPRqMWajHJXGHnurIWBkSkhL0Zp6bNQcmoUCgrbQsZGMlVnVJOoM7WVqH43scaTtCnJyN7MUY8setwZPwVQvkxVMxWrXpRY8v435fFU7TXvS/bbn58BVSTAdaru2QvkbVFjf3jRWbmFWWwNRcsvZXhvOu3SKxjLWynpK6Oyk6+QzeofU3FL/84TE8S/76pDgHpIFG08HY7vGLLR2oU13iYpss+/5UybKqEVMLrh9p87UWkgJGlyGwe5fImE2Da6u3bUo39ljNZnhFdO5a2CyyySup7l+3Omohfnl8/3P6zdSf4Vv3z+QhPGTsb5lnXUoRLRIkQeS7Dtvdy3b7jKGX8lXja87EJQR1J2/Q8WBGctytyAsZxdk90OjiyYyoJAbmkVSNqNYnyRxoEEi5QRkulVexQ+U5QyMQ8gREpoInUSGhUvL3I3/84TE5Cqj3pmgyZL5mlWQglKTRQWIpA2Wc8SDaI1NpUZiS0rJto9aIfA82eTJINGQCjYJofHXYie02JBUaIBKYPNZVRL2uhYwqZ6JFyUjMkoJAMoCyJaHnFHNbT8Iiln21GXthqds5k8dd7fftK5DL66Gk00bYhOiypcdJy5ljakkiRqoV8n3Mwgi9TVXk0iaq9yWPmtLM+/e+dWORcquGdMI7otmdWMrshRNRt0OxgndXbEzKsqua1nxm9qqWNr/84TE7DHULoTA0ZJd7t8jKsayaJne8+QpmMUgHqpYbsqeLoTsCCCPkp5YtiQNIHxR0dmQkaEggYQCEnQqpBeQ6UaN62JVaRLhg7VPFCTRxMu3mpXO3pdPJ6Und8u2RLkKEhRMbLahDXQ5ll0f8nfTjsWcp9x3d1dLx8dKvjr8PqdzJGhXTZYkDJfNRzns9hB3yOXUNnVVOvO0rfUKZDzrnqJqA5oXf1u3CGiNHoPlMulUdhGNTGmmM6SqEVTyzvj/84TE1y5cAojg0xJMVmOB69pdLDc71W4xWIosCJDi0m3EaXTkiJbt1AH7QhyIIpJYgBY1XbVipOEmI8UYfJpVQIKChoe0MExMnEWYT5qReMHaOo4bnxJMS0KgiioOIY9xdTI2ozA6rme2ltZGMfttZFJP3k0lIoxldckaxbHhyOSCByvfNsl3rTfO1pSKbcRA9jKQvXIVhkYWUz81yXFjGlc4sM2pXKYO5lZYFpDUcAvvryluhGSnaMTO05rZXfz/84TE0Cmb+o2A0ZC8SpjCikyL5LuymclUJMteB9o4b5UO7IUosP+3WvtGxhR6Nc0bIWVmrk5lutCx63t0T+ZLFrIPiyzP3LdyGTnqv8u8LCx0jaNJ/NncZ4iTg3DP46zfjNOE89zy1dne38tTIpwZi3KUdSFKoPOcQbScdvf9z19+wzq+cNqVwh/csbm0l7wcIGIcRNW/c5QDs8H4l2FlM5hTXxau3OSJ+xI+1kPoaTVfS7NmEENzesp7vHma3UT/84TE3Cs8BomA0ZKd0QqeV+1Y+np0xRwWSMtVUVTFiPEFNZAhhwm8PmbTObZEawJVG3BdO6DxC0fe5mVz/O5JOkz6gdKwUBcneY82Uo3/Kl+2O3R+d2O/du1tvzxPrzWeMbE4MGlKC5SJzD/Fbf/+Puf/vqW9++639KEvf6RJAg6F0TeD7DkaJOCuYBQB+4Y0plR7Ml+pJbV7eaHDbD23oXrU+6Eih55quxbl6FUenKlUuPoOPQmUam8K5IipvrP/84TE4ig8Bo5A08w1i2arZOF5knWvG6xWyd0O6cYCo+VGBtRFVla/U+6GPjstls3MFODgjJZ1HcsurzOlIprZZEmj1u76FBDvQFZQVCocmxhHfr/pWX3VUXHV9+7WUzuQ+WLMfnt27TPZFhyqujX47PVezTIxQxLYCsSDoyTUdav0MLWurW2oZy2Yex7d2XnNuz7r7WWhijbFqqpBpxuUu5TVlRB+PmT9VZ6Axn8pOmry2hFEE+mY5U0ERCDFukj/84TE9DPsEn1gTtgFLRWlhh8fX5Re+Cyia/fvP7kj2p0ARIEsRyFZh7kPjRh6OlfQGhfPk1tu1A6rxI8KNaKuIzZ9z2mWvWryzx4jcPAJBEGa++ZyzqZePf/fYaHfKnw3pjJzt+3ee6Xbf1MxHQQtAgaC2SuVtld/mz5HSVWLdNv95+1AIwAChD1YMIdY3UXTKUCwnEX8uh0tAd3QgvOGJ2l3+bbq9Xvvi9U1aauMpXdZt30gm6AlehdGli70Vjr/84TE1yarfo2gysxRRwsvVPaKjpItMC4meTlU8ddQm/8qm5dWr9Jaa6lPlz5bmiUhh+vqrdIZMQkreOodmWFVnv9zMcgq/ks59pdLpZPTkRz0aTFchVpk81bs1ut/zcvR6YLHdKs/kDlsx7It+9XX18NWr1Yj/lqMoKHUIO3SxE7fI3ptXPmuZ8SKKsNPfvbaPuusrH5cyftjkHyqgBjIPaODezQwvJyknpz0hg9XqKhuQpP0MiSPrJ71Yaqrffz/84TE7zLcLn2gHpgFqfu/VD+47QZCcjhlRBIm04ohXqTQ1pFjDNJDk+mMtbk08aKyUHsjS+KvseeYI+HImBoooaHtKJD7pEN+q3qyTHa9R2UWaFgDh2EwfnDP9HosW5++7nZt6ShzXcN7xyrGPNX37EoaLDQ+KEUF45BMOpP16j2W1i2VLqqirkfYcDP/d3K1gArghE5XxkGE0MJSd44udFXkjQKKOdqPUrG5TuxKVDVptVOocLn7jqQXMWq+adv/84TE1imb+omg0lBdVZWMxrrqdGzVw2/laOmPieLKnMuBFbK0EX74J1WJaYIiBUhaUmugU05lDogwqVYHxv25ukWTRGMZrfcp9NOowZ8ZslkYocHiUSbKX69TyofKz5UIzlFKCad/cqmsgpu3123ZGE3bsvBYhIxpZgMH91mt9/+fyP26lW+UbvLSjOGyL0QvaobVMACVsZNL2NZSoqCSulP9nbEGLCsPbFP6lUnicphO5hqGtVpojsM8rjctxvb/84TE4i1UAoZg0pLF3vFs/+zu66zYzdXL68heZlPTYmULTMDFKs3m6Q5sXOJObG3UXjRcKB9hYQhgRm4njMJqVi+tOC/i1ue6G3ALzhFDsOml/nri3eu/leZih13U3NS8TXFTUcRLrbF4ehwI41pCIMjibWu/6njvhYS17G9TLRsQMqp+rdDQ20NXm4YXUvSkMWrJ5bWfC3LK1/HK5ytO4PQ+VTG9jXkGOWP27Vz7uLOr+ttYpi+8z0peXULdH+P/84TE3yl8Borg0ZD1WJIf1V9Vvy13YIVn8tXkLUNbbntd5n3DtljUeZ4bnHfyaiPeu10xPssZKDpUMmqohOuT6fV3K+741G34FIt5J73j5xa7CpiSnixR4Edktnfz1c/Njq2QqbPKooiVrWh7jOhkKIZh0SpA9y5PDqygNCEMAECMFJLNawzd7RuXEUtEDX4YQHlj1DtGHzb0+xFADuwJ18X2uWklCdzA1NZ3BlLIaCfu5ubHJdZ22Srlj38LPdb/84TE7DH8En2A29E96QOcrYZNr7GfZzt18yiSP+RTwz+QlHH07bNE5KTbgEteQVlS8ubQPoFttX0oigAzI2BYRJ9Fjh+biTQ/ao1nSR6uE1XO2Eg2DIhD5WlHcQrLXzXTq59FzlVNpztaFLdnI97zapWbpxLmHSFSKmkk0HeiUvnq+/O3vdcX8TPNTJ9k3CBrO6e/RWqA6VJ2JPK8KUqEiNS/NNXSSu03n1Y8bU70jCCxpmYTdXUHPYmwTw6VYtv/84TE1yscBoZA0Zcd1EHUXLXrTd829Y9Ul/8PPPXJ6kmyu/Y6Gvt9lb7cmbUcPxZGp1EBY9HxoOkGsOlhfqtHdrXT1bf3boW0O6Pulh1hPq5H8pMFk/iYmGsqYbEsbLYeWLbZp3Fxnbj1UDrW8ui5uDF6CibRMg3nd8Xcxzejd/tqummFN7g+oiK5GgCWRtSLVS4KLhtbDUuxqPVL5y7fravZ6/cBMXy6uIQN2pqgdVKshbQ67eL96IYsfcykK5j/84TE3Soj/oWg09ZQuRcQ12OcljDVNDgx4JhBWX4kTTZIqQKsPQuxxxZYDWDJOWKB6VIJZUwMDpFUl8r88zvc588LMUuio68dpJIYyBDNW9KMuHW1GJZy5rY5MDiNvhN3slR3Vy5Zs7L2e44Q6ZobyI4cOrvcrdxP/W7P/3mUwynFtxdokxYvx3wRFQCcgTS3IbuU4xIG1Layrl16p6d3jTV5A/sbpM9NC/DutyLeP41b2G8oUGauKfWb/4vOzRb/84TE5yycBoGA0hb/8Gl4G/nOIj6HjSt16WzWAi63tI4W3PHfXrAvBblZG3AfYUatnxCmzp/iAxEnTs0FrcS8NzyrnHW3t5oUR0+g71LCrXNPEx94w6aosdSQCuSbv23NjVHz1FN8tiTr1JpQ1XQbafvfSB6vlA1irp8P3NKwTpXRTNgDYOMfEX87ea1X3u01DvLlh3TKyahaWQtPGyXwohUgBy2MSnNx3V8q8D6r/TW8Y9R0f7zeuUqPLujd1u7/84TE5zIUMn2g09c8q6r/iGCQoqoT47lRFq+uPS4YmLWyz67cTxFTZyzPEqO3kWTx55UQ/4kljBwSC5RynBMpRVQKAvQTNy4d46J6NES8sdeo1L+abb3xV7HuzN5PKySQxMMz8ul318V/Sv+1M7zTEVvt6X/UrMh7Z/6aQ9vdJWMDjPe72V/9TH+q+3dwZui3qGswO9jRykAbbdDWEqy3hMkGRFDLaaPhTKuFi2EyPuO3utinnNekSIIUPTNUTtf/84TE0SocBoZgyhb8RIwO7FblO/7HOXysJdRNSnwRzVYwynNqi7YccNud7sX6YbjGiLeIyg/EiHYciYQzhyUDUwH3ux8b3bPMdNEVN0kOQYEgZFRCKRot+Lq5X45+kcaSNk4d8QrRERF3p00z+txLigfGGJo1fx/8P/90/SGtrsq6gH+hekAZtQU8HM6euVLQsNZ1LnPTYgnHDk5nqa8aanMEUPtH0S7TtqUtxSQmVv/ZV/4vQNSqUV5YknMtB8r/84TE2yhD5opoy9BRaNVFvnFE7+aznyudKzyHshbQsxm9htDiFqmyNcRjDxKhcMEY6Sn1yIuaxzD8tl2SxjqxlWloXtE5Ouys4DC9xrdjHMnimf62p5QgsZjHynPybuLWTyLCOWSTj98IJObZJhWCqIUGh7V/mz91nlv+bu3aX84pmJnmaVStePrza3guMCJqtir/UtrU2S/ErNVTO4Lcj0HKT5CBxJt/q/qWlLyyHYoVj3wIk8QNCjtDXH8ptbX/84TE7S60Kn5A09JRWPNnRbPnmEx7bnC704pRDK7OkSuMEA60tx8leU9w4cGhgOgbCh4jg+K4+HEtjx01EHV3JIy/qBvfwIojVECwmH7zO3VfVTI26+ZEAfUkusozcrHCSk8c8boYLKeaC84lLm/77/re/59WOo95qYeVY4D+Y/lAK+HdDoZd+VUkjDQt2sotcyi9y3M2nqTiiF+n7ACfOOn+p0Mkr4MkOePvlhawnx2UYryr/18X9ImShBD7TF//84TE5Sl8Dobgy9A5Srq7CpRdOBupNwjNJDWy2/a04SV2WdiCeISeZOhwu4mBGUDKNpsXSLKOc+tb1PLubUZy9bNopqkh8yC5Ce1vYz9H8+vEs7/MUXKky+Wt/GttZ3K60Pu/Y+9E0prFkgQLLboec///bPdz+jRdbEWtTslpOMDjKUCqIA/aDMoxfqZzpVlD0OK9n8+uM7NnUpeKD6n7sL4cujs1r1Gxaf5a3M37VazVJ3s791/V+0t5ICK7HyT/84TE8i2sCoJg0k09R/drltSlXNxezsoZ2Vmr2MepYiTlBeKFhFcVdhjaQhBoRiImFZJBBNsosSoErRotms+mXo5yWq4beU1hUkcDQ4qSmMjU7Mi1h4bSZgYxJgiA0YeY11ElW9+VZ5aWR2/s54TowGmjFF4dYh+e5XGrZfsrSfyIsi6WNNsO9bHQAFHiakxBTUWqYCyljNBQXld+uQxEWb/efimLj9f0KGSscDw9LVeFz7XnxGuu5EaGakj+7yP/84TE7i8UGn5g0lE93LC0o1zHcRm+kUIqoMtLSWIyO4vsZeg55WU2g95chg+KsaUUPk+JKFaF5mh030pT1XE9SmPQzHsEtVc3Xzxx/qkTWPVx8RN9+bVT61Tx/X5qU7yQcUOvT3a/9ffYVUAoWoKFZn9j8kAHtrZco3/vUpUfD5udq0fd0dT8qskahnvD5pqeONm6tlgkORqZKg5RUrChwW6jFfrM7+PIodfJDt5ySgk2rNDesHOuL6NLMfpDtFz/84TE3yTDfopoylBV3uVmlKJKptT9HSYJQ85bAWD/n2hGGomkiVqhDH0eGLo0i2CCtIVy6sCW/CUmNmnvHhADIBAWeihbXqXlC7lDFJK9SZ3SIgRtuNRvOgldX1JJpb86e+SDVVJqrAZZaS7D4Pl3f/06Nw3W1lSmyLomlfarUkMpE8rr8kZE1SACaVgyKJU8RpcyVETk3Csqp42oJW3ONDIhtapq67NuM31gxRqvcxAxKmoxEWkaKi+Yka7CWAD/84TE/zHMKnpA0xMdLW8wEeOmqMpjeAkzjltXi7KodLaHQqwgqpjUqMePFhOIAMhEHTEiRQ/NzqJB8u3Zhpo7eDBZYjx19whrMghhIDEC2bPV7Wn9kG7WUIYXFSjg+sy7H8C8x+Dddmt54HyH6oWKigTzD3StF/HkNtXwzDsYVZh9wUw4fY1XuhMD1QACaYYhTHMd1IyWCin6E8dqzKWXsnnZXGlWJ41p6KJGJ0vmZIAtd1EneaaaK0jSK7o9jbf/84TE6i1UEn8A09BVy00WBp1ueYsj3kvi3IogyUVG1FFmIjiEGSRY+4t874KHFB+EowIxQOoJlHKQZJVHURI7XYYLxOr3a9iGHDki4D1FTp15bvmW9rltDFON4IulbGRa/FMtcPcLRixnWHBBwqO5S5X/nqX7u2PU452IHq0sQxJt0cGVLKALKdUN/oFdS5QqJFIKtO7o2rbyzuq5FwP9SI27aar5++nL4TtnmmzxrQqYn8eqSv90UlkCwcfrh6r/84TE5ys8EoMIytDV18lNF3IsMkwdHdlZHr/EGM8T9JjZFtQw4XC0hoJjROI0HiC48TwIaFsdbOiLC3pGMtKmRYsgOBFFxRrbbupj/maVoYo8Rw93qKl3pbm/e6hInxyMeRZzKSQo5GmOq/77i+OoP2ZSTKhtx2NR74dNAAhhBIsvoJJMvuV24BhmYx3B+6m+1Vh6ed3orbH0eDvn3qvq2w9/xEy27+nVUiUCfudofhv8kM8ihcYmQk+Mz2rRJqT/84TE7So8DoJg09BVWEv1T8YSetl+8Wt6sicYAgPTsHxUFBFDlCYMEWLLGGZPyLSz4NJz8e+b6k9DENwK1NVXI7vrf/dbTMONxiaQ8Fz2Z+dr7fj6SVjOMU7o4zJjaG2UQwzhzIwykvn/TffyPclB0bMFpt1h5Jd8nj8I/4xKdWAo5ZXSWX2lU+MhScVAV2UzN15qPtuKRy+LhyN6JQLw/INNmoGZncQ457VIRj9p83tqRaJmV3kIt8vVtrJuRGj/84TE9y2kLnpg0tLRoTtPnl1TWykx54ogr+cIb5Sin7MlicoJsYRHVDO6caQGZpuWw1myV7p5UdzxqSlSQCohQjkV9jHMvyvPd+RudS+Cwoi1eP25b2cnv6cW439z/O1NBmc2jQRypbD7/kPu3dZmTOyZjkFry9jiPUjtZ1qqgCuuUkAWcoY7PlVcp2f2U0kupWpSz7vujLdnIGutmJyhvibpBeD4Q2UhoZu9JmbF8IIsfwenq44tWsgRTyzSHKX/84TE8yxcEn5A0tKdWyTyZJj9IZzDeIVxtPMBwIYeCofOEAg0aIqMwUEVaPZFOc2UWiB/VCZlhED0oSiEHgqKoc1Ust3N6TMlWakRiKHw47/qIjqtih9PxUaZs1Y9SS1cUtp4m7/te50ZnGqOOZIcm2thchTE0eTVQAJIhSE5RLIlSTpDaP7RqrJsJl5pTuVzbwK14Wcf1nv/bWhBlulpzJjzd+kt7uz0zhxtk7Jq3SnXLV+tmr9vG3AdpbluD/r/84TE9CsMEn5QyxCMzl7Qpf6swXUUlxqzj18TZCww1ECIYaogMAiJI6uk2DCVsaMGL2oqmPcstBWz2UVHG0YNiFG2614zrMlfr5dVF6hzTp8kUGJy8EjlXDaqlmG77qj0riw88vhK4nFquUXw+7XhcchPPN7LzONtkzMsfJIdI5XWlkA/5c0OAIEjM1fIZyMZ0cVhnqIE7VVrGENaLjdYUb+kjEeNrvuBCYacy91uY+Jx6ySPC5I1YkRA5dY9nxX/84TE+i9EAnsAyxL93kQxY4cREcXZpfKYlqJoVNXXRktCkCUg4OQcHCCKDhgNzsIExuMGTUMyTCQ0t3xMMHInSAvuf8Tdd1twmijhpZppw4X22VoqqltrhxvUaDS/tgdJpc0W/i0n+CZX6hx03SCHfybNTNC0X+N2FSAcoUiN2mkvDenRFBBTJ/qKK69Rmku+MCQmPi9soBgBxvUnmm1yPHLNoerfwcXMlAmBykstg3B+QnMiWxVJVAgOFk5XWMD/84TE8CpULn5gy9BV9NWz/yC6r9FJSUPNnK1ssXPNIRMMCMdlAlLimZiGNkOyImILSYSe0pBKT55mro3iGB8nJkCKU7Wa/3xuMp9vLXZJBSRsCYqel+0nFf7LZpOp0JV+1NjrI1SolD9LoKRTyo5X9NNof6zDmISC01G5PberkVOzu+8pPJkAB6QOQBpBZTAQUhZIy3A0qhGXOgBxv/tz0UIzeocj4YexR/41Yn+FMeAbApALEVcCzX3XU0HUOoj/84TE+S/0MnJg0hKZQNVGM2hwqLMdKtJKrTLras0MKqoNSQWkiomBSKipm4fFHisxEB9EXZQfDVGVDMqxIrM0HoqJh6TDXNYy1/9lyWOYoTi2LHfzDTr81vDTNcszYqLC12OD1TVura/8lPna4oaxQjbVO01MCw9sFVogkZRJ5mGpbEqJ1TjRDnx+ISIBbmL/XrCpqMY9WUpWyk1/Wx++pSikiKgiwTK0tNCQsrNK5FVm8Iia1Qs2KUKHJKpM55T/84TE7CmsEmpINlAEvcc6rvGrrb/RLsEwhMyAUcDS6FmxSmo1ZCCLkV9Y16laFn/0tKVqohCBnIraWBJ0rihQ5JqrjXlLrQmyiGQAuuMv7j/1sl6Imo/xpqaGMYIsWeQoASfn9fy//tnylv8izyFn3FJFHPLVQK8IKiiqMNQAuClFsJOgHNuN0cwuw5ywGMhLEDJgwNHJlYKDjl9lsMjVrJS8mChgQNHIyZbDI4yjVTzYolSx1NRdh7KJVZZeE8//84TE+CzkCjBIyJJtV1X/8ZKpJThvxEQlixdScLWVOHE1Jwuk0kk4Tc0hRFTqk4Tzc/ldXV1d/+6v+5RlFZNJdOG5JlEVLFi6k88lSxZdScJw3+6urq6zclGUVlU1G3NISIZGg8XQN5tXVXVyVSTSSm6QNU/uwapMQU1FMy4xMDCqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqr/84TE9yvEAXwMeNKdqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqqo=" },
  { id: "mbira_real_05", hz: 312.5, asset: "asset:mbira_real_05.mp3", b64: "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" },
  { id: "mbira_real_06", hz: 373.1, asset: "asset:mbira_real_06.mp3", b64: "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" },
  { id: "mbira_real_07", hz: 499.7, asset: "asset:mbira_real_07.mp3", b64: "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" },
  { id: "mbira_real_08", hz: 555.1, asset: "asset:mbira_real_08.mp3", b64: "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" },
  { id: "mbira_real_09", hz: 663.1, asset: "asset:mbira_real_09.mp3", b64: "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" },
  { id: "mbira_real_10", hz: 856.4, asset: "asset:mbira_real_10.mp3", b64: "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" },
];

let decodedRealMbiraBank: DecodedRealMbiraSample[] = [];
let realMbiraDecodePromise: Promise<boolean> | null = null;

function decodeAudioDataCompat(ctx: BaseAudioContext, buf: ArrayBuffer): Promise<AudioBuffer> {
  return new Promise((resolve, reject) => {
    try {
      const p = ctx.decodeAudioData(buf, resolve, reject);
      if (p && typeof p.then === "function") {
        p.then(resolve, reject);
      }
    } catch (err) {
      reject(err);
    }
  });
}

function base64ToArrayBuffer(b64: string): ArrayBuffer {
  const bin = atob(b64);
  const len = bin.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = bin.charCodeAt(i);
  }
  return bytes.buffer;
}

function decodeRealMbiraBank(preferredCtx?: BaseAudioContext | null): Promise<boolean> {
  if (decodedRealMbiraBank.length === REAL_MBIRA_SAMPLES.length) {
    return Promise.resolve(true);
  }
  if (realMbiraDecodePromise) return realMbiraDecodePromise;
  if (typeof window === "undefined") return Promise.resolve(false);

  let ctx: BaseAudioContext | null = preferredCtx ?? null;
  if (!ctx) {
    const OffCtx =
      window.OfflineAudioContext ||
      (window as unknown as { webkitOfflineAudioContext?: typeof OfflineAudioContext })
        .webkitOfflineAudioContext;
    if (OffCtx) {
      try {
        ctx = new OffCtx(1, 1, 24000);
      } catch {
        ctx = null;
      }
    }
  }
  if (!ctx) return Promise.resolve(false);

  const decodeCtx = ctx;
  realMbiraDecodePromise = Promise.all(
    REAL_MBIRA_SAMPLES.map(async (def): Promise<DecodedRealMbiraSample> => {
      const ab = base64ToArrayBuffer(def.b64);
      const audioBuf = await decodeAudioDataCompat(decodeCtx, ab);
      const ch = audioBuf.getChannelData(0);
      let start = 0;
      while (start < ch.length && Math.abs(ch[start]) < 0.008) start++;
      start = Math.max(0, start - 3);
      const trimmed = ch.slice(start);
      let peak = 0.0001;
      for (let i = 0; i < trimmed.length; i++) {
        const a = Math.abs(trimmed[i]);
        if (a > peak) peak = a;
      }
      const scale = 0.96 / peak;
      for (let i = 0; i < trimmed.length; i++) {
        trimmed[i] *= scale;
      }
      return {
        id: def.id,
        hz: def.hz,
        pcm: trimmed,
        sampleRate: audioBuf.sampleRate,
        buffer: audioBuf,
        startOffsetSec: start / audioBuf.sampleRate,
      };
    })
  )
    .then((decoded) => {
      decodedRealMbiraBank = decoded;
      return true;
    })
    .catch(() => {
      realMbiraDecodePromise = null;
      return false;
    });

  return realMbiraDecodePromise;
}

function findClosestRealMbiraSample(targetHz: number): DecodedRealMbiraSample | null {
  if (decodedRealMbiraBank.length === 0 || targetHz <= 0) return null;
  let best = decodedRealMbiraBank[0];
  let bestDist = Math.abs(Math.log2(targetHz / best.hz));
  for (let i = 1; i < decodedRealMbiraBank.length; i++) {
    const s = decodedRealMbiraBank[i];
    const d = Math.abs(Math.log2(targetHz / s.hz));
    if (d < bestDist) {
      bestDist = d;
      best = s;
    }
  }
  return best;
}


function synthesizeVoiceSample(
  voice: InstrumentVoice,
  freq: number,
  t: number,
  buzz: boolean
): number {
  const twoPi = Math.PI * 2;
  const isBass = freq < 230;
  const isMid = freq >= 230 && freq < 420;
  let sample = 0;

  if (voice === "mbira_clean") {
    // Acoustic Shona mbira on a wooden gwariva soundboard, with zero machachara:
    // pure forged-steel tine attack, bell overtones, warm body, short pluck, no buzz/sizzle/rattle.
    const bend = 1 + 0.0032 * Math.exp(-t * 48);
    const f = freq * bend;
    const pluckDrop = 0.46 + 0.54 * Math.exp(-t * 28);
    const eFund = pluckDrop * Math.exp(-t * (isBass ? 1.55 : isMid ? 1.85 : 2.15));
    const eOct = Math.exp(-t * (isBass ? 4.4 : 6.6));
    const eBell2 = Math.exp(-t * 16.5);
    const eBell3 = Math.exp(-t * 28.0);
    const eBell4 = Math.exp(-t * 36.0);
    // Thumbnail-on-steel attack: short harmonic tick with no broadband noise
    const nailClick =
      t < 0.0036
        ? (1 - t / 0.0036) *
          (0.42 * Math.sin(twoPi * Math.min(4200, f * 7.1) * t) +
            0.18 * Math.sin(twoPi * Math.min(5600, f * 11.3) * t)) *
          0.38
        : 0;
    // Warm gwariva wooden soundboard bloom (body modes ~98 Hz and ~176 Hz)
    const gwariva =
      (isBass ? 0.34 : isMid ? 0.18 : 0.11) * Math.exp(-t * 14.5) * Math.sin(twoPi * 98 * t) +
      (isBass ? 0.16 : 0.08) * Math.exp(-t * 19.0) * Math.sin(twoPi * 176 * t);
    sample =
      (isBass ? 0.92 : 0.8) * eFund * Math.sin(twoPi * f * t) +
      (isBass ? 0.38 : 0.2) * eOct * Math.sin(twoPi * f * 2.003 * t) +
      0.14 * eBell2 * Math.sin(twoPi * f * 2.756 * t) +
      0.08 * eBell3 * Math.sin(twoPi * f * 5.404 * t) +
      0.045 * eBell4 * Math.sin(twoPi * f * 6.267 * t) +
      gwariva +
      nailClick;
    // The clean voice itself has no buzzer; the machachara toggle can still add bottle-cap buzz.
    if (buzz && t < 0.2) {
      const buzzEnv = Math.exp(-t * (isBass ? 30 : 38)) * (0.5 + 0.5 * Math.sin(twoPi * 68 * t));
      const metalSizzle =
        0.55 * Math.sin(twoPi * (isBass ? 2740 : 3280) * t) * Math.sin(twoPi * 39 * t) +
        0.45 * (Math.random() * 2 - 1);
      sample += 0.16 * buzzEnv * metalSizzle;
    }
    return sample;
  }

  if (voice === "real_mbira") {
    // Authentic acoustic Mbira Dzavadzimu inside a calabash deze gourd:
    // 1. Crisp thumbnail-on-iron pluck transient (first 4ms) with a short metallic tick
    const nailClick =
      t < 0.004
        ? (1 - t / 0.004) *
          (0.62 * Math.sin(twoPi * 3650 * t) + 0.22 * Math.sin(twoPi * 5280 * t) + 0.16 * (Math.random() * 2 - 1)) *
          0.52
        : 0;
    // 2. Cantilevered forged-iron tine modes (fundamental + gourd octave + 2.756x + 5.404x iron shimmer)
    // Measured Dzavadzimu: quick initial drop (crisp pluck) then slow real tail (~-10..-12 dB/s)
    const pluckDrop = 0.5 + 0.5 * Math.exp(-t * 26);
    const eFund = pluckDrop * Math.exp(-t * (isBass ? 1.35 : isMid ? 1.55 : 1.85));
    const eOct = Math.exp(-t * (isBass ? 3.8 : 6.1));
    const eBar2 = Math.exp(-t * 18.5);
    const eBar3 = Math.exp(-t * 38.0);
    // Slight natural pitch drop right after thumb release (real iron tine stiffness)
    const bend = 1 + 0.004 * Math.exp(-t * 55);
    const f = freq * bend;
    // 3. Hollow calabash deze gourd sympathetic body bloom (~185 Hz)
    const dezeBody =
      (isBass ? 0.24 : 0.12) * Math.exp(-t * 22.0) * Math.sin(twoPi * 185 * t);
    sample =
      (isBass ? 0.78 : 0.84) * eFund * Math.sin(twoPi * f * t) +
      (isBass ? 0.42 : 0.22) * eOct * Math.sin(twoPi * f * 2.002 * t) +
      0.16 * eBar2 * Math.sin(twoPi * f * 2.756 * t) +
      0.09 * eBar3 * Math.sin(twoPi * f * 5.404 * t) +
      0.06 * eBar3 * Math.sin(twoPi * f * 6.267 * t) +
      dezeBody +
      nailClick;
    // 4. Amplitude-coupled machachara bottle-cap rattle (stronger on bass tines, natural acoustic decay)
    if (buzz && t < 0.22) {
      const rattleMod = 0.5 + 0.5 * Math.sin(twoPi * (isBass ? 52 : 78) * t);
      // Measured >2.5 kHz buzz: ~20 dB down within ~40-100 ms
      const rattleEnv = Math.exp(-t * (isBass ? 28 : 36)) * (isBass ? 0.2 : 0.13);
      const metalSizzle =
        0.58 * Math.sin(twoPi * (isBass ? 2860 : 3420) * t) * Math.sin(twoPi * 41 * t) +
        0.42 * (Math.random() * 2 - 1);
      sample += rattleEnv * rattleMod * metalSizzle;
    }
  } else if (voice === "timbila") {
    // Chopi Timbila (Mozambican mwenje wooden xylophone + calabash resonator mirliton buzz):
    // Warm mwenje wooden bar fundamental + classic arch-cut 4x overtone + woody mallet attack + kudzidza buzz
    const eFund = Math.exp(-t * (isBass ? 3.1 : isMid ? 4.2 : 5.4));
    const eOct = Math.exp(-t * (isBass ? 5.6 : 7.6));
    const e4x = Math.exp(-t * (isBass ? 11.0 : 14.5));
    const mallet =
      t < 0.011
        ? Math.exp(-t * 250) *
          (0.55 * Math.sin(twoPi * Math.min(3200, freq * 2.35) * t) + 0.45 * (Math.random() * 2 - 1)) *
          0.38
        : 0;
    const mirlitonEnv = Math.exp(-t * (isBass ? 4.6 : 6.2)) * (buzz ? 0.24 : 0.11);
    const mirlitonMod = 0.5 + 0.5 * Math.sin(twoPi * freq * t);
    const mirliton =
      t < 0.42
        ? mirlitonEnv *
          (0.55 * Math.sin(twoPi * freq * 2.005 * t) * mirlitonMod +
            0.45 * (Math.random() * 2 - 1) * mirlitonMod)
        : 0;
    sample =
      0.86 * eFund * Math.sin(twoPi * freq * t) +
      (isBass ? 0.28 : 0.18) * eOct * Math.sin(twoPi * freq * 2.0 * t) +
      0.34 * e4x * Math.sin(twoPi * freq * 3.98 * t) +
      mallet +
      mirliton;
  } else if (voice === "marimba") {
    // Warm woody rosewood bar: strong pure fundamental + 3.98x marimba overtone + soft mallet knock
    const e1 = Math.exp(-t * (isBass ? 2.4 : 3.6));
    const e2 = Math.exp(-t * 14.0);
    const mallet = t < 0.015 ? Math.exp(-t * 220) * (Math.random() * 2 - 1) * 0.28 : 0;
    sample =
      0.88 * e1 * Math.sin(twoPi * freq * t) +
      0.32 * e2 * Math.sin(twoPi * freq * 3.98 * t) +
      (isBass ? 0.25 * e1 * Math.sin(twoPi * freq * 2 * t) : 0) +
      mallet;
  } else if (voice === "balafon") {
    // West African balafon: woody bar + spider-egg mirliton gourd buzz
    const e1 = Math.exp(-t * 3.0);
    const e2 = Math.exp(-t * 10.5);
    sample =
      0.8 * e1 * Math.sin(twoPi * freq * t) +
      0.3 * e2 * Math.sin(twoPi * freq * 3.85 * t) +
      0.22 * e2 * Math.sin(twoPi * freq * 2 * t);
    if (t < 0.34) {
      const buzzEnv = Math.exp(-t * 8.5) * (0.55 + 0.45 * Math.sin(twoPi * 95 * t));
      sample += 0.24 * buzzEnv * (Math.random() * 2 - 1);
    }
  } else if (voice === "kora") {
    // Plucked West African 21-string kora / ngoni harp-lute: crisp string pluck + singing harmonics
    const e1 = Math.exp(-t * (isBass ? 1.5 : 2.1));
    const e2 = Math.exp(-t * 3.4);
    const e3 = Math.exp(-t * 6.2);
    const pluck = t < 0.012 ? Math.exp(-t * 180) * (Math.random() * 2 - 1) * 0.22 : 0;
    sample =
      0.66 * e1 * Math.sin(twoPi * freq * t) +
      0.46 * e2 * Math.sin(twoPi * freq * 2 * t) +
      0.32 * e3 * Math.sin(twoPi * freq * 3 * t) +
      0.18 * e3 * Math.sin(twoPi * freq * 4 * t) +
      0.12 * e3 * Math.sin(twoPi * freq * 5 * t) +
      pluck;
  } else if (voice === "guitar") {
    // Shona Sungura / bright acoustic guitar: crisp pick attack + rich odd/even string harmonics
    const e1 = Math.exp(-t * (isBass ? 1.8 : 2.6));
    const e2 = Math.exp(-t * 4.2);
    const e3 = Math.exp(-t * 7.8);
    const pick = t < 0.01 ? (1 - t / 0.01) * (Math.random() * 2 - 1) * 0.32 : 0;
    sample =
      0.62 * e1 * Math.sin(twoPi * freq * t) +
      0.5 * e2 * Math.sin(twoPi * freq * 2 * t) +
      0.34 * e2 * Math.sin(twoPi * freq * 3 * t) +
      0.22 * e3 * Math.sin(twoPi * freq * 4 * t) +
      0.14 * e3 * Math.sin(twoPi * freq * 6 * t) +
      pick;
  } else if (voice === "rhodes") {
    // Classic Rhodes electric piano: warm sine body + glassy tine bell + subtle 4.5Hz tremolo
    const trem = 0.88 + 0.12 * Math.sin(twoPi * 4.5 * t);
    const e1 = Math.exp(-t * 1.45);
    const eBell = Math.exp(-t * 11.5);
    sample =
      (0.84 * e1 * Math.sin(twoPi * freq * t) +
        0.24 * Math.exp(-t * 3.0) * Math.sin(twoPi * freq * 2 * t) +
        0.34 * eBell * Math.sin(twoPi * freq * 7.0 * t)) *
      trem;
  } else if (voice === "synth") {
    // Warm detuned analog poly-synth pluck (dual detuned saw-like harmonic stack)
    const e1 = Math.exp(-t * 2.1);
    const eFilt = Math.exp(-t * 5.8);
    const fA = freq * 0.996;
    const fB = freq * 1.004;
    sample =
      0.46 * e1 * (Math.sin(twoPi * fA * t) + Math.sin(twoPi * fB * t)) +
      0.3 * eFilt * (Math.sin(twoPi * fA * 2 * t) + Math.sin(twoPi * fB * 2 * t)) +
      0.18 * eFilt * Math.sin(twoPi * freq * 3 * t) +
      0.12 * eFilt * Math.sin(twoPi * freq * 4 * t);
  } else if (voice === "steelpan") {
    // Caribbean steelpan / crystal bell: bright octave & fifth partials with shimmering sustain
    const e1 = Math.exp(-t * 1.65);
    const e2 = Math.exp(-t * 2.8);
    const e3 = Math.exp(-t * 6.5);
    sample =
      0.66 * e1 * Math.sin(twoPi * freq * t) +
      0.52 * e2 * Math.sin(twoPi * freq * 2 * t) +
      0.28 * e3 * Math.sin(twoPi * freq * 3 * t) +
      0.22 * e3 * Math.sin(twoPi * freq * 4.02 * t);
  } else {
    // Default: authentic Shona Mbira Dzavadzimu forged-steel tines + optional machachara buzz
    const w1 = isBass ? 0.62 : 0.72;
    const w2 = isBass ? 0.62 : isMid ? 0.38 : 0.28;
    const w3 = isBass ? 0.42 : 0.22;
    const w4 = isBass ? 0.24 : 0.12;
    const wMetal = isBass ? 0.28 : 0.24;
    // Measured Dzavadzimu shape: crisp attack + fast early drop, then the slow real tail (~-10..-12 dB/s)
    const pluckDrop = 0.48 + 0.52 * Math.exp(-t * 26);
    const env1 = pluckDrop * Math.exp(-t * (isBass ? 1.35 : isMid ? 1.55 : 1.85));
    const env2 = Math.exp(-t * (isBass ? 4.0 : 6.8));
    const env3 = Math.exp(-t * 10.5);
    const envMetal = Math.exp(-t * 24.0);
    const nailClick =
      t < 0.004
        ? (1 - t / 0.004) *
          (0.58 * Math.sin(twoPi * 3520 * t) + 0.22 * Math.sin(twoPi * 5100 * t) + 0.2 * (Math.random() * 2 - 1)) *
          0.46
        : 0;
    sample =
      w1 * env1 * Math.sin(twoPi * freq * t) +
      w2 * env2 * Math.sin(twoPi * freq * 2 * t) +
      w3 * env3 * Math.sin(twoPi * freq * 3 * t) +
      w4 * env3 * Math.sin(twoPi * freq * 4 * t) +
      wMetal * envMetal * Math.sin(twoPi * freq * 2.756 * t) +
      nailClick;
    if (buzz && t < 0.2) {
      // Measured >2.5 kHz buzz: ~20 dB down within ~40-100 ms
      const buzzEnv = Math.exp(-t * (isBass ? 30 : 38)) * (0.5 + 0.5 * Math.sin(twoPi * 68 * t));
      const metalSizzle =
        0.55 * Math.sin(twoPi * (isBass ? 2740 : 3280) * t) * Math.sin(twoPi * 39 * t) +
        0.45 * (Math.random() * 2 - 1);
      sample += 0.16 * buzzEnv * metalSizzle;
    }
  }
  return sample;
}

function buildMbiraWavUrl(
  freq: number,
  buzz: boolean,
  loudness: LoudnessMode = "max",
  voice: InstrumentVoice = DEFAULT_MBIRA_VOICE,
  volPct: number = 300,
  clarity: number = DEFAULT_CLARITY
): string {
  const sampleRate = 22050;
  const isBass = freq < 230;
  const realSample = voice === "real_mbira" ? findClosestRealMbiraSample(freq) : null;
  const duration = realSample
    ? Math.min(
        isBass ? 1.15 : freq < 450 ? 0.9 : 0.72,
        Math.max(0.35, (realSample.pcm.length / realSample.sampleRate) / Math.max(0.25, freq / realSample.hz))
      )
    : voice === "timbila"
      ? isBass ? 0.55 : freq < 450 ? 0.46 : 0.38
      : voice === "mbira_clean"
        ? isBass ? 0.48 : freq < 450 ? 0.36 : 0.3
        : isBass ? 0.5 : freq < 450 ? 0.38 : 0.32;
  const numSamples = Math.floor(sampleRate * duration);
  const buffer = new ArrayBuffer(44 + numSamples * 2);
  const view = new DataView(buffer);

  const writeStr = (offset: number, str: string) => {
    for (let i = 0; i < str.length; i++) {
      view.setUint8(offset + i, str.charCodeAt(i));
    }
  };
  writeStr(0, "RIFF");
  view.setUint32(4, 36 + numSamples * 2, true);
  writeStr(8, "WAVE");
  writeStr(12, "fmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeStr(36, "data");
  view.setUint32(40, numSamples * 2, true);

  const boostMult = loudness === "max" ? 3.2 : loudness === "loud" ? 2.2 : 1.3;
  const volDrive = Math.max(0.4, Math.min(2.4, volPct / 100));
  const raw = new Float32Array(numSamples);
  let peak = 0.0001;

  const tineShaper = createTineShaper(freq, sampleRate);
  const buzzShaper = createBuzzShaper(sampleRate);
  const clarityAmt = clampClarity(clarity);
  if (realSample) {
    const pcm = realSample.pcm;
    const maxIdx = pcm.length - 1;
    const srcStep = (freq / realSample.hz) * (realSample.sampleRate / sampleRate);
    const cleanDrive = Math.min(2.15, 0.68 * boostMult * Math.min(1.5, volDrive));
    const twoPi = Math.PI * 2;
    const tighten = 1 + 0.18 * (clarityAmt / 100);
    for (let i = 0; i < numSamples; i++) {
      const t = i / sampleRate;
      const srcPos = i * srcStep;
      const idx0 = Math.floor(srcPos);
      let s = 0;
      if (idx0 < maxIdx) {
        const frac = srcPos - idx0;
        s = pcm[idx0] * (1 - frac) + pcm[idx0 + 1] * frac;
      } else if (idx0 === maxIdx) {
        s = pcm[maxIdx];
      }
      s = shapeTineSample(s, t, freq, clarityAmt, tineShaper);
      // Subtle machachara bottle-cap buzz layer when buzz is enabled
      if (buzz && t < 0.18) {
        const rattleMod = 0.5 + 0.5 * Math.sin(twoPi * (isBass ? 54 : 80) * t);
        const rattleEnv = Math.exp(-t * (isBass ? 28 : 36)) * (isBass ? 0.12 : 0.08);
        s += rattleEnv * rattleMod * shapeBuzzNoise(Math.random() * 2 - 1, buzzShaper);
      }
      const tail = Math.exp(-t * (isBass ? 0.55 : 0.85) * tighten);
      const endFade = t > duration - 0.05 ? Math.max(0, (duration - t) / 0.05) : 1;
      const shaped = softKneeClip(s, cleanDrive, 0.74) * tail * endFade;
      raw[i] = shaped;
      const abs = Math.abs(shaped);
      if (abs > peak) peak = abs;
    }
  } else {
    const drive = (isBass ? 2.25 : 1.9) * boostMult * volDrive;
    for (let i = 0; i < numSamples; i++) {
      const t = i / sampleRate;
      const attack = t < 0.0024 ? t / 0.0024 : 1;
      let sample = synthesizeVoiceSample(voice, freq, t, buzz);
      sample = shapeTineSample(sample, t, freq, clarityAmt, tineShaper);
      // Apply crisp decay AFTER soft-clipping so the pluck stays punchy and cuts out cleanly
      const decayRate =
        voice === "timbila"
          ? isBass ? 4.2 : freq < 450 ? 5.6 : 7.0
          : voice === "mbira_clean"
            ? isBass ? 7.6 : freq < 450 ? 10.0 : 12.0
            : isBass ? 7.1 : freq < 450 ? 9.4 : 11.2;
      const postDecay = Math.exp(-t * decayRate * (1 + 0.12 * (clarityAmt / 100)));
      const endFade = t > duration - 0.04 ? Math.max(0, (duration - t) / 0.04) : 1;
      const shaped = softKneeClip(sample * attack, drive, 0.74) * postDecay * endFade;
      raw[i] = shaped;
      const abs = Math.abs(shaped);
      if (abs > peak) peak = abs;
    }
  }

  const ceiling = volPct <= 0 ? 0 : loudness === "normal" ? 0.88 : 0.999;
  const norm = ceiling / peak;
  for (let i = 0; i < numSamples; i++) {
    const v = Math.max(-1, Math.min(1, raw[i] * norm));
    view.setInt16(44 + i * 2, Math.round(v * 32767), true);
  }

  const blob = new Blob([buffer], { type: "audio/wav" });
  return URL.createObjectURL(blob);
}


type OrchestraPart =
  | "duriro"
  | "dongonda"
  | "kushaura"
  | "kutsinhira"
  | "bass_interlock"
  | "high_counter"
  | "solo";

const ORCHESTRA_PART_OPTIONS: Array<{ value: OrchestraPart; label: string }> = [
  { value: "kushaura", label: "Part: Kushaura (lead)" },
  { value: "kutsinhira", label: "Part: Kutsinhira (interlock)" },
  { value: "duriro", label: "Part: Duriro interlock (mid)" },
  { value: "dongonda", label: "Part: Dongonda bass pulse" },
  { value: "bass_interlock", label: "Part: Bass Interlock" },
  { value: "high_counter", label: "Part: High Counter-line" },
  { value: "solo", label: "Part: Solo/Lead" },
];

const PART_SHORT: Record<OrchestraPart, string> = {
  duriro: "Duriro",
  dongonda: "Dongonda",
  kushaura: "Kushaura",
  kutsinhira: "Kutsinhira",
  bass_interlock: "Bass Interlock",
  high_counter: "High Counter-line",
  solo: "Solo/Lead",
};

type MbiraSlot = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13;
/** Added orchestra mbiras M5-M13 (M7-M10 joined in v5.3; M11-M13 expand the ensemble; off by default). */
type ExtraSlot = 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13;
const ALL_SLOTS: readonly MbiraSlot[] = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13];
const EXTRA_SLOTS: readonly ExtraSlot[] = [5, 6, 7, 8, 9, 10, 11, 12, 13];
const isExtraSlot = (n: number): n is ExtraSlot => n >= 5 && n <= 13;
const isMbiraSlot = (n: number): n is MbiraSlot => Number.isInteger(n) && n >= 1 && n <= 13;

const SLOT_COLORS: Record<MbiraSlot, string> = {
  1: "#F59E0B",
  2: "#A855F7",
  3: "#0EA5E9",
  4: "#F43F5E",
  5: "#22C55E",
  6: "#F97316",
  7: "#14B8A6",
  8: "#EAB308",
  9: "#6366F1",
  10: "#EC4899",
  11: "#84CC16",
  12: "#06B6D4",
  13: "#F472B6",
};
const SLOT_COLORS_DARK: Record<MbiraSlot, string> = {
  1: "#D97706",
  2: "#7C3AED",
  3: "#0284C7",
  4: "#E11D48",
  5: "#16A34A",
  6: "#EA580C",
  7: "#0F766E",
  8: "#A16207",
  9: "#4F46E5",
  10: "#BE185D",
  11: "#4D7C0F",
  12: "#0E7490",
  13: "#DB2777",
};
// Default stereo placement keeps the core/bass near centre and spreads interlocking parts.
// Width stays moderate so the mix still collapses cleanly on mono phone speakers.
const DEFAULT_PANS: Record<MbiraSlot, number> = { 1: 0.0, 2: 0.3, 3: -0.38, 4: -0.08, 5: 0.5, 6: 0.12, 7: -0.5, 8: 0.4, 9: -0.24, 10: 0.22, 11: -0.62, 12: 0.56, 13: -0.14 };

// Added Mbiras 5 & 6 (orchestra expansion beyond the 4-mbira Nharira core).
interface ExtraMbiraCfg {
  added: boolean;
  vol: number;
  tuningId: string;
  root: string;
  reg: number;
  song: SongId;
  linked: boolean;
  part: OrchestraPart;
  voice: InstrumentVoice;
}
const EXTRA_DEFAULTS: Record<ExtraSlot, ExtraMbiraCfg> = {
  5: { added: false, vol: 75, tuningId: "nyamaropa", root: "G", reg: 1, song: DEFAULT_MBIRA_SONG, linked: true, part: "high_counter", voice: DEFAULT_MBIRA_VOICE },
  6: { added: false, vol: 72, tuningId: "dongonda", root: "G", reg: -1, song: DEFAULT_MBIRA_SONG, linked: true, part: "bass_interlock", voice: DEFAULT_MBIRA_VOICE },
  // M7-M10: off by default. They double existing core parts (kushaura, kutsinhira, duriro, dongonda)
  // in Mbira 1's own tuning, so adding them keeps the core instead of adding more high or bass lines.
  7: { added: false, vol: 70, tuningId: "gandanga", root: "A", reg: 0, song: DEFAULT_MBIRA_SONG, linked: true, part: "kushaura", voice: DEFAULT_MBIRA_VOICE },
  8: { added: false, vol: 70, tuningId: "gandanga", root: "A", reg: 0, song: DEFAULT_MBIRA_SONG, linked: true, part: "kutsinhira", voice: DEFAULT_MBIRA_VOICE },
  9: { added: false, vol: 68, tuningId: "gandanga", root: "A", reg: 0, song: DEFAULT_MBIRA_SONG, linked: true, part: "duriro", voice: DEFAULT_MBIRA_VOICE },
  10: { added: false, vol: 66, tuningId: "gandanga", root: "A", reg: 0, song: DEFAULT_MBIRA_SONG, linked: true, part: "dongonda", voice: DEFAULT_MBIRA_VOICE },
  // M11-M13: off by default. A second high counter-line, a second bass interlock, and a +1 oct solo.
  11: { added: false, vol: 64, tuningId: "nyamaropa", root: "C", reg: 1, song: DEFAULT_MBIRA_SONG, linked: true, part: "high_counter", voice: DEFAULT_MBIRA_VOICE },
  12: { added: false, vol: 62, tuningId: "dongonda", root: "C", reg: -1, song: DEFAULT_MBIRA_SONG, linked: true, part: "bass_interlock", voice: DEFAULT_MBIRA_VOICE },
  13: { added: false, vol: 60, tuningId: "gandanga", root: "A", reg: 1, song: DEFAULT_MBIRA_SONG, linked: true, part: "solo", voice: DEFAULT_MBIRA_VOICE },
};
/** Timing offset / detune of an extra board. M5/M6 keep their previous values; later extras follow the part they play. */
const extraOffsetSteps = (n: ExtraSlot, song: SongId, part: OrchestraPart): number => {
  // Generated Mbavarira's fifth player stays on the shared grid as an octave-above answer.
  if (song === "mbavarira" && n === 5) return 0;
  return isExactSong(song) ? 0 : n === 5 || n === 11 ? 0.75 : n === 6 || n === 12 ? 0.5 : part === "kutsinhira" ? 0.5 : part === "duriro" ? 0.25 : 0;
};
const extraDetuneCents = (n: ExtraSlot): number => (n === 5 || n === 11 ? 3 : n === 6 || n === 12 ? -5 : 0);
const emptyExtraKeys = (): Record<ExtraSlot, Record<string, number>> => {
  const out = {} as Record<ExtraSlot, Record<string, number>>;
  for (const n of EXTRA_SLOTS) out[n] = {};
  return out;
};

const MIX_HISTORY_LIMIT = 30;
const MIX_HISTORY_DEBOUNCE_MS = 400;

interface MixSongSnapshot {
  songId: SongId;
  song2Id: SongId;
  song3Id: SongId;
  song4Id: SongId;
  linkSong2: boolean;
  linkSong3: boolean;
  linkSong4: boolean;
  tuningId: string;
  tuning2Id: string;
  tuning3Id: string;
  tuning4Id: string;
  rootPitch: string;
  rootPitch2: string;
  rootPitch3: string;
  rootPitch4: string;
  traditionalCents: boolean;
  layout: MbiraLayout;
  extraBassPref: "auto" | "on" | "off";
  demoBpm: number;
  partMode: PartMode;
  part1: OrchestraPart;
  part2: OrchestraPart;
  part3: OrchestraPart;
  part4: OrchestraPart;
  phraseFilter: number;
  lessonStage: LessonStage;
  appMode: "player" | "teacher";
  dualBoards: boolean;
  kushauraVol: number;
  kutsinhiraVol: number;
  hoshoVol: number;
  soloVol: number;
  m3Added: boolean;
  m4Added: boolean;
  m3Vol: number;
  m4Vol: number;
  reg3: number;
  reg4: number;
  voice1: InstrumentVoice;
  voice2: InstrumentVoice;
  voice3: InstrumentVoice;
  voice4: InstrumentVoice;
  extras: Record<ExtraSlot, ExtraMbiraCfg>;
  pans: Record<MbiraSlot, number>;
  buzzOn: boolean;
  loudness: LoudnessMode;
  hoshoOn: boolean;
  variation: VariationConfig;
  goLowHigh: number;
  registerBaseline: number[];
}

function cloneExtraCfg(cfg: ExtraMbiraCfg): ExtraMbiraCfg {
  return { ...cfg };
}

function cloneExtras(src: Record<ExtraSlot, ExtraMbiraCfg>): Record<ExtraSlot, ExtraMbiraCfg> {
  const out = {} as Record<ExtraSlot, ExtraMbiraCfg>;
  for (const n of EXTRA_SLOTS) out[n] = cloneExtraCfg(src[n] ?? EXTRA_DEFAULTS[n]);
  return out;
}

function clonePans(src: Record<MbiraSlot, number>): Record<MbiraSlot, number> {
  const out = {} as Record<MbiraSlot, number>;
  for (const n of ALL_SLOTS) out[n] = typeof src[n] === "number" ? src[n] : DEFAULT_PANS[n];
  return out;
}

function cloneMixSongSnapshot(src: MixSongSnapshot): MixSongSnapshot {
  return {
    ...src,
    extras: cloneExtras(src.extras),
    pans: clonePans(src.pans),
    variation: { ...src.variation },
    registerBaseline: [...(src.registerBaseline ?? [])],
  };
}

function mixSongSnapshotsEqual(a: MixSongSnapshot, b: MixSongSnapshot): boolean {
  return JSON.stringify(a) === JSON.stringify(b);
}

function isTypingTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return true;
  return target.isContentEditable;
}

// Orchestra voices for added Mbiras 3 & 4 (Nharira Duriro mid / Dongonda deep bass),
// always the same length as the Kushaura cycle so every voice loops in lock-step.
function buildOrchestraSteps(
  songId: SongId,
  stage: LessonStage,
  phraseFilter: number,
  part: OrchestraPart
): LessonStep[] {
  if (part === "kushaura" || part === "kutsinhira") {
    return buildSongSteps(songId, stage, part, phraseFilter);
  }
  if (part === "solo") {
    return buildSongSteps(songId, stage, "kushaura", phraseFilter).map((st) => ({ ...st, hint: "Solo/Lead · " + st.hint }));
  }
  if (part === "high_counter") {
    if (stage === "off") return [];
    // High counter-line: Kushaura-family line rotated two pulses inside each 4-pulse chord,
    // keeping the upper (right-manual / high) keys so it sings above the ensemble.
    const base = buildSongSteps(songId, stage, "kushaura", phraseFilter);
    return base.map((_, i) => {
      const g = Math.floor(i / 4) * 4;
      const src = base[Math.min(base.length - 1, g + ((i - g + 2) % 4))];
      const hi = src.keyIds.filter((k) => !k.startsWith("B") && !k.startsWith("L"));
      const keyIds = hi.length > 0 ? hi : src.keyIds.filter((k) => !k.startsWith("B"));
      return { ...src, keyIds, hint: "High counter · " + src.hint };
    });
  }
  if (part === "bass_interlock") {
    if (stage === "off") return [];
    // Bass interlock: low bass/left keys of the Kutsinhira part, answering between the Dongonda pulses.
    const kuts = buildSongSteps(songId, stage, "kutsinhira", phraseFilter);
    const base = kuts.some((st) => st.keyIds.length > 0) ? kuts : buildSongSteps(songId, stage, "kushaura", phraseFilter);
    return base.map((st, i) => {
      const low = st.keyIds.filter((k) => k.startsWith("B") || k.startsWith("L"));
      const keyIds = i % 2 === 1 ? (low.length > 0 ? low : st.keyIds.slice(0, 1)) : [];
      return { ...st, keyIds, hint: keyIds.length > 0 ? "Bass interlock: " + keyIds.join("+") : "Bass interlock rest" };
    });
  }
  if (stage === "off") return [];
  const exact = EXACT_SONGS[songId];
  if (exact) {
    // Exact songs: M3 plays the transcribed middle part (or Duriro interlock derived from the
    // exact Kutsinhira), M4 plays the transcribed bass part (or Dongonda from exact Kushaura).
    if (part === "duriro") {
      if (exact.middle) return exactSteps(exact.middle, stage, phraseFilter);
      const kuts = exactSteps(exact.kutsinhira, stage, phraseFilter);
      const base = kuts.some((st) => st.keyIds.length > 0) ? kuts : exactSteps(exact.kushaura, stage, phraseFilter);
      return base.map((_, i) => {
        const g = Math.floor(i / 4) * 4;
        const src = base[Math.min(base.length - 1, g + ((i - g + 1) % 4))];
        return { ...src, hint: "Duriro · " + src.hint };
      });
    }
    if (exact.bass) return exactSteps(exact.bass, stage, phraseFilter);
    const ks = exactSteps(exact.kushaura, stage, phraseFilter);
    return ks.map((st, i) => {
      const bass = st.keyIds.filter((k) => k.startsWith("B"));
      const fallback = st.keyIds.filter((k) => k.startsWith("B") || k.startsWith("L"));
      const keyIds = i % 2 === 0 ? (bass.length > 0 ? bass : fallback.length > 0 ? fallback : st.keyIds) : [];
      return { ...st, keyIds, hint: keyIds.length > 0 ? "Dongonda bass: " + keyIds[0] : "Dongonda rest" };
    });
  }
  const allChords = SONG_CHORDS[songId];
  const chords =
    phraseFilter > 0 ? allChords.filter((c) => c.phrase === phraseFilter) : allChords;
  if (chords.length === 0) return [];
  const out: LessonStep[] = [];
  if (part === "duriro") {
    // Duriro (middle register): Kutsinhira-family pattern rotated by one pulse inside each
    // 4-pulse chord, so the mid voice answers between the Kushaura and Kutsinhira hits.
    const kuts = buildSongSteps(songId, stage, "kutsinhira", phraseFilter);
    const base = kuts.some((st) => st.keyIds.length > 0) ? kuts : buildSongSteps(songId, stage, "kushaura", phraseFilter);
    const perChord = Math.max(1, Math.round(base.length / chords.length));
    for (let i = 0; i < base.length; i++) {
      const groupStart = Math.floor(i / perChord) * perChord;
      const local = i - groupStart;
      const src = base[Math.min(base.length - 1, groupStart + ((local + 1) % perChord))];
      out.push({ ...src, hint: `Duriro · ${src.hint}` });
    }
    return out;
  }
  // Dongonda (deep bass): bass root anchored on the strong pulses, a low fifth lift before the chord changes.
  const perChord = stage === "both" ? 4 : stage === "chords" ? 1 : 2;
  chords.forEach((c) => {
    for (let p = 0; p < perChord; p++) {
      let keyIds: string[] = [];
      if (perChord === 4) {
        if (p === 0 || p === 2) keyIds = [c.bass];
        else if (p === 3) keyIds = [c.fifth];
      } else if (perChord === 2) {
        keyIds = [p === 0 ? c.bass : c.fifth];
      } else {
        keyIds = [c.bass];
      }
      out.push({
        phrase: c.phrase,
        chordNum: c.chord,
        chordLabel: `P${c.phrase} · Chord ${c.chord}`,
        keyIds,
        hint: keyIds.length > 0 ? `Dongonda bass: ${keyIds[0]} (Chord ${c.chord})` : "Dongonda rest",
      });
    }
  });
  return out;
}

interface ExtraLoopTrack {
  steps: LessonStep[];
  tuning: TuningDef;
  root: string;
  voice: InstrumentVoice;
  level: number;
  offsetSteps: number;
  detuneCents: number;
  octaveShift: number; // register: -1 = octave lower, 0 = standard, +1 = octave higher
  pan?: number; // stereo position −1 (left) … +1 (right)
}

let liveBoardLayout: MbiraLayout = "22";

const REGISTER_OPTIONS: Array<{ value: number; label: string }> = [
  { value: 1, label: "Reg: +1 oct" },
  { value: 0, label: "Reg: Standard" },
  { value: -1, label: "Reg: −1 oct" },
];

// Pre-render the complete multi-mbira song (Kushaura + Kutsinhira + optional Duriro/Dongonda + 6/8 Hosho) into ONE 22050 Hz mono PCM WAV
// — supports independent instrument voices on Mbira 1 & Mbira 2!
type SongLoopBuild = { url: string; pcm: Float32Array; sampleRate: number; stepSec: number; totalSec: number };

function* buildSongLoopWavUrlGen(
  kushauraSteps: LessonStep[],
  kutsinhiraSteps: LessonStep[],
  tuning1: TuningDef,
  rootPitch1: string,
  tuning2: TuningDef,
  rootPitch2: string,
  traditionalCents: boolean,
  buzz: boolean,
  baseBpm: number,
  stage: LessonStage,
  loudness: LoudnessMode = "loud",
  mixLevels: { kushaura: number; kutsinhira: number; hosho: number; hoshoPattern?: HoshoPatternId } = {
    kushaura: 1,
    kutsinhira: 0.85,
    hosho: 0.7,
  },
  voices: { v1: InstrumentVoice; v2: InstrumentVoice } = {
    v1: DEFAULT_MBIRA_VOICE,
    v2: DEFAULT_MBIRA_VOICE,
  },
  extraTracks: ExtraLoopTrack[] = [],
  kutsinhiraOffsetSteps: number = 0.5,
  pans: { p1: number; p2: number } = { p1: DEFAULT_PANS[1], p2: DEFAULT_PANS[2] },
  clarity: number = DEFAULT_CLARITY,
  hoshoBuzz: boolean = true,
  kutsinhiraOctave: number = 0
): LoopGen<SongLoopBuild> {
  const maybeYield = createSampleYielder();
  const sampleRate = 22050;
  const stepSec = (60 / baseBpm) * (stage === "chords" ? 1.4 : 0.5);
  const count = Math.max(1, kushauraSteps.length);
  const totalSec = Math.max(0.5, count * stepSec);
  const totalSamples = Math.max(1, Math.round(totalSec * sampleRate));
  // Stereo mix: each mbira is placed at its own pan position so up to 6 mbiras stay separated.
  const mixL = new Float32Array(totalSamples);
  const mixR = new Float32Array(totalSamples);
  const panGains = (pan: number): { l: number; r: number } => {
    const p = Math.max(-1, Math.min(1, pan));
    const a = ((p + 1) * Math.PI) / 4;
    // Normalise so a centred source keeps its original loudness (equal-power pan).
    return { l: Math.cos(a) * Math.SQRT2, r: Math.sin(a) * Math.SQRT2 };
  };
  const noteSamples = Math.min(totalSamples, Math.floor(sampleRate * 0.55));
  const twoPi = Math.PI * 2;
  const clarityAmt = clampClarity(clarity);
  const boardCount = orchestraBoardCount(extraTracks.filter((tr) => tr.level > 0.01).length);
  const headroom = orchestraHeadroom(boardCount, clarityAmt);
  const decayBoost = densityDecayBoost(boardCount, clarityAmt);
  const durScale = densityDurationScale(boardCount, clarityAmt);

  const renderTrack = function* (
    trackSteps: LessonStep[],
    trackTuning: TuningDef,
    trackRoot: string,
    trackVoice: InstrumentVoice,
    level: number,
    offsetSteps: number,
    detuneCents: number,
    octaveShift: number = 0,
    pan: number = 0
  ) {
    if (level <= 0.01 || trackSteps.length === 0) return;
    const pg = panGains(pan);
    const detuneRatio = Math.pow(2, detuneCents / 1200) * Math.pow(2, octaveShift);
    for (let sIdx = 0; sIdx < trackSteps.length; sIdx++) {
      const startSample =
        Math.floor((((sIdx + offsetSteps) * stepSec * sampleRate) % totalSamples) + totalSamples) %
        totalSamples;
      for (const kid of trackSteps[sIdx].keyIds) {
        const layoutIds = keysForLayout(liveBoardLayout).map((key) => key.id);
        const playId = fallbackKeyForLayout(kid, layoutIds);
        const spec = findKeySpec(playId);
        if (!spec) continue;
        const { freq: baseFreq } = computeFrequency(
          trackTuning,
          trackRoot,
          spec.degree,
          spec.octave,
          traditionalCents
        );
        const freq = baseFreq * detuneRatio;
        const isBass = freq < 230;
        const touch = trackSteps[sIdx]?.hint ?? "";
        const touchGain = touch.includes(" · accent") ? 1.14 : touch.includes(" · soft") ? 0.72 : 1;
        const gain = (isBass ? 0.82 : 0.6) * level * headroom * touchGain;
        const realSample = trackVoice === "real_mbira" ? findClosestRealMbiraSample(freq) : null;
        const tineShaper = createTineShaper(freq, sampleRate);
        const buzzShaper = createBuzzShaper(sampleRate);

        if (realSample) {
          const pcm = realSample.pcm;
          const maxIdx = pcm.length - 1;
          const srcStep = (freq / realSample.hz) * (realSample.sampleRate / sampleRate);
          const maxDur = (isBass ? 0.78 : freq < 450 ? 0.62 : 0.5) * durScale;
          const sampleDur = (pcm.length / realSample.sampleRate) / Math.max(0.25, freq / realSample.hz);
          const dur = Math.min(maxDur, sampleDur);
          const nLen = Math.min(totalSamples, Math.floor(sampleRate * dur));
          for (let i = 0; i < nLen; i++) {
            const t = i / sampleRate;
            const srcPos = i * srcStep;
            const idx0 = Math.floor(srcPos);
            let s = 0;
            if (idx0 < maxIdx) {
              const frac = srcPos - idx0;
              s = pcm[idx0] * (1 - frac) + pcm[idx0 + 1] * frac;
            } else if (idx0 === maxIdx) {
              s = pcm[maxIdx];
            }
            s = shapeTineSample(s, t, freq, clarityAmt, tineShaper);
            if (buzz && t < 0.16) {
              const rattleMod = 0.5 + 0.5 * Math.sin(twoPi * (isBass ? 54 : 80) * t);
              const rattleEnv = Math.exp(-t * (isBass ? 28 : 36)) * (isBass ? 0.1 : 0.07);
              s += rattleEnv * rattleMod * shapeBuzzNoise(Math.random() * 2 - 1, buzzShaper);
            }
            const tail = Math.exp(-t * (isBass ? 0.7 : 1.05) * decayBoost);
            const endFade = t > dur - 0.04 ? Math.max(0, (dur - t) / 0.04) : 1;
            const pos = (startSample + i) % totalSamples;
            const v = s * gain * tail * endFade;
            mixL[pos] += v * pg.l;
            mixR[pos] += v * pg.r;
            yield* maybeYield();
          }
        } else {
          const noteDur =
            (trackVoice === "timbila"
              ? isBass ? 0.55 : freq < 450 ? 0.46 : 0.38
              : trackVoice === "mbira_clean"
                ? isBass ? 0.44 : freq < 450 ? 0.32 : 0.26
                : isBass ? 0.46 : freq < 450 ? 0.34 : 0.28) * durScale;
          const decayRate =
            (trackVoice === "timbila"
              ? isBass ? 4.2 : freq < 450 ? 5.6 : 7.0
              : trackVoice === "mbira_clean"
                ? isBass ? 7.6 : freq < 450 ? 10.0 : 12.0
                : isBass ? 7.0 : freq < 450 ? 9.4 : 11.2) * decayBoost;
          const nLen = Math.min(noteSamples, Math.floor(sampleRate * noteDur));
          for (let i = 0; i < nLen; i++) {
            const t = i / sampleRate;
            const attack = i < 36 ? i / 36 : 1;
            let sample = synthesizeVoiceSample(trackVoice, freq, t, buzz);
            sample = shapeTineSample(sample, t, freq, clarityAmt, tineShaper);
            const ringEnv =
              Math.exp(-t * decayRate) *
              (t > noteDur - 0.035 ? Math.max(0, (noteDur - t) / 0.035) : 1);
            const pos = (startSample + i) % totalSamples;
            const v = sample * attack * gain * ringEnv;
            mixL[pos] += v * pg.l;
            mixR[pos] += v * pg.r;
            yield* maybeYield();
          }
        }
      }
    }
  };

  yield* renderTrack(kushauraSteps, tuning1, rootPitch1, voices.v1, mixLevels.kushaura, 0, 0, 0, pans.p1);
  yield* renderTrack(kutsinhiraSteps, tuning2, rootPitch2, voices.v2, mixLevels.kutsinhira, kutsinhiraOffsetSteps, 4, kutsinhiraOctave, pans.p2);
  for (const tr of extraTracks) {
    yield* renderTrack(tr.steps, tr.tuning, tr.root, tr.voice, tr.level, tr.offsetSteps, tr.detuneCents, tr.octaveShift, tr.pan ?? 0);
  }

  if (mixLevels.hosho > 0.01) {
    const patternId = mixLevels.hoshoPattern ?? DEFAULT_HOSHO_PATTERN;
    for (let sIdx = 0; sIdx < count; sIdx++) {
      const hit = hoshoHitAt(patternId, sIdx);
      if (hit === "rest") continue;
      const startSample = Math.floor(sIdx * stepSec * sampleRate);
      const isAccent = hit === "accent";
      const isSlap = hit === "slap";
      const hSamples = Math.min(
        totalSamples,
        Math.floor(sampleRate * (isAccent ? 0.09 : isSlap ? 0.032 : 0.05))
      );
      let prev = 0;
      for (let i = 0; i < hSamples; i++) {
        const env = Math.exp(-i / (isAccent ? 600 : isSlap ? 220 : 340));
        const n = Math.random() * 2 - 1;
        const shaped = shapeHoshoNoise(n, prev, hoshoBuzz, isSlap ? 0.84 : 0.72);
        prev = shaped.prev;
        const pos = (startSample + i) % totalSamples;
        const hv = shaped.sample * env * (isAccent ? 0.28 : isSlap ? 0.2 : 0.13) * mixLevels.hosho;
        mixL[pos] += hv;
        mixR[pos] += hv;
        yield* maybeYield();
      }
    }
  }

  {
    const c = clarityAmt / 100;
    const mudCutDb = -(1.4 + 2.6 * c + Math.max(0, boardCount - 2) * (0.45 + 0.35 * c));
    const presenceDb = 0.6 + 1.5 * c;
    const mudL = new PeakingEQ(285, 0.85, mudCutDb, sampleRate);
    const mudR = new PeakingEQ(285, 0.85, mudCutDb, sampleRate);
    const airL = new PeakingEQ(3400, 0.7, presenceDb, sampleRate);
    const airR = new PeakingEQ(3400, 0.7, presenceDb, sampleRate);
    const subL = new OnePoleHP(48 + 18 * c, sampleRate);
    const subR = new OnePoleHP(48 + 18 * c, sampleRate);
    const n = Math.min(mixL.length, mixR.length);
    for (let i = 0; i < n; i++) {
      mixL[i] = airL.process(mudL.process(subL.process(mixL[i])));
      mixR[i] = airR.process(mudR.process(subR.process(mixR[i])));
      yield* maybeYield();
    }
  }
  const mixDrive = mixDriveFor(loudness, boardCount, clarityAmt);
  let peak = 0.0001;
  // Soft-knee clip each channel, then normalise both by the shared peak (keeps the stereo image intact).
  for (let i = 0; i < totalSamples; i++) {
    const sl = softKneeClip(mixL[i], mixDrive, 0.7);
    const sr = softKneeClip(mixR[i], mixDrive, 0.7);
    mixL[i] = sl;
    mixR[i] = sr;
    const a = Math.max(Math.abs(sl), Math.abs(sr));
    if (a > peak) peak = a;
    yield* maybeYield();
  }

  const ceiling = loudness === "normal" ? 0.78 : 0.94;
  const norm = ceiling / peak;
  for (let i = 0; i < totalSamples; i++) {
    mixL[i] = Math.max(-1, Math.min(1, mixL[i] * norm));
    mixR[i] = Math.max(-1, Math.min(1, mixR[i] * norm));
    yield* maybeYield();
  }
  // Interleaved stereo PCM (L, R, L, R …)
  const mix = new Float32Array(totalSamples * 2);
  for (let i = 0; i < totalSamples; i++) {
    mix[i * 2] = mixL[i];
    mix[i * 2 + 1] = mixR[i];
    yield* maybeYield();
  }

  // Tile 6 seamless cycles into the fallback <audio> WAV so even native player playback has 0ms seams for >1 min
  const wavRepeats = totalSec < 25 ? 6 : 3;
  const wavFrames = totalSamples * wavRepeats;
  const wavValues = wavFrames * 2;
  const buffer = new ArrayBuffer(44 + wavValues * 2);
  const view = new DataView(buffer);
  const writeStr = (offset: number, str: string) => {
    for (let i = 0; i < str.length; i++) view.setUint8(offset + i, str.charCodeAt(i));
  };
  writeStr(0, "RIFF");
  view.setUint32(4, 36 + wavValues * 2, true);
  writeStr(8, "WAVE");
  writeStr(12, "fmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 2, true); // stereo
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 4, true);
  view.setUint16(32, 4, true);
  view.setUint16(34, 16, true);
  writeStr(36, "data");
  view.setUint32(40, wavValues * 2, true);

  for (let r = 0; r < wavRepeats; r++) {
    const baseByte = 44 + r * totalSamples * 4;
    for (let i = 0; i < totalSamples * 2; i++) {
      view.setInt16(baseByte + i * 2, Math.round(mix[i] * 32767), true);
      yield* maybeYield();
    }
  }
  return {
    url: URL.createObjectURL(new Blob([buffer], { type: "audio/wav" })),
    pcm: mix,
    sampleRate,
    stepSec,
    totalSec,
  };
}

function buildSongLoopWavUrl(
  ...args: Parameters<typeof buildSongLoopWavUrlGen>
): SongLoopBuild {
  return runLoopGenSync(buildSongLoopWavUrlGen(...args));
}

// Live Web Audio mbira tine synthesizer (4 harmonics + metallic overtone + optional machachara buzz)
function triggerWebAudioTine(
  ctx: AudioContext,
  noiseBuf: AudioBuffer | null,
  freq: number,
  level: number,
  loudness: LoudnessMode,
  buzz: boolean,
  dest: AudioNode = ctx.destination,
  pan = 0
) {
  if (level <= 0.01) return;
  const now = ctx.currentTime;
  const isBass = freq < 230;
  const boost = loudness === "max" ? 1.35 : loudness === "loud" ? 1.05 : 0.72;
  const masterGain = ctx.createGain();
  masterGain.gain.setValueAtTime(0.0001, now);
  masterGain.gain.linearRampToValueAtTime(Math.min(1.0, (isBass ? 0.52 : 0.4) * level * boost), now + 0.004);
  masterGain.gain.exponentialRampToValueAtTime(0.0008, now + (isBass ? 0.42 : freq < 450 ? 0.32 : 0.26));
  let voiceOut: AudioNode = masterGain;
  if (typeof ctx.createStereoPanner === "function") {
    const panner = ctx.createStereoPanner();
    panner.pan.setValueAtTime(Math.max(-1, Math.min(1, pan)), now);
    masterGain.connect(panner);
    panner.connect(dest);
    voiceOut = panner;
  } else {
    masterGain.connect(dest);
  }

  const partials: Array<{ mult: number; amp: number; dur: number; type: OscillatorType }> = [
    { mult: 1, amp: isBass ? 0.65 : 0.75, dur: isBass ? 0.5 : freq < 450 ? 0.38 : 0.32, type: "sine" },
    { mult: 2, amp: isBass ? 0.62 : 0.34, dur: 0.55, type: "triangle" },
    { mult: 3, amp: isBass ? 0.36 : 0.2, dur: 0.38, type: "sine" },
    { mult: 2.756, amp: 0.2, dur: 0.14, type: "sine" },
  ];
  for (const p of partials) {
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = p.type;
    osc.frequency.setValueAtTime(freq * p.mult, now);
    g.gain.setValueAtTime(p.amp, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + p.dur);
    osc.connect(g);
    g.connect(masterGain);
    osc.start(now);
    osc.stop(now + p.dur + 0.03);
  }
  if (buzz && noiseBuf) {
    const src = ctx.createBufferSource();
    src.buffer = noiseBuf;
    const bp = ctx.createBiquadFilter();
    bp.type = "bandpass";
    bp.frequency.setValueAtTime(3100, now);
    bp.Q.setValueAtTime(1.8, now);
    const ng = ctx.createGain();
    ng.gain.setValueAtTime(0.11 * level * boost, now);
    ng.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
    src.connect(bp);
    bp.connect(ng);
    ng.connect(voiceOut);
    src.start(now);
    src.stop(now + 0.15);
  }
}

function triggerWebAudioHosho(
  ctx: AudioContext,
  noiseBuf: AudioBuffer | null,
  accent: boolean,
  level: number,
  loudness: LoudnessMode,
  buzz = true
) {
  if (!noiseBuf || level <= 0.01) return;
  const now = ctx.currentTime;
  const boost = loudness === "max" ? 1.3 : loudness === "loud" ? 1.0 : 0.7;
  const src = ctx.createBufferSource();
  src.buffer = noiseBuf;
  const hp = ctx.createBiquadFilter();
  if (buzz) {
    hp.type = "highpass";
    hp.frequency.setValueAtTime(accent ? 3600 : 4800, now);
  } else {
    hp.type = "lowpass";
    hp.frequency.setValueAtTime(accent ? 1400 : 1100, now);
    hp.Q.setValueAtTime(0.7, now);
  }
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.001, now);
  g.gain.linearRampToValueAtTime((accent ? 0.28 : 0.13) * level * boost * (buzz ? 1 : 1.35), now + 0.005);
  g.gain.exponentialRampToValueAtTime(0.001, now + (accent ? 0.1 : 0.055));
  src.connect(hp);
  hp.connect(g);
  g.connect(ctx.destination);
  src.start(now);
  src.stop(now + 0.12);
}


// ---------------------------------------------------------------------------
// Variation Mixer: traditional Shona variation flavors derived from each song's own
// 48-pulse pattern. Substitutions only ever pick a key that is an octave-equivalent of
// a note the song itself plays on that same pulse, or a tone of the chord sounding on
// that pulse (chord anchor / diatonic third / fifth). Because every chord of the
// progression is the same in every cycle, pulse p always carries the same harmony, so
// swapping material between cycles of an exact transcription stays chord-locked too.
// With the mixer at its defaults (Core, 0/0/50, Auto-Mix off) the output is the
// untouched original steps (same array), so existing behaviour is unchanged.
// ---------------------------------------------------------------------------
type VariationFlavor = "core" | "bass" | "high" | "sync" | "dense" | "sparse";
type VariationStyle = VariationFlavor | "auto";

interface VariationConfig {
  style: VariationStyle;
  bass: number; // 0..100 bass variation %
  high: number; // 0..100 high-line variation %
  density: number; // 0..100 interlock density (50 = song as written)
  every: 1 | 2 | 4; // cycles per variation before evolving
  evolve: boolean; // cycle-evolution toggle for a fixed flavor
  highLines: boolean; // latched High Lines button in the Variations tab
  highPlayers?: HighLineSetting; // "High line players" stepper: auto | 1..4
}

const VARIATION_DEFAULT: VariationConfig = {
  style: "core",
  bass: 0,
  high: 0,
  density: 50,
  every: 2,
  evolve: false,
  highLines: false,
  highPlayers: "auto",
};

const HIGH_LINES_LAYER = 90;

const VARIATION_STYLE_OPTIONS: Array<{ value: VariationStyle; label: string }> = [
  { value: "core", label: "Core (Standard)" },
  { value: "bass", label: "Bass Drive (Low)" },
  { value: "high", label: "High Line (Singing)" },
  { value: "sync", label: "Syncopated Weave" },
  { value: "dense", label: "Dense / Driving" },
  { value: "sparse", label: "Sparse / Open" },
  { value: "auto", label: "Auto-Mix" },
];

const VARIATION_FLAVOR_LABEL: Record<VariationFlavor, string> = {
  core: "Core (Standard)",
  bass: "Bass Drive",
  high: "High-Line Variation",
  sync: "Syncopated Weave",
  dense: "Dense / Driving",
  sparse: "Sparse / Open",
};

const AUTO_MIX_ORDER: VariationFlavor[] = ["core", "bass", "high", "sync", "dense", "sparse", "high", "bass", "dense", "sync", "sparse", "core"];

function variationIsNeutral(v: VariationConfig): boolean {
  return v.style === "core" && v.bass === 0 && v.high === 0 && v.density === 50 && !v.evolve && !v.highLines;
}

function sanitizeHighPlayers(raw: unknown): HighLineSetting {
  return raw === 1 || raw === 2 || raw === 3 || raw === 4 ? raw : "auto";
}

/** High Lines keeps the current mixer flavor, but forces the singing high-line layer on. */
function effectiveVariation(v: VariationConfig): VariationConfig {
  if (!v.highLines) return v;
  return {
    ...v,
    style: v.style === "core" ? "high" : v.style,
    high: Math.max(v.high, HIGH_LINES_LAYER),
  };
}

function variationHash(a: number, b: number, c: number): number {
  let h = (a * 374761393 + b * 668265263 + c * 2147483647 + 1274126177) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h = h ^ (h >>> 16);
  return ((h >>> 0) % 1000) / 1000;
}

const VM_PITCH: Record<string, number> = {};
const VM_BASS = new Set<string>();
const VM_MANUAL: Record<string, string> = {};
for (const k of KEYS_WITH_EXTRA) {
  VM_PITCH[k.id] = k.degree + 7 * k.octave;
  VM_MANUAL[k.id] = k.manual;
  if (k.manual === "left-lower") VM_BASS.add(k.id);
}
function vmIsHigh(id: string): boolean {
  return !VM_BASS.has(id);
}
function vmPitch(id: string): number {
  return VM_PITCH[id] ?? 0;
}
function vmDegree(id: string): number {
  const k = findKeySpec(id);
  return k ? k.degree : -1;
}

interface VariationPlanEntry {
  flavor: VariationFlavor;
  seed: number;
  label: string;
}

function variationPlan(v: VariationConfig): VariationPlanEntry[] {
  const cfg = effectiveVariation(v);
  const tag = (label: string): string => (v.highLines ? label + " · High Lines" : label);
  const out: VariationPlanEntry[] = [];
  if (cfg.style === "auto") {
    AUTO_MIX_ORDER.forEach((f, i) => {
      for (let r = 0; r < cfg.every; r++) out.push({ flavor: f, seed: i + 1, label: tag(VARIATION_FLAVOR_LABEL[f]) });
    });
    return out;
  }
  const f = cfg.style as VariationFlavor;
  if (cfg.evolve) {
    for (let i = 0; i < 4; i++) {
      for (let r = 0; r < cfg.every; r++)
        out.push({ flavor: f, seed: i + 1, label: tag(VARIATION_FLAVOR_LABEL[f] + " · evolution " + (i + 1)) });
    }
    return out;
  }
  out.push({ flavor: f, seed: 0, label: tag(VARIATION_FLAVOR_LABEL[f]) });
  return out;
}

/** Chord index (into the 12-chord cycle) for step i of a part with the given length. */
function vmChordIndex(i: number, len: number, phraseFilter: number): number {
  const nChords = phraseFilter > 0 ? 3 : 12;
  const per = Math.max(1, len / nChords);
  const local = Math.floor((i % len) / per);
  return (phraseFilter > 0 ? (phraseFilter - 1) * 3 : 0) + Math.min(nChords - 1, local);
}

function applyVariationCycle(
  steps: LessonStep[],
  songId: SongId,
  phraseFilter: number,
  flavor: VariationFlavor,
  v: VariationConfig,
  seed: number,
  pool: LessonStep[][]
): LessonStep[] {
  const len = steps.length;
  // A silent part (e.g. Mahealani single-player Kutsinhira) stays silent.
  if (len === 0 || steps.every((st) => st.keyIds.length === 0)) return steps;
  const chords = SONG_CHORDS[songId];
  const chordAt = (i: number): ChordSlot => chords[Math.min(chords.length - 1, vmChordIndex(i, len, phraseFilter))];
  const chordTones = (c: ChordSlot): number[] => [c.chord - 1, (c.chord + 1) % 7, (c.chord + 3) % 7];

  // Candidate keys for pulse i, split by register, drawn from the same pulse in other cycles + chord voicing.
  const candidates = (i: number, bassSide: boolean): string[] => {
    const c = chordAt(i);
    const tones = chordTones(c);
    const set = new Set<string>();
    for (const cyc of pool) {
      const st = cyc[i % cyc.length];
      if (!st) continue;
      for (const k of st.keyIds) if (tones.includes(vmDegree(k))) set.add(k);
    }
    for (const k of [c.bass, c.fifth, c.rightHi, c.rightMid]) set.add(k);
    return [...set].filter((k) => VM_BASS.has(k) === bassSide).sort((a, b) => vmPitch(a) - vmPitch(b));
  };
  const pickAlt = (cands: string[], current: string | undefined, r: number, prefer: "low" | "high" | "any"): string | null => {
    let list = cands.filter((k) => k !== current);
    if (list.length === 0) return null;
    if (current && prefer === "low") {
      const lower = list.filter((k) => vmPitch(k) < vmPitch(current));
      if (lower.length > 0) list = lower;
    } else if (current && prefer === "high") {
      const higher = list.filter((k) => vmPitch(k) > vmPitch(current));
      if (higher.length > 0) list = higher;
    }
    return list[Math.floor(r * list.length) % list.length];
  };
  const dedupe = (arr: string[]): string[] => [...new Set(arr)];

  const out: LessonStep[] = steps.map((s) => ({ ...s, keyIds: [...s.keyIds] }));
  const s0 = seed;

  // 1. Flavor pass
  if (flavor === "bass") {
    for (let i = 0; i < len; i++) {
      const c = chordAt(i);
      const keys = out[i].keyIds;
      if (keys.length === 0) continue;
      if (!keys.includes(c.bass)) keys.push(c.bass);
      out[i].keyIds = dedupe(keys);
    }
  } else if (flavor === "high") {
    for (let i = 0; i < len; i++) {
      const keys = out[i].keyIds;
      const hi = keys.filter(vmIsHigh);
      if (hi.length === 0) continue;
      const top = hi.reduce((a, b) => (vmPitch(b) > vmPitch(a) ? b : a));
      const alt = pickAlt(candidates(i, false), top, variationHash(i, s0, 11), "high");
      if (alt && vmPitch(alt) !== vmPitch(top)) out[i].keyIds = dedupe(keys.map((k) => (k === top ? alt : k)));
    }
  } else if (flavor === "sync") {
    // Anticipate: a note moves one pulse earlier inside its own 4-pulse chord (never across a chord change).
    const nChords = phraseFilter > 0 ? 3 : 12;
    const per = Math.max(1, Math.round(len / nChords));
    const src = steps.map((s) => s.keyIds);
    for (let i = 0; i < len; i++) {
      const local = i % per;
      if (local === 0 || per < 2) continue;
      const next = local === per - 1 ? i - (per - 1) : i + 1;
      if (src[i].length === 0) continue;
      if (variationHash(i, s0, 21) < 0.6 && src[next % len].length > 0) {
        out[i].keyIds = dedupe([...src[i], ...src[next % len]]);
      }
    }
  } else if (flavor === "dense") {
    const src = steps.map((s) => s.keyIds);
    for (let i = 0; i < len; i++) {
      const keys = [...src[i]];
      if (keys.length === 0) continue;
      const prev = src[(i - 1 + len) % len];
      const next = src[(i + 1) % len];
      const sameChord = (j: number) => vmChordIndex(j, len, phraseFilter) === vmChordIndex(i, len, phraseFilter);
      if (sameChord((i - 1 + len) % len)) for (const k of prev) if (vmIsHigh(k)) keys.push(k);
      if (sameChord((i + 1) % len)) for (const k of next) if (VM_BASS.has(k)) keys.push(k);
      const c = chordAt(i);
      if (keys.length < 2) keys.push(i % 2 === 0 ? c.bass : c.rightHi);
      out[i].keyIds = dedupe(keys);
    }
  } else if (flavor === "sparse") {
    const nChords = phraseFilter > 0 ? 3 : 12;
    const per = Math.max(1, Math.round(len / nChords));
    for (let i = 0; i < len; i++) {
      const local = i % per;
      const keys = out[i].keyIds;
      if (keys.length === 0) continue;
      if (per >= 4 && (local === 1 || local === 3)) {
        out[i].keyIds = [];
      } else if (keys.length > 1) {
        const bass = keys.filter((k) => VM_BASS.has(k));
        out[i].keyIds = [bass.length > 0 ? bass[0] : keys[0]];
      }
    }
  }

  // 2. Bass variation layer
  if (v.bass > 0) {
    for (let i = 0; i < len; i++) {
      if (variationHash(i, s0, 31) * 100 >= v.bass) continue;
      const c = chordAt(i);
      const keys = out[i].keyIds;
      const bassKeys = keys.filter((k) => VM_BASS.has(k));
      if (bassKeys.length > 0) {
        const alt = pickAlt(candidates(i, true), bassKeys[0], variationHash(i, s0, 32), "low");
        if (alt) out[i].keyIds = dedupe(keys.map((k) => (k === bassKeys[0] ? alt : k)));
      } else if (keys.length > 0 && !keys.includes(c.bass)) {
        out[i].keyIds = dedupe([...keys, c.bass]);
      }
    }
  }

  // 3. High-line variation layer
  if (v.high > 0) {
    for (let i = 0; i < len; i++) {
      if (variationHash(i, s0, 41) * 100 >= v.high) continue;
      const c = chordAt(i);
      const keys = out[i].keyIds;
      const hi = keys.filter(vmIsHigh);
      if (hi.length > 0) {
        const top = hi.reduce((a, b) => (vmPitch(b) > vmPitch(a) ? b : a));
        const alt = pickAlt(candidates(i, false), top, variationHash(i, s0, 42), "any");
        if (alt) out[i].keyIds = dedupe(keys.map((k) => (k === top ? alt : k)));
      } else if (keys.length > 0) {
        out[i].keyIds = dedupe([...keys, c.rightHi]);
      }
    }
  }

  // 4. Interlock density layer (50 = as written)
  if (v.density > 50) {
    const amt = (v.density - 50) * 2;
    for (let i = 0; i < len; i++) {
      if (variationHash(i, s0, 51) * 100 >= amt) continue;
      const c = chordAt(i);
      const keys = out[i].keyIds;
      if (keys.length === 0) continue;
      const add = keys.includes(c.rightMid) ? c.fifth : c.rightMid;
      if (!keys.includes(add)) out[i].keyIds = dedupe([...keys, add]);
    }
  } else if (v.density < 50) {
    const amt = (50 - v.density) * 2;
    const nChords = phraseFilter > 0 ? 3 : 12;
    const per = Math.max(1, Math.round(len / nChords));
    for (let i = 0; i < len; i++) {
      const keys = out[i].keyIds;
      if (keys.length === 0) continue;
      if (variationHash(i, s0, 52) * 100 >= amt) continue;
      const local = i % per;
      if (keys.length > 1) out[i].keyIds = keys.slice(0, 1);
      else if (local !== 0) out[i].keyIds = [];
    }
  }

  for (let i = 0; i < len; i++) {
    if (steps[i].keyIds.length === 0) out[i].keyIds = [];
    if (out[i].keyIds.join("+") !== steps[i].keyIds.join("+")) {
      out[i].hint = out[i].hint + " · variation";
    }
  }
  return out;
}

interface VariedSequence {
  steps: LessonStep[];
  cycleLen: number;
  labels: string[];
}

/**
 * Build the (possibly multi-cycle) varied sequence for one part.
 * pool = other cycles/parts of the same song that supply idiomatic substitution keys.
 */
/** Transcribed upper-manual / high-line part when the song has one (e.g. Nhemamusasa Kushaura 3). */
function exactHighLineSteps(songId: SongId, phraseFilter: number): LessonStep[] | null {
  const exact = EXACT_SONGS[songId];
  if (!exact) return null;
  if (exact.middle && /kushaura 3|upper-manual/i.test(exact.middle.label)) {
    return exactSteps(exact.middle, "both", phraseFilter);
  }
  if (/kushaura 3|upper-manual/i.test(exact.kushaura.label)) {
    return exactSteps(exact.kushaura, "both", phraseFilter);
  }
  return null;
}

function vmIsUpperManual(id: string): boolean {
  const manual = VM_MANUAL[id];
  return manual === "right" || manual === "left-upper";
}

/**
 * Overlay singing high-register keys so High Lines always changes the sounding pattern.
 * Exact upper-manual parts are preferred; otherwise chord-locked rightHi / upper-manual tones.
 */
function overlayHighLines(
  steps: LessonStep[],
  songId: SongId,
  phraseFilter: number,
  pool: LessonStep[][]
): LessonStep[] {
  if (steps.length === 0 || steps.every((st) => st.keyIds.length === 0)) return steps;
  const chords = SONG_CHORDS[songId];
  const highSrc = exactHighLineSteps(songId, phraseFilter);
  return steps.map((st, i) => {
    if (st.keyIds.length === 0) return st;
    const keys = [...st.keyIds];
    if (highSrc && highSrc.length > 0) {
      const src = highSrc[i % highSrc.length];
      for (const k of src.keyIds) {
        if (vmIsUpperManual(k) && !keys.includes(k)) keys.push(k);
      }
    } else {
      let best: string | null = null;
      for (const cyc of pool) {
        const pst = cyc[i % cyc.length];
        if (!pst) continue;
        for (const k of pst.keyIds) {
          if (!vmIsUpperManual(k)) continue;
          if (!best || vmPitch(k) > vmPitch(best)) best = k;
        }
      }
      if (best && !keys.includes(best)) keys.push(best);
    }
    const c = chords[Math.min(chords.length - 1, vmChordIndex(i, steps.length, phraseFilter))];
    if (c && !keys.some(vmIsUpperManual)) keys.push(c.rightHi);
    else if (c && !keys.includes(c.rightHi) && i % 2 === 0) keys.push(c.rightHi);
    const next = [...new Set(keys)];
    if (next.join("+") === st.keyIds.join("+")) return st;
    return { ...st, keyIds: next, hint: st.hint + " · high lines" };
  });
}

function buildVariedSequence(
  steps: LessonStep[],
  songId: SongId,
  phraseFilter: number,
  v: VariationConfig,
  pool: LessonStep[][]
): VariedSequence {
  if (steps.length === 0 || variationIsNeutral(v)) {
    return { steps, cycleLen: Math.max(1, steps.length), labels: ["Core (Standard)"] };
  }
  const cfg = effectiveVariation(v);
  const plan = variationPlan(v);
  const all: LessonStep[] = [];
  const labels: string[] = [];
  for (const p of plan) {
    const cycle = applyVariationCycle(steps, songId, phraseFilter, p.flavor, cfg, p.seed, pool);
    all.push(...cycle);
    labels.push(p.label);
  }
  return { steps: all, cycleLen: steps.length, labels };
}

/** Other parts of the same song (exact transcriptions) or the same part shifted by a phrase. */
function variationPool(songId: SongId, own: LessonStep[], phraseFilter: number): LessonStep[][] {
  const pool: LessonStep[][] = [];
  const exact = EXACT_SONGS[songId];
  if (exact) {
    for (const part of [exact.kushaura, exact.kutsinhira, exact.middle, exact.bass]) {
      if (part) pool.push(exactSteps(part, "both", phraseFilter));
    }
    const highLine = exactHighLineSteps(songId, phraseFilter);
    if (highLine) pool.push(highLine);
  }
  if (own.length > 0) {
    const shift = phraseFilter > 0 ? 3 : 12;
    pool.push([...own.slice(shift), ...own.slice(0, shift)]);
    pool.push([...own.slice(shift * 2), ...own.slice(0, shift * 2)]);
  }
  return pool;
}

function tileSteps(steps: LessonStep[], total: number): LessonStep[] {
  if (steps.length === 0 || steps.length >= total) return steps;
  const out: LessonStep[] = [];
  while (out.length < total) out.push(...steps);
  return out.slice(0, total);
}

const MBIRA_SONG_IDS = SONG_LIST.map((s) => s.id);
const MBIRA_TUNING_IDS = TUNINGS.map((t) => t.id);
const MBIRA_ROOTS = ROOT_OPTIONS.map((r) => r.value);
const MBIRA_VOICES = INSTRUMENT_OPTIONS.map((v) => v.value);
const MBIRA_PARTS: OrchestraPart[] = [
  "duriro",
  "dongonda",
  "kushaura",
  "kutsinhira",
  "bass_interlock",
  "high_counter",
  "solo",
];
const MBIRA_VARIATION_STYLES: VariationStyle[] = ["core", "bass", "high", "sync", "dense", "sparse", "auto"];
const MBIRA_HOSHO_PATTERNS: HoshoPatternId[] = ["classic", "driving", "cross", "halftime"];

interface PlayableMbiraPersisted {
  mix: MixSongSnapshot;
  clarity: number;
  showLabels: boolean;
  octaveColors: boolean;
  hoshoBuzzOn: boolean;
  hoshoPattern: HoshoPatternId;
  focusMbira: MbiraSlot;
  variationOpen: boolean;
}

const MBIRA_FACTORY: PlayableMbiraPersisted = {
  mix: {
    songId: DEFAULT_MBIRA_SONG,
    song2Id: DEFAULT_MBIRA_SONG,
    song3Id: DEFAULT_MBIRA_SONG,
    song4Id: DEFAULT_MBIRA_SONG,
    linkSong2: true,
    linkSong3: true,
    linkSong4: true,
    tuningId: DEFAULT_MBIRA_TUNING,
    tuning2Id: DEFAULT_MBIRA_TUNING,
    tuning3Id: DEFAULT_MBIRA_TUNING,
    tuning4Id: DEFAULT_MBIRA_TUNING,
    rootPitch: DEFAULT_MBIRA_ROOT,
    rootPitch2: DEFAULT_MBIRA_ROOT,
    rootPitch3: DEFAULT_MBIRA_ROOT,
    rootPitch4: DEFAULT_MBIRA_ROOT,
    traditionalCents: false,
    layout: "22",
    extraBassPref: "auto",
    demoBpm: 105,
    partMode: "kushaura",
    part1: "kushaura",
    part2: "kutsinhira",
    part3: "duriro",
    part4: "dongonda",
    phraseFilter: 0,
    lessonStage: "both",
    appMode: "teacher",
    dualBoards: true,
    kushauraVol: 100,
    kutsinhiraVol: 60,
    hoshoVol: 0,
    soloVol: 300,
    m3Added: true,
    m4Added: true,
    m3Vol: 80,
    m4Vol: 75,
    reg3: 0,
    reg4: 0,
    voice1: DEFAULT_MBIRA_VOICE,
    voice2: DEFAULT_MBIRA_VOICE,
    voice3: DEFAULT_MBIRA_VOICE,
    voice4: DEFAULT_MBIRA_VOICE,
    extras: cloneExtras(EXTRA_DEFAULTS),
    pans: { ...DEFAULT_PANS },
    buzzOn: DEFAULT_MBIRA_BUZZ_ON,
    loudness: "max",
    hoshoOn: false,
    variation: { ...VARIATION_DEFAULT },
    goLowHigh: 0,
    registerBaseline: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
  },
  clarity: DEFAULT_CLARITY,
  showLabels: true,
  octaveColors: true,
  hoshoBuzzOn: true,
  hoshoPattern: DEFAULT_HOSHO_PATTERN,
  focusMbira: 1,
  variationOpen: false,
};

function sanitizeMbiraSong(value: unknown, fallback: SongId): SongId {
  return asId(value, MBIRA_SONG_IDS, fallback) as SongId;
}

function sanitizeMbiraVoice(value: unknown, fallback: InstrumentVoice): InstrumentVoice {
  return asId(value, MBIRA_VOICES, fallback) as InstrumentVoice;
}

function sanitizeMbiraPart(value: unknown, fallback: OrchestraPart): OrchestraPart {
  return asEnum(value, MBIRA_PARTS, fallback);
}

function sanitizeExtraCfg(raw: unknown, fallback: ExtraMbiraCfg): ExtraMbiraCfg {
  const rec = asRecord(raw);
  if (!rec) return { ...fallback };
  return {
    added: asBoolean(rec.added, fallback.added),
    vol: asNumber(rec.vol, fallback.vol, 0, 400),
    tuningId: asId(rec.tuningId, MBIRA_TUNING_IDS, fallback.tuningId),
    root: asId(rec.root, MBIRA_ROOTS, fallback.root),
    reg: asNumber(rec.reg, fallback.reg, -1, 1),
    song: sanitizeMbiraSong(rec.song, fallback.song),
    linked: asBoolean(rec.linked, fallback.linked),
    part: sanitizeMbiraPart(rec.part, fallback.part),
    voice: sanitizeMbiraVoice(rec.voice, fallback.voice),
  };
}

function sanitizeVariation(raw: unknown, fallback: VariationConfig): VariationConfig {
  const rec = asRecord(raw);
  if (!rec) return { ...fallback };
  const everyRaw = asNumber(rec.every, fallback.every);
  const every: 1 | 2 | 4 = everyRaw === 1 || everyRaw === 4 ? everyRaw : 2;
  return {
    style: asEnum(rec.style, MBIRA_VARIATION_STYLES, fallback.style),
    bass: asNumber(rec.bass, fallback.bass, 0, 100),
    high: asNumber(rec.high, fallback.high, 0, 100),
    density: asNumber(rec.density, fallback.density, 0, 100),
    every,
    evolve: asBoolean(rec.evolve, fallback.evolve),
    highLines: asBoolean(rec.highLines, fallback.highLines),
    highPlayers: sanitizeHighPlayers(rec.highPlayers ?? fallback.highPlayers),
  };
}

function sanitizeMbiraMix(raw: unknown): MixSongSnapshot {
  const fallback = MBIRA_FACTORY.mix;
  const rec = asRecord(raw);
  if (!rec) return cloneMixSongSnapshot(fallback);
  const extrasRaw = asRecord(rec.extras);
  const pansRaw = asRecord(rec.pans);
  return {
    songId: sanitizeMbiraSong(rec.songId, fallback.songId),
    song2Id: sanitizeMbiraSong(rec.song2Id, fallback.song2Id),
    song3Id: sanitizeMbiraSong(rec.song3Id, fallback.song3Id),
    song4Id: sanitizeMbiraSong(rec.song4Id, fallback.song4Id),
    linkSong2: asBoolean(rec.linkSong2, fallback.linkSong2),
    linkSong3: asBoolean(rec.linkSong3, fallback.linkSong3),
    linkSong4: asBoolean(rec.linkSong4, fallback.linkSong4),
    tuningId: asId(rec.tuningId, MBIRA_TUNING_IDS, fallback.tuningId),
    tuning2Id: asId(rec.tuning2Id, MBIRA_TUNING_IDS, fallback.tuning2Id),
    tuning3Id: asId(rec.tuning3Id, MBIRA_TUNING_IDS, fallback.tuning3Id),
    tuning4Id: asId(rec.tuning4Id, MBIRA_TUNING_IDS, fallback.tuning4Id),
    rootPitch: asId(rec.rootPitch, MBIRA_ROOTS, fallback.rootPitch),
    rootPitch2: asId(rec.rootPitch2, MBIRA_ROOTS, fallback.rootPitch2),
    rootPitch3: asId(rec.rootPitch3, MBIRA_ROOTS, fallback.rootPitch3),
    rootPitch4: asId(rec.rootPitch4, MBIRA_ROOTS, fallback.rootPitch4),
    traditionalCents: asBoolean(rec.traditionalCents, fallback.traditionalCents),
    layout: asEnum(rec.layout, ["9", "22", "23", "24", "26", "28"] as const, fallback.layout),
    extraBassPref: asEnum(rec.extraBassPref, ["auto", "on", "off"] as const, fallback.extraBassPref),
    demoBpm: Math.round(asNumber(rec.demoBpm, fallback.demoBpm, 40, 200) * 10) / 10,
    partMode: asEnum(rec.partMode, ["kushaura", "kutsinhira"] as const, fallback.partMode),
    part1: sanitizeMbiraPart(rec.part1, fallback.part1),
    part2: sanitizeMbiraPart(rec.part2, fallback.part2),
    part3: sanitizeMbiraPart(rec.part3, fallback.part3),
    part4: sanitizeMbiraPart(rec.part4, fallback.part4),
    phraseFilter: asNumber(rec.phraseFilter, fallback.phraseFilter, 0, 4),
    lessonStage: asEnum(rec.lessonStage, ["off", "chords", "left", "right", "both"] as const, fallback.lessonStage),
    appMode: asEnum(rec.appMode, ["player", "teacher"] as const, fallback.appMode),
    dualBoards: asBoolean(rec.dualBoards, fallback.dualBoards),
    kushauraVol: asNumber(rec.kushauraVol, fallback.kushauraVol, 0, 400),
    kutsinhiraVol: asNumber(rec.kutsinhiraVol, fallback.kutsinhiraVol, 0, 400),
    hoshoVol: asNumber(rec.hoshoVol, fallback.hoshoVol, 0, 400),
    soloVol: asNumber(rec.soloVol, fallback.soloVol, 0, 400),
    m3Added: asBoolean(rec.m3Added, fallback.m3Added),
    m4Added: asBoolean(rec.m4Added, fallback.m4Added),
    m3Vol: asNumber(rec.m3Vol, fallback.m3Vol, 0, 400),
    m4Vol: asNumber(rec.m4Vol, fallback.m4Vol, 0, 400),
    reg3: asNumber(rec.reg3, fallback.reg3, -1, 1),
    reg4: asNumber(rec.reg4, fallback.reg4, -1, 1),
    voice1: sanitizeMbiraVoice(rec.voice1, fallback.voice1),
    voice2: sanitizeMbiraVoice(rec.voice2, fallback.voice2),
    voice3: sanitizeMbiraVoice(rec.voice3, fallback.voice3),
    voice4: sanitizeMbiraVoice(rec.voice4, fallback.voice4),
    extras: (() => {
      const out = {} as Record<ExtraSlot, ExtraMbiraCfg>;
      for (const n of EXTRA_SLOTS) out[n] = sanitizeExtraCfg(extrasRaw?.[n] ?? extrasRaw?.[String(n)], fallback.extras[n]);
      return out;
    })(),
    pans: (() => {
      const out = {} as Record<MbiraSlot, number>;
      for (const n of ALL_SLOTS) out[n] = asNumber(pansRaw?.[n] ?? pansRaw?.[String(n)], fallback.pans[n], -1, 1);
      return out;
    })(),
    buzzOn: asBoolean(rec.buzzOn, fallback.buzzOn),
    loudness: asEnum(rec.loudness, ["normal", "loud", "max"] as const, fallback.loudness),
    hoshoOn: asBoolean(rec.hoshoOn, fallback.hoshoOn),
    variation: sanitizeVariation(rec.variation, fallback.variation),
    goLowHigh: asNumber(rec.goLowHigh, fallback.goLowHigh, -100, 100),
    registerBaseline: Array.isArray(rec.registerBaseline)
      ? fallback.registerBaseline.map((value, index) => asNumber((rec.registerBaseline as unknown[])[index], value, -1, 1))
      : [...fallback.registerBaseline],
  };
}

function sanitizePlayableMbiraState(raw: unknown): PlayableMbiraPersisted {
  const rec = asRecord(raw);
  if (!rec) {
    return {
      ...MBIRA_FACTORY,
      mix: cloneMixSongSnapshot(MBIRA_FACTORY.mix),
    };
  }
  const mixRaw = rec.mix ?? rec;
  const focus = asNumber(rec.focusMbira, MBIRA_FACTORY.focusMbira, 1, 13);
  const focusMbira = (isMbiraSlot(focus) ? focus : 1) as MbiraSlot;
  return {
    mix: sanitizeMbiraMix(mixRaw),
    clarity: asNumber(rec.clarity, MBIRA_FACTORY.clarity, 0, 100),
    showLabels: asBoolean(rec.showLabels, MBIRA_FACTORY.showLabels),
    octaveColors: asBoolean(rec.octaveColors, MBIRA_FACTORY.octaveColors),
    hoshoBuzzOn: asBoolean(rec.hoshoBuzzOn, MBIRA_FACTORY.hoshoBuzzOn),
    hoshoPattern: asEnum(rec.hoshoPattern, MBIRA_HOSHO_PATTERNS, MBIRA_FACTORY.hoshoPattern),
    focusMbira,
    variationOpen: asBoolean(rec.variationOpen, MBIRA_FACTORY.variationOpen),
  };
}

function loadPlayableMbiraState(): PlayableMbiraPersisted {
  return loadInstrumentState("mbira", sanitizePlayableMbiraState(null), sanitizePlayableMbiraState);
}

function persistedFromShare(state: MixShareState): PlayableMbiraPersisted {
  const [m1, m2, m3, m4, m5, m6] = state.slots;
  return {
    mix: {
      songId: m1.song as SongId,
      song2Id: m2.song as SongId,
      song3Id: m3.song as SongId,
      song4Id: m4.song as SongId,
      linkSong2: m2.linked,
      linkSong3: m3.linked,
      linkSong4: m4.linked,
      tuningId: m1.tuning,
      tuning2Id: m2.tuning,
      tuning3Id: m3.tuning,
      tuning4Id: m4.tuning,
      rootPitch: m1.root,
      rootPitch2: m2.root,
      rootPitch3: m3.root,
      rootPitch4: m4.root,
      traditionalCents: state.traditionalCents,
      layout: state.layout,
      extraBassPref: state.extraBass,
      demoBpm: state.bpm,
      partMode: state.partMode,
      part1: m1.part as OrchestraPart,
      part2: m2.part as OrchestraPart,
      part3: m3.part as OrchestraPart,
      part4: m4.part as OrchestraPart,
      phraseFilter: state.phrase,
      lessonStage: state.stage,
      appMode: state.mode,
      dualBoards: state.dualBoards,
      kushauraVol: m1.volume,
      kutsinhiraVol: m2.volume,
      hoshoVol: state.hosho.volume,
      soloVol: state.soloVol,
      m3Added: m3.enabled,
      m4Added: m4.enabled,
      m3Vol: m3.volume,
      m4Vol: m4.volume,
      reg3: m3.offset,
      reg4: m4.offset,
      voice1: m1.voice as InstrumentVoice,
      voice2: m2.voice as InstrumentVoice,
      voice3: m3.voice as InstrumentVoice,
      voice4: m4.voice as InstrumentVoice,
      extras: (() => {
        const out = cloneExtras(EXTRA_DEFAULTS);
        const fromSlot = (sl: MixSlotShare): ExtraMbiraCfg => ({
          added: sl.enabled,
          vol: sl.volume,
          tuningId: sl.tuning,
          root: sl.root,
          reg: sl.offset,
          song: sl.song as SongId,
          linked: sl.linked,
          part: sl.part as OrchestraPart,
          voice: sl.voice as InstrumentVoice,
        });
        EXTRA_SLOTS.forEach((n) => {
          const sl = state.slots[n - 1];
          if (sl) out[n] = fromSlot(sl);
        });
        return out;
      })(),
      pans: (() => {
        const out = { ...DEFAULT_PANS };
        state.slots.forEach((sl, i) => {
          out[(i + 1) as MbiraSlot] = sl.pan;
        });
        return out;
      })(),
      buzzOn: state.buzz,
      loudness: state.loudness,
      hoshoOn: state.hosho.on,
      variation: { ...state.variation },
      goLowHigh: state.goLowHigh ?? 0,
      registerBaseline: state.registerBaseline ? [...state.registerBaseline] : state.slots.map((slot) => slot.offset),
    },
    clarity: state.clarity,
    showLabels: state.showLabels,
    octaveColors: state.octaveColors,
    hoshoBuzzOn: state.hosho.buzz,
    hoshoPattern: state.hosho.pattern as HoshoPatternId,
    focusMbira: state.focus,
    variationOpen: state.variationOpen,
  };
}

let consumedSharePayload: string | null = null;
let shareReplay: { payload: string; persisted: PlayableMbiraPersisted; banner: string; open: boolean } | null = null;

function resolveMbiraBoot(sharedPayload: string | null | undefined): { persisted: PlayableMbiraPersisted; banner: string | null } {
  const payload =
    sharedPayload === undefined
      ? typeof window === "undefined"
        ? null
        : readMixPayloadFromLocation(window.location)
      : sharedPayload;
  if (shareReplay?.open && payload === shareReplay.payload) {
    shareReplay = { ...shareReplay, open: false };
    return { persisted: shareReplay.persisted, banner: shareReplay.banner };
  }
  if (payload && consumedSharePayload === payload) {
    return { persisted: loadPlayableMbiraState(), banner: null };
  }
  if (payload) {
    const decoded = decodeMixShare(payload);
    if (decoded.ok) {
      const persisted = persistedFromShare(decoded.state);
      const banner = decoded.state.title || "Shared beat";
      saveInstrumentState("mbira", persisted);
      saveNgomaSettings(decoded.state.ngoma);
      consumedSharePayload = payload;
      shareReplay = { payload, persisted, banner, open: true };
      queueMicrotask(() => {
        if (shareReplay?.payload === payload) shareReplay = { ...shareReplay, open: false };
      });
      return { persisted, banner };
    }
  }
  return { persisted: loadPlayableMbiraState(), banner: null };
}

export default function App({ sharedPayload }: { sharedPayload?: string | null } = {}) {
  const theme = useGrokTheme();
  const referenceHz = useReferenceHz();
  const [bootPack] = useState(() => resolveMbiraBoot(sharedPayload));
  const [boot] = useState<PlayableMbiraPersisted>(bootPack.persisted);
  const bootMix = boot.mix;
  const [layout, setLayout] = useState<MbiraLayout>(bootMix.layout);
  const layoutRef = useRef<MbiraLayout>(bootMix.layout);
  layoutRef.current = layout;
  liveBoardLayout = layout;
  const [extraBassPref, setExtraBassPref] = useState<"auto" | "on" | "off">(bootMix.extraBassPref);
  const [tuningId, setTuningId] = useState<string>(bootMix.tuningId);
  const [rootPitch, setRootPitch] = useState<string>(bootMix.rootPitch);
  const [traditionalCents, setTraditionalCents] = useState<boolean>(bootMix.traditionalCents);
  const [buzzOn, setBuzzOn] = useState<boolean>(bootMix.buzzOn);
  const [clarity, setClarity] = useState<number>(boot.clarity);
  const clarityRef = useRef<number>(boot.clarity);
  clarityRef.current = clarity;
  const [showLabels, setShowLabels] = useState<boolean>(boot.showLabels);
  const [activeKeys, setActiveKeys] = useState<Record<string, number>>({});
  const [lastPlayed, setLastPlayed] = useState<string>("Tap any tine or press keys to play");
  const lastPlayedNoteRef = useRef<{ kind: "slot" | "lesson"; slot: MbiraSlot; spec: KeySpec } | null>(null);
  const [sidewaysMode, setSidewaysMode] = useState<boolean>(false);
  const [songId, setSongId] = useState<SongId>(bootMix.songId);
  const [artistStyle, setArtistStyle] = useState<ArtistStyleId | "">("");
  const [styleDensity, setStyleDensity] = useState<VariationDensityId>("medium");
  const [variationNotes, setVariationNotes] = useState<Record<string, string>>(() => (typeof localStorage === "undefined" ? {} : loadLocalNotes()));
  const [voiceOn, setVoiceOn] = useState(false);
  const voiceRef = useRef<{ stop: () => void } | null>(null);
  const voiceActionRef = useRef<(action: VoiceAction) => void>(() => undefined);
  const pendingVoicePlayRef = useRef(false);
  const [gradualOn, setGradualOn] = useState(false);
  const [gradualStage, setGradualStage] = useState<GradualPathStage>("basic");
  const [touchDynamics, setTouchDynamics] = useState(false);
  const [phraseVariationNote, setPhraseVariationNote] = useState("");
  const gradualRef = useRef<{ on: boolean; stage: GradualPathStage }>({ on: false, stage: "basic" });
  gradualRef.current = { on: gradualOn, stage: gradualStage };
  const phraseOverrideRef = useRef<Array<{ keyIds: string[]; hint: string }> | null>(null);
  const [partMode, setPartMode] = useState<PartMode>(bootMix.partMode);
  const [phraseFilter, setPhraseFilter] = useState<number>(bootMix.phraseFilter); // 0 = All 4 phrases
  const [octaveColors, setOctaveColors] = useState<boolean>(boot.octaveColors);
  const [lessonStage, setLessonStage] = useState<LessonStage>(bootMix.lessonStage);
  const [lessonStepIdx, setLessonStepIdx] = useState<number>(0);
  const [demoPlaying, setDemoPlaying] = useState<boolean>(false);
  const [hoshoOn, setHoshoOn] = useState<boolean>(bootMix.hoshoOn);
  const hoshoOnRef = useRef<boolean>(bootMix.hoshoOn);
  hoshoOnRef.current = hoshoOn;
  const [hoshoBuzzOn, setHoshoBuzzOn] = useState<boolean>(boot.hoshoBuzzOn);
  const [hoshoPulse, setHoshoPulse] = useState<number>(0); // 0..5 for 6/8 feel
  const [hoshoPattern, setHoshoPattern] = useState<HoshoPatternId>(boot.hoshoPattern);
  const hoshoPatternRef = useRef<HoshoPatternId>(boot.hoshoPattern);
  hoshoPatternRef.current = hoshoPattern;
  const [demoBpm, setDemoBpm] = useState<number>(bootMix.demoBpm);
  const [loudness, setLoudness] = useState<LoudnessMode>(bootMix.loudness);
  const [soloVol, setSoloVol] = useState<number>(bootMix.soloVol); // 0..400% volume dial for Solo Player Mode
  // 2-Mbira Mixing Station channels (Mbira 1 = Kushaura, Mbira 2 = Kutsinhira with independent orchestra/cross-tuning, + Hosho)
  const [kushauraVol, setKushauraVol] = useState<number>(bootMix.kushauraVol);
  const [kutsinhiraVol, setKutsinhiraVol] = useState<number>(bootMix.kutsinhiraVol);
  const [hoshoVol, setHoshoVol] = useState<number>(bootMix.hoshoVol);
  const [tuning2Id, setTuning2Id] = useState<string>(bootMix.tuning2Id);
  const [rootPitch2, setRootPitch2] = useState<string>(bootMix.rootPitch2);
  const [song2Id, setSong2Id] = useState<SongId>(bootMix.song2Id);
  const [linkSong2, setLinkSong2] = useState<boolean>(bootMix.linkSong2);
  const [voice1, setVoice1] = useState<InstrumentVoice>(bootMix.voice1);
  const [voice2, setVoice2] = useState<InstrumentVoice>(bootMix.voice2);
  const [realSamplesReady, setRealSamplesReady] = useState<boolean>(
    () => decodedRealMbiraBank.length === REAL_MBIRA_SAMPLES.length
  );
  // Orchestra Mbiras 3 & 4 (added on demand with "+ Add Mbira"): M3 · Duriro (mid), M4 · Dongonda (deep bass)
  const [m3Added, setM3Added] = useState<boolean>(bootMix.m3Added);
  const [m4Added, setM4Added] = useState<boolean>(bootMix.m4Added);
  const [m3Vol, setM3Vol] = useState<number>(bootMix.m3Vol);
  const [m4Vol, setM4Vol] = useState<number>(bootMix.m4Vol);
  const [tuning3Id, setTuning3Id] = useState<string>(bootMix.tuning3Id);
  const [tuning4Id, setTuning4Id] = useState<string>(bootMix.tuning4Id);
  const [rootPitch3, setRootPitch3] = useState<string>(bootMix.rootPitch3);
  const [rootPitch4, setRootPitch4] = useState<string>(bootMix.rootPitch4);
  const [reg3, setReg3] = useState<number>(bootMix.reg3);
  const [reg4, setReg4] = useState<number>(bootMix.reg4); // Dongonda tuning is already an octave lower
  const [song3Id, setSong3Id] = useState<SongId>(bootMix.song3Id);
  const [song4Id, setSong4Id] = useState<SongId>(bootMix.song4Id);
  const [linkSong3, setLinkSong3] = useState<boolean>(bootMix.linkSong3);
  const [linkSong4, setLinkSong4] = useState<boolean>(bootMix.linkSong4);
  const [part3, setPart3] = useState<OrchestraPart>(bootMix.part3);
  const [part4, setPart4] = useState<OrchestraPart>(bootMix.part4);
  const [voice3, setVoice3] = useState<InstrumentVoice>(bootMix.voice3);
  const [voice4, setVoice4] = useState<InstrumentVoice>(bootMix.voice4);
  // Which mbira the interactive board (and keyboard) plays: M1..M4
  const [focusMbira, setFocusMbira] = useState<MbiraSlot>(boot.focusMbira);
  const focusMbiraRef = useRef<MbiraSlot>(boot.focusMbira);
  focusMbiraRef.current = focusMbira;
  // Teaching board stays on one assigned part unless the learner explicitly asks to overlay the ensemble.
  const [showAllPartsOnBoard, setShowAllPartsOnBoard] = useState<boolean>(false);
  // Mbiras 5 & 6 (added with "+ Add Mbira" after M3 and M4) + per-slot stereo pan for M1–M6.
  const [extras, setExtras] = useState<Record<ExtraSlot, ExtraMbiraCfg>>(cloneExtras(bootMix.extras));
  const extrasRef = useRef<Record<ExtraSlot, ExtraMbiraCfg>>(cloneExtras(bootMix.extras));
  // Role/part for M1 & M2 (defaults Kushaura / Kutsinhira = unchanged behaviour).
  const [part1, setPart1] = useState<OrchestraPart>(bootMix.part1);
  const [part2, setPart2] = useState<OrchestraPart>(bootMix.part2);
  const parts12Ref = useRef<{ p1: OrchestraPart; p2: OrchestraPart }>({ p1: bootMix.part1, p2: bootMix.part2 });
  parts12Ref.current = { p1: part1, p2: part2 };
  const m12VolRef = useRef<{ m1: number; m2: number }>({ m1: bootMix.kushauraVol, m2: bootMix.kutsinhiraVol });
  m12VolRef.current = { m1: kushauraVol, m2: kutsinhiraVol };
  const [pans, setPans] = useState<Record<MbiraSlot, number>>(clonePans(bootMix.pans));
  const pansRef = useRef<Record<MbiraSlot, number>>(clonePans(bootMix.pans));
  const [extraActiveKeys, setExtraActiveKeys] = useState<Record<ExtraSlot, Record<string, number>>>(emptyExtraKeys());
  // Variation Mixer (defaults = Core / off, so every existing song plays exactly as before)
  const [variation, setVariation] = useState<VariationConfig>({ ...bootMix.variation });
  const [variationOpen, setVariationOpen] = useState<boolean>(boot.variationOpen);
  const [variationCycleNow, setVariationCycleNow] = useState<number>(0);
  const [m3ActiveKeys, setM3ActiveKeys] = useState<Record<string, number>>({});
  const [m4ActiveKeys, setM4ActiveKeys] = useState<Record<string, number>>({});
  const [appMode, setAppMode] = useState<"player" | "teacher">(bootMix.appMode);
  const [dualBoards, setDualBoards] = useState<boolean>(bootMix.dualBoards);
  const [kutsinhiraActiveKeys, setKutsinhiraActiveKeys] = useState<Record<string, number>>({});
  const hoshoCacheRef = useRef<{ accent?: string; soft?: string; slap?: string; buzz?: boolean }>({});
  const midiLeadRef = useRef<(ids: readonly string[]) => void>(() => {});
  const midiPulseRef = useRef<(note: number, velocity: number) => void>(() => {});
  const hoshoBuzzOnRef = useRef<boolean>(boot.hoshoBuzzOn);
  hoshoBuzzOnRef.current = hoshoBuzzOn;
  // Mounted preloaded <audio> element (primary) + Web Audio AudioBufferSourceNode (automatic iOS watchdog fallback)
  const songAudioElRef = useRef<HTMLAudioElement | null>(null);
  const songAudioElsRef = useRef<Set<HTMLAudioElement>>(new Set());
  const restartWebAudioLoopRef = useRef<(() => boolean) | null>(null);
  const htmlLoopRecoveringRef = useRef<boolean>(false);
  // True while a seamless in-place swap (variation / song / tuning / phrase change) reloads the <audio>
  // element, so its programmatic pause event never flips the Play state off.
  const seamlessSwapRef = useRef<boolean>(false);
  const demoPlayingRef = useRef<boolean>(false);
  demoPlayingRef.current = demoPlaying;
  const songAudioRef = useRef<HTMLAudioElement | null>(null);
  const webAudioSrcRef = useRef<AudioBufferSourceNode | null>(null);
  const webAudioClockRef = useRef<{ startCtxTime: number; totalSec: number } | null>(null);
  const audioWatchdogRef = useRef<number | null>(null);
  const [preparedSongUrl, setPreparedSongUrl] = useState<string>("");
  const preparedSongRef = useRef<{
    key: string;
    url: string;
    pcm: Float32Array;
    sampleRate: number;
    totalSec: number;
    stepSec: number;
    baseBpm: number;
    steps: LessonStep[];
    kutsinhiraSteps: LessonStep[];
  } | null>(null);
  // Chimurenga guitar accompaniment (v5.3 candidate). Off by default; stored under its own key so the
  // v5.2 saved state and shared mixes are untouched.
  const [guitarBoot] = useState<GuitarSettings>(() => loadGuitarSettings());
  const [guitarElectricOn, setGuitarElectricOn] = useState<boolean>(guitarBoot.electricOn);
  const [guitarElectricVol, setGuitarElectricVol] = useState<number>(guitarBoot.electricVol);
  const [guitarAcousticOn, setGuitarAcousticOn] = useState<boolean>(guitarBoot.acousticOn);
  const [guitarAcousticVol, setGuitarAcousticVol] = useState<number>(guitarBoot.acousticVol);
  const [guitarBankTick, setGuitarBankTick] = useState<number>(0);
  const [guitarLoadError, setGuitarLoadError] = useState<boolean>(false);
  const guitarRef = useRef<GuitarSettings>(guitarBoot);
  guitarRef.current = {
    electricOn: guitarElectricOn,
    electricVol: guitarElectricVol,
    acousticOn: guitarAcousticOn,
    acousticVol: guitarAcousticVol,
  };
  const guitarAvailRef = useRef<boolean>(false);
  const guitarAvailInputRef = useRef<GuitarAvailabilityInput>({
    songId: DEFAULT_MBIRA_SONG,
    song2Id: DEFAULT_MBIRA_SONG,
    linkSong2: true,
    phraseFilter: 0,
    chordsStage: false,
    mbira2Vol: 0,
  });
  const guitarPitchRef = useRef<(degree: number, octave: number) => number>(() => 0);
  const guitarUrlRef = useRef<string | null>(null);
  const guitarRestartRef = useRef<(() => void) | null>(null);
  const [ngomaBoot] = useState<NgomaSettings>(() => loadNgomaSettings());
  const [ngomaOn, setNgomaOn] = useState<boolean>(ngomaBoot.on);
  const [ngomaVol, setNgomaVol] = useState<number>(ngomaBoot.volume);
  const [ngomaVoice, setNgomaVoice] = useState<NgomaVoice>(ngomaBoot.voice);
  const [ngomaPattern] = useState<NgomaSettings["pattern"]>(ngomaBoot.pattern);
  const [ngomaPocketMs, setNgomaPocketMs] = useState<number>(ngomaBoot.pocketMs);
  const ngomaRef = useRef<NgomaSettings>(ngomaBoot);
  ngomaRef.current = {
    on: ngomaOn,
    volume: ngomaVol,
    voice: ngomaVoice,
    pattern: ngomaPattern,
    pocketMs: ngomaPocketMs,
  };
  const ngomaUrlRef = useRef<string | null>(null);
  const ngomaCacheRef = useRef<{ low?: string; mid?: string; slap?: string }>({});

  const activeSongMetaRef = useRef<{
    url: string | null;
    pcm: Float32Array | null;
    sampleRate: number;
    totalSec: number;
    stepSec: number;
    baseBpm: number;
    steps: LessonStep[];
    kutsinhiraSteps: LessonStep[];
  }>({
    url: null,
    pcm: null,
    sampleRate: 22050,
    totalSec: 13.7,
    stepSec: 0.285,
    baseBpm: 105,
    steps: [],
    kutsinhiraSteps: [],
  });
  const [audioStatus, setAudioStatus] = useState<string>("");
  const fullRef = useRef<HTMLDivElement | null>(null);
  const [viewport, setViewport] = useState<{ w: number; h: number }>({
    w: typeof window !== "undefined" ? (window.visualViewport?.width ?? window.innerWidth) : 800,
    h: typeof window !== "undefined" ? (window.visualViewport?.height ?? window.innerHeight) : 600,
  });
  const [undoCount, setUndoCount] = useState<number>(0);
  const [redoCount, setRedoCount] = useState<number>(0);
  const [historyPending, setHistoryPending] = useState<boolean>(false);
  const [historyEpoch, setHistoryEpoch] = useState<number>(0);
  const [shareOpen, setShareOpen] = useState(false);
  const [sharedBanner, setSharedBanner] = useState<string | null>(bootPack.banner);
  const [williamLastAction, setWilliamLastAction] = useState<string | null>(null);
  const [williamSnapshots, setWilliamSnapshots] = useState<WilliamSnapshot[]>(() => loadWilliamSnapshots());
  const [williamCircle, setWilliamCircle] = useState(() => {
    if (bootMix.kutsinhiraVol <= 0 && !bootMix.m3Added && !bootMix.m4Added && EXTRA_SLOTS.every((n) => !bootMix.extras[n].added)) return 1;
    let size = 2;
    if (bootMix.m3Added) size = 3;
    if (bootMix.m4Added) size = 4;
    for (const n of EXTRA_SLOTS) if (bootMix.extras[n].added) size = n;
    return size;
  });
  const [williamVariation, setWilliamVariation] = useState(1);
  const [williamFlow, setWilliamFlow] = useState(0);
  const [williamGoLowHigh, setWilliamGoLowHigh] = useState(bootMix.goLowHigh ?? 0);
  const [williamVaryInstruments, setWilliamVaryInstruments] = useState(false);
  const williamCircleRef = useRef(4);
  const williamVariationRef = useRef(1);
  const williamFlowRef = useRef(0);
  const williamGoLowHighRef = useRef(bootMix.goLowHigh ?? 0);
  const williamRegisterBaselineRef = useRef<number[]>([...(bootMix.registerBaseline ?? [])]);
  const williamVaryInstrumentsRef = useRef(false);
  const williamDriftUndoRef = useRef(false);
  const williamDialUndoAtRef = useRef(0);
  const buildShareStateRef = useRef<(title: string) => MixShareState>(() => {
    throw new Error("mix snapshot is not ready");
  });
  const applyWilliamMixRef = useRef<(state: MixShareState, label: string, recordUndo?: boolean) => void>(() => {});
  const applyWilliamRegisterIfNeededRef = useRef<(state: MixShareState, refreshBaseline: boolean) => MixShareState>((state) => state);
  const cancelBiraFlowRef = useRef<(restore: boolean) => void>(() => {});
  const biraControllerRef = useRef(createBiraFlowController());
  const biraSavedRef = useRef<VoiceGainSnapshot | null>(null);
  const biraActiveRef = useRef<BiraFlowId | null>(null);
  const biraGlideRef = useRef<number | null>(null);
  const biraSavedFlowRef = useRef(0);
  const biraSavedMixRef = useRef<MixShareState | null>(null);
  const biraSavedKnobsRef = useRef<{ circle: number; variation: number; flow: number; goLowHigh: number } | null>(null);
  const [biraFlowLabel, setBiraFlowLabel] = useState<string | null>(null);
  const [activeBiraFlow, setActiveBiraFlow] = useState<BiraFlowId | null>(null);
  const [holdGroove, setHoldGroove] = useState(false);
  const holdGrooveRef = useRef(false);
  holdGrooveRef.current = holdGroove;
  const [spotlightMode, setSpotlightMode] = useState<SpotlightMode>("balanced");
  const spotlightModeRef = useRef<SpotlightMode>("balanced");
  spotlightModeRef.current = spotlightMode;
  const [callPhase, setCallPhase] = useState<CallResponsePhase>("call");
  const callPhaseRef = useRef<CallResponsePhase>("call");
  callPhaseRef.current = callPhase;
  const [callDirection, setCallDirection] = useState<CallResponseDirection>("low-first");
  const callDirectionRef = useRef<CallResponseDirection>("low-first");
  callDirectionRef.current = callDirection;
  const spotlightSavedRef = useRef<SpotlightSnapshot | null>(null);
  const variationEnteredAtRef = useRef(Date.now());
  williamCircleRef.current = williamCircle;
  williamVariationRef.current = williamVariation;
  williamFlowRef.current = williamFlow;
  williamGoLowHighRef.current = williamGoLowHigh;
  williamVaryInstrumentsRef.current = williamVaryInstruments;
  const shareRootRef = useRef<HTMLDivElement | null>(null);
  const undoStackRef = useRef<MixSongSnapshot[]>([]);
  const redoStackRef = useRef<MixSongSnapshot[]>([]);
  const committedSnapshotRef = useRef<MixSongSnapshot | null>(null);
  const pendingHistoryPrevRef = useRef<MixSongSnapshot | null>(null);
  const historyTimerRef = useRef<number | null>(null);
  const applyingHistoryRef = useRef<boolean>(false);
  const historyReadyRef = useRef<boolean>(false);
  const restoreAudioRef = useRef<boolean>(false);
  const liveSnapshotRef = useRef<MixSongSnapshot | null>(null);
  const undoMixRef = useRef<() => void>(() => {});
  const redoMixRef = useRef<() => void>(() => {});

  useEffect(() => {
    if (typeof window === "undefined") return;
    const measure = () => {
      const vv = window.visualViewport;
      const el = fullRef.current;
      const w = Math.round(el?.clientWidth || vv?.width || window.innerWidth);
      const h = Math.round(el?.clientHeight || vv?.height || window.innerHeight);
      setViewport({ w, h });
    };
    measure();
    window.addEventListener("resize", measure);
    window.addEventListener("orientationchange", measure);
    window.visualViewport?.addEventListener("resize", measure);
    const t = window.setTimeout(measure, 80);
    return () => {
      window.clearTimeout(t);
      window.removeEventListener("resize", measure);
      window.removeEventListener("orientationchange", measure);
      window.visualViewport?.removeEventListener("resize", measure);
    };
  }, [sidewaysMode]);

  const audioCtxRef = useRef<AudioContext | null>(null);
  const playSessionRef = useRef(0);
  const mixRebuildTimerRef = useRef<number | null>(null);
  const pendingSongWavRef = useRef<null | (() => void)>(null);
  const songWavFlushRef = useRef(false);
  const masterBusRef = useRef<AudioNode | null>(null);
  const masterMudRef = useRef<BiquadFilterNode | null>(null);
  const masterPresenceRef = useRef<BiquadFilterNode | null>(null);
  const noiseBufRef = useRef<AudioBuffer | null>(null);
  const wavCacheRef = useRef<Record<string, string>>({});
  const audioBufCacheRef = useRef<Record<string, AudioBuffer>>({});
  const lastTapRef = useRef<Record<string, number>>({});

  const tuning = useMemo(
    () => TUNINGS.find((t) => t.id === tuningId) ?? TUNINGS[0],
    [tuningId]
  );
  const tuning2 = useMemo(
    () => TUNINGS.find((t) => t.id === tuning2Id) ?? TUNINGS[0],
    [tuning2Id]
  );
  const tuning3 = useMemo(
    () => TUNINGS.find((t) => t.id === tuning3Id) ?? TUNINGS[0],
    [tuning3Id]
  );
  const tuning4 = useMemo(
    () => TUNINGS.find((t) => t.id === tuning4Id) ?? TUNINGS[0],
    [tuning4Id]
  );

  // Keep Mbiras 2–4 inside Mbira 1's shared 7-note scale AND locked to a harmonically matching
  // companion song (so cross-tuned partners automatically switch to their real companion song
  // instead of playing the same song as Mbira 1 and clashing).
  useEffect(() => {
    const fix = (
      id: string,
      root: string,
      songK: SongId,
      linked: boolean,
      setId: (v: string) => void,
      setRoot: (v: string) => void,
      setSongK: (v: SongId) => void,
      setLinked: (v: boolean) => void
    ) => {
      let t = TUNINGS.find((x) => x.id === id) ?? TUNINGS[0];
      const allowed = partnerTuningOptions(tuning, rootPitch);
      if (!allowed.some((x) => x.id === t.id)) {
        t = tuning;
        setId(tuning.id);
      }
      let r = root;
      const roots = compatibleRoots(t, tuning, rootPitch);
      if (roots.length > 0 && !roots.includes(r)) {
        const next = alignedRootFor(t, tuning, rootPitch);
        if (next) {
          r = next;
          setRoot(next);
        }
      }
      const effS = linked ? songId : songK;
      const crossTuned = !sameIntervalFrame(t, tuning);
      const ok = songsHarmonicallyMatch(songId, tuning, rootPitch, effS, t, r);
      if (crossTuned && (linked || !ok)) {
        const comp = bestCompanionSong(songId, tuning, rootPitch, t, r);
        setLinked(false);
        if (songK !== comp) setSongK(comp);
      } else if (!crossTuned && !ok) {
        setLinked(true);
        if (songK !== songId) setSongK(songId);
      }
    };
    fix(tuning2Id, rootPitch2, song2Id, linkSong2, setTuning2Id, setRootPitch2, setSong2Id, setLinkSong2);
    fix(tuning3Id, rootPitch3, song3Id, linkSong3, setTuning3Id, setRootPitch3, setSong3Id, setLinkSong3);
    fix(tuning4Id, rootPitch4, song4Id, linkSong4, setTuning4Id, setRootPitch4, setSong4Id, setLinkSong4);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [songId, tuning, rootPitch, tuning2Id, tuning3Id, tuning4Id, rootPitch2, rootPitch3, rootPitch4, song2Id, song3Id, song4Id, linkSong2, linkSong3, linkSong4]);

  // Same harmonic-lock rules for added Mbiras 5 & 6.
  useEffect(() => {
    let changed = false;
    const next: Record<ExtraSlot, ExtraMbiraCfg> = cloneExtras(extrasRef.current);
    EXTRA_SLOTS.forEach((n) => {
      const c = next[n];
      if (!c.added) return;
      let t = TUNINGS.find((x) => x.id === c.tuningId) ?? TUNINGS[0];
      const allowed = partnerTuningOptions(tuning, rootPitch);
      if (!allowed.some((x) => x.id === t.id)) {
        t = tuning;
        c.tuningId = tuning.id;
        changed = true;
      }
      const roots = compatibleRoots(t, tuning, rootPitch);
      if (roots.length > 0 && !roots.includes(c.root)) {
        const nx = alignedRootFor(t, tuning, rootPitch);
        if (nx) {
          c.root = nx;
          changed = true;
        }
      }
      const effS = c.linked ? songId : c.song;
      const crossTuned = !sameIntervalFrame(t, tuning);
      const ok = songsHarmonicallyMatch(songId, tuning, rootPitch, effS, t, c.root);
      if (crossTuned && (c.linked || !ok)) {
        const comp = bestCompanionSong(songId, tuning, rootPitch, t, c.root);
        if (c.linked) changed = true;
        c.linked = false;
        if (c.song !== comp) {
          c.song = comp;
          changed = true;
        }
      } else if (!crossTuned && !ok) {
        c.linked = true;
        changed = true;
        if (c.song !== songId) c.song = songId;
      }
    });
    if (changed) {
      extrasRef.current = next;
      setExtras(next);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [songId, tuning, rootPitch, extras]);

  // Live orchestra config. Kept in a ref so mixer changes can rebuild the loop synchronously
  // inside the tap gesture (before React re-renders) and resume at the same loop position.
  const orchRef = useRef({
    m3Added: true,
    m4Added: true,
    m3Vol: 80,
    m4Vol: 75,
    t3: tuning3,
    t4: tuning4,
    r3: "A",
    r4: "A",
    reg3: 0,
    reg4: 0,
    s3: DEFAULT_MBIRA_SONG,
    s4: DEFAULT_MBIRA_SONG,
    link3: true,
    link4: true,
    p3: "duriro" as OrchestraPart,
    p4: "dongonda" as OrchestraPart,
    v3: DEFAULT_MBIRA_VOICE,
    v4: DEFAULT_MBIRA_VOICE,
  });
  orchRef.current = {
    m3Added,
    m4Added,
    m3Vol,
    m4Vol,
    t3: tuning3,
    t4: tuning4,
    r3: rootPitch3,
    r4: rootPitch4,
    reg3,
    reg4,
    s3: song3Id,
    s4: song4Id,
    link3: linkSong3,
    link4: linkSong4,
    p3: part3,
    p4: part4,
    v3: voice3,
    v4: voice4,
  };
  const variationRef = useRef<VariationConfig>({ ...bootMix.variation });
  variationRef.current = variation;
  const variationSeqRef = useRef<{ cycleLen: number; labels: string[] }>({ cycleLen: 48, labels: ["Core (Standard)"] });
  const variationTargetLenRef = useRef<number>(0);
  const variationKey = (v: VariationConfig): string =>
    variationIsNeutral(v)
      ? "core"
      : [v.style, v.bass, v.high, v.density, v.every, v.evolve ? 1 : 0, v.highLines ? 1 : 0, v.highPlayers ?? "auto"].join(",");
  const liftStepsForLayout = (steps: LessonStep[], v: VariationConfig): LessonStep[] => {
    if (steps.length === 0) return steps;
    if (!v.highLines && v.style !== "high" && v.high <= 0) return steps;
    const layoutNow = layoutRef.current;
    if (layoutNow !== "23" && layoutNow !== "24" && layoutNow !== "26" && layoutNow !== "28") return steps;
    return steps.map((st) => {
      const next = liftExtendedHighKeys(st.keyIds, layoutNow);
      if (next.join("+") === st.keyIds.join("+")) return st;
      return { ...st, keyIds: next, hint: st.hint.includes("extended high") ? st.hint : st.hint + " · extended high" };
    });
  };
  const varySteps = (steps: LessonStep[], song: SongId): LessonStep[] => {
    const v = variationRef.current;
    if (steps.length === 0 || variationIsNeutral(v)) return steps;
    return liftStepsForLayout(
      buildVariedSequence(steps, song, phraseFilter, v, variationPool(song, steps, phraseFilter)).steps,
      v
    );
  };
  const rolePlanRef = useRef<RolePlan | null>(null);
  const audibleMbiras = (): Array<{ slot: number; part: string }> => {
    const o = orchRef.current;
    const list: Array<{ slot: number; part: string }> = [];
    if (m12VolRef.current.m1 > 0) list.push({ slot: 1, part: parts12Ref.current.p1 });
    if (m12VolRef.current.m2 > 0) list.push({ slot: 2, part: parts12Ref.current.p2 });
    if (o.m3Added && o.m3Vol > 0) list.push({ slot: 3, part: o.p3 });
    if (o.m4Added && o.m4Vol > 0) list.push({ slot: 4, part: o.p4 });
    EXTRA_SLOTS.forEach((n) => {
      const c = extrasRef.current[n];
      if (c.added && c.vol > 0) list.push({ slot: n, part: c.part });
    });
    return list;
  };
  const currentRolePlan = (): RolePlan => {
    const v = variationRef.current;
    const plan = planRoles(audibleMbiras(), v.highPlayers ?? "auto", v.bass > 0 || v.style === "bass", v.highLines);
    rolePlanRef.current = plan;
    return plan;
  };
  const groupHighLinesOn = (): boolean =>
    bigGroupHighLinesActive(variationRef.current.highLines, audibleMbiras().length);
  /** v5.2 variation for every group, then the 6+ High Lines rule on top. */
  const varySlot = (slot: number, steps: LessonStep[], song: SongId): LessonStep[] => {
    const varied = sanitizeVariedAgainstWritten(steps, varySteps(steps, song), sideForSlot(slot, audibleMbiras().find((player) => player.slot === slot)?.part ?? "kushaura"));
    if (!variationRef.current.highLines || steps.length === 0) return varied;
    const players = audibleMbiras();
    const highSlots = pickHighLineSlots(players, variationRef.current.highPlayers === "auto" ? 2 : Number(variationRef.current.highPlayers) || 2);
    const part = players.find((player) => player.slot === slot)?.part ?? "kushaura";
    const chords = SONG_CHORDS[song];
    const lined = applyInterlockHighLines(
      steps,
      sideForSlot(slot, part),
      highSlots.includes(slot),
      exactHighLineSteps(song, phraseFilter),
      (pulse) => chords[Math.min(chords.length - 1, vmChordIndex(pulse, steps.length, phraseFilter))]?.rightHi ?? null
    );
    const taught = gradualRef.current.on ? applyGradualHighPhrase(lined, gradualRef.current.stage, 4) : lined;
    if (!touchDynamics) return taught;
    return taught.map((step, i) => {
      if (step.keyIds.length === 0) return step;
      const mark = i % 4 === 0 ? " · accent" : i % 4 === 2 ? " · soft" : "";
      return mark ? { ...step, hint: step.hint + mark } : step;
    });
  };
  // Role labels only when the big-group High Lines rule is actually changing who plays the high line.
  const roleLabels = (): Record<number, string> => {
    const v = variation;
    if (!bigGroupHighLinesActive(v.highLines, audibleMbiras().length)) return {};
    const list = audibleMbiras();
    const plan = planRoles(list, v.highPlayers ?? "auto", v.bass > 0 || v.style === "bass", v.highLines);
    const roles = rolesForCycle(plan, variationCycleNow, list.map((m) => m.slot));
    const out: Record<number, string> = {};
    for (const m of list) out[m.slot] = roles[m.slot] === "high" ? "High line" : "Core";
    return out;
  };

  // Apply the Variation Mixer to Mbira 1 (Kushaura) and Mbira 2 (Kutsinhira) parts.
  const varyPair = (
    kush: LessonStep[],
    kuts: LessonStep[],
    s1: SongId,
    s2: SongId
  ): { kush: LessonStep[]; kuts: LessonStep[]; cycleLen: number; labels: string[] } => {
    const v = variationRef.current;
    if (variationIsNeutral(v) || kush.length === 0) {
      variationSeqRef.current = { cycleLen: Math.max(1, kush.length), labels: ["Core (Standard)"] };
      const variedKush =
        phraseOverrideRef.current && phraseOverrideRef.current.length === kush.length
          ? kush.map((step, i) => ({ ...step, keyIds: [...(phraseOverrideRef.current?.[i]?.keyIds ?? step.keyIds)], hint: phraseOverrideRef.current?.[i]?.hint ?? step.hint }))
          : kush;
      return { kush: variedKush, kuts, cycleLen: Math.max(1, kush.length), labels: ["Core (Standard)"] };
    }
    const a = buildVariedSequence(kush, s1, phraseFilter, v, variationPool(s1, kush, phraseFilter));
    const b = buildVariedSequence(kuts, s2, phraseFilter, v, variationPool(s2, kuts, phraseFilter));
    let kushOut = sanitizeVariedAgainstWritten(kush, liftStepsForLayout(a.steps, v), sideForSlot(1, parts12Ref.current.p1));
    if (phraseOverrideRef.current && phraseOverrideRef.current.length === kushOut.length) {
      kushOut = kushOut.map((step, i) => ({ ...step, keyIds: [...(phraseOverrideRef.current?.[i]?.keyIds ?? step.keyIds)], hint: phraseOverrideRef.current?.[i]?.hint ?? step.hint }));
    }
    let kutsOut = sanitizeVariedAgainstWritten(kuts, liftStepsForLayout(b.steps, v), sideForSlot(2, parts12Ref.current.p2));
    let labels = a.labels;
    if (v.highLines) {
      const players = audibleMbiras();
      const highSlots = pickHighLineSlots(players, v.highPlayers === "auto" ? 2 : Number(v.highPlayers) || 2);
      const chords1 = SONG_CHORDS[s1];
      const chords2 = SONG_CHORDS[s2];
      kushOut = applyInterlockHighLines(kush, sideForSlot(1, parts12Ref.current.p1), highSlots.includes(1), exactHighLineSteps(s1, phraseFilter), (pulse) => chords1[Math.min(chords1.length - 1, vmChordIndex(pulse, kush.length, phraseFilter))]?.rightHi ?? null);
      kutsOut = applyInterlockHighLines(kuts, sideForSlot(2, parts12Ref.current.p2), highSlots.includes(2), exactHighLineSteps(s2, phraseFilter), (pulse) => chords2[Math.min(chords2.length - 1, vmChordIndex(pulse, kuts.length, phraseFilter))]?.rightHi ?? null);
    }
    if (phraseOverrideRef.current && phraseOverrideRef.current.length === kushOut.length) {
      kushOut = kushOut.map((step, i) => ({ ...step, keyIds: [...(phraseOverrideRef.current?.[i]?.keyIds ?? step.keyIds)], hint: phraseOverrideRef.current?.[i]?.hint ?? step.hint }));
    }
    const total = Math.max(kushOut.length, kutsOut.length);
    variationSeqRef.current = { cycleLen: a.cycleLen, labels };
    return { kush: tileSteps(kushOut, total), kuts: tileSteps(kutsOut, total), cycleLen: a.cycleLen, labels };
  };

  const buildExtraTracks = (
    song: SongId,
    stage: LessonStage,
    o: typeof orchRef.current
  ): ExtraLoopTrack[] => {
    const tracks: ExtraLoopTrack[] = [];
    if (o.m3Added) {
      const s3 = o.link3 ? song : o.s3;
      tracks.push({
        steps: resolvePartnerSteps(
          varySlot(3, buildOrchestraSteps(s3, stage, phraseFilter, o.p3), s3),
          song,
          tuning,
          rootPitch,
          s3,
          o.t3,
          o.r3,
          o.reg3
        ),
        tuning: o.t3,
        root: o.r3,
        voice: o.v3,
        level: o.m3Vol / 100,
        offsetSteps: isExactSong(o.link3 ? song : o.s3) ? 0 : 0.25,
        detuneCents: -3,
        octaveShift: o.reg3,
        pan: pansRef.current[3],
      });
    }
    if (o.m4Added) {
      const s4 = o.link4 ? song : o.s4;
      tracks.push({
        steps: resolvePartnerSteps(
          varySlot(4, buildOrchestraSteps(s4, stage, phraseFilter, o.p4), s4),
          song,
          tuning,
          rootPitch,
          s4,
          o.t4,
          o.r4,
          o.reg4
        ),
        tuning: o.t4,
        root: o.r4,
        voice: o.v4,
        level: o.m4Vol / 100,
        offsetSteps: 0,
        detuneCents: 0,
        octaveShift: o.reg4,
        pan: pansRef.current[4],
      });
    }
    EXTRA_SLOTS.forEach((n) => {
      const c = extrasRef.current[n];
      if (!c.added) return;
      const tN = TUNINGS.find((x) => x.id === c.tuningId) ?? TUNINGS[0];
      const sN = c.linked ? song : c.song;
      tracks.push({
        steps: resolvePartnerSteps(
          varySlot(n, buildOrchestraSteps(sN, stage, phraseFilter, c.part), sN),
          song,
          tuning,
          rootPitch,
          sN,
          tN,
          c.root,
          c.reg
        ),
        tuning: tN,
        root: c.root,
        voice: c.voice,
        level: c.vol / 100,
        offsetSteps: extraOffsetSteps(n, sN, c.part),
        detuneCents: extraDetuneCents(n),
        octaveShift: c.reg,
        pan: pansRef.current[n],
      });
    });
    const want = variationTargetLenRef.current;
    if (want > 0) for (const tr of tracks) tr.steps = tileSteps(tr.steps, want);
    return tracks;
  };
  const extrasKey = (): string =>
    EXTRA_SLOTS
      .map((n) => {
        const c = extrasRef.current[n];
        return [c.added ? 1 : 0, c.vol, c.tuningId, c.root, c.reg, c.linked ? "L" : c.song, c.part, c.voice].join(",");
      })
      .join("|") + "|pan:" + ALL_SLOTS.map((n) => pansRef.current[n].toFixed(2)).join(",");
  const orchKey = (song: SongId, o: typeof orchRef.current): string =>
    extrasKey() + "#" + `${o.m3Added ? 1 : 0}|${o.m4Added ? 1 : 0}|${o.m3Vol}|${o.m4Vol}|${o.t3.id}|${o.t4.id}|${o.r3}|${o.r4}|${o.reg3}|${o.reg4}|${o.link3 ? song : o.s3}|${o.link4 ? song : o.s4}|${o.p3}|${o.p4}|${o.v3}|${o.v4}`;

  const keys = keysForLayout(layout);
  const activeChords = SONG_CHORDS[songId];
  const focusedLessonSong: SongId =
    focusMbira === 1
      ? songId
      : focusMbira === 2
        ? linkSong2
          ? songId
          : song2Id
        : focusMbira === 3
          ? linkSong3
            ? songId
            : song3Id
          : focusMbira === 4
            ? linkSong4
              ? songId
              : song4Id
            : extras[focusMbira as ExtraSlot].linked
              ? songId
              : extras[focusMbira as ExtraSlot].song;
  const focusedLessonPart: OrchestraPart =
    focusMbira === 1
      ? part1
      : focusMbira === 2
        ? part2
        : focusMbira === 3
          ? part3
          : focusMbira === 4
            ? part4
            : extras[focusMbira as ExtraSlot].part;
  const lessonSteps = useMemo(
    () => {
      const base =
        focusedLessonPart === "kushaura" || focusedLessonPart === "kutsinhira"
          ? buildSongSteps(focusedLessonSong, lessonStage, focusedLessonPart, phraseFilter)
          : buildOrchestraSteps(focusedLessonSong, lessonStage, phraseFilter, focusedLessonPart);
      if (variationIsNeutral(variation) || base.length === 0) return base;
      const seq = buildVariedSequence(base, focusedLessonSong, phraseFilter, variation, variationPool(focusedLessonSong, base, phraseFilter));
      const lifted = liftStepsForLayout(seq.steps, variation);
      const cyc = ((variationCycleNow % seq.labels.length) + seq.labels.length) % seq.labels.length;
      return lifted.slice(cyc * seq.cycleLen, (cyc + 1) * seq.cycleLen);
    },
    [focusedLessonSong, focusedLessonPart, lessonStage, phraseFilter, variation, variationCycleNow, layout]
  );
  const currentStep: LessonStep | null =
    lessonSteps.length > 0 ? lessonSteps[lessonStepIdx % lessonSteps.length] : null;
  const activeChordIdx = useMemo(() => {
    if (lessonSteps.length === 0) return -1;
    const totalChords = phraseFilter > 0 ? 3 : 12;
    const perChord = Math.max(1, Math.round(lessonSteps.length / totalChords));
    const localIdx = Math.floor((lessonStepIdx % lessonSteps.length) / perChord);
    return phraseFilter > 0 ? (phraseFilter - 1) * 3 + localIdx : localIdx;
  }, [lessonStepIdx, lessonSteps.length, phraseFilter]);
  const targetKeySet = useMemo(
    () => new Set(appMode === "teacher" && currentStep ? currentStep.keyIds : []),
    [appMode, currentStep]
  );

  const stopWebAudioSource = () => {
    const src = webAudioSrcRef.current;
    webAudioSrcRef.current = null;
    webAudioClockRef.current = null;
    if (!src) return;
    try {
      src.onended = null;
      src.stop();
      src.disconnect();
    } catch {
      // ignore
    }
  };

  const stopSongAudio = useCallback(() => {
    cancelBiraFlowRef.current(true);
    playSessionRef.current += 1;
    if (mixRebuildTimerRef.current !== null) {
      window.clearTimeout(mixRebuildTimerRef.current);
      mixRebuildTimerRef.current = null;
    }
    pendingSongWavRef.current = null;
    if (audioWatchdogRef.current !== null) {
      window.clearTimeout(audioWatchdogRef.current);
      audioWatchdogRef.current = null;
    }
    if (songAudioRef.current) {
      songAudioRef.current.pause();
      try {
        songAudioRef.current.currentTime = 0;
      } catch {
        // ignore
      }
      songAudioRef.current = null;
    }
    if (songAudioElRef.current && !songAudioElRef.current.paused) {
      songAudioElRef.current.pause();
      try {
        songAudioElRef.current.currentTime = 0;
      } catch {
        // ignore
      }
    }
    stopWebAudioSource();
    setDemoPlaying(false);
    setAudioStatus("");
  }, []);

  const handleFactoryReset = useCallback(() => {
    cancelBiraFlowRef.current(false);
    stopSongAudio();
    clearInstrumentState("mbira");
    // Suite reference pitch (432/440/fine Hz) is a persisted global preference.
    // Factory Reset restores mix/song/tuning defaults and leaves the user's Hz unchanged.
    setLayout("22");
    setTuningId(DEFAULT_MBIRA_TUNING);
    setRootPitch(DEFAULT_MBIRA_ROOT);
    setTuning2Id(DEFAULT_MBIRA_TUNING);
    setRootPitch2(DEFAULT_MBIRA_ROOT);
    setVoice1(DEFAULT_MBIRA_VOICE);
    setVoice2(DEFAULT_MBIRA_VOICE);
    setTraditionalCents(false);
    setBuzzOn(DEFAULT_MBIRA_BUZZ_ON);
    setClarity(DEFAULT_CLARITY);
    clarityRef.current = DEFAULT_CLARITY;
    setShowLabels(true);
    setOctaveColors(true);
    setExtraBassPref("auto");
    setSongId(DEFAULT_MBIRA_SONG);
    setSong2Id(DEFAULT_MBIRA_SONG);
    setLinkSong2(true);
    setPartMode("kushaura");
    setShowAllPartsOnBoard(false);
    setPhraseFilter(0);
    setLessonStage("both");
    setLessonStepIdx(0);
    setDemoBpm(105);
    setLoudness("max");
    setSoloVol(300);
    setKushauraVol(100);
    setKutsinhiraVol(60);
    setHoshoVol(0);
    setHoshoPattern(DEFAULT_HOSHO_PATTERN);
    hoshoPatternRef.current = DEFAULT_HOSHO_PATTERN;
    clearGuitarSettings();
    setGuitarElectricOn(false);
    setGuitarElectricVol(GUITAR_DEFAULT_VOLUME);
    setGuitarAcousticOn(false);
    setGuitarAcousticVol(GUITAR_DEFAULT_VOLUME);
    guitarRef.current = { electricOn: false, electricVol: GUITAR_DEFAULT_VOLUME, acousticOn: false, acousticVol: GUITAR_DEFAULT_VOLUME };
    clearNgomaSettings();
    setNgomaOn(false);
    setNgomaVol(NGOMA_FACTORY.volume);
    setNgomaVoice(NGOMA_FACTORY.voice);
    setNgomaPocketMs(NGOMA_FACTORY.pocketMs);
    ngomaRef.current = { ...NGOMA_FACTORY };
    ngomaCacheRef.current = {};
    setHoshoBuzzOn(true);
    hoshoBuzzOnRef.current = true;
    hoshoCacheRef.current = {};
    setM3Added(true);
    setM4Added(true);
    setM3Vol(80);
    setM4Vol(75);
    setTuning3Id(DEFAULT_MBIRA_TUNING);
    setTuning4Id(DEFAULT_MBIRA_TUNING);
    setRootPitch3(DEFAULT_MBIRA_ROOT);
    setRootPitch4(DEFAULT_MBIRA_ROOT);
    setReg3(0);
    setReg4(0);
    setSong3Id(DEFAULT_MBIRA_SONG);
    setSong4Id(DEFAULT_MBIRA_SONG);
    setLinkSong3(true);
    setLinkSong4(true);
    setPart1("kushaura");
    setPart2("kutsinhira");
    parts12Ref.current = { p1: "kushaura", p2: "kutsinhira" };
    setPart3("duriro");
    setPart4("dongonda");
    setVoice3(DEFAULT_MBIRA_VOICE);
    setVoice4(DEFAULT_MBIRA_VOICE);
    setFocusMbira(1);
    orchRef.current = {
      ...orchRef.current,
      m3Added: true,
      m4Added: true,
      m3Vol: 80,
      m4Vol: 75,
      v3: DEFAULT_MBIRA_VOICE,
      v4: DEFAULT_MBIRA_VOICE,
    };
    {
      const resetExtras: Record<ExtraSlot, ExtraMbiraCfg> = cloneExtras(EXTRA_DEFAULTS);
      extrasRef.current = resetExtras;
      setExtras(resetExtras);
      pansRef.current = { ...DEFAULT_PANS };
      setPans({ ...DEFAULT_PANS });
      setExtraActiveKeys(emptyExtraKeys());
    }
    setHoshoOn(false);
    setVariation(VARIATION_DEFAULT);
    variationRef.current = VARIATION_DEFAULT;
    setVariationOpen(false);
    setVariationCycleNow(0);
    setWilliamGoLowHigh(0);
    williamGoLowHighRef.current = 0;
    williamRegisterBaselineRef.current = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
    setWilliamFlow(0);
    setWilliamVariation(1);
    setWilliamCircle(4);
    setWilliamVaryInstruments(false);
    williamVaryInstrumentsRef.current = false;
    setHoldGroove(false);
    holdGrooveRef.current = false;
    setSpotlightMode("balanced");
    spotlightModeRef.current = "balanced";
    spotlightSavedRef.current = null;
    setDualBoards(true);
    setAppMode("teacher");
    lastPlayedNoteRef.current = null;
    setLastPlayed("Reset to factory defaults — tap any tine to play");
  }, [stopSongAudio]);

  const toggleHighLines = () => {
    setVariationCycleNow(0);
    const live = buildShareState("");
    const nextHigh = !live.variation.highLines;
    const nextVar = { ...live.variation, highLines: nextHigh };
    setVariation(nextVar);
    variationRef.current = nextVar;
    const capped = applyCoordinatedHighCap({ ...live, variation: nextVar });
    if (capped.slots.some((slot, index) => slot.offset !== live.slots[index].offset)) {
      applyWilliamMix(
        { ...capped, variation: nextVar, referenceHz: live.referenceHz },
        nextHigh ? "High Lines on" : "High Lines off"
      );
    }
  };

  const applySpotlightPill = (mode: SpotlightMode) => {
    if (mode !== "balanced" && spotlightModeRef.current === mode) {
      const live = buildShareState("");
      const saved = spotlightSavedRef.current;
      if (saved) {
        const restored = restoreSpotlightSnapshot(live, saved);
        setVariation({ ...variationRef.current, ...restored.variation });
        variationRef.current = { ...variationRef.current, ...restored.variation };
        applyWilliamMix({ ...restored, referenceHz: live.referenceHz }, "Balanced", true);
      }
      setSpotlightMode("balanced");
      spotlightModeRef.current = "balanced";
      spotlightSavedRef.current = null;
      return;
    }
    const live = buildShareState("");
    if (!spotlightSavedRef.current || spotlightModeRef.current === "balanced") {
      spotlightSavedRef.current = captureSpotlightSnapshot(live);
    }
    const saved = spotlightSavedRef.current;
    const next = applySpotlightMode(live, mode, saved, callPhaseRef.current, callDirectionRef.current);
    setSpotlightMode(mode);
    spotlightModeRef.current = mode;
    setVariation({ ...variationRef.current, ...next.variation });
    variationRef.current = { ...variationRef.current, ...next.variation };
    applyWilliamMix({ ...next, referenceHz: live.referenceHz }, SPOTLIGHT_PILLS.find((pill) => pill.id === mode)?.label ?? "Spotlight", true);
    if (mode === "balanced") spotlightSavedRef.current = null;
  };

  const toggleCallResponseDirection = () => {
    const nextDirection = nextCallResponseDirection(callDirectionRef.current);
    setCallDirection(nextDirection);
    callDirectionRef.current = nextDirection;
    const action = nextDirection === "high-first" ? "Call & Response · High calls, Low answers" : "Call & Response · Low calls, High answers";
    if (spotlightModeRef.current !== "call-response") {
      setWilliamLastAction(action);
      return;
    }
    const live = buildShareState("");
    if (!spotlightSavedRef.current) spotlightSavedRef.current = captureSpotlightSnapshot(live);
    setCallPhase("call");
    callPhaseRef.current = "call";
    const next = applySpotlightMode(live, "call-response", spotlightSavedRef.current, "call", nextDirection);
    setVariation({ ...variationRef.current, ...next.variation });
    variationRef.current = { ...variationRef.current, ...next.variation };
    applyWilliamMix({ ...next, referenceHz: live.referenceHz }, action, false);
  };

  const setBeatCore = () => {
    setVariationCycleNow(0);
    setVariation({ ...VARIATION_DEFAULT });
    variationRef.current = { ...VARIATION_DEFAULT };
  };

  const variationRestartRef = useRef<string>(variationKey(VARIATION_DEFAULT));
  useEffect(() => {
    const k = variationKey(variation);
    if (variationRestartRef.current === k) return;
    variationRestartRef.current = k;
    setVariationCycleNow(0);
    if (applyingHistoryRef.current) return;
    if (demoPlayingRef.current) {
      const st: LessonStage = lessonStage === "off" || lessonStage === "chords" ? "both" : lessonStage;
      startSongWav(st, loudness, kushauraVol, kutsinhiraVol, hoshoVol);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [variation]);

  const selectionKey = [
    songId,
    linkSong2 ? songId : song2Id,
    tuningId,
    rootPitch,
    tuning2Id,
    rootPitch2,
    rootPitch3,
    rootPitch4,
    EXTRA_SLOTS.map((n) => extras[n].root).join(","),
    phraseFilter,
    lessonStage,
    partMode,
  ].join("|");
  const selectionRestartRef = useRef<string>(selectionKey);
  useEffect(() => {
    if (selectionRestartRef.current === selectionKey) return;
    selectionRestartRef.current = selectionKey;
    setVariationCycleNow(0);
    if (applyingHistoryRef.current) return;
    if (demoPlayingRef.current) {
      const st: LessonStage = lessonStage === "off" || lessonStage === "chords" ? "both" : lessonStage;
      startSongWav(st, loudness, kushauraVol, kutsinhiraVol, hoshoVol);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectionKey]);

  const handleStageChange = useCallback(
    (nextStage: LessonStage) => {
      if (!demoPlayingRef.current) stopSongAudio();
      setLessonStage(nextStage);
      setLessonStepIdx(0);
      if (nextStage !== "off") {
        setLayout((current) => traditionalLayoutOr22(current));
      }
    },
    [stopSongAudio]
  );

  const handleSongChange = useCallback(
    (nextSong: SongId) => {
      // Keep playing: if the song loop is running, the selection-change effect swaps in the new
      // song at the same beat position instead of stopping (no need to re-press Play).
      if (!demoPlayingRef.current) stopSongAudio();
      // Update guitar lock immediately so a rapid song switch cannot mix Karigamombe guitars
      // into the next song before React re-renders.
      guitarAvailInputRef.current = {
        ...guitarAvailInputRef.current,
        songId: nextSong,
        song2Id: linkSong2 ? nextSong : guitarAvailInputRef.current.song2Id,
      };
      guitarAvailRef.current = guitarAvailability(guitarAvailInputRef.current).available;
      setSongId(nextSong);
      if (linkSong2) {
        setSong2Id(nextSong);
      }
      const keepRoot = demoPlayingRef.current;
      if (nextSong === "mbavarira_mahealani") {
        // Māhealani's Mbavarira: her measured A Gandanga tuning, with the extra low Bb2 bass key.
        setTuningId("gandanga_mahealani");
        if (!keepRoot) setRootPitch("A");
        setLayout((current) => traditionalLayoutOr22(current));
        if (linkSong2) {
          setTuning2Id("gandanga_mahealani");
          if (!keepRoot) setRootPitch2("A");
        }
      }
      if (nextSong === CHEMUTENGURE_SONG_ID) {
        // Mugove's teaching mbira: Nyamaropa around Bb. Pitch transpose stays open after this default.
        setTuningId("nyamaropa");
        if (!keepRoot) setRootPitch("Bb");
        setLayout((current) => traditionalLayoutOr22(current));
        if (linkSong2) {
          setTuning2Id("nyamaropa");
          if (!keepRoot) setRootPitch2("Bb");
        }
      }
      setLessonStepIdx(0);
      cancelBiraFlowRef.current(false);
    },
    [stopSongAudio, linkSong2]
  );

  // 6/8 (12/8) Shona Hosho shaker loop when playing solo (when song is playing, hosho is baked into the song WAV)
  // Pattern is read from a ref so live groove switches keep the same pulse clock.
  useEffect(() => {
    if (!hoshoOn || demoPlaying) return;
    const pulseMs = Math.max(110, Math.round(60000 / (demoBpm * 2)));
    let p = 0;
    const id = window.setInterval(() => {
      const hit = hoshoHitAt(hoshoPatternRef.current, p);
      setHoshoPulse(p % 6);
      if (hit !== "rest") {
        try {
          if (hoshoCacheRef.current.buzz !== hoshoBuzzOn) {
            hoshoCacheRef.current = { buzz: hoshoBuzzOn };
          }
          if (!hoshoCacheRef.current.accent) {
            hoshoCacheRef.current.accent = buildHoshoWavUrl("accent", hoshoBuzzOn);
            hoshoCacheRef.current.soft = buildHoshoWavUrl("shake", hoshoBuzzOn);
            hoshoCacheRef.current.slap = buildHoshoWavUrl("slap", hoshoBuzzOn);
          }
          const url =
            hit === "accent"
              ? hoshoCacheRef.current.accent
              : hit === "slap"
                ? hoshoCacheRef.current.slap
                : hoshoCacheRef.current.soft;
          if (url) {
            const a = new Audio(url);
            a.volume = hit === "accent" ? 0.72 : hit === "slap" ? 0.55 : 0.36;
            void a.play().catch(() => {});
          }
        } catch {
          // ignore audio errors
        }
      }
      p = (p + 1) % 12;
    }, pulseMs);
    return () => window.clearInterval(id);
  }, [hoshoOn, demoPlaying, demoBpm, hoshoBuzzOn]);

  // Solo ngoma pulse when the song loop is idle. When the song is playing, ngoma is baked into the WAV.
  useEffect(() => {
    if (!ngomaOn || demoPlaying) return;
    const pulseMs = Math.max(110, Math.round(60000 / (demoBpm * 2)));
    let p = 0;
    const timers: number[] = [];
    const id = window.setInterval(() => {
      const hits = ngomaHitsAt(ngomaRef.current, p);
      const playHits = () => {
        try {
          if (!ngomaCacheRef.current.low) {
            ngomaCacheRef.current.low = buildNgomaWavUrl("low");
            ngomaCacheRef.current.mid = buildNgomaWavUrl("mid");
            ngomaCacheRef.current.slap = buildNgomaWavUrl("slap");
          }
          for (const hit of hits) {
            const url =
              hit.kind === "low"
                ? ngomaCacheRef.current.low
                : hit.kind === "mid"
                  ? ngomaCacheRef.current.mid
                  : ngomaCacheRef.current.slap;
            if (!url) continue;
            const a = new Audio(url);
            a.volume = Math.max(0, Math.min(1, ngomaRef.current.volume * hit.gain * (hit.kind === "slap" ? 0.45 : 0.7)));
            void a.play().catch(() => {});
          }
        } catch {
          // ignore audio errors
        }
      };
      const delay = ngomaRef.current.pocketMs;
      if (delay === 0) playHits();
      else timers.push(window.setTimeout(playHits, Math.max(0, delay)));
      p = (p + 1) % 48;
    }, pulseMs);
    return () => {
      window.clearInterval(id);
      timers.forEach((timer) => window.clearTimeout(timer));
    };
  }, [ngomaOn, demoPlaying, demoBpm, ngomaVoice, ngomaPocketMs]);

  const handleTuningChange = useCallback((nextId: string) => {
    setTuningId(nextId);
    const found = TUNINGS.find((t) => t.id === nextId);
    if (found) {
      setRootPitch(found.defaultRoot);
    }
  }, []);

  // Shift every Mixing Station mbira by the same interval so cross-tuned partners
  // keep their relative keys (Gandanga A + Nyamaropa G becomes Gandanga C + Nyamaropa Bb).
  const applyOrchestraRoot = useCallback(
    (nextRoot: string) => {
      if (!isOrchestraRoot(nextRoot) || nextRoot === rootPitch) return;
      const delta = semitoneDelta(rootPitch, nextRoot);
      const nextR2 = transposeRoot(rootPitch2, delta);
      const nextR3 = transposeRoot(rootPitch3, delta);
      const nextR4 = transposeRoot(rootPitch4, delta);
      const nextExtras = cloneExtras(extrasRef.current);
      EXTRA_SLOTS.forEach((n) => {
        nextExtras[n] = { ...nextExtras[n], root: transposeRoot(nextExtras[n].root, delta) };
      });
      extrasRef.current = nextExtras;
      orchRef.current = { ...orchRef.current, r3: nextR3, r4: nextR4 };
      setRootPitch(nextRoot);
      setRootPitch2(nextR2);
      setRootPitch3(nextR3);
      setRootPitch4(nextR4);
      setExtras(nextExtras);
    },
    [rootPitch, rootPitch2, rootPitch3, rootPitch4]
  );

  // Keep the last-played note/frequency readout in the new key after a root change.
  useEffect(() => {
    const last = lastPlayedNoteRef.current;
    if (!last) return;
    if (last.kind === "lesson") {
      const { freq, noteName } = computeFrequency(tuning, rootPitch, last.spec.degree, last.spec.octave, traditionalCents);
      setLastPlayed(`${last.spec.label} · ${noteName} (${freq.toFixed(1)} Hz)`);
      return;
    }
    const slot = last.slot;
    const ex = isExtraSlot(slot) ? extras[slot] : null;
    const boardTuning =
      slot === 2 ? tuning2 : slot === 3 ? tuning3 : slot === 4 ? tuning4 : ex ? TUNINGS.find((item) => item.id === ex.tuningId) ?? TUNINGS[0] : tuning;
    const boardRoot = slot === 2 ? rootPitch2 : slot === 3 ? rootPitch3 : slot === 4 ? rootPitch4 : ex ? ex.root : rootPitch;
    const boardReg = slot === 3 ? reg3 : slot === 4 ? reg4 : ex ? ex.reg : 0;
    const { freq, noteName } = computeFrequency(
      boardTuning,
      boardRoot,
      last.spec.degree,
      last.spec.octave + boardReg,
      traditionalCents
    );
    setLastPlayed(`Mbira ${slot} · ${last.spec.label} · ${noteName} (${freq.toFixed(1)} Hz)`);
  }, [rootPitch, rootPitch2, rootPitch3, rootPitch4, extras, tuning, tuning2, tuning3, tuning4, traditionalCents, referenceHz, reg3, reg4]);

  const ensureAudio = useCallback((): AudioContext | null => {
    if (typeof window === "undefined") return null;
    try {
      const nav = navigator as unknown as { audioSession?: { type: string } };
      if (nav.audioSession && nav.audioSession.type !== "playback") {
        nav.audioSession.type = "playback";
      }
    } catch {
      // ignore on browsers without audioSession API
    }
    if (!audioCtxRef.current) {
      const Ctx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext })
          .webkitAudioContext;
      if (!Ctx) return null;
      const newCtx = new Ctx();
      audioCtxRef.current = newCtx;
      try {
        // Master chain: mud carve -> presence -> gentle soft-clip -> soft-knee compressor -> makeup
        const settings = liveMasterSettings(clarityRef.current);
        const mud = newCtx.createBiquadFilter();
        mud.type = "peaking";
        mud.frequency.value = settings.mudHz;
        mud.Q.value = 0.85;
        mud.gain.value = settings.mudDb;
        const presence = newCtx.createBiquadFilter();
        presence.type = "peaking";
        presence.frequency.value = settings.presenceHz;
        presence.Q.value = 0.7;
        presence.gain.value = settings.presenceDb;
        const shaper = newCtx.createWaveShaper();
        const curve = new Float32Array(2048);
        for (let i = 0; i < 2048; i++) {
          const x = (i * 2) / 2047 - 1;
          curve[i] = Math.tanh(x * settings.shaperDrive);
        }
        shaper.curve = curve;
        shaper.oversample = "2x";
        const comp = newCtx.createDynamicsCompressor();
        comp.threshold.value = settings.threshold;
        comp.knee.value = settings.knee;
        comp.ratio.value = settings.ratio;
        comp.attack.value = settings.attack;
        comp.release.value = settings.release;
        const makeup = newCtx.createGain();
        makeup.gain.value = settings.makeup;
        mud.connect(presence);
        presence.connect(shaper);
        shaper.connect(comp);
        comp.connect(makeup);
        makeup.connect(newCtx.destination);
        masterBusRef.current = mud;
        masterMudRef.current = mud;
        masterPresenceRef.current = presence;
      } catch {
        masterBusRef.current = newCtx.destination;
      }
    }
    const ctx = audioCtxRef.current;
    if (ctx.state === "suspended" || (ctx.state as string) === "interrupted") {
      void resumeAudioContext(ctx);
    }
    if (!noiseBufRef.current) {
      const len = Math.floor(ctx.sampleRate * 0.25);
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const ch = buf.getChannelData(0);
      for (let i = 0; i < len; i++) {
        ch[i] = (Math.random() * 2 - 1) * Math.exp(-i / (ctx.sampleRate * 0.08));
      }
      noiseBufRef.current = buf;
    }
    if (decodedRealMbiraBank.length < REAL_MBIRA_SAMPLES.length) {
      void decodeRealMbiraBank(ctx).then((ok) => {
        if (ok) {
          wavCacheRef.current = {};
          audioBufCacheRef.current = {};
          setRealSamplesReady(true);
        }
      });
    }
    return ctx;
  }, []);

  useEffect(() => {
    if (decodedRealMbiraBank.length === REAL_MBIRA_SAMPLES.length) {
      setRealSamplesReady(true);
      return;
    }
    let cancelled = false;
    void decodeRealMbiraBank().then((ok) => {
      if (!cancelled && ok) {
        wavCacheRef.current = {};
        audioBufCacheRef.current = {};
        setRealSamplesReady(true);
      }
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const pluckKey = useCallback(
    (spec: KeySpec, board: 1 | 2 = 1, slotOverride?: MbiraSlot, intensity = 1, fromMidiIn = false) => {
      const level = Number.isFinite(intensity) ? Math.min(1, Math.max(0, intensity)) : 1;
      if (level <= 0) return;
      const heard = level >= 0.999 ? 1 : level;
      const tapKey = `${board}-${spec.id}`;
      const nowMs = Date.now();
      if (nowMs - (lastTapRef.current[tapKey] ?? 0) < 45) return;
      lastTapRef.current[tapKey] = nowMs;

      // Board 1 (and the keyboard) plays whichever mbira is focused with the M1–M4 switcher.
      const slot: MbiraSlot = slotOverride ?? (board === 2 ? 2 : focusMbira);
      const ex = isExtraSlot(slot) ? extrasRef.current[slot] : null;
      const boardTuning =
        slot === 2 ? tuning2 : slot === 3 ? tuning3 : slot === 4 ? tuning4 : ex ? TUNINGS.find((x) => x.id === ex.tuningId) ?? TUNINGS[0] : tuning;
      const boardRoot = slot === 2 ? rootPitch2 : slot === 3 ? rootPitch3 : slot === 4 ? rootPitch4 : ex ? ex.root : rootPitch;
      const boardVoice = slot === 2 ? voice2 : slot === 3 ? voice3 : slot === 4 ? voice4 : ex ? ex.voice : voice1;
      const boardReg = slot === 3 ? reg3 : slot === 4 ? reg4 : ex ? ex.reg : 0;
      const { freq, noteName } = computeFrequency(
        boardTuning,
        boardRoot,
        spec.degree,
        spec.octave + boardReg,
        traditionalCents
      );
      const ctx = ensureAudio();
      const volBucket = Math.round(soloVol / 50) * 50;
      const realReadyFlag = realSamplesReady ? 1 : 0;
      const cacheKey = `r${getReferenceHz().toFixed(1)}-${freq.toFixed(2)}-${buzzOn ? 1 : 0}-${loudness}-${boardVoice}-${volBucket}-${realReadyFlag}-c${Math.round(clarityRef.current)}`;

      const playWebAudioFallback = () => {
        if (!ctx) return;
        try {
          const dest = masterBusRef.current ?? ctx.destination;
          const volScale = Math.max(0, Math.min(6.0, (soloVol / 100) * 1.8 * heard));
          const realSample = boardVoice === "real_mbira" ? findClosestRealMbiraSample(freq) : null;
          if (realSample) {
            const fireReal = () => {
              if (ctx.state !== "running") return;
              try {
                const src = ctx.createBufferSource();
                src.buffer = realSample.buffer;
                src.playbackRate.value = freq / realSample.hz;
                const now = ctx.currentTime;
                const c = clarityRef.current / 100;
                const mud = ctx.createBiquadFilter();
                mud.type = "peaking";
                mud.frequency.value = 290;
                mud.Q.value = 0.9;
                mud.gain.value = -(1.2 + 2.4 * c);
                const presence = ctx.createBiquadFilter();
                presence.type = "highshelf";
                presence.frequency.value = 2800;
                presence.gain.value = 1.1 + 2.2 * c;
                const gain = ctx.createGain();
                const isBass = freq < 230;
                gain.gain.setValueAtTime(volScale * 0.88, now);
                gain.gain.exponentialRampToValueAtTime(0.0008, now + (isBass ? 0.72 : freq < 450 ? 0.56 : 0.44));
                src.connect(mud);
                mud.connect(presence);
                presence.connect(gain);
                let voiceOut: AudioNode = gain;
                if (typeof ctx.createStereoPanner === "function") {
                  const panner = ctx.createStereoPanner();
                  panner.pan.value = pansRef.current[slot] ?? 0;
                  gain.connect(panner);
                  panner.connect(dest);
                  voiceOut = panner;
                } else {
                  gain.connect(dest);
                }
                src.start(0, realSample.startOffsetSec);
                if (buzzOn && noiseBufRef.current) {
                  const nSrc = ctx.createBufferSource();
                  nSrc.buffer = noiseBufRef.current;
                  const bp = ctx.createBiquadFilter();
                  bp.type = "bandpass";
                  bp.frequency.value = 3200;
                  bp.Q.value = 1.9;
                  const ng = ctx.createGain();
                  ng.gain.setValueAtTime(0.065 * volScale, now);
                  ng.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
                  nSrc.connect(bp);
                  bp.connect(ng);
                  ng.connect(voiceOut);
                  nSrc.start(now);
                  nSrc.stop(now + 0.14);
                }
              } catch {
                // ignore
              }
            };
            if (ctx.state === "running") {
              fireReal();
            } else {
              void unlockAudioContext(ctx).then((ok) => {
                if (ok) fireReal();
              });
            }
            return;
          }
          let buf = audioBufCacheRef.current[cacheKey];
          if (!buf) {
            const sr = 22050;
            const isBass = freq < 230;
            const dur = isBass ? 0.46 : freq < 450 ? 0.34 : 0.28;
            const len = Math.floor(sr * dur);
            const boostMult = loudness === "max" ? 2.6 : loudness === "loud" ? 1.9 : 1.2;
            const drive = (isBass ? 2.2 : 1.85) * boostMult;
            const raw = new Float32Array(len);
            const tineShaper = createTineShaper(freq, sr);
            let peak = 0.0001;
            for (let i = 0; i < len; i++) {
              const t = i / sr;
              const attack = t < 0.0024 ? t / 0.0024 : 1;
              const postDecay = Math.exp(-t * (isBass ? 7.1 : freq < 450 ? 9.4 : 11.2));
              const endFade = t > dur - 0.04 ? Math.max(0, (dur - t) / 0.04) : 1;
              const voiced = shapeTineSample(synthesizeVoiceSample(boardVoice, freq, t, buzzOn), t, freq, clarityRef.current, tineShaper);
              const s = softKneeClip(voiced * attack, drive, 0.74) * postDecay * endFade;
              raw[i] = s;
              const a = Math.abs(s);
              if (a > peak) peak = a;
            }
            const ceiling = loudness === "normal" ? 0.85 : 0.999;
            const norm = ceiling / peak;
            buf = ctx.createBuffer(1, len, sr);
            const ch = buf.getChannelData(0);
            for (let i = 0; i < len; i++) {
              ch[i] = Math.max(-1, Math.min(1, raw[i] * norm));
            }
            audioBufCacheRef.current[cacheKey] = buf;
          }
          const fire = () => {
            if (ctx.state !== "running") return;
            try {
              const src = ctx.createBufferSource();
              src.buffer = buf!;
              const gain = ctx.createGain();
              gain.gain.value = volScale;
              src.connect(gain);
              if (typeof ctx.createStereoPanner === "function") {
                const panner = ctx.createStereoPanner();
                panner.pan.value = pansRef.current[slot] ?? 0;
                gain.connect(panner);
                panner.connect(dest);
              } else {
                gain.connect(dest);
              }
              src.start(0);
            } catch {
              // ignore
            }
          };
          if (ctx.state === "running") {
            fire();
          } else {
            void unlockAudioContext(ctx).then((ok) => {
              if (ok) fire();
            });
          }
        } catch {
          triggerWebAudioTine(
            ctx,
            noiseBufRef.current,
            freq,
            1.0,
            loudness,
            buzzOn,
            masterBusRef.current ?? ctx.destination,
            pansRef.current[slot] ?? 0
          );
        }
      };

      // Primary: Full-scale HTML5 <audio> WAV (routes through iOS media channel at FULL volume, never ducked like Web Audio!)
      if (soloVol > 0) {
        try {
          let wavUrl = wavCacheRef.current[cacheKey];
          if (!wavUrl) {
            wavUrl = buildMbiraWavUrl(freq, buzzOn, loudness, boardVoice, Math.max(50, volBucket), clarityRef.current);
            wavCacheRef.current[cacheKey] = wavUrl;
          }
          const audio = new Audio(wavUrl);
          const baseVolume = Math.max(0.05, Math.min(1.0, soloVol / 100));
          audio.volume = heard >= 0.999 ? baseVolume : Math.max(0.02, Math.min(1, baseVolume * heard));
          const p = audio.play();
          if (p && typeof p.catch === "function") {
            p.catch(() => {
              playWebAudioFallback();
            });
          }
        } catch {
          playWebAudioFallback();
        }
      }

      const stamp = Date.now();
      if (slotOverride !== undefined && (isExtraSlot(slot))) {
        const n = slot;
        setExtraActiveKeys((prev) => ({ ...prev, [n]: { ...prev[n], [spec.id]: stamp } }));
      } else if (slotOverride !== undefined && slot === 3) {
        setM3ActiveKeys((prev) => ({ ...prev, [spec.id]: stamp }));
      } else if (slotOverride !== undefined && slot === 4) {
        setM4ActiveKeys((prev) => ({ ...prev, [spec.id]: stamp }));
      } else if (slotOverride !== undefined && slot === 2) {
        setKutsinhiraActiveKeys((prev) => ({ ...prev, [spec.id]: stamp }));
      } else {
        const setBoardActive = board === 2 ? setKutsinhiraActiveKeys : setActiveKeys;
        setBoardActive((prev) => ({ ...prev, [spec.id]: stamp }));
      }
      lastPlayedNoteRef.current = { kind: "slot", slot, spec };
      setLastPlayed(`Mbira ${slot} · ${spec.label} · ${noteName} (${freq.toFixed(1)} Hz)`);
      if (!fromMidiIn) {
        const outNote = concertNearestMidi({
          rootMidi: ROOT_MIDI[boardRoot] ?? 55,
          octaveOffset: boardTuning.octaveOffset,
          cents: boardTuning.cents,
          etSemitones: boardTuning.etSemitones,
          measured: boardTuning.id === "gandanga_mahealani",
          degree: spec.degree,
          octave: spec.octave + boardReg,
          useTraditionalCents: traditionalCents,
        });
        midiPulseRef.current(outNote, Math.max(1, Math.round(heard * 127)));
      }
      if (!demoPlaying && currentStep && currentStep.keyIds.includes(spec.id)) {
        setLessonStepIdx((prev) => (prev + 1) % Math.max(1, lessonSteps.length));
      }
      window.setTimeout(() => {
        const clear = (prev: Record<string, number>): Record<string, number> => {
          if (prev[spec.id] !== stamp) return prev;
          const next = { ...prev };
          delete next[spec.id];
          return next;
        };
        if (slotOverride !== undefined && (isExtraSlot(slot))) {
          const n = slot;
          setExtraActiveKeys((prev) => ({ ...prev, [n]: clear(prev[n]) }));
        } else if (slotOverride !== undefined && slot === 3) {
          setM3ActiveKeys(clear);
        } else if (slotOverride !== undefined && slot === 4) {
          setM4ActiveKeys(clear);
        } else if (slotOverride !== undefined && slot === 2) {
          setKutsinhiraActiveKeys(clear);
        } else if (board === 2) {
          setKutsinhiraActiveKeys(clear);
        } else {
          setActiveKeys(clear);
        }
      }, 220);
    },
    [
      tuning,
      rootPitch,
      tuning2,
      rootPitch2,
      traditionalCents,
      buzzOn,
      loudness,
      soloVol,
      voice1,
      voice2,
      focusMbira,
      tuning3,
      tuning4,
      rootPitch3,
      rootPitch4,
      reg3,
      reg4,
      voice3,
      voice4,
      ensureAudio,
      realSamplesReady,
      demoPlaying,
      currentStep,
      lessonSteps.length,
      clarity,
      referenceHz,
    ]
  );

  const playStepAudio = useCallback(
    (step: LessonStep) => {
      const ctx = ensureAudio();
      for (const kid of step.keyIds) {
        const found = findKeySpec(kid);
        if (!found) continue;
        const { freq, noteName } = computeFrequency(
          tuning,
          rootPitch,
          found.degree,
          found.octave,
          traditionalCents
        );
        try {
          const cacheKey = `r${getReferenceHz().toFixed(1)}-${freq.toFixed(2)}-${buzzOn ? 1 : 0}-${loudness}-${voice1}-${realSamplesReady ? 1 : 0}-c${Math.round(clarityRef.current)}`;
          let wavUrl = wavCacheRef.current[cacheKey];
          if (!wavUrl) {
            wavUrl = buildMbiraWavUrl(freq, buzzOn, loudness, voice1, Math.max(100, soloVol), clarityRef.current);
            wavCacheRef.current[cacheKey] = wavUrl;
          }
          const audio = new Audio(wavUrl);
          audio.volume = 1.0;
          void audio.play().catch(() => {
            if (ctx && ctx.state === "running") {
              const now = ctx.currentTime;
              const osc = ctx.createOscillator();
              const gain = ctx.createGain();
              osc.type = "triangle";
              osc.frequency.setValueAtTime(freq, now);
              gain.gain.setValueAtTime(0.45, now);
              gain.gain.exponentialRampToValueAtTime(0.001, now + (freq < 230 ? 0.5 : freq < 450 ? 0.38 : 0.32));
              osc.connect(gain);
              gain.connect(ctx.destination);
              osc.start(now);
              osc.stop(now + 0.55);
            }
          });
        } catch {
          // ignore
        }
        const stamp = Date.now();
        setActiveKeys((a) => ({ ...a, [found.id]: stamp }));
        lastPlayedNoteRef.current = { kind: "lesson", slot: 1, spec: found };
        setLastPlayed(`${found.label} · ${noteName} (${freq.toFixed(1)} Hz)`);
        window.setTimeout(() => {
          setActiveKeys((a) => {
            if (a[found.id] !== stamp) return a;
            const next = { ...a };
            delete next[found.id];
            return next;
          });
        }, 220);
      }
    },
    [ensureAudio, tuning, rootPitch, traditionalCents, buzzOn, loudness, voice1, soloVol, realSamplesReady, clarity, referenceHz]
  );

  const guitarAvailabilityInput: GuitarAvailabilityInput = {
    songId,
    song2Id,
    linkSong2,
    phraseFilter,
    chordsStage: false,
    mbira2Vol: kutsinhiraVol,
  };
  guitarAvailInputRef.current = guitarAvailabilityInput;
  const guitarAvailabilityNow = guitarAvailability(guitarAvailabilityInput);
  const guitarDisclosureNow = guitarDisclosureStatus({
    available: guitarAvailabilityNow.available,
    reason: guitarAvailabilityNow.reason,
    electricOn: guitarElectricOn,
    electricVol: guitarElectricVol,
    acousticOn: guitarAcousticOn,
    acousticVol: guitarAcousticVol,
  });
  guitarAvailRef.current = guitarAvailabilityNow.available;
  guitarPitchRef.current = (degree: number, octave: number) =>
    computeFrequency(tuning, rootPitch, degree, octave, traditionalCents).freq;
  const guitarSettingsNow: GuitarSettings = {
    electricOn: guitarElectricOn,
    electricVol: guitarElectricVol,
    acousticOn: guitarAcousticOn,
    acousticVol: guitarAcousticVol,
  };
  const guitarKeyNow =
    guitarStateKey(guitarSettingsNow, guitarAvailabilityNow.available) + (guitarBankTick && guitarsActive(guitarSettingsNow, guitarAvailabilityNow.available) ? "|gb" + guitarBankTick : "");

  const rebuildInBackground = (): boolean =>
    demoPlayingRef.current &&
    (webAudioSrcRef.current !== null || (songAudioRef.current !== null && !songAudioRef.current.paused));

  const songLoopUrlGuard = (): LoopUrlGuard => ({
    activeUrl: activeSongMetaRef.current.url,
    preparedUrl: preparedSongRef.current?.url,
    guitarUrl: guitarUrlRef.current,
    extraUrls: [ngomaUrlRef.current],
    audioElements: [
      songAudioElRef.current,
      songAudioRef.current,
      ...songAudioElsRef.current,
      ...(typeof document !== "undefined" ? Array.from(document.querySelectorAll("audio")) : []),
    ],
  });

  const revokeLoopUrl = (url: string | null | undefined) => {
    revokeLoopUrlIfUnused(url, songLoopUrlGuard());
  };

  const revokeLoopUrlSoon = (url: string | null | undefined) => {
    if (!url) return;
    window.setTimeout(() => revokeLoopUrl(url), 300);
  };

  const bindSongAudioEl = (el: HTMLAudioElement | null) => {
    if (!el) return;
    songAudioElsRef.current.add(el);
    songAudioElRef.current = el;
    attachHtmlLoopRecovery(
      el,
      () =>
        demoPlayingRef.current &&
        webAudioSrcRef.current === null &&
        (songAudioRef.current === el || songAudioElRef.current === el),
      () => {
        htmlLoopRecoveringRef.current = false;
      }
    );
    return () => {
      songAudioElsRef.current.delete(el);
      if (songAudioElRef.current === el) {
        songAudioElRef.current = songAudioElsRef.current.values().next().value ?? null;
      }
    };
  };

  /** Add the guitars on top of a finished v5.2 loop. Returns the loop unchanged when no guitar sounds. */
  const applyGuitars = (
    built: { url: string; pcm: Float32Array; sampleRate: number; stepSec: number },
    stepsLen: number
  ): { url: string; pcm: Float32Array } => {
    const available = guitarAvailability(guitarAvailInputRef.current).available;
    guitarAvailRef.current = available;
    const g = forceMuteGuitarSettings(guitarRef.current, available);
    if (!guitarsActive(g, available)) return built;
    if (stepsLen % 48 !== 0) return built;
    const wantE = g.electricOn && g.electricVol > 0;
    const wantA = g.acousticOn && g.acousticVol > 0;
    if ((wantE && !guitarBankReady("electric")) || (wantA && !guitarBankReady("acoustic"))) return built;
    try {
      const mixed = mixGuitarsIntoLoop(built.pcm, {
        settings: g,
        pitchHz: guitarPitchRef.current,
        highLinesOn: variationRef.current.highLines,
        sampleRate: built.sampleRate,
        stepSec: built.stepSec,
      });
      if (guitarUrlRef.current && guitarUrlRef.current !== activeSongMetaRef.current.url) {
        revokeLoopUrlSoon(guitarUrlRef.current);
      }
      guitarUrlRef.current = mixed.url;
      return { url: mixed.url, pcm: mixed.pcm };
    } catch {
      return built;
    }
  };

  /** Add synthesized ngoma on top of a finished loop. Returns the loop unchanged when ngoma is off. */
  const applyNgoma = (
    built: { url: string; pcm: Float32Array; sampleRate: number; stepSec: number },
    stepsLen: number
  ): { url: string; pcm: Float32Array } => {
    const settings = ngomaRef.current;
    if (!ngomaIsAudible(settings)) return built;
    try {
      const mixed = mixNgomaIntoLoop(built.pcm, {
        settings,
        sampleRate: built.sampleRate,
        stepSec: built.stepSec,
        pulseCount: Math.max(1, stepsLen),
      });
      if (ngomaUrlRef.current && ngomaUrlRef.current !== activeSongMetaRef.current.url) {
        revokeLoopUrlSoon(ngomaUrlRef.current);
      }
      ngomaUrlRef.current = mixed.url;
      return { url: mixed.url, pcm: mixed.pcm };
    } catch {
      return built;
    }
  };

  const applyGuitarsSliced = async (
    built: { url: string; pcm: Float32Array; sampleRate: number; stepSec: number },
    stepsLen: number,
    alive: () => boolean
  ): Promise<{ url: string; pcm: Float32Array } | null> => {
    const available = guitarAvailability(guitarAvailInputRef.current).available;
    guitarAvailRef.current = available;
    const g = forceMuteGuitarSettings(guitarRef.current, available);
    if (!guitarsActive(g, available)) return built;
    if (stepsLen % 48 !== 0) return built;
    const wantE = g.electricOn && g.electricVol > 0;
    const wantA = g.acousticOn && g.acousticVol > 0;
    if ((wantE && !guitarBankReady("electric")) || (wantA && !guitarBankReady("acoustic"))) return built;
    try {
      const mixed = await runLoopGenSliced(
        mixGuitarsIntoLoopGen(built.pcm, {
          settings: g,
          pitchHz: guitarPitchRef.current,
          highLinesOn: variationRef.current.highLines,
          sampleRate: built.sampleRate,
          stepSec: built.stepSec,
        }),
        alive
      );
      if (!mixed) return null;
      if (!alive()) {
        revokeLoopUrl(mixed.url);
        return null;
      }
      if (!guitarAvailability(guitarAvailInputRef.current).available) {
        if (mixed.url !== built.url) revokeLoopUrl(mixed.url);
        return built;
      }
      if (
        guitarUrlRef.current &&
        guitarUrlRef.current !== activeSongMetaRef.current.url &&
        guitarUrlRef.current !== mixed.url
      ) {
        revokeLoopUrlSoon(guitarUrlRef.current);
      }
      guitarUrlRef.current = mixed.url;
      return { url: mixed.url, pcm: mixed.pcm };
    } catch {
      return built;
    }
  };

  // Guitar voices are synthesized, so switching a guitar on needs no sample fetch.
  useEffect(() => {
    const jobs: Promise<void>[] = [];
    if (!guitarAvailability(guitarAvailInputRef.current).available) return;
    const live = forceMuteGuitarSettings(
      { electricOn: guitarElectricOn, electricVol: guitarElectricVol, acousticOn: guitarAcousticOn, acousticVol: guitarAcousticVol },
      true
    );
    if (live.electricOn && !guitarBankReady("electric")) jobs.push(loadGuitarBank("electric"));
    if (live.acousticOn && !guitarBankReady("acoustic")) jobs.push(loadGuitarBank("acoustic"));
    if (jobs.length === 0) return;
    let cancelled = false;
    Promise.all(jobs)
      .then(() => {
        if (cancelled) return;
        setGuitarBankTick((t) => t + 1);
        if (demoPlayingRef.current) {
          window.setTimeout(() => guitarRestartRef.current?.(), 0);
        }
      })
      .catch(() => {
        if (!cancelled) setGuitarLoadError(true);
      });
    return () => {
      cancelled = true;
    };
  }, [guitarElectricOn, guitarAcousticOn, guitarAvailabilityNow.available]);

  // Remember guitar switches and volumes across reloads (separate key).
  useEffect(() => {
    saveGuitarSettings({
      electricOn: guitarElectricOn,
      electricVol: guitarElectricVol,
      acousticOn: guitarAcousticOn,
      acousticVol: guitarAcousticVol,
    });
  }, [guitarElectricOn, guitarElectricVol, guitarAcousticOn, guitarAcousticVol]);

  useEffect(() => {
    saveNgomaSettings({
      on: ngomaOn,
      volume: ngomaVol,
      voice: ngomaVoice,
      pattern: ngomaPattern,
      pocketMs: ngomaPocketMs,
    });
  }, [ngomaOn, ngomaVol, ngomaVoice, ngomaPattern, ngomaPocketMs]);

  const updateNgoma = (next: Partial<NgomaSettings>) => {
    if (next.on !== undefined) setNgomaOn(next.on);
    if (next.volume !== undefined) setNgomaVol(next.volume);
    if (next.voice !== undefined) setNgomaVoice(next.voice);
    if (next.pocketMs !== undefined) setNgomaPocketMs(next.pocketMs);
    ngomaRef.current = { ...ngomaRef.current, ...next };
    if (demoPlayingRef.current) {
      const st: LessonStage = lessonStage === "off" || lessonStage === "chords" ? "both" : lessonStage;
      window.setTimeout(() => {
        startSongWav(st, loudness, kushauraVol, kutsinhiraVol, hoshoVol);
      }, 0);
    }
  };

  const updateGuitars = (next: Partial<GuitarSettings>) => {
    if (!guitarAvailability(guitarAvailInputRef.current).available) return;
    if (next.electricOn !== undefined) setGuitarElectricOn(next.electricOn);
    if (next.electricVol !== undefined) setGuitarElectricVol(next.electricVol);
    if (next.acousticOn !== undefined) setGuitarAcousticOn(next.acousticOn);
    if (next.acousticVol !== undefined) setGuitarAcousticVol(next.acousticVol);
    guitarRef.current = { ...guitarRef.current, ...next };
    if (demoPlayingRef.current) {
      const st: LessonStage = lessonStage === "off" || lessonStage === "chords" ? "both" : lessonStage;
      window.setTimeout(() => {
        startSongWav(st, loudness, kushauraVol, kutsinhiraVol, hoshoVol);
      }, 0);
    }
  };

  // Pre-build the 22050 Hz song WAV in the background BEFORE tap so Play calls new Audio(url).play() in 0.0ms!
  useEffect(() => {
    const stageForPlay: LessonStage =
      lessonStage === "off" || lessonStage === "chords" ? "both" : lessonStage;
    const effSong2 = linkSong2 ? songId : song2Id;
    const audibleHosho = audibleHoshoVolume({ on: hoshoOn, volume: hoshoVol });
    const key = `${songId}|${effSong2}|${stageForPlay}|${phraseFilter}|${tuning.id}|${rootPitch}|${tuning2.id}|${rootPitch2}|${voice1}|${voice2}|${traditionalCents ? 1 : 0}|${buzzOn ? 1 : 0}|${loudness}|${kushauraVol}|${kutsinhiraVol}|${audibleHosho}|hp:${hoshoPattern}|${orchKey(songId, orchRef.current)}|${realSamplesReady ? 1 : 0}|vm:${variationKey(variation)}|p12:${parts12Ref.current.p1},${parts12Ref.current.p2}|c:${Math.round(clarity)}|hb:${hoshoBuzzOn ? 1 : 0}|r:${referenceHz.toFixed(1)}${guitarKeyNow}|${ngomaStateKey({ on: ngomaOn, volume: ngomaVol, voice: ngomaVoice, pattern: ngomaPattern, pocketMs: ngomaPocketMs })}`;
    if (preparedSongRef.current?.key === key) return;
    // While a loop is playing, mixer rebuilds happen in slices inside startSongWav.
    // A second full pre-build here would only block the page.
    if (demoPlayingRef.current) return;
    const timer = window.setTimeout(() => {
      const variedPrep = varyPair(
        buildSongSteps(songId, stageForPlay, "kushaura", phraseFilter),
        buildSongSteps(effSong2, stageForPlay, "kutsinhira", phraseFilter),
        songId,
        effSong2
      );
      const kushSteps =
        parts12Ref.current.p1 === "kushaura"
          ? variedPrep.kush
          : varySlot(1, buildOrchestraSteps(songId, stageForPlay, phraseFilter, parts12Ref.current.p1), songId);
      variationTargetLenRef.current = variationIsNeutral(variationRef.current) ? 0 : kushSteps.length;
      const kutsSteps = resolvePartnerSteps(
        parts12Ref.current.p2 === "kutsinhira"
          ? variedPrep.kuts
          : varySlot(2, buildOrchestraSteps(effSong2, stageForPlay, phraseFilter, parts12Ref.current.p2), effSong2),
        songId,
        tuning,
        rootPitch,
        effSong2,
        tuning2,
        rootPitch2
      );
      if (kushSteps.length === 0) return;
      const baseBpm = 105;
      const built = buildSongLoopWavUrl(
        kushSteps,
        kutsSteps,
        tuning,
        rootPitch,
        tuning2,
        rootPitch2,
        traditionalCents,
        buzzOn,
        baseBpm,
        stageForPlay,
        loudness,
        {
          kushaura: kushauraVol / 100,
          kutsinhira: kutsinhiraVol / 100,
          hosho: audibleHoshoVolume({ on: hoshoOn, volume: hoshoVol }) / 100,
          hoshoPattern,
        },
        { v1: voice1, v2: voice2 },
        buildExtraTracks(songId, stageForPlay, orchRef.current),
        isExactSong(effSong2) ? 0 : 0.5,
        { p1: pansRef.current[1], p2: pansRef.current[2] },
        clarityRef.current,
        hoshoBuzzOn,
        0
      );
      const previousPreparedUrl = preparedSongRef.current?.url;
      const withGuitars = applyGuitars(built, kushSteps.length);
      const withNgoma = applyNgoma(
        { url: withGuitars.url, pcm: withGuitars.pcm, sampleRate: built.sampleRate, stepSec: built.stepSec },
        kushSteps.length
      );
      preparedSongRef.current = {
        key,
        url: withNgoma.url,
        pcm: withNgoma.pcm,
        sampleRate: built.sampleRate,
        totalSec: built.totalSec,
        stepSec: built.stepSec,
        baseBpm,
        steps: kushSteps,
        kutsinhiraSteps: kutsSteps,
      };
      setPreparedSongUrl(withNgoma.url);
      if (previousPreparedUrl && previousPreparedUrl !== withNgoma.url) {
        revokeLoopUrlSoon(previousPreparedUrl);
      }
    }, 10);
    return () => window.clearTimeout(timer);
  }, [
    guitarKeyNow,
    ngomaOn,
    ngomaVol,
    ngomaVoice,
    ngomaPattern,
    ngomaPocketMs,
    songId,
    song2Id,
    linkSong2,
    lessonStage,
    phraseFilter,
    tuning,
    rootPitch,
    tuning2,
    rootPitch2,
    voice1,
    voice2,
    traditionalCents,
    buzzOn,
    loudness,
    kushauraVol,
    kutsinhiraVol,
    hoshoVol,
    hoshoOn,
    hoshoPattern,
    hoshoBuzzOn,
    m3Added,
    m4Added,
    m3Vol,
    m4Vol,
    tuning3,
    tuning4,
    rootPitch3,
    rootPitch4,
    reg3,
    reg4,
    song3Id,
    song4Id,
    linkSong3,
    linkSong4,
    part3,
    part4,
    voice3,
    voice4,
    extras,
    pans,
    part1,
    part2,
    realSamplesReady,
    variation,
    clarity,
    referenceHz,
  ]);

  const startSongWav = useCallback(
    (
      nextStage: LessonStage,
      nextLoudness: LoudnessMode,
      nextKush: number,
      nextKuts: number,
      nextHosho: number,
      overrideT2?: TuningDef,
      overrideR2?: string,
      overrideV1?: InstrumentVoice,
      overrideV2?: InstrumentVoice,
      overrideSong2?: SongId
    ) => {
      nextHosho = audibleHoshoVolume({ on: hoshoOnRef.current, volume: nextHosho });
      const t2 = overrideT2 ?? tuning2;
      const r2 = overrideR2 ?? rootPitch2;
      const v1 = overrideV1 ?? voice1;
      const v2 = overrideV2 ?? voice2;
      const s2 = overrideSong2 ?? (linkSong2 ? songId : song2Id);
      const guitarAvailableNow = guitarAvailability(guitarAvailInputRef.current).available;
      guitarAvailRef.current = guitarAvailableNow;
      const key = `${songId}|${s2}|${nextStage}|${phraseFilter}|${tuning.id}|${rootPitch}|${t2.id}|${r2}|${v1}|${v2}|${traditionalCents ? 1 : 0}|${buzzOn ? 1 : 0}|${nextLoudness}|${nextKush}|${nextKuts}|${nextHosho}|hp:${hoshoPatternRef.current}|${orchKey(songId, orchRef.current)}|${realSamplesReady ? 1 : 0}|vm:${variationKey(variationRef.current)}|p12:${parts12Ref.current.p1},${parts12Ref.current.p2}|c:${Math.round(clarityRef.current)}|hb:${hoshoBuzzOnRef.current ? 1 : 0}|r:${getReferenceHz().toFixed(1)}${guitarStateKey(guitarRef.current, guitarAvailableNow)}${guitarBankTick && guitarStateKey(guitarRef.current, guitarAvailableNow) ? "|gb" + guitarBankTick : ""}|${ngomaStateKey(ngomaRef.current)}`;

      // Rapid mixer moves while a loop is already sounding: keep only the latest setting.
      if (rebuildInBackground() && !songWavFlushRef.current) {
        pendingSongWavRef.current = () => {
          songWavFlushRef.current = true;
          startSongWav(
            nextStage,
            nextLoudness,
            nextKush,
            nextKuts,
            nextHosho,
            overrideT2,
            overrideR2,
            overrideV1,
            overrideV2,
            overrideSong2
          );
        };
        playSessionRef.current += 1;
        if (mixRebuildTimerRef.current !== null) window.clearTimeout(mixRebuildTimerRef.current);
        mixRebuildTimerRef.current = window.setTimeout(() => {
          mixRebuildTimerRef.current = null;
          const run = pendingSongWavRef.current;
          pendingSongWavRef.current = null;
          run?.();
        }, 40);
        return;
      }
      songWavFlushRef.current = false;

      // Unlock iOS AudioSession + AudioContext synchronously inside the user tap gesture
      const ctx = ensureAudio();
      const playSession = ++playSessionRef.current;
      void unlockAudioFromGesture(ctx);

      let url: string;
      let pcm: Float32Array;
      let sampleRate: number;
      let totalSec: number;
      let stepSec: number;
      let baseBpm: number;
      let kushSteps: LessonStep[];
      let kutsSteps: LessonStep[];
      let slicedRebuild = false;
      let commitLoop = () => {};

      const commitPrepared = (
        built: SongLoopBuild,
        mixed: { url: string; pcm: Float32Array }
      ) => {
        const previousPrepared = preparedSongRef.current?.url;
        preparedSongRef.current = {
          key,
          url: mixed.url,
          pcm: mixed.pcm,
          sampleRate: built.sampleRate,
          totalSec: built.totalSec,
          stepSec: built.stepSec,
          baseBpm,
          steps: kushSteps,
          kutsinhiraSteps: kutsSteps,
        };
        setPreparedSongUrl(mixed.url);
        if (previousPrepared && previousPrepared !== mixed.url) revokeLoopUrlSoon(previousPrepared);
      };

      if (preparedSongRef.current && preparedSongRef.current.key === key) {
        ({ url, pcm, sampleRate, totalSec, stepSec, baseBpm, steps: kushSteps, kutsinhiraSteps: kutsSteps } =
          preparedSongRef.current);
      } else {
        const variedStart = varyPair(
          buildSongSteps(songId, nextStage, "kushaura", phraseFilter),
          buildSongSteps(s2, nextStage, "kutsinhira", phraseFilter),
          songId,
          s2
        );
        kushSteps =
          parts12Ref.current.p1 === "kushaura"
            ? variedStart.kush
            : varySlot(1, buildOrchestraSteps(songId, nextStage, phraseFilter, parts12Ref.current.p1), songId);
        variationTargetLenRef.current = variationIsNeutral(variationRef.current) ? 0 : kushSteps.length;
        kutsSteps = resolvePartnerSteps(
          parts12Ref.current.p2 === "kutsinhira"
            ? variedStart.kuts
            : varySlot(2, buildOrchestraSteps(s2, nextStage, phraseFilter, parts12Ref.current.p2), s2),
          songId,
          tuning,
          rootPitch,
          s2,
          t2,
          r2
        );
        if (kushSteps.length === 0) return;
        baseBpm = 105;
        const loopArgs: Parameters<typeof buildSongLoopWavUrlGen> = [
          kushSteps,
          kutsSteps,
          tuning,
          rootPitch,
          t2,
          r2,
          traditionalCents,
          buzzOn,
          baseBpm,
          nextStage,
          nextLoudness,
          {
            kushaura: nextKush / 100,
            kutsinhira: nextKuts / 100,
            hosho: nextHosho / 100,
            hoshoPattern: hoshoPatternRef.current,
          },
          { v1, v2 },
          buildExtraTracks(songId, nextStage, orchRef.current),
          isExactSong(s2) ? 0 : 0.5,
          { p1: pansRef.current[1], p2: pansRef.current[2] },
          clarityRef.current,
          hoshoBuzzOnRef.current,
          0,
        ];
        const alive = () => playSession === playSessionRef.current && demoPlayingRef.current;
        if (rebuildInBackground()) {
          const stepsLen = kushSteps.length;
          void (async () => {
            let builtUrl: string | null = null;
            let mixedUrl: string | null = null;
            try {
              const built = await runLoopGenSliced(buildSongLoopWavUrlGen(...loopArgs), alive);
              if (!built) return;
              builtUrl = built.url;
              if (!alive()) {
                revokeLoopUrl(built.url);
                return;
              }
              const mixedGuitars = await applyGuitarsSliced(
                { url: built.url, pcm: built.pcm, sampleRate: built.sampleRate, stepSec: built.stepSec },
                stepsLen,
                alive
              );
              const mixed = mixedGuitars
                ? applyNgoma(
                    { url: mixedGuitars.url, pcm: mixedGuitars.pcm, sampleRate: built.sampleRate, stepSec: built.stepSec },
                    stepsLen
                  )
                : null;
              if (!mixed || !alive()) {
                if (mixed && mixed.url !== built.url) revokeLoopUrl(mixed.url);
                if (mixedGuitars && mixedGuitars.url !== built.url && mixedGuitars.url !== mixed?.url) {
                  revokeLoopUrl(mixedGuitars.url);
                }
                revokeLoopUrl(built.url);
                return;
              }
              mixedUrl = mixed.url;
              url = mixed.url;
              pcm = mixed.pcm;
              sampleRate = built.sampleRate;
              totalSec = built.totalSec;
              stepSec = built.stepSec;
              commitPrepared(built, mixed);
              if (mixedGuitars && mixedGuitars.url !== built.url && mixedGuitars.url !== mixed.url) {
                revokeLoopUrl(mixedGuitars.url);
              }
              if (built.url !== mixed.url) revokeLoopUrl(built.url);
              commitLoop();
            } catch {
              if (mixedUrl && mixedUrl !== builtUrl) revokeLoopUrl(mixedUrl);
              if (builtUrl) revokeLoopUrl(builtUrl);
            }
          })();
          slicedRebuild = true;
        } else {
        const built = buildSongLoopWavUrl(...loopArgs);
        url = built.url;
        pcm = built.pcm;
        sampleRate = built.sampleRate;
        totalSec = built.totalSec;
        stepSec = built.stepSec;
        const withGuitarsStart = applyGuitars({ url, pcm, sampleRate, stepSec }, kushSteps.length);
        const withNgomaStart = applyNgoma(
          { url: withGuitarsStart.url, pcm: withGuitarsStart.pcm, sampleRate, stepSec },
          kushSteps.length
        );
        url = withNgomaStart.url;
        pcm = withNgomaStart.pcm;
        commitPrepared(built, withNgomaStart);
        }
      }

      commitLoop = () => {
      if (playSession !== playSessionRef.current) return;
      const previousActiveUrl = activeSongMetaRef.current.url;
      if (audioWatchdogRef.current !== null) {
        window.clearTimeout(audioWatchdogRef.current);
        audioWatchdogRef.current = null;
      }
      seamlessSwapRef.current = true;
      window.setTimeout(() => {
        seamlessSwapRef.current = false;
      }, 3000);
      // Seamless mixer updates: if the song loop is already running, resume the rebuilt mix
      // at the same position in the cycle instead of jumping back to the top.
      let resumeSec = 0;
      const prevMeta = activeSongMetaRef.current;
      const prevRate = Math.max(0.35, Math.min(2.2, demoBpmRef.current / (prevMeta.baseBpm || 105)));
      const prevAudio = songAudioRef.current;
      if (webAudioSrcRef.current && webAudioClockRef.current && ctx) {
        const elapsed = Math.max(0, ctx.currentTime - webAudioClockRef.current.startCtxTime);
        const cyc = Math.max(0.01, webAudioClockRef.current.totalSec);
        resumeSec = (elapsed * prevRate) % cyc;
      } else if (prevAudio && !prevAudio.paused && prevAudio.currentTime > 0) {
        resumeSec = prevAudio.currentTime % Math.max(0.01, prevMeta.totalSec);
      }
      if (resumeSec >= totalSec) resumeSec = resumeSec % Math.max(0.01, totalSec);

      stopWebAudioSource();

      activeSongMetaRef.current = {
        url,
        pcm,
        sampleRate,
        totalSec,
        stepSec,
        baseBpm,
        steps: kushSteps,
        kutsinhiraSteps: kutsSteps,
      };

      const startHtmlAudioFallback = () => {
        stopWebAudioSource();
        const audio = songAudioElRef.current ?? new Audio(url);
        if (audio.src !== url) {
          audio.src = url;
          audio.load();
        }
        audio.loop = true;
        audio.muted = false;
        audio.volume = 1.0;
        songAudioRef.current = audio;
        attachHtmlLoopRecovery(
          audio,
          () =>
            demoPlayingRef.current &&
            webAudioSrcRef.current === null &&
            songAudioRef.current === audio,
          () => {
            htmlLoopRecoveringRef.current = false;
          }
        );
        if (resumeSec > 0.01) {
          try {
            audio.currentTime = resumeSec;
          } catch {
            // ignore
          }
        }
        const p = audio.play();
        if (p && typeof p.then === "function") {
          p.then(() => {
            if (songAudioRef.current !== audio) return;
            setAudioStatus("Seamless loop");
            const rate = Math.max(0.35, Math.min(2.2, demoBpmRef.current / baseBpm));
            if (audio.readyState >= 2 && Math.abs(rate - 1) > 0.02) {
              try {
                audio.playbackRate = rate;
              } catch {
                // ignore
              }
            }
          }).catch(() => {
            setAudioStatus("Tap native player below");
          });
        }
      };

      // Pause any previous <audio> element so it never double-plays with gapless Web Audio
      if (songAudioElRef.current && !songAudioElRef.current.paused) {
        songAudioElRef.current.pause();
      }
      songAudioRef.current = null;

      // Primary: Sample-accurate, 0ms-gap Web Audio AudioBufferSourceNode loop.
      // Start only after the context is running — start() on a suspended context is dropped
      // on iOS/Safari, while currentTime still advances after resume, so the watchdog never falls back.
      const startWebAudioLoop = (): boolean => {
        if (!ctx || playSession !== playSessionRef.current) return false;
        if (ctx.state !== "running") return false;
        try {
          const frames = Math.floor(pcm.length / 2);
          const audioBuf = ctx.createBuffer(2, Math.max(1, frames), sampleRate);
          const chL = audioBuf.getChannelData(0);
          const chR = audioBuf.getChannelData(1);
          for (let i = 0; i < frames; i++) {
            chL[i] = pcm[i * 2];
            chR[i] = pcm[i * 2 + 1];
          }
          const src = ctx.createBufferSource();
          const rate = Math.max(0.35, Math.min(2.2, demoBpmRef.current / baseBpm));
          configureLoopingBufferSource(src, audioBuf, rate);
          src.connect(masterBusRef.current ?? ctx.destination);
          const startOffset = resumeSec > 0 && resumeSec < audioBuf.duration ? resumeSec : 0;
          startLoopingBufferSource(src, startOffset);
          webAudioSrcRef.current = src;
          webAudioClockRef.current = {
            startCtxTime: ctx.currentTime - startOffset / rate,
            totalSec: audioBuf.duration,
          };
          restartWebAudioLoopRef.current = () => startWebAudioLoop();
          src.onended = () => {
            const restart = shouldRestartWebAudioLoop({
              sessionActive: playSession === playSessionRef.current && demoPlayingRef.current,
              sourceIsCurrent: webAudioSrcRef.current === src,
              stoppedIntentionally: false,
            });
            if (!restart) return;
            webAudioSrcRef.current = null;
            webAudioClockRef.current = null;
            if (ctx.state !== "running") {
              void unlockAudioContext(ctx).then((ok) => {
                if (!ok || playSession !== playSessionRef.current || !demoPlayingRef.current) {
                  startHtmlAudioFallback();
                  return;
                }
                if (!startWebAudioLoop()) startHtmlAudioFallback();
              });
              return;
            }
            if (!startWebAudioLoop()) startHtmlAudioFallback();
          };
          setAudioStatus("Gapless loop");

          const startTimeCheck = ctx.currentTime;
          audioWatchdogRef.current = window.setTimeout(() => {
            audioWatchdogRef.current = null;
            if (playSession !== playSessionRef.current) return;
            if (webAudioSrcRef.current !== src) return;
            const currentTimeAdvanced = ctx.currentTime - startTimeCheck >= 0.05;
            if (
              watchdogShouldFallbackToHtml({
                contextState: ctx.state,
                currentTimeAdvanced,
              })
            ) {
              void unlockAudioContext(ctx).then((ok) => {
                if (playSession !== playSessionRef.current) return;
                if (webAudioSrcRef.current !== src) return;
                if (ok && ctx.state === "running") return;
                startHtmlAudioFallback();
              });
            }
          }, 350);
          return true;
        } catch {
          return false;
        }
      };

      if (ctx && ctx.state === "running" && startWebAudioLoop()) {
        // started immediately inside the gesture
      } else if (ctx) {
        void unlockAudioContext(ctx).then((ok) => {
          if (playSession !== playSessionRef.current) return;
          if (ok && startWebAudioLoop()) return;
          startHtmlAudioFallback();
        });
      } else {
        startHtmlAudioFallback();
      }
      if (previousActiveUrl && previousActiveUrl !== url) revokeLoopUrlSoon(previousActiveUrl);
      };
      if (!slicedRebuild) commitLoop();
    },
    [
      ensureAudio,
      songId,
      song2Id,
      linkSong2,
      phraseFilter,
      tuning,
      rootPitch,
      tuning2,
      rootPitch2,
      voice1,
      voice2,
      traditionalCents,
      buzzOn,
      clarity,
      referenceHz,
    ]
  );
  // When guitar samples finish loading mid-playback, rebuild the running loop in place.
  guitarRestartRef.current = () => {
    if (!demoPlayingRef.current) return;
    const st: LessonStage = lessonStage === "off" || lessonStage === "chords" ? "both" : lessonStage;
    startSongWav(st, loudness, kushauraVol, kutsinhiraVol, hoshoVol);
  };

  liveSnapshotRef.current = {
    songId,
    song2Id,
    song3Id,
    song4Id,
    linkSong2,
    linkSong3,
    linkSong4,
    tuningId,
    tuning2Id,
    tuning3Id,
    tuning4Id,
    rootPitch,
    rootPitch2,
    rootPitch3,
    rootPitch4,
    traditionalCents,
    layout,
    extraBassPref,
    demoBpm,
    partMode,
    part1,
    part2,
    part3,
    part4,
    phraseFilter,
    lessonStage,
    appMode,
    dualBoards,
    kushauraVol,
    kutsinhiraVol,
    hoshoVol,
    soloVol,
    m3Added,
    m4Added,
    m3Vol,
    m4Vol,
    reg3,
    reg4,
    voice1,
    voice2,
    voice3,
    voice4,
    extras: cloneExtras(extras),
    pans: clonePans(pans),
    buzzOn,
    loudness,
    hoshoOn,
    variation: { ...variation },
    goLowHigh: williamGoLowHigh,
    registerBaseline: [...williamRegisterBaselineRef.current],
  };

  useDebouncedInstrumentPersist("mbira", {
    mix: liveSnapshotRef.current ?? bootMix,
    clarity,
    showLabels,
    octaveColors,
    hoshoBuzzOn,
    hoshoPattern,
    focusMbira,
    variationOpen,
  } satisfies PlayableMbiraPersisted);

  const syncHistoryCounts = () => {
    setUndoCount(undoStackRef.current.length);
    setRedoCount(redoStackRef.current.length);
  };

  const commitPendingHistory = () => {
    if (historyTimerRef.current !== null) {
      window.clearTimeout(historyTimerRef.current);
      historyTimerRef.current = null;
    }
    const prev = pendingHistoryPrevRef.current;
    pendingHistoryPrevRef.current = null;
    setHistoryPending(false);
    const settled = liveSnapshotRef.current;
    if (!prev || !settled || applyingHistoryRef.current) return;
    if (mixSongSnapshotsEqual(prev, settled)) return;
    undoStackRef.current = [...undoStackRef.current, cloneMixSongSnapshot(prev)].slice(-MIX_HISTORY_LIMIT);
    redoStackRef.current = [];
    committedSnapshotRef.current = cloneMixSongSnapshot(settled);
    syncHistoryCounts();
  };

  const applyMixSongSnapshot = (snap: MixSongSnapshot) => {
    applyingHistoryRef.current = true;
    if (historyTimerRef.current !== null) {
      window.clearTimeout(historyTimerRef.current);
      historyTimerRef.current = null;
    }
    pendingHistoryPrevRef.current = null;
    setHistoryPending(false);

    const extrasClone = cloneExtras(snap.extras);
    extrasRef.current = extrasClone;
    const pansClone = clonePans(snap.pans);
    pansRef.current = pansClone;
    parts12Ref.current = { p1: snap.part1, p2: snap.part2 };
    variationRef.current = { ...VARIATION_DEFAULT, ...snap.variation };
    orchRef.current = {
      ...orchRef.current,
      m3Added: snap.m3Added,
      m4Added: snap.m4Added,
      m3Vol: snap.m3Vol,
      m4Vol: snap.m4Vol,
      r3: snap.rootPitch3,
      r4: snap.rootPitch4,
      reg3: snap.reg3,
      reg4: snap.reg4,
      s3: snap.song3Id,
      s4: snap.song4Id,
      link3: snap.linkSong3,
      link4: snap.linkSong4,
      p3: snap.part3,
      p4: snap.part4,
      v3: snap.voice3,
      v4: snap.voice4,
    };

    setSongId(snap.songId);
    setSong2Id(snap.song2Id);
    setSong3Id(snap.song3Id);
    setSong4Id(snap.song4Id);
    setLinkSong2(snap.linkSong2);
    setLinkSong3(snap.linkSong3);
    setLinkSong4(snap.linkSong4);
    setTuningId(snap.tuningId);
    setTuning2Id(snap.tuning2Id);
    setTuning3Id(snap.tuning3Id);
    setTuning4Id(snap.tuning4Id);
    setRootPitch(snap.rootPitch);
    setRootPitch2(snap.rootPitch2);
    setRootPitch3(snap.rootPitch3);
    setRootPitch4(snap.rootPitch4);
    setTraditionalCents(snap.traditionalCents);
    setLayout(snap.layout);
    setExtraBassPref(snap.extraBassPref);
    setDemoBpm(snap.demoBpm);
    setPartMode(snap.partMode);
    setPart1(snap.part1);
    setPart2(snap.part2);
    setPart3(snap.part3);
    setPart4(snap.part4);
    setPhraseFilter(snap.phraseFilter);
    setLessonStage(snap.lessonStage);
    setAppMode(snap.appMode);
    setDualBoards(snap.dualBoards);
    setKushauraVol(snap.kushauraVol);
    setKutsinhiraVol(snap.kutsinhiraVol);
    setHoshoVol(snap.hoshoVol);
    setSoloVol(snap.soloVol);
    setM3Added(snap.m3Added);
    setM4Added(snap.m4Added);
    setM3Vol(snap.m3Vol);
    setM4Vol(snap.m4Vol);
    setReg3(snap.reg3);
    setReg4(snap.reg4);
    setVoice1(snap.voice1);
    setVoice2(snap.voice2);
    setVoice3(snap.voice3);
    setVoice4(snap.voice4);
    setExtras(extrasClone);
    setPans(pansClone);
    setBuzzOn(snap.buzzOn);
    setLoudness(snap.loudness);
    hoshoOnRef.current = snap.hoshoOn;
    setHoshoOn(snap.hoshoOn);
    setVariation({ ...VARIATION_DEFAULT, ...snap.variation });
    setWilliamGoLowHigh(snap.goLowHigh ?? 0);
    williamGoLowHighRef.current = snap.goLowHigh ?? 0;
    williamRegisterBaselineRef.current = [...(snap.registerBaseline ?? [])];

    committedSnapshotRef.current = cloneMixSongSnapshot(snap);
    restoreAudioRef.current = demoPlayingRef.current;
    setHistoryEpoch((n) => n + 1);
    window.setTimeout(() => {
      if (liveSnapshotRef.current) {
        committedSnapshotRef.current = cloneMixSongSnapshot(liveSnapshotRef.current);
      }
      applyingHistoryRef.current = false;
    }, 140);
  };

  const undoMixSong = () => {
    commitPendingHistory();
    if (undoStackRef.current.length === 0) return;
    const current = liveSnapshotRef.current;
    if (!current) return;
    redoStackRef.current = [...redoStackRef.current, cloneMixSongSnapshot(current)].slice(-MIX_HISTORY_LIMIT);
    const prev = undoStackRef.current.pop();
    if (!prev) return;
    syncHistoryCounts();
    applyMixSongSnapshot(prev);
    setWilliamLastAction("Undo");
    setWilliamCircle(
      prev.kutsinhiraVol <= 0 && !prev.m3Added && !prev.m4Added && EXTRA_SLOTS.every((n) => !prev.extras[n].added)
        ? 1
        : Math.max(2, prev.m3Added ? 3 : 2, prev.m4Added ? 4 : 2, ...EXTRA_SLOTS.filter((n) => prev.extras[n].added))
    );
  };

  const redoMixSong = () => {
    commitPendingHistory();
    if (redoStackRef.current.length === 0) return;
    const current = liveSnapshotRef.current;
    if (!current) return;
    undoStackRef.current = [...undoStackRef.current, cloneMixSongSnapshot(current)].slice(-MIX_HISTORY_LIMIT);
    const next = redoStackRef.current.pop();
    if (!next) return;
    syncHistoryCounts();
    applyMixSongSnapshot(next);
    setWilliamLastAction("Redo");
    setWilliamCircle(
      next.kutsinhiraVol <= 0 && !next.m3Added && !next.m4Added && EXTRA_SLOTS.every((n) => !next.extras[n].added)
        ? 1
        : Math.max(2, next.m3Added ? 3 : 2, next.m4Added ? 4 : 2, ...EXTRA_SLOTS.filter((n) => next.extras[n].added))
    );
  };

  undoMixRef.current = undoMixSong;
  redoMixRef.current = redoMixSong;

  useEffect(() => {
    const current = liveSnapshotRef.current;
    if (!current) return;
    if (!historyReadyRef.current) {
      historyReadyRef.current = true;
      committedSnapshotRef.current = cloneMixSongSnapshot(current);
      return;
    }
    if (applyingHistoryRef.current) {
      committedSnapshotRef.current = cloneMixSongSnapshot(current);
      return;
    }
    const committed = committedSnapshotRef.current;
    if (committed && mixSongSnapshotsEqual(current, committed) && !pendingHistoryPrevRef.current) {
      return;
    }
    if (!pendingHistoryPrevRef.current) {
      pendingHistoryPrevRef.current = cloneMixSongSnapshot(committed ?? current);
      setHistoryPending(true);
    }
    if (historyTimerRef.current !== null) {
      window.clearTimeout(historyTimerRef.current);
    }
    historyTimerRef.current = window.setTimeout(() => {
      historyTimerRef.current = null;
      if (applyingHistoryRef.current) {
        pendingHistoryPrevRef.current = null;
        setHistoryPending(false);
        return;
      }
      const settled = liveSnapshotRef.current;
      const prev = pendingHistoryPrevRef.current;
      pendingHistoryPrevRef.current = null;
      setHistoryPending(false);
      if (!settled || !prev || mixSongSnapshotsEqual(prev, settled)) {
        if (settled) committedSnapshotRef.current = cloneMixSongSnapshot(settled);
        return;
      }
      undoStackRef.current = [...undoStackRef.current, cloneMixSongSnapshot(prev)].slice(-MIX_HISTORY_LIMIT);
      redoStackRef.current = [];
      committedSnapshotRef.current = cloneMixSongSnapshot(settled);
      setUndoCount(undoStackRef.current.length);
      setRedoCount(0);
    }, MIX_HISTORY_DEBOUNCE_MS);
    // Snapshot fields are read from liveSnapshotRef, which is refreshed every render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    songId,
    song2Id,
    song3Id,
    song4Id,
    linkSong2,
    linkSong3,
    linkSong4,
    tuningId,
    tuning2Id,
    tuning3Id,
    tuning4Id,
    rootPitch,
    rootPitch2,
    rootPitch3,
    rootPitch4,
    traditionalCents,
    layout,
    extraBassPref,
    demoBpm,
    partMode,
    part1,
    part2,
    part3,
    part4,
    phraseFilter,
    lessonStage,
    appMode,
    dualBoards,
    kushauraVol,
    kutsinhiraVol,
    hoshoVol,
    soloVol,
    m3Added,
    m4Added,
    m3Vol,
    m4Vol,
    reg3,
    reg4,
    voice1,
    voice2,
    voice3,
    voice4,
    extras,
    pans,
    buzzOn,
    loudness,
    hoshoOn,
    variation,
  ]);

  useEffect(() => {
    if (!restoreAudioRef.current) return;
    restoreAudioRef.current = false;
    if (!demoPlayingRef.current) return;
    const st: LessonStage = lessonStage === "off" || lessonStage === "chords" ? "both" : lessonStage;
    startSongWav(st, loudness, kushauraVol, kutsinhiraVol, hoshoVol);
    // Restore playback from the snapshot that just landed in state.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [historyEpoch]);

  useEffect(() => {
    return () => {
      if (historyTimerRef.current !== null) {
        window.clearTimeout(historyTimerRef.current);
      }
    };
  }, []);

  const togglePlaySong = useCallback(() => {
    if (demoPlaying) {
      stopSongAudio();
      setHoshoOn(false);
      return;
    }
    const nextStage: LessonStage =
      lessonStage === "off" || lessonStage === "chords" ? "both" : lessonStage;
    // Call startSongWav FIRST synchronously inside the user gesture, before any React setState calls!
    startSongWav(nextStage, loudness, kushauraVol, kutsinhiraVol, hoshoVol);
    setLayout((current) => traditionalLayoutOr22(current));
    setLessonStage(nextStage);
    setLessonStepIdx(0);
    setDemoPlaying(true);
  }, [
    demoPlaying,
    stopSongAudio,
    lessonStage,
    hoshoVol,
    loudness,
    kushauraVol,
    kutsinhiraVol,
    startSongWav,
  ]);

  voiceActionRef.current = (action) => {
    if (action.type === "play" && !demoPlayingRef.current) togglePlaySong();
    if (action.type === "stop" && demoPlayingRef.current) togglePlaySong();
    if (action.type === "mute") applyMixerUpdate(kushauraVol > 0 ? 0 : 100, kutsinhiraVol, hoshoVol);
    if (action.type === "song") {
      const compact = action.query.replace(/\s+/g, "");
      const hit = SONG_LIST.find((song) => song.label.toLowerCase().includes(action.query) || song.id.includes(compact));
      if (!hit) return;
      const alreadySelected = hit.id === songId;
      if (!alreadySelected) handleSongChange(hit.id);
      if (!action.play || demoPlayingRef.current) return;
      if (alreadySelected) togglePlaySong();
      else pendingVoicePlayRef.current = true;
    }
  };

  useEffect(() => {
    if (!pendingVoicePlayRef.current) return;
    pendingVoicePlayRef.current = false;
    if (!demoPlayingRef.current) togglePlaySong();
  }, [songId, togglePlaySong]);

  const toggleHoshoBuzz = useCallback(() => {
    const next = !hoshoBuzzOnRef.current;
    hoshoBuzzOnRef.current = next;
    setHoshoBuzzOn(next);
    hoshoCacheRef.current = {};
    if (demoPlayingRef.current) {
      startSongWav(lessonStage, loudness, kushauraVol, kutsinhiraVol, hoshoVol);
    }
  }, [startSongWav, lessonStage, loudness, kushauraVol, kutsinhiraVol, hoshoVol]);

  const applyMixerUpdate = useCallback(
    (nextKush: number, nextKuts: number, nextHosho: number) => {
      setKushauraVol(nextKush);
      setKutsinhiraVol(nextKuts);
      setHoshoVol(nextHosho);
      if (demoPlaying) {
        startSongWav(lessonStage, loudness, nextKush, nextKuts, nextHosho);
      }
    },
    [demoPlaying, startSongWav, lessonStage, loudness]
  );

  const toggleHoshoPreservingVolume = useCallback(() => {
    const next = toggleHoshoPreservingSettings({
      on: hoshoOnRef.current,
      volume: hoshoVol,
      pattern: hoshoPatternRef.current,
      buzz: hoshoBuzzOnRef.current,
    });
    hoshoOnRef.current = next.on;
    setHoshoOn(next.on);
    if (demoPlayingRef.current) {
      startSongWav(lessonStage, loudness, kushauraVol, kutsinhiraVol, hoshoVol);
    }
  }, [hoshoVol, startSongWav, lessonStage, loudness, kushauraVol, kutsinhiraVol]);

  const selectHoshoPattern = useCallback(
    (next: HoshoPatternId) => {
      if (next === hoshoPatternRef.current) return;
      hoshoPatternRef.current = next;
      setHoshoPattern(next);
      if (demoPlayingRef.current) {
        const st: LessonStage =
          lessonStage === "off" || lessonStage === "chords" ? "both" : lessonStage;
        startSongWav(st, loudness, kushauraVol, kutsinhiraVol, hoshoVol);
      }
    },
    [lessonStage, loudness, kushauraVol, kutsinhiraVol, hoshoVol, startSongWav]
  );

  const refreshMixIfPlaying = () => {
    if (demoPlaying) {
      startSongWav(lessonStage, loudness, kushauraVol, kutsinhiraVol, hoshoVol);
    }
  };

  useEffect(() => {
    wavCacheRef.current = {};
    audioBufCacheRef.current = {};
    if (!demoPlayingRef.current) return;
    const st: LessonStage = lessonStage === "off" || lessonStage === "chords" ? "both" : lessonStage;
    startSongWav(st, loudness, kushauraVol, kutsinhiraVol, hoshoVol);
    // Live-retune Teacher/Mixing Station loops without stopping playback.
    // Mix Undo/Redo snapshots intentionally omit reference pitch.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [referenceHz]);

  const updateExtra = (n: ExtraSlot, patch: Partial<ExtraMbiraCfg>) => {
    const next = { ...extrasRef.current, [n]: { ...extrasRef.current[n], ...patch } };
    extrasRef.current = next;
    setExtras(next);
  };

  const setSlotPan = (n: MbiraSlot, pan: number) => {
    const next = { ...pansRef.current, [n]: Math.max(-1, Math.min(1, pan)) };
    pansRef.current = next;
    setPans(next);
    refreshMixIfPlaying();
  };

  const clarityRefreshTimerRef = useRef<number | null>(null);
  const applySharedMix = (state: MixShareState) => {
    const current = liveSnapshotRef.current;
    if (current) {
      undoStackRef.current = [...undoStackRef.current, cloneMixSongSnapshot(current)].slice(-MIX_HISTORY_LIMIT);
      redoStackRef.current = [];
      syncHistoryCounts();
    }
    const persisted = persistedFromShare(state);
    applyMixSongSnapshot(persisted.mix);
    clarityRef.current = persisted.clarity;
    setClarity(persisted.clarity);
    setShowLabels(persisted.showLabels);
    setOctaveColors(persisted.octaveColors);
    hoshoBuzzOnRef.current = persisted.hoshoBuzzOn;
    setHoshoBuzzOn(persisted.hoshoBuzzOn);
    hoshoCacheRef.current = {};
    hoshoPatternRef.current = persisted.hoshoPattern;
    setHoshoPattern(persisted.hoshoPattern);
    setNgomaOn(state.ngoma.on);
    setNgomaVol(state.ngoma.volume);
    setNgomaVoice(state.ngoma.voice);
    setNgomaPocketMs(state.ngoma.pocketMs);
    ngomaRef.current = { ...state.ngoma };
    saveNgomaSettings(state.ngoma);
    setFocusMbira(persisted.focusMbira);
    setVariationOpen(persisted.variationOpen);
    setWilliamGoLowHigh(state.goLowHigh ?? 0);
    williamGoLowHighRef.current = state.goLowHigh ?? 0;
    williamRegisterBaselineRef.current = state.registerBaseline
      ? [...state.registerBaseline]
      : state.slots.map((slot) => slot.offset);
    setReferenceHz(state.referenceHz);
    setSharedBanner(state.title.trim() || "Shared beat");
    setShareOpen(false);
  };

  const applyWilliamMix = (state: MixShareState, label: string, recordUndo = true) => {
    commitPendingHistory();
    const current = liveSnapshotRef.current;
    if (recordUndo && current) {
      undoStackRef.current = [...undoStackRef.current, cloneMixSongSnapshot(current)].slice(-MIX_HISTORY_LIMIT);
      redoStackRef.current = [];
      syncHistoryCounts();
    }
    const persisted = persistedFromShare(state);
    applyMixSongSnapshot(persisted.mix);
    clarityRef.current = persisted.clarity;
    setClarity(persisted.clarity);
    setShowLabels(persisted.showLabels);
    setOctaveColors(persisted.octaveColors);
    hoshoBuzzOnRef.current = persisted.hoshoBuzzOn;
    setHoshoBuzzOn(persisted.hoshoBuzzOn);
    hoshoCacheRef.current = {};
    hoshoPatternRef.current = persisted.hoshoPattern;
    setHoshoPattern(persisted.hoshoPattern);
    setFocusMbira(persisted.focusMbira);
    setWilliamLastAction(label);
    setWilliamCircle(circleSizeFromState(state));
    refreshMixIfPlaying();
  };

  const williamMutationOptions = () => ({ varyInstruments: williamVaryInstrumentsRef.current });

  const applyWilliamRandomStep = () => {
    const live = buildShareState("");
    const result = applyControlledRandomStep(live, Math.random, williamMutationOptions());
    if (JSON.stringify(result.state.slots) === JSON.stringify(live.slots)) return;
    const next = applyWilliamRegisterIfNeeded(applyCoordinatedHighCap(lockLiveAnchor(result.state, live)), false);
    applyWilliamMix({ ...next, referenceHz: live.referenceHz }, result.action.detail);
  };

  const applyWilliamTargeted = (id: OneButtonActionId) => {
    const live = buildShareState("");
    const result = applyTargetedMutation(live, id, Math.random, williamMutationOptions());
    const next = applyWilliamRegisterIfNeeded(applyCoordinatedHighCap(lockLiveAnchor(result.state, live)), false);
    applyWilliamMix({ ...next, referenceHz: live.referenceHz }, result.action.detail);
  };

  const applyWilliamPreset = (id: WilliamPresetId) => {
    const live = buildShareState("");
    const preset = applyWilliamRegisterIfNeeded(rebaseMixOntoLiveAnchor(cloneWilliamPresetState(id), live), true);
    applyWilliamMix({ ...preset, referenceHz: live.referenceHz }, WILLIAM_PRESETS.find((item) => item.id === id)?.title ?? "Preset");
  };

  const recordWilliamDialUndo = (): boolean => {
    const now = Date.now();
    if (now - williamDialUndoAtRef.current < 450) return false;
    williamDialUndoAtRef.current = now;
    return true;
  };

  const stampWilliamRegister = (state: MixShareState): MixShareState => ({
    ...state,
    goLowHigh: williamGoLowHighRef.current,
    registerBaseline:
      williamGoLowHighRef.current === 0 ? undefined : [...williamRegisterBaselineRef.current],
  });

  const applyWilliamRegisterIfNeeded = (state: MixShareState, refreshBaseline: boolean): MixShareState => {
    const amount = williamGoLowHighRef.current;
    if (amount === 0) {
      williamRegisterBaselineRef.current = registerOffsetsFromState(state);
      return stampWilliamRegister({ ...state, goLowHigh: 0, registerBaseline: undefined });
    }
    if (refreshBaseline || williamRegisterBaselineRef.current.length !== state.slots.length) {
      williamRegisterBaselineRef.current = registerOffsetsFromState(state);
    }
    return stampWilliamRegister(applyGoLowHigh(state, amount, williamRegisterBaselineRef.current));
  };

  const applyWilliamCircle = (value: number) => {
    const size = clampCircleSize(value);
    setWilliamCircle(size);
    const live = buildShareState("");
    const next = applyWilliamRegisterIfNeeded(applyCircleSize(live, size, williamMutationOptions()), true);
    applyWilliamMix({ ...next, referenceHz: live.referenceHz }, `Circle ${size}`, recordWilliamDialUndo());
  };

  const applyWilliamVariation = (value: number) => {
    const index = clampVariationIndex(value);
    setWilliamVariation(index);
    const live = buildShareState("");
    const next = applyWilliamRegisterIfNeeded(applyVariationOnLiveMix(live, index, williamCircleRef.current, williamMutationOptions()), true);
    applyWilliamMix(
      { ...next, referenceHz: live.referenceHz },
      `Variation ${index}`,
      recordWilliamDialUndo()
    );
  };

  const applyWilliamFlow = (value: number) => {
    const flow = clampFlow(value);
    setWilliamFlow(flow);
    if (flow <= 0) {
      williamDriftUndoRef.current = false;
      setWilliamLastAction("Still · manual mixing");
    } else {
      setWilliamLastAction(goneWithThemBandHint(flow));
    }
  };

  const applyWilliamGoLowHigh = (value: number) => {
    const amount = clampGoLowHigh(value);
    const live = buildShareState("");
    if (williamGoLowHighRef.current === 0 && amount !== 0) {
      williamRegisterBaselineRef.current = registerOffsetsFromState(live);
    }
    if (williamRegisterBaselineRef.current.length !== live.slots.length) {
      williamRegisterBaselineRef.current = registerOffsetsFromState(live);
    }
    setWilliamGoLowHigh(amount);
    williamGoLowHighRef.current = amount;
    const next = lockLiveAnchor(applyGoLowHigh(live, amount, williamRegisterBaselineRef.current), live);
    if (amount === 0) williamRegisterBaselineRef.current = registerOffsetsFromState(next);
    applyWilliamMix(
      { ...stampWilliamRegister(next), referenceHz: live.referenceHz },
      goLowHighHint(amount),
      recordWilliamDialUndo()
    );
  };

  const settleWilliamCoreDials = (live: MixShareState) => {
    const size = coreCircleSize(live);
    setWilliamCircle(size);
    setWilliamVariation(1);
    setWilliamFlow(0);
    williamFlowRef.current = 0;
    williamDriftUndoRef.current = false;
    setWilliamGoLowHigh(0);
    williamGoLowHighRef.current = 0;
    setWilliamVaryInstruments(false);
    williamVaryInstrumentsRef.current = false;
    setVariation({ ...VARIATION_DEFAULT });
    variationRef.current = { ...VARIATION_DEFAULT };
    setVariationCycleNow(0);
  };

  const applyBiraMix = (state: MixShareState, label: string, recordUndo = false) => {
    applyWilliamMix(
      { ...applyCoordinatedHighCap(state), goLowHigh: state.goLowHigh ?? 0, variation: state.variation ?? VARIATION_DEFAULT },
      label,
      recordUndo
    );
    setNgomaOn(state.ngoma.on);
    setNgomaVol(state.ngoma.volume);
    ngomaRef.current = { ...state.ngoma };
    hoshoOnRef.current = state.hosho.on;
    setHoshoOn(state.hosho.on);
    setHoshoVol(state.hosho.volume);
    setDemoBpm(state.bpm);
  };

  const cancelBiraFlow = (restore: boolean) => {
    biraControllerRef.current.cancel();
    if (biraGlideRef.current !== null) {
      window.clearInterval(biraGlideRef.current);
      biraGlideRef.current = null;
    }
    const saved = biraSavedRef.current;
    const savedMix = biraSavedMixRef.current;
    const savedKnobs = biraSavedKnobsRef.current;
    biraActiveRef.current = null;
    setActiveBiraFlow(null);
    biraSavedRef.current = null;
    biraSavedMixRef.current = null;
    biraSavedKnobsRef.current = null;
    setBiraFlowLabel(null);
    if (saved) {
      setDemoBpm(saved.bpm);
      if (restore) {
        const live = buildShareStateRef.current("");
        const restored = savedMix
          ? { ...savedMix, bpm: saved.bpm, slots: savedMix.slots.map((slot, index) => ({ ...slot, song: index === 0 ? live.slots[0].song : slot.song, root: live.slots[0].root, tuning: index === 0 ? live.slots[0].tuning : slot.linked ? live.slots[0].tuning : slot.tuning })) }
          : restoreVoiceSnapshot(live, saved);
        restored.slots[0].song = live.slots[0].song;
        restored.slots[0].tuning = live.slots[0].tuning;
        restored.slots[0].root = live.slots[0].root;
        restored.bpm = saved.bpm;
        applyBiraMix({ ...restored, referenceHz: live.referenceHz }, "Bira Flow cancelled", false);
        if (savedKnobs) {
          setWilliamCircle(savedKnobs.circle);
          setWilliamVariation(savedKnobs.variation);
          setWilliamFlow(savedKnobs.flow);
          williamFlowRef.current = savedKnobs.flow;
          setWilliamGoLowHigh(savedKnobs.goLowHigh);
          williamGoLowHighRef.current = savedKnobs.goLowHigh;
        }
      }
    }
  };
  cancelBiraFlowRef.current = cancelBiraFlow;

  const applyWilliamReturnToCore = () => {
    const savedFlow = biraSavedRef.current;
    cancelBiraFlow(false);
    const live = buildShareState("");
    const saved = savedFlow ?? captureVoiceGains(live);
    if (savedFlow) live.bpm = savedFlow.bpm;
    const next = lockLiveAnchor(hardReturnToCoreState(live, saved), live);
    settleWilliamCoreDials(live);
    williamRegisterBaselineRef.current = registerOffsetsFromState(next);
    applyWilliamMix(
      { ...next, referenceHz: live.referenceHz, goLowHigh: 0, registerBaseline: undefined, variation: { ...VARIATION_DEFAULT } },
      "Hard Return to Core",
      true
    );
  };

  const rampSongPlaybackRate = (fromBpm: number, toBpm: number, durationMs: number) => {
    const base = activeSongMetaRef.current.baseBpm || 105;
    const fromRate = Math.max(0.35, Math.min(2.2, fromBpm / base));
    const toRate = Math.max(0.35, Math.min(2.2, toBpm / base));
    const ctx = audioCtxRef.current;
    const src = webAudioSrcRef.current;
    if (src && ctx) {
      try {
        const now = ctx.currentTime;
        src.playbackRate.cancelScheduledValues(now);
        src.playbackRate.setValueAtTime(fromRate, now);
        src.playbackRate.linearRampToValueAtTime(toRate, now + Math.max(0.05, durationMs / 1000));
      } catch {
        // ignore
      }
    }
    const el = songAudioRef.current;
    if (el && el.readyState >= 2 && !el.paused) {
      try {
        el.playbackRate = toRate;
      } catch {
        // ignore
      }
    }
  };

  const beginBiraFlow = () => {
    if (biraFlowToggleAction(biraActiveRef.current, "begin") === "stop") {
      cancelBiraFlow(true);
      return;
    }
    cancelBiraFlow(true);
    const live = buildShareState("");
    const saved = captureVoiceGains(live);
    const alreadyPlaying = demoPlayingRef.current;
    biraSavedRef.current = saved;
    biraSavedMixRef.current = JSON.parse(JSON.stringify(live)) as MixShareState;
    biraSavedFlowRef.current = williamFlowRef.current;
    biraSavedKnobsRef.current = {
      circle: williamCircleRef.current,
      variation: williamVariationRef.current,
      flow: williamFlowRef.current,
      goLowHigh: williamGoLowHighRef.current,
    };
    biraActiveRef.current = "begin";
    setActiveBiraFlow("begin");
    setBiraFlowLabel(BIRA_FLOW_LABEL.begin);
    const phrasesPerCycle = 4;
    const totalPhrases = BEGIN_BIRA_CYCLES * phrasesPerCycle;
    const steps: Array<{ atMs: number; run: () => void }> = [];
    let atMs = 0;
    if (alreadyPlaying) {
      applyBiraMix({ ...live, referenceHz: live.referenceHz }, "Begin Bira", false);
      for (let phrase = 1; phrase <= totalPhrases; phrase++) {
        const phraseMs = biraPhraseMs(live.bpm);
        atMs += phraseMs;
        steps.push({
          atMs,
          run: () => {
            if (phrase % phrasesPerCycle !== 0) return;
            const cycleIndex = phrase / phrasesPerCycle;
            const current = buildShareStateRef.current("");
            const savedMix = biraSavedMixRef.current ?? live;
            const next = beginBiraLiveBlendState(current, savedMix, Math.min(BEGIN_BIRA_CYCLES, cycleIndex));
            next.bpm = live.bpm;
            applyBiraMix({ ...next, referenceHz: current.referenceHz }, "Begin Bira", false);
          },
        });
      }
    } else {
      settleWilliamCoreDials(live);
      const opening = beginBiraOpeningState(live, saved);
      applyBiraMix({ ...opening, referenceHz: live.referenceHz }, "Begin Bira", false);
      const schedule = beginBiraSchedule(live.bpm);
      const st: LessonStage = lessonStage === "off" || lessonStage === "chords" ? "both" : lessonStage;
      startSongWav(st, loudness, opening.slots[0].volume, 0, 0);
      setLessonStage(st);
      setDemoPlaying(true);
      for (let phrase = 1; phrase <= totalPhrases; phrase++) {
        const fromBpm = beginBiraPhraseBpm(live.bpm, phrase - 1);
        const toBpm = beginBiraPhraseBpm(live.bpm, phrase);
        const phraseMs = biraPhraseMs(fromBpm);
        atMs += phraseMs;
        steps.push({
          atMs,
          run: () => {
            setDemoBpm(toBpm);
            demoBpmRef.current = toBpm;
            rampSongPlaybackRate(fromBpm, toBpm, phraseMs);
            if (phrase % phrasesPerCycle !== 0) return;
            const cycleIndex = phrase / phrasesPerCycle;
            const current = buildShareStateRef.current("");
            const savedMix = biraSavedMixRef.current ?? live;
            const next = beginBiraStateAtCycle(current, savedMix, saved, Math.min(BEGIN_BIRA_CYCLES, cycleIndex));
            next.bpm = toBpm;
            applyBiraMix({ ...next, referenceHz: current.referenceHz }, "Begin Bira", false);
            const bloomCycle = Math.min(BEGIN_BIRA_CYCLES, cycleIndex);
            const variation = beginBiraBloomVariation(biraSavedKnobsRef.current?.variation ?? 1, bloomCycle);
            const flow = beginBiraBloomFlow(biraSavedFlowRef.current, bloomCycle);
            setWilliamVariation(variation);
            williamVariationRef.current = variation;
            setWilliamFlow(flow);
            williamFlowRef.current = flow;
            setWilliamGoLowHigh(next.goLowHigh ?? 0);
            williamGoLowHighRef.current = next.goLowHigh ?? 0;
          },
        });
      }
      rampSongPlaybackRate(schedule.startBpm, beginBiraPhraseBpm(live.bpm, 1), biraPhraseMs(schedule.startBpm));
    }
    steps.push({
      atMs: atMs + 40,
      run: () => {
        const current = buildShareStateRef.current("");
        const savedMix = biraSavedMixRef.current ?? live;
        const restored = {
          ...savedMix,
          bpm: live.bpm,
          referenceHz: current.referenceHz,
        };
        restored.slots[0].song = current.slots[0].song;
        restored.slots[0].tuning = current.slots[0].tuning;
        restored.slots[0].root = current.slots[0].root;
        applyBiraMix(restored, "Begin Bira", false);
        const knobs = biraSavedKnobsRef.current;
        if (knobs) {
          setWilliamCircle(knobs.circle);
          setWilliamVariation(knobs.variation);
          setWilliamFlow(knobs.flow);
          williamFlowRef.current = knobs.flow;
          setWilliamGoLowHigh(knobs.goLowHigh);
          williamGoLowHighRef.current = knobs.goLowHigh;
        }
        setDemoBpm(live.bpm);
        biraSavedRef.current = null;
        biraSavedMixRef.current = null;
        biraSavedKnobsRef.current = null;
        biraActiveRef.current = null;
        setActiveBiraFlow(null);
        setBiraFlowLabel(null);
      },
    });
    biraControllerRef.current.start(steps);
  };

  const gentlyFadeToCore = () => {
    if (biraFlowToggleAction(biraActiveRef.current, "fade") === "stop") {
      cancelBiraFlow(true);
      return;
    }
    cancelBiraFlow(true);
    const live = buildShareState("");
    const saved = captureVoiceGains(live);
    biraSavedRef.current = saved;
    biraActiveRef.current = "fade";
    setActiveBiraFlow("fade");
    setBiraFlowLabel(BIRA_FLOW_LABEL.fade);
    applyWilliamMix({ ...live, referenceHz: live.referenceHz }, "Gently Fade", true);
    biraSavedMixRef.current = JSON.parse(JSON.stringify(live)) as MixShareState;
    biraSavedKnobsRef.current = {
      circle: williamCircleRef.current,
      variation: williamVariationRef.current,
      flow: williamFlowRef.current,
      goLowHigh: williamGoLowHighRef.current,
    };
    const duration = fadeDurationMs(live.bpm);
    const steps = 8;
    const scheduled = Array.from({ length: steps }, (_, index) => ({
      atMs: Math.round(((index + 1) / steps) * duration),
      run: () => {
        const current = buildShareStateRef.current("");
        const progress = (index + 1) / steps;
        const next = fadeOuterVoices({ ...current, bpm: current.bpm }, saved, progress);
        applyBiraMix({ ...next, referenceHz: current.referenceHz }, "Gently Fade", false);
        rampSongPlaybackRate(current.bpm, next.bpm, Math.round(duration / steps));
      },
    }));
    scheduled.push({
      atMs: duration + 40,
      run: () => {
        const current = buildShareStateRef.current("");
        const next = fadeToCoreComplete(current, saved);
        settleWilliamCoreDials(current);
        williamRegisterBaselineRef.current = registerOffsetsFromState(next);
        applyBiraMix({ ...next, bpm: saved.bpm, referenceHz: current.referenceHz, goLowHigh: 0 }, "Gently Fade", false);
        biraSavedRef.current = null;
        biraSavedMixRef.current = null;
        biraSavedKnobsRef.current = null;
        biraActiveRef.current = null;
        setActiveBiraFlow(null);
        setBiraFlowLabel(null);
      },
    });
    biraControllerRef.current.start(scheduled);
  };

  const finishBiraSong = () => {
    if (biraFlowToggleAction(biraActiveRef.current, "finish") === "stop") {
      cancelBiraFlow(true);
      return;
    }
    cancelBiraFlow(true);
    const live = buildShareState("");
    const saved = captureVoiceGains(live);
    biraSavedRef.current = saved;
    biraActiveRef.current = "finish";
    setActiveBiraFlow("finish");
    setBiraFlowLabel(BIRA_FLOW_LABEL.finish);
    setWilliamFlow(0);
    williamFlowRef.current = 0;
    biraSavedMixRef.current = JSON.parse(JSON.stringify(live)) as MixShareState;
    biraSavedKnobsRef.current = {
      circle: williamCircleRef.current,
      variation: williamVariationRef.current,
      flow: williamFlowRef.current,
      goLowHigh: williamGoLowHighRef.current,
    };
    const duration = finishDurationMs(live.bpm);
    const ringMs = finishRingMs(live.bpm);
    const steps = 8;
    const scheduled = Array.from({ length: steps }, (_, index) => ({
      atMs: Math.round(((index + 1) / steps) * duration),
      run: () => {
        const current = buildShareStateRef.current("");
        const next = finishSongDropOuter(current, saved, (index + 1) / steps);
        applyBiraMix({ ...next, referenceHz: current.referenceHz }, "Finish Song", false);
        rampSongPlaybackRate(current.bpm, next.bpm, Math.round(duration / steps));
      },
    }));
    scheduled.push({
      atMs: duration + Math.round(ringMs / 2),
      run: () => {
        const current = buildShareStateRef.current("");
        applyBiraMix({ ...finishSongRingOut(current, saved, 1), referenceHz: current.referenceHz }, "Finish Song", false);
      },
    });
    scheduled.push({
      atMs: duration + ringMs,
      run: () => {
        const current = buildShareStateRef.current("");
        const restored = finishSongRestoredState(current, saved);
        biraSavedRef.current = null;
        biraSavedMixRef.current = null;
        biraSavedKnobsRef.current = null;
        biraActiveRef.current = null;
        setActiveBiraFlow(null);
        applyBiraMix({ ...restored, referenceHz: current.referenceHz }, "Finish Song", false);
        cancelBiraFlowRef.current(false);
        stopSongAudio();
        setDemoBpm(saved.bpm);
        setBiraFlowLabel(null);
      },
    });
    biraControllerRef.current.start(scheduled);
  };

  const applyWilliamVaryInstruments = (on: boolean) => {
    setWilliamVaryInstruments(on);
    williamVaryInstrumentsRef.current = on;
    if (!on) {
      const live = buildShareState("");
      applyWilliamMix({ ...lockLiveAnchor(restorePureMbiraVoices(live), live), referenceHz: live.referenceHz }, "Pure Mbira (With Buzzer)");
    } else {
      setWilliamLastAction("Vary Instruments on");
    }
  };

  useEffect(() => {
    if (williamFlow <= 0 || holdGroove) return;
    const highLines =
      variation.highLines ||
      spotlightMode === "high-lines" ||
      callResponseHighLinesActive(spotlightMode, callPhase, callDirection);
    const interval = goneWithThemIntervalMs(williamFlow, demoBpm, {
      highLines,
      bassSpeak: spotlightMode === "bass-speak",
    });
    if (interval <= 0) return;
    const id = window.setInterval(() => {
      if (williamFlowRef.current <= 0 || holdGrooveRef.current) return;
      const live = buildShareStateRef.current("");
      const dwell = goneWithThemIntervalMs(williamFlowRef.current, demoBpm, {
        highLines: live.variation.highLines,
        bassSpeak: spotlightModeRef.current === "bass-speak",
      });
      const result = applyGoneWithThemStep(
        live,
        williamVariationRef.current,
        williamCircleRef.current,
        Math.random,
        {
          varyInstruments: williamVaryInstrumentsRef.current,
          hold: holdGrooveRef.current,
          highLines: live.variation.highLines,
          bassSpeak: spotlightModeRef.current === "bass-speak",
          msSinceVariationEnter: Date.now() - variationEnteredAtRef.current,
          minDwellMs: dwell,
        },
        williamFlowRef.current
      );
      if (result.action.detail === "Holding") return;
      const recordUndo = !williamDriftUndoRef.current;
      williamDriftUndoRef.current = true;
      if (result.variation !== williamVariationRef.current) {
        setWilliamVariation(result.variation);
        variationEnteredAtRef.current = Date.now();
      }
      const drifted = applyWilliamRegisterIfNeededRef.current(applyCoordinatedHighCap(result.state), false);
      applyWilliamMixRef.current({ ...drifted, referenceHz: live.referenceHz }, result.action.detail, recordUndo);
    }, interval);
    return () => window.clearInterval(id);
  }, [williamFlow, demoBpm, holdGroove, variation.highLines, spotlightMode, callPhase, callDirection]);

  useEffect(() => {
    if (spotlightMode !== "call-response" || holdGroove) return;
    const id = window.setInterval(() => {
      if (holdGrooveRef.current || spotlightModeRef.current !== "call-response") return;
      const saved = spotlightSavedRef.current;
      if (!saved) return;
      const nextPhase = nextCallResponsePhase(callPhaseRef.current);
      setCallPhase(nextPhase);
      callPhaseRef.current = nextPhase;
      const live = buildShareStateRef.current("");
      applyWilliamMixRef.current(
        { ...applySpotlightMode(live, "call-response", saved, nextPhase, callDirectionRef.current), referenceHz: live.referenceHz },
        nextPhase === "call" ? "Call" : "Response",
        false
      );
    }, callResponsePhaseMs(demoBpm));
    return () => window.clearInterval(id);
  }, [spotlightMode, holdGroove, demoBpm]);

  const applyClarity = (value: number) => {
    const next = clampClarity(value);
    clarityRef.current = next;
    setClarity(next);
    wavCacheRef.current = {};
    audioBufCacheRef.current = {};
    const settings = liveMasterSettings(next);
    if (masterMudRef.current) masterMudRef.current.gain.value = settings.mudDb;
    if (masterPresenceRef.current) masterPresenceRef.current.gain.value = settings.presenceDb;
    if (clarityRefreshTimerRef.current !== null) {
      window.clearTimeout(clarityRefreshTimerRef.current);
    }
    clarityRefreshTimerRef.current = window.setTimeout(() => {
      clarityRefreshTimerRef.current = null;
      refreshMixIfPlaying();
    }, 70);
  };

  const slotAdded = (n: MbiraSlot): boolean =>
    n <= 2 ? true : n === 3 ? m3Added : n === 4 ? m4Added : extras[n as ExtraSlot].added;
  const addedCount = 2 + (m3Added ? 1 : 0) + (m4Added ? 1 : 0) + EXTRA_SLOTS.filter((n) => extras[n].added).length;
  const nextAddSlot: MbiraSlot | null = !m3Added ? 3 : !m4Added ? 4 : EXTRA_SLOTS.find((n) => !extras[n].added) ?? null;

  useEffect(() => {
    if (!gradualOn || holdGroove) return;
    const cycles = gradualStage === "basic" ? 3 : 2;
    const ms = Math.max(1200, cycles * (60000 / Math.max(40, demoBpm)) * 4);
    const id = window.setTimeout(() => {
      if (holdGrooveRef.current) return;
      setGradualStage((stage) => nextGradualStage(stage));
      refreshMixIfPlaying();
    }, ms);
    return () => window.clearTimeout(id);
  }, [gradualOn, gradualStage, holdGroove, demoBpm]);

  const handleAddMbira = () => {
    const o = orchRef.current;
    if (!o.m3Added) {
      orchRef.current = { ...o, m3Added: true, m3Vol: o.m3Vol > 0 ? o.m3Vol : 80 };
      setM3Added(true);
      if (o.m3Vol <= 0) setM3Vol(80);
    } else if (!o.m4Added) {
      orchRef.current = { ...o, m4Added: true, m4Vol: o.m4Vol > 0 ? o.m4Vol : 75 };
      setM4Added(true);
      if (o.m4Vol <= 0) setM4Vol(75);
    } else {
      const n = EXTRA_SLOTS.find((k) => !extrasRef.current[k].added);
      if (n === undefined) return;
      updateExtra(n, { added: true, vol: extrasRef.current[n].vol > 0 ? extrasRef.current[n].vol : EXTRA_DEFAULTS[n].vol });
    }
    setWilliamCircle((size) => Math.max(size, nextAddSlot ?? size));
    refreshMixIfPlaying();
  };

  const handleRemoveMbira = (which: 3 | 4 | ExtraSlot) => {
    const o = orchRef.current;
    if (isExtraSlot(which)) {
      updateExtra(which, { added: false });
      if (focusMbira === which) setFocusMbira(1);
      setWilliamCircle((size) => (size === which ? Math.max(1, which - 1) : size));
      refreshMixIfPlaying();
      return;
    }
    if (which === 3) {
      orchRef.current = { ...o, m3Added: false };
      setM3Added(false);
      if (focusMbira === 3) setFocusMbira(1);
    } else {
      orchRef.current = { ...o, m4Added: false };
      setM4Added(false);
      if (focusMbira === 4) setFocusMbira(1);
    }
    setWilliamCircle((size) => (size === which ? Math.max(1, which - 1) : size));
    refreshMixIfPlaying();
  };

  const readTuningMixSlots = (): TuningMixSlot[] => {
    const slots: TuningMixSlot[] = [
      {
        slot: 1,
        active: true,
        tuningId,
        root: rootPitch,
        voice: voice1,
        vol: kushauraVol,
        pan: pans[1],
        song: songId,
        linked: true,
      },
      {
        slot: 2,
        active: kutsinhiraVol > 0,
        tuningId: tuning2Id,
        root: rootPitch2,
        voice: voice2,
        vol: kutsinhiraVol,
        pan: pans[2],
        song: linkSong2 ? songId : song2Id,
        linked: linkSong2,
      },
      {
        slot: 3,
        active: m3Added && m3Vol > 0,
        tuningId: tuning3Id,
        root: rootPitch3,
        voice: voice3,
        vol: m3Vol,
        pan: pans[3],
        song: linkSong3 ? songId : song3Id,
        linked: linkSong3,
      },
      {
        slot: 4,
        active: m4Added && m4Vol > 0,
        tuningId: tuning4Id,
        root: rootPitch4,
        voice: voice4,
        vol: m4Vol,
        pan: pans[4],
        song: linkSong4 ? songId : song4Id,
        linked: linkSong4,
      },
    ];
    for (const n of EXTRA_SLOTS) {
      const cfg = extras[n];
      slots.push({
        slot: n,
        active: cfg.added && cfg.vol > 0,
        tuningId: cfg.tuningId,
        root: cfg.root,
        voice: cfg.voice,
        vol: cfg.vol,
        pan: pans[n],
        song: cfg.linked ? songId : cfg.song,
        linked: cfg.linked,
      });
    }
    return slots;
  };

  const applyTuningMixSlots = (next: TuningMixSlot[]) => {
    const m2 = next.find((slot) => slot.slot === 2);
    const m3 = next.find((slot) => slot.slot === 3);
    const m4 = next.find((slot) => slot.slot === 4);
    if (m2) {
      setTuning2Id(m2.tuningId);
      setRootPitch2(m2.root);
      setVoice2(m2.voice as InstrumentVoice);
      setKutsinhiraVol(m2.active ? m2.vol : 0);
    }
    if (m3) {
      setM3Added(m3.active);
      setTuning3Id(m3.tuningId);
      setRootPitch3(m3.root);
      setVoice3(m3.voice as InstrumentVoice);
      setM3Vol(m3.active ? m3.vol : m3Vol);
      orchRef.current = {
        ...orchRef.current,
        m3Added: m3.active,
        m3Vol: m3.active ? m3.vol : orchRef.current.m3Vol,
        t3: findTuning(m3.tuningId),
        r3: m3.root,
        v3: m3.voice as InstrumentVoice,
      };
    }
    if (m4) {
      setM4Added(m4.active);
      setTuning4Id(m4.tuningId);
      setRootPitch4(m4.root);
      setVoice4(m4.voice as InstrumentVoice);
      setM4Vol(m4.active ? m4.vol : m4Vol);
      orchRef.current = {
        ...orchRef.current,
        m4Added: m4.active,
        m4Vol: m4.active ? m4.vol : orchRef.current.m4Vol,
        t4: findTuning(m4.tuningId),
        r4: m4.root,
        v4: m4.voice as InstrumentVoice,
      };
    }
    const nextExtras = cloneExtras(extrasRef.current);
    for (const n of EXTRA_SLOTS) {
      const slot = next.find((item) => item.slot === n);
      if (!slot) continue;
      nextExtras[n] = {
        ...nextExtras[n],
        added: slot.active,
        tuningId: slot.tuningId,
        root: slot.root,
        voice: slot.voice as InstrumentVoice,
        vol: slot.active ? slot.vol : nextExtras[n].vol,
      };
    }
    extrasRef.current = nextExtras;
    setExtras(nextExtras);
    refreshMixIfPlaying();
  };

  const changeTuningMixCount = (nextTuningId: string, delta: 1 | -1) => {
    const current = readTuningMixSlots();
    if (delta > 0) {
      const partner = findTuning(nextTuningId);
      const root = alignedRootFor(partner, tuning, rootPitch);
      if (!root || !canAddTuning(current)) return;
      applyTuningMixSlots(addTuningMbira(current, nextTuningId, root, DEFAULT_MBIRA_VOICE));
      return;
    }
    if (!canRemoveTuning(current, nextTuningId)) return;
    applyTuningMixSlots(removeTuningMbira(current, nextTuningId));
  };

  const handleFocusMbira = (which: MbiraSlot) => {
    if ((isExtraSlot(which)) && !extrasRef.current[which].added) {
      updateExtra(which, { added: true });
      refreshMixIfPlaying();
    }
    // Switching focus only changes what the interactive board plays; the mix keeps looping untouched.
    if (which === 3 && !orchRef.current.m3Added) {
      orchRef.current = { ...orchRef.current, m3Added: true, m3Vol: orchRef.current.m3Vol > 0 ? orchRef.current.m3Vol : 80 };
      setM3Added(true);
      if (orchRef.current.m3Vol <= 0) setM3Vol(80);
      refreshMixIfPlaying();
    }
    if (which === 4 && !orchRef.current.m4Added) {
      orchRef.current = { ...orchRef.current, m4Added: true, m4Vol: orchRef.current.m4Vol > 0 ? orchRef.current.m4Vol : 75 };
      setM4Added(true);
      if (orchRef.current.m4Vol <= 0) setM4Vol(75);
      refreshMixIfPlaying();
    }
    setFocusMbira(which);
    if (which === 1) setPartMode(part1 === "kutsinhira" ? "kutsinhira" : "kushaura");
    if (which === 2) setPartMode(part2 === "kushaura" ? "kushaura" : "kutsinhira");
  };

  const updateOrchVol = (which: 3 | 4, vol: number) => {
    const v = Math.max(0, Math.min(100, vol));
    orchRef.current = which === 3 ? { ...orchRef.current, m3Vol: v } : { ...orchRef.current, m4Vol: v };
    if (which === 3) setM3Vol(v);
    else setM4Vol(v);
    refreshMixIfPlaying();
  };

  const findTuning = (id: string): TuningDef => TUNINGS.find((t) => t.id === id) ?? TUNINGS[0];

  const cycleLoudness = useCallback(() => {
    const next: LoudnessMode =
      loudness === "normal" ? "loud" : loudness === "loud" ? "max" : "normal";
    setLoudness(next);
    if (demoPlaying) {
      startSongWav(lessonStage, next, kushauraVol, kutsinhiraVol, hoshoVol);
    }
  }, [loudness, demoPlaying, startSongWav, lessonStage, kushauraVol, kutsinhiraVol, hoshoVol]);

  // Live speed control — NEVER mutate HTMLAudioElement.playbackRate while readyState < 2 (stalls iOS WKWebView!)
  const demoBpmRef = useRef<number>(demoBpm);
  useEffect(() => {
    demoBpmRef.current = demoBpm;
    if (!demoPlaying) return;
    const base = activeSongMetaRef.current.baseBpm || 105;
    const rate = Math.max(0.35, Math.min(2.2, demoBpm / base));
    if (webAudioSrcRef.current) {
      try {
        webAudioSrcRef.current.playbackRate.value = rate;
      } catch {
        // ignore
      }
    }
    const el = songAudioRef.current;
    if (el && el.readyState >= 2 && !el.paused && el.currentTime > 0 && Math.abs(el.playbackRate - rate) > 0.02) {
      try {
        el.playbackRate = rate;
      } catch {
        // ignore
      }
    }
  }, [demoPlaying, demoBpm]);

  // Lit-key sequencer locked to audio.currentTime (with wall-clock fallback so keys ALWAYS light up in sequence)
  useEffect(() => {
    if (!demoPlaying) return;
    let lastIdx = -1;
    let lastTeachIdx = -1;
    let lastKutsIdx = -1;
    let lastM3Idx = -1;
    let lastM4Idx = -1;
    const lastExtraIdx = Object.fromEntries(EXTRA_SLOTS.map((n) => [n, -1])) as Record<ExtraSlot, number>;
    const orchLightCache = new Map<number, { key: string; steps: LessonStep[] }>();
    let fallbackSec = 0;
    let lastTickMs = Date.now();
    const id = window.setInterval(() => {
      const nowMs = Date.now();
      const dt = Math.min(0.15, (nowMs - lastTickMs) / 1000);
      lastTickMs = nowMs;

      const meta = activeSongMetaRef.current;
      if (meta.steps.length === 0 || meta.stepSec <= 0) return;

      const audio = songAudioRef.current;
      const rate = Math.max(0.35, Math.min(2.2, demoBpmRef.current / (meta.baseBpm || 105)));
      fallbackSec += dt * rate;
      let clockSec = fallbackSec;
      if (audio && !audio.paused && audio.currentTime > 0) {
        clockSec = audio.currentTime;
      } else if (webAudioSrcRef.current && webAudioClockRef.current && audioCtxRef.current) {
        const elapsed = Math.max(0, audioCtxRef.current.currentTime - webAudioClockRef.current.startCtxTime);
        clockSec = (elapsed * rate) % Math.max(0.5, webAudioClockRef.current.totalSec);
      }

      const exactStep = clockSec / meta.stepSec;
      const idx = Math.floor(exactStep) % meta.steps.length;
      if (idx !== lastIdx) {
        lastIdx = idx;
        const vSeq = variationSeqRef.current;
        const vCyc = Math.floor(idx / Math.max(1, vSeq.cycleLen)) % Math.max(1, vSeq.labels.length);
        setVariationCycleNow((prev) => (prev === vCyc ? prev : vCyc));
        setHoshoPulse(idx % 6);
        if (kushauraVol > 0) {
          const step = meta.steps[idx];
          const stamp = Date.now();
          const litIds = step.keyIds;
          if (litIds.length > 0) {
            midiLeadRef.current(litIds);
            // One batched state update per pulse (instead of one per tine) keeps 6 boards smooth on mobile.
            setActiveKeys((a) => {
              const next = { ...a };
              for (const kid of litIds) next[kid] = stamp;
              return next;
            });
            window.setTimeout(() => {
              setActiveKeys((a) => {
                let changed = false;
                const next = { ...a };
                for (const kid of litIds) {
                  if (next[kid] === stamp) {
                    delete next[kid];
                    changed = true;
                  }
                }
                return changed ? next : a;
              });
            }, 220);
          }
        }
      }
      if (kutsinhiraVol > 0 && meta.kutsinhiraSteps.length > 0) {
        const kutsOffset = isExactSong(linkSong2 ? songId : song2Id) ? 0 : 0.5;
        const kIdx =
          ((Math.floor(exactStep - kutsOffset) % meta.kutsinhiraSteps.length) +
            meta.kutsinhiraSteps.length) %
          meta.kutsinhiraSteps.length;
        if (kIdx !== lastKutsIdx) {
          lastKutsIdx = kIdx;
          const kStep = meta.kutsinhiraSteps[kIdx];
          const kStamp = Date.now();
          const kLitIds = kStep.keyIds;
          if (kLitIds.length > 0) {
            setKutsinhiraActiveKeys((a) => {
              const next = { ...a };
              for (const kid of kLitIds) next[kid] = kStamp;
              return next;
            });
            window.setTimeout(() => {
              setKutsinhiraActiveKeys((a) => {
                let changed = false;
                const next = { ...a };
                for (const kid of kLitIds) {
                  if (next[kid] === kStamp) {
                    delete next[kid];
                    changed = true;
                  }
                }
                return changed ? next : a;
              });
            }, 220);
          }
        }
      }
      const lightOrch = (
        steps: LessonStep[],
        offset: number,
        last: number,
        setter: (fn: (a: Record<string, number>) => Record<string, number>) => void
      ): number => {
        if (steps.length === 0) return last;
        const oIdx =
          ((Math.floor(exactStep - offset) % steps.length) + steps.length) % steps.length;
        if (oIdx === last) return last;
        const oStamp = Date.now();
        const oLitIds = steps[oIdx].keyIds;
        if (oLitIds.length > 0) {
          setter((a) => {
            const next = { ...a };
            for (const kid of oLitIds) next[kid] = oStamp;
            return next;
          });
          window.setTimeout(() => {
            setter((a) => {
              let changed = false;
              const next = { ...a };
              for (const kid of oLitIds) {
                if (next[kid] === oStamp) {
                  delete next[kid];
                  changed = true;
                }
              }
              return changed ? next : a;
            });
          }, 220);
        }
        return oIdx;
      };
      const orch = orchRef.current;
      const stageNow: LessonStage =
        lessonStage === "off" || lessonStage === "chords" ? "both" : lessonStage;
      // Cache each orchestra board's resolved step list; rebuild only when its inputs change
      // (previously M3–M6 rebuilt + re-aligned their patterns on every 30 ms tick).
      const cachedSteps = (
        slot: number,
        sN: SongId,
        part: OrchestraPart,
        tN: TuningDef,
        rN: string,
        regN: number
      ): LessonStep[] => {
        const key = [slot, songId, sN, stageNow, phraseFilter, part, tuning.id, rootPitch, tN.id, rN, regN].join("|");
        const hit = orchLightCache.get(slot);
        if (hit && hit.key === key) return hit.steps;
        const steps = resolvePartnerSteps(
          buildOrchestraSteps(sN, stageNow, phraseFilter, part),
          songId,
          tuning,
          rootPitch,
          sN,
          tN,
          rN,
          regN
        );
        orchLightCache.set(slot, { key, steps });
        return steps;
      };
      if (orch.m3Added && orch.m3Vol > 0) {
        lastM3Idx = lightOrch(
          cachedSteps(3, orch.link3 ? songId : orch.s3, orch.p3, orch.t3, orch.r3, orch.reg3),
          isExactSong(orch.link3 ? songId : orch.s3) ? 0 : 0.25,
          lastM3Idx,
          setM3ActiveKeys
        );
      }
      if (orch.m4Added && orch.m4Vol > 0) {
        lastM4Idx = lightOrch(
          cachedSteps(4, orch.link4 ? songId : orch.s4, orch.p4, orch.t4, orch.r4, orch.reg4),
          0,
          lastM4Idx,
          setM4ActiveKeys
        );
      }
      EXTRA_SLOTS.forEach((n) => {
        const c = extrasRef.current[n];
        if (!c.added || c.vol <= 0) return;
        const tN = TUNINGS.find((x) => x.id === c.tuningId) ?? TUNINGS[0];
        const sN = c.linked ? songId : c.song;
        lastExtraIdx[n] = lightOrch(
          cachedSteps(n, sN, c.part, tN, c.root, c.reg),
          extraOffsetSteps(n, sN, c.part),
          lastExtraIdx[n],
          (fn) => setExtraActiveKeys((prev) => ({ ...prev, [n]: fn(prev[n]) }))
        );
      });
      const focus = focusMbiraRef.current;
      let teachIdx = idx;
      if (focus === 2 && meta.kutsinhiraSteps.length > 0) {
        const kutsOffset = isExactSong(linkSong2 ? songId : song2Id) ? 0 : 0.5;
        teachIdx =
          ((Math.floor(exactStep - kutsOffset) % meta.kutsinhiraSteps.length) + meta.kutsinhiraSteps.length) %
          meta.kutsinhiraSteps.length;
      } else if (focus === 3) {
        const steps = cachedSteps(3, orch.link3 ? songId : orch.s3, orch.p3, orch.t3, orch.r3, orch.reg3);
        if (steps.length > 0) {
          const offset = isExactSong(orch.link3 ? songId : orch.s3) ? 0 : 0.25;
          teachIdx = ((Math.floor(exactStep - offset) % steps.length) + steps.length) % steps.length;
        }
      } else if (focus === 4) {
        const steps = cachedSteps(4, orch.link4 ? songId : orch.s4, orch.p4, orch.t4, orch.r4, orch.reg4);
        if (steps.length > 0) teachIdx = ((Math.floor(exactStep) % steps.length) + steps.length) % steps.length;
      } else if (isExtraSlot(focus)) {
        const c = extrasRef.current[focus];
        const tN = TUNINGS.find((x) => x.id === c.tuningId) ?? TUNINGS[0];
        const sN = c.linked ? songId : c.song;
        const steps = cachedSteps(focus, sN, c.part, tN, c.root, c.reg);
        if (steps.length > 0) {
          const offset = extraOffsetSteps(focus, sN, c.part);
          teachIdx = ((Math.floor(exactStep - offset) % steps.length) + steps.length) % steps.length;
        }
      }
      if (teachIdx !== lastTeachIdx) {
        lastTeachIdx = teachIdx;
        setLessonStepIdx(teachIdx);
      }
    }, 30);
    return () => window.clearInterval(id);
  }, [demoPlaying, kushauraVol, kutsinhiraVol, songId, song2Id, linkSong2, lessonStage, phraseFilter]);

  useEffect(() => {
    return () => {
      playSessionRef.current += 1;
      if (mixRebuildTimerRef.current !== null) {
        window.clearTimeout(mixRebuildTimerRef.current);
        mixRebuildTimerRef.current = null;
      }
      pendingSongWavRef.current = null;
      if (audioWatchdogRef.current !== null) {
        window.clearTimeout(audioWatchdogRef.current);
      }
      if (songAudioRef.current) {
        songAudioRef.current.pause();
      }
      stopWebAudioSource();
    };
  }, []);

  // Keep the song looping if Android ends a blob WAV or a BufferSource after one cycle.
  useEffect(() => {
    if (!demoPlaying) return;
    const ctx = audioCtxRef.current;
    const onCtxState = () => {
      if (!demoPlayingRef.current || !ctx) return;
      if (ctx.state === "suspended" || (ctx.state as string) === "interrupted") {
        void unlockAudioContext(ctx).then((ok) => {
          if (!ok || !demoPlayingRef.current) return;
          if (!webAudioSrcRef.current && !songAudioRef.current) {
            restartWebAudioLoopRef.current?.();
          }
        });
      }
    };
    ctx?.addEventListener("statechange", onCtxState);
    const id = window.setInterval(() => {
      if (!demoPlayingRef.current) return;
      if (webAudioSrcRef.current) {
        if (ctx && (ctx.state === "suspended" || (ctx.state as string) === "interrupted")) {
          void unlockAudioContext(ctx);
        }
        return;
      }
      const htmlAudio = songAudioRef.current;
      if (htmlAudio) {
        if (htmlAudioNeedsLoopRestart(htmlAudio) || htmlAudio.paused) {
          htmlLoopRecoveringRef.current = true;
          void restartHtmlAudioLoop(htmlAudio).finally(() => {
            htmlLoopRecoveringRef.current = false;
          });
        }
        return;
      }
      if (ctx && ctx.state === "running") restartWebAudioLoopRef.current?.();
    }, 400);
    return () => {
      ctx?.removeEventListener("statechange", onCtxState);
      window.clearInterval(id);
    };
  }, [demoPlaying]);

  // Extra low bass key B2x: shown automatically on Gandanga/Mavembe-family tunings or for Māhealani's Mbavarira.
  const extraBassAuto1 =
    EXTRA_BASS_TUNINGS.has(tuning.id) ||
    songId === "mbavarira_mahealani" ||
    EXTRA_BASS_TUNINGS.has(tuning3.id) ||
    EXTRA_BASS_TUNINGS.has(tuning4.id);
  const showExtraBass1 = extraBassPref === "on" || (extraBassPref === "auto" && extraBassAuto1);
  const showExtraBass2 =
    extraBassPref === "on" ||
    (extraBassPref === "auto" && (EXTRA_BASS_TUNINGS.has(tuning2.id) || (linkSong2 ? songId : song2Id) === "mbavarira_mahealani"));

  const midiExtraBass =
    isTraditionalLayout(layout) &&
    (focusMbira === 2
      ? showExtraBass2
      : focusMbira === 3
        ? extraBassPref === "on" ||
          (extraBassPref === "auto" && (EXTRA_BASS_TUNINGS.has(tuning3.id) || songId === "mbavarira_mahealani"))
        : focusMbira === 4
          ? extraBassPref === "on" ||
            (extraBassPref === "auto" && (EXTRA_BASS_TUNINGS.has(tuning4.id) || songId === "mbavarira_mahealani"))
          : isExtraSlot(focusMbira)
            ? extraBassPref === "on" ||
              (extraBassPref === "auto" &&
                (EXTRA_BASS_TUNINGS.has(extras[focusMbira].tuningId) || songId === "mbavarira_mahealani"))
            : showExtraBass1);

  const midi = useMbiraMidi(
    () => {
      const slot: MbiraSlot = focusMbira;
      const ex = isExtraSlot(slot) ? extras[slot] : null;
      const boardTuning =
        slot === 2 ? tuning2 : slot === 3 ? tuning3 : slot === 4 ? tuning4 : ex ? TUNINGS.find((item) => item.id === ex.tuningId) ?? TUNINGS[0] : tuning;
      const boardRoot = slot === 2 ? rootPitch2 : slot === 3 ? rootPitch3 : slot === 4 ? rootPitch4 : ex ? ex.root : rootPitch;
      const boardReg = slot === 3 ? reg3 : slot === 4 ? reg4 : ex ? ex.reg : 0;
      const specs = midiExtraBass ? [...keys, EXTRA_BASS_KEY] : keys;
      const tines = specs.map((spec) => ({
        id: spec.id,
        manual: spec.manual,
        midi: concertNearestMidi({
          rootMidi: ROOT_MIDI[boardRoot] ?? 55,
          octaveOffset: boardTuning.octaveOffset,
          cents: boardTuning.cents,
          etSemitones: boardTuning.etSemitones,
          measured: boardTuning.id === "gandanga_mahealani",
          degree: spec.degree,
          octave: spec.octave + boardReg,
          useTraditionalCents: traditionalCents,
        }),
      }));
      return {
        tines,
        includeExtraBass: midiExtraBass,
        onPluck: (id: string, intensity: number) => {
          const spec = findKeySpec(id);
          if (!spec) return;
          pluckKey(spec, 1, undefined, intensity, true);
        },
        leadMidiForTine: (id: string) => {
          const spec = findKeySpec(id);
          if (!spec) return null;
          return concertNearestMidi({
            rootMidi: ROOT_MIDI[rootPitch] ?? 55,
            octaveOffset: tuning.octaveOffset,
            cents: tuning.cents,
            etSemitones: tuning.etSemitones,
            measured: tuning.id === "gandanga_mahealani",
            degree: spec.degree,
            octave: spec.octave,
            useTraditionalCents: traditionalCents,
          });
        },
      };
    },
    midiLeadRef,
    midiPulseRef
  );

  useEffect(() => {
    const onKeyDown = (e: globalThis.KeyboardEvent) => {
      if (e.repeat || e.metaKey || e.ctrlKey || e.altKey) return;
      const k = e.key.toUpperCase();
      const match =
        keys.find((spec) => spec.shortcut === k) ??
        (isTraditionalLayout(layout) && showExtraBass1 && EXTRA_BASS_KEY.shortcut === k ? EXTRA_BASS_KEY : undefined);
      if (match) {
        pluckKey(match);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [keys, pluckKey, layout, showExtraBass1]);

  useEffect(() => {
    const onHistoryKeyDown = (e: globalThis.KeyboardEvent) => {
      if (!(e.metaKey || e.ctrlKey) || e.altKey) return;
      if (isTypingTarget(e.target)) return;
      const key = e.key.toLowerCase();
      const undoCombo = key === "z" && !e.shiftKey;
      const redoCombo = (key === "z" && e.shiftKey) || key === "y";
      if (!undoCombo && !redoCombo) return;
      e.preventDefault();
      if (undoCombo) undoMixRef.current();
      else redoMixRef.current();
    };
    window.addEventListener("keydown", onHistoryKeyDown);
    return () => window.removeEventListener("keydown", onHistoryKeyDown);
  }, []);

  const leftUpper = keys.filter((k) => k.manual === "left-upper");
  const leftLower = keys.filter((k) => k.manual === "left-lower");
  const rightManual = keys.filter((k) => k.manual === "right");

  // slotOverride: orchestra view renders one board per slot (M1–M6), each lighting its own tines.
  // Multi-board (All Mbira Boards) view: boards allow vertical page scrolling; tines fire on touch release
  // only if the finger barely moved, so swiping over a board scrolls instead of strumming.
  const touchTapRef = useRef<{ y: number; x: number; moved: boolean; at: number } | null>(null);
  const lastTouchEndRef = useRef<number>(0);
  const renderMbiraBoard = (board: 1 | 2, slotOverride?: MbiraSlot) => {
    const scrollSafeBoard = slotOverride !== undefined && !sidewaysMode;
    const isBoard2 = slotOverride !== undefined ? slotOverride === 2 : board === 2;
    const bSlot: MbiraSlot = slotOverride ?? (isBoard2 ? 2 : focusMbira);
    const bEx = isExtraSlot(bSlot) ? extras[bSlot] : null;
    const bTuning =
      bSlot === 2 ? tuning2 : bSlot === 3 ? tuning3 : bSlot === 4 ? tuning4 : bEx ? TUNINGS.find((x) => x.id === bEx.tuningId) ?? TUNINGS[0] : tuning;
    const bRoot = bSlot === 2 ? rootPitch2 : bSlot === 3 ? rootPitch3 : bSlot === 4 ? rootPitch4 : bEx ? bEx.root : rootPitch;
    const bReg = bSlot === 3 ? reg3 : bSlot === 4 ? reg4 : bEx ? bEx.reg : 0;
    const keysForSlot = (slot: MbiraSlot): Record<string, number> =>
      slot === 1
        ? activeKeys
        : slot === 2
          ? kutsinhiraActiveKeys
          : slot === 3
            ? m3ActiveKeys
            : slot === 4
              ? m4ActiveKeys
              : extraActiveKeys[slot];
    // Single teaching board lights only the assigned Play-on-board slot, unless Show all parts is on.
    let bActive = keysForSlot(bSlot);
    if (showAllPartsOnBoard && slotOverride === undefined) {
      const merged: Record<string, number> = { ...bActive };
      for (const n of ALL_SLOTS) {
        if (n === bSlot) continue;
        const map = keysForSlot(n);
        for (const kid of Object.keys(map)) {
          if (merged[kid] == null) merged[kid] = map[kid];
        }
      }
      bActive = merged;
    }
    const showTargetsOnBoard =
      slotOverride !== undefined
        ? bSlot === 1
          ? partMode === "kushaura"
          : bSlot === 2 && partMode === "kutsinhira"
        : !dualBoards
          ? !isBoard2
          : (partMode === "kushaura" && !isBoard2) || (partMode === "kutsinhira" && isBoard2);
    const idSfx = slotOverride !== undefined ? `s${slotOverride}` : `b${board}`;
    const tapBoard = (spec: KeySpec) => {
      if (slotOverride !== undefined) pluckKey(spec, slotOverride === 2 ? 2 : 1, slotOverride);
      else pluckKey(spec, board);
    };

    const renderBoardTine = (
      spec: KeySpec,
      topX: number,
      botX: number,
      botY: number,
      topW: number,
      botW: number,
      isUpper: boolean
    ) => {
      const { noteName } = computeFrequency(
        bTuning,
        bRoot,
        spec.degree,
        spec.octave + bReg,
        traditionalCents
      );
      const isLit = Boolean(bActive[spec.id]);
      const isTarget = showTargetsOnBoard && targetKeySet.has(spec.id);
      const topY = 26;
      const tipY = botY + (isLit ? 4 : 0);
      const d = [
        `M ${topX - topW / 2} ${topY}`,
        `L ${topX + topW / 2} ${topY}`,
        `L ${botX + botW / 2} ${tipY - 10}`,
        `Q ${botX + botW / 2} ${tipY} ${botX} ${tipY}`,
        `Q ${botX - botW / 2} ${tipY} ${botX - botW / 2} ${tipY - 10}`,
        "Z",
      ].join(" ");

      return (
        <g
          key={`${idSfx}-${spec.id}`}
          role="button"
          tabIndex={0}
          data-tine={spec.id}
          data-lit={isLit ? "1" : "0"}
          data-mbira-slot={bSlot}
          aria-label={`Mbira ${bSlot} ${spec.label} ${noteName}`}
          onTouchStart={(e) => {
            e.stopPropagation();
            if (scrollSafeBoard) {
              // Multi-board view: wait for touchend so a vertical swipe can scroll the page instead.
              const t = e.nativeEvent.touches?.[0];
              touchTapRef.current = { y: t ? t.clientY : 0, x: t ? t.clientX : 0, moved: false, at: Date.now() };
              return;
            }
            tapBoard(spec);
          }}
          onTouchMove={(e) => {
            if (!scrollSafeBoard || !touchTapRef.current) return;
            const t = e.nativeEvent.touches?.[0];
            if (!t) return;
            if (Math.abs(t.clientY - touchTapRef.current.y) > 10 || Math.abs(t.clientX - touchTapRef.current.x) > 24) {
              touchTapRef.current.moved = true;
            }
          }}
          onTouchEnd={(e) => {
            if (!scrollSafeBoard) return;
            e.stopPropagation();
            const g = touchTapRef.current;
            touchTapRef.current = null;
            lastTouchEndRef.current = Date.now();
            if (g && !g.moved) tapBoard(spec);
          }}
          onTouchCancel={() => {
            if (!scrollSafeBoard) return;
            touchTapRef.current = null;
            lastTouchEndRef.current = Date.now();
          }}
          onPointerDown={(e) => {
            e.stopPropagation();
            if (scrollSafeBoard && (e.nativeEvent.pointerType === "touch" || e.nativeEvent.pointerType === "pen")) return;
            tapBoard(spec);
          }}
          onClick={(e) => {
            e.stopPropagation();
            // Skip the synthetic click that follows a touch in multi-board view (already handled on touchend).
            if (scrollSafeBoard && Date.now() - lastTouchEndRef.current < 700) return;
            tapBoard(spec);
          }}
          style={{ cursor: "pointer", touchAction: sidewaysMode ? "none" : "pan-y", userSelect: "none" }}
        >
          <path
            d={d}
            transform={isUpper ? "translate(3, 6)" : "translate(2, 4)"}
            fill="rgba(18, 8, 2, 0.42)"
          />
          <path d={d} fill="transparent" stroke="transparent" strokeWidth={10} />
          <path
            d={d}
            fill={
              isLit
                ? isBoard2
                  ? `url(#tinePurple-${idSfx})`
                  : `url(#tineGold-${idSfx})`
                : isTarget
                  ? `url(#tineTarget-${idSfx})`
                  : `url(#tineSteel-${idSfx})`
            }
            stroke={
              isLit
                ? isBoard2
                  ? "#E9D5FF"
                  : "#FEF08A"
                : isTarget
                  ? "#67E8F9"
                  : "#475569"
            }
            strokeWidth={isLit ? 2.6 : isTarget ? 3.2 : 1.1}
          />
          {isTarget && (
            <circle
              cx={botX}
              cy={tipY - 18}
              r={12}
              fill="rgba(34, 211, 238, 0.28)"
              stroke="#22D3EE"
              strokeWidth={2.5}
              style={{ pointerEvents: "none" }}
            />
          )}
          <line
            x1={topX}
            y1={topY + 8}
            x2={botX}
            y2={tipY - 14}
            stroke={isLit ? "rgba(255,255,255,0.85)" : "rgba(255,255,255,0.52)"}
            strokeWidth={1.6}
            strokeLinecap="round"
          />
          {showLabels && (
            <>
              {octaveColors && (
                <circle
                  cx={botX}
                  cy={tipY - 36}
                  r={5.5}
                  fill={DEGREE_COLORS[spec.degree % 7]}
                  stroke="#FFFFFF"
                  strokeWidth={1.1}
                  style={{ pointerEvents: "none" }}
                />
              )}
              <text
                x={botX}
                y={tipY - 22}
                textAnchor="middle"
                fontSize={layout === "9" ? 13 : layout === "23" || layout === "24" || layout === "26" || layout === "28" ? 8.4 : 10.5}
                fontWeight={700}
                fill={isLit ? "#1C1917" : "#0F172A"}
                style={{ pointerEvents: "none" }}
              >
                {octaveColors ? `${spec.degree + 1}·${noteName}` : noteName}
              </text>
              <text
                x={botX}
                y={tipY - 9}
                textAnchor="middle"
                fontSize={layout === "9" ? 10 : layout === "23" || layout === "24" || layout === "26" || layout === "28" ? 7.1 : 8.5}
                fill={isLit ? "#451A03" : "#334155"}
                style={{ pointerEvents: "none" }}
              >
                {spec.label}
              </text>
            </>
          )}
        </g>
      );
    };

    const bLower = leftLower.map((spec, idx) => {
      const count = Math.max(1, leftLower.length - 1);
      const t = leftLower.length === 1 ? 0.5 : idx / count;
      const topX = 76 + t * 304;
      const botX = 70 + t * 318;
      const botY = 346 + t * 52;
      const w = layout === "9" ? 58 : leftLower.length > 7 ? 38 : 44;
      return renderBoardTine(spec, topX, botX, botY, w * 0.56, w, false);
    });

    const bUpper = leftUpper.map((spec, idx) => {
      const count = Math.max(1, leftUpper.length - 1);
      const t = leftUpper.length === 1 ? 0.5 : idx / count;
      const topX = 50 + t * 304;
      const botX = 44 + t * 314;
      const botY = 222 + t * 44;
      const w = layout === "9" ? 58 : leftUpper.length > 7 ? 38 : 44;
      return renderBoardTine(spec, topX, botX, botY, w * 0.56, w, true);
    });

    const bRight = rightManual.map((spec, idx) => {
      const count = Math.max(1, rightManual.length - 1);
      const t = rightManual.length === 1 ? 0.5 : idx / count;
      const extraHigh = rightManual.length > 8;
      const topX = 414 + t * (extraHigh ? 318 : 308);
      const botX = (extraHigh ? 418 : 424) + t * (extraHigh ? 318 : 310);
      const botY = 294 - Math.pow(t, 0.85) * 92;
      const w =
        layout === "9"
          ? 56
          : extraHigh
            ? rightManual.length >= 12
              ? 26
              : rightManual.length >= 10
                ? 32
                : 36
            : 40;
      return renderBoardTine(spec, topX, botX, botY, w * 0.54, w, true);
    });

    return (
      <svg
        viewBox="0 0 760 470"
        width="100%"
        height={sidewaysMode ? "100%" : undefined}
        preserveAspectRatio={sidewaysMode ? "none" : "xMidYMid meet"}
        style={{
          width: "100%",
          height: sidewaysMode ? "100%" : "auto",
          maxWidth: "100%",
          maxHeight: sidewaysMode ? "100%" : "82dvh",
          display: "block",
          touchAction: sidewaysMode ? "none" : "pan-y",
        }}
        role="img"
        data-board-slot={bSlot}
        data-show-all-parts={showAllPartsOnBoard && slotOverride === undefined ? "1" : "0"}
        aria-label={
          slotOverride !== undefined
            ? `Mbira ${slotOverride} Board`
            : isBoard2
              ? "Mbira 2 Kutsinhira Board"
              : `Mbira ${bSlot} teaching board`
        }
      >
        <defs>
          <linearGradient id={`woodBase-${idSfx}`} x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor={isBoard2 ? "#7C4D3B" : "#9C6B3B"} />
            <stop offset="18%" stopColor={isBoard2 ? "#A66E58" : "#C49158"} />
            <stop offset="48%" stopColor={isBoard2 ? "#945D47" : "#B47F47"} />
            <stop offset="82%" stopColor={isBoard2 ? "#AD765F" : "#C9975E"} />
            <stop offset="100%" stopColor={isBoard2 ? "#6B3F2D" : "#8A5A2B"} />
          </linearGradient>
          <linearGradient id={`woodGrain-${idSfx}`} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="rgba(255,235,205,0.12)" />
            <stop offset="50%" stopColor="rgba(60,28,8,0.08)" />
            <stop offset="100%" stopColor="rgba(40,18,4,0.22)" />
          </linearGradient>
          <linearGradient id={`tineSteel-${idSfx}`} x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#94A3B8" />
            <stop offset="32%" stopColor="#F1F5F9" />
            <stop offset="68%" stopColor="#CBD5E1" />
            <stop offset="100%" stopColor="#64748B" />
          </linearGradient>
          <linearGradient id={`tineGold-${idSfx}`} x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#D97706" />
            <stop offset="40%" stopColor="#FEF9C3" />
            <stop offset="75%" stopColor="#F59E0B" />
            <stop offset="100%" stopColor="#B45309" />
          </linearGradient>
          <linearGradient id={`tineTarget-${idSfx}`} x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#0891B2" />
            <stop offset="45%" stopColor="#CFFAFE" />
            <stop offset="75%" stopColor="#22D3EE" />
            <stop offset="100%" stopColor="#0E7490" />
          </linearGradient>
          <linearGradient id={`tinePurple-${idSfx}`} x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#7C3AED" />
            <stop offset="45%" stopColor="#F3E8FF" />
            <stop offset="75%" stopColor="#C084FC" />
            <stop offset="100%" stopColor="#6D28D9" />
          </linearGradient>
          <linearGradient id={`ironBar-${idSfx}`} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#9CA3AF" />
            <stop offset="45%" stopColor="#4B5563" />
            <stop offset="100%" stopColor="#1F2937" />
          </linearGradient>
          <radialGradient id={`soundHole-${idSfx}`} cx="42%" cy="40%" r="60%">
            <stop offset="0%" stopColor="#090402" />
            <stop offset="75%" stopColor="#1A0C05" />
            <stop offset="100%" stopColor="#3B1E0D" />
          </radialGradient>
          <linearGradient id={`tinPlate-${idSfx}`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#CBD5E1" />
            <stop offset="50%" stopColor="#94A3B8" />
            <stop offset="100%" stopColor="#64748B" />
          </linearGradient>
        </defs>

        <path
          d="M 30 18 L 730 18 Q 742 18 742 30 L 750 442 Q 750 454 736 454 L 24 454 Q 10 454 10 442 L 18 30 Q 18 18 30 18 Z"
          fill={`url(#woodBase-${idSfx})`}
          stroke={
            slotOverride !== undefined
              ? SLOT_COLORS[bSlot]
              : isBoard2
                ? "#5B21B6"
                : bSlot === 3
                  ? "#0EA5E9"
                  : bSlot === 4
                    ? "#F43F5E"
                    : bSlot === 2
                      ? "#A855F7"
                      : "#6E4420"
          }
          strokeWidth={3.5}
        />
        <path
          d="M 30 18 L 730 18 Q 742 18 742 30 L 750 442 Q 750 454 736 454 L 24 454 Q 10 454 10 442 L 18 30 Q 18 18 30 18 Z"
          fill={`url(#woodGrain-${idSfx})`}
        />

        {[95, 185, 280, 380, 480, 575, 665].map((gx) => (
          <line
            key={gx}
            x1={gx}
            y1={22}
            x2={gx + (gx < 380 ? -6 : 6)}
            y2={450}
            stroke="rgba(72, 38, 12, 0.16)"
            strokeWidth={1.6}
          />
        ))}

        <line
          x1={724}
          y1={32}
          x2={732}
          y2={440}
          stroke="rgba(68, 34, 10, 0.35)"
          strokeWidth={4.5}
          strokeLinecap="round"
        />
        <line
          x1={26}
          y1={440}
          x2={734}
          y2={440}
          stroke="rgba(68, 34, 10, 0.3)"
          strokeWidth={3.5}
        />

        <circle
          cx={658}
          cy={368}
          r={28}
          fill={`url(#soundHole-${idSfx})`}
          stroke="#6B3E1C"
          strokeWidth={4}
        />

        {buzzOn && (
          <g opacity={0.95}>
            <path
              d="M 28 398 L 570 398 Q 586 398 590 414 L 596 440 L 28 440 Z"
              fill={`url(#tinPlate-${idSfx})`}
              stroke="#E2E8F0"
              strokeWidth={1.5}
            />
            {[115, 240, 365, 490].map((cx) => (
              <g key={cx}>
                <circle
                  cx={cx}
                  cy={419}
                  r={17}
                  fill="#78716C"
                  stroke="#E7E5E4"
                  strokeWidth={2.5}
                  strokeDasharray="4 2"
                />
                <circle cx={cx} cy={419} r={10.5} fill="#A8A29E" />
                <circle cx={cx - 3} cy={419} r={2} fill="#292524" />
                <circle cx={cx + 3} cy={419} r={2} fill="#292524" />
              </g>
            ))}
          </g>
        )}

        {bLower}
        {isTraditionalLayout(layout) &&
          (isBoard2
            ? showExtraBass2
            : bSlot === 3
              ? extraBassPref === "on" || (extraBassPref === "auto" && (EXTRA_BASS_TUNINGS.has(tuning3.id) || songId === "mbavarira_mahealani"))
              : bSlot === 4
                ? extraBassPref === "on" || (extraBassPref === "auto" && (EXTRA_BASS_TUNINGS.has(tuning4.id) || songId === "mbavarira_mahealani"))
                : bEx
                  ? extraBassPref === "on" || (extraBassPref === "auto" && (EXTRA_BASS_TUNINGS.has(bEx.tuningId) || songId === "mbavarira_mahealani"))
                  : showExtraBass1) &&
          renderBoardTine(EXTRA_BASS_KEY, 424, 435, 414, 44 * 0.56, 42, false)}

        <line
          x1={22}
          y1={108}
          x2={738}
          y2={104}
          stroke="#334155"
          strokeWidth={3.2}
        />

        {bUpper}
        {bRight}

        <rect
          x={14}
          y={66}
          width={732}
          height={12}
          rx={5}
          fill={`url(#ironBar-${idSfx})`}
          stroke="#1E293B"
          strokeWidth={1.4}
          style={{ pointerEvents: "none" }}
        />
        {[115, 245, 380, 515, 645].map((rx) => (
          <ellipse
            key={rx}
            cx={rx}
            cy={72}
            rx={5.5}
            ry={12}
            fill="none"
            stroke="#E2E8F0"
            strokeWidth={3.2}
            style={{ pointerEvents: "none" }}
          />
        ))}
      </svg>
    );
  };

  const isPortrait = viewport.h > viewport.w;
  // Use the entire visible viewport edge-to-edge in sideways mode so every key is as wide and easy to tap as possible
  const safeW = Math.max(240, viewport.w - 4);
  const safeH = Math.max(320, viewport.h - 4);
  // Per-slot description used by board headers, the switcher and mixer badges.
  const slotTuningOf = (n: MbiraSlot): TuningDef =>
    n === 2 ? tuning2 : n === 3 ? tuning3 : n === 4 ? tuning4 : isExtraSlot(n) ? TUNINGS.find((x) => x.id === extras[n].tuningId) ?? TUNINGS[0] : tuning;
  const slotRootOf = (n: MbiraSlot): string =>
    n === 2 ? rootPitch2 : n === 3 ? rootPitch3 : n === 4 ? rootPitch4 : isExtraSlot(n) ? extras[n].root : rootPitch;
  const slotRoleOf = (n: MbiraSlot): string =>
    n === 1 ? PART_SHORT[part1] : n === 2 ? PART_SHORT[part2] : n === 3 ? PART_SHORT[part3] : n === 4 ? PART_SHORT[part4] : PART_SHORT[extras[n as ExtraSlot].part];
  const slotSongOf = (n: MbiraSlot): SongId =>
    n === 1
      ? songId
      : n === 2
        ? linkSong2 ? songId : song2Id
        : n === 3
          ? linkSong3 ? songId : song3Id
          : n === 4
            ? linkSong4 ? songId : song4Id
            : extras[n as ExtraSlot].linked ? songId : extras[n as ExtraSlot].song;
  const slotVolOf = (n: MbiraSlot): number =>
    n === 1 ? kushauraVol : n === 2 ? kutsinhiraVol : n === 3 ? m3Vol : n === 4 ? m4Vol : extras[n as ExtraSlot].vol;
  const slotRegOf = (n: MbiraSlot): number =>
    n === 3 ? reg3 : n === 4 ? reg4 : isExtraSlot(n) ? extras[n].reg : 0;
  const slotVoiceOf = (n: MbiraSlot): InstrumentVoice =>
    n === 2 ? voice2 : n === 3 ? voice3 : n === 4 ? voice4 : isExtraSlot(n) ? extras[n].voice : voice1;
  const toggleSlotOn = (n: MbiraSlot) => {
    const on = slotVolOf(n) > 0;
    if (n === 1) applyMixerUpdate(on ? 0 : 100, kutsinhiraVol, hoshoVol);
    else if (n === 2) applyMixerUpdate(kushauraVol, on ? 0 : 85, hoshoVol);
    else if (n === 3) updateOrchVol(3, on ? 0 : 80);
    else if (n === 4) updateOrchVol(4, on ? 0 : 75);
    else {
      updateExtra(n, { vol: on ? 0 : EXTRA_DEFAULTS[n].vol });
      refreshMixIfPlaying();
    }
  };
  const panLabel = (p: number): string => (Math.abs(p) < 0.05 ? "C" : p < 0 ? `L${Math.round(-p * 100)}` : `R${Math.round(p * 100)}`);
  const setSlotVol = (n: MbiraSlot, vol: number) => {
    const next = Math.max(0, Math.min(100, vol));
    if (n === 1) applyMixerUpdate(next, kutsinhiraVol, hoshoVol);
    else if (n === 2) applyMixerUpdate(kushauraVol, next, hoshoVol);
    else if (n === 3) updateOrchVol(3, next);
    else if (n === 4) updateOrchVol(4, next);
    else {
      updateExtra(n, { vol: next });
      refreshMixIfPlaying();
    }
  };
  const renderBoardMix = (n: MbiraSlot, compact = false) => (
    <BoardMixStrip
      slot={n}
      volume={slotVolOf(n)}
      pan={pans[n]}
      color={SLOT_COLORS[n]}
      compact={compact}
      onVolume={(vol) => setSlotVol(n, vol)}
      onPan={(pan) => setSlotPan(n, pan)}
      onToggle={() => toggleSlotOn(n)}
    />
  );

  const renderSlotHeader = (n: MbiraSlot) => {
    const color = SLOT_COLORS[n];
    const on = slotVolOf(n) > 0;
    const t = slotTuningOf(n);
    const reg = slotRegOf(n);
    const sMeta = SONG_LIST.find((x) => x.id === slotSongOf(n));
    const pill = (text: string, bg: string, fg: string): CSSProperties => ({
      display: "inline-flex",
      alignItems: "center",
      padding: "2px 8px",
      borderRadius: 999,
      background: bg,
      color: fg,
      border: `1px solid ${bg}`,
      fontSize: 11,
      fontWeight: 800,
      whiteSpace: "nowrap",
      maxWidth: "100%",
      overflow: "hidden",
      textOverflow: "ellipsis",
    });
    return (
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          alignItems: "center",
          gap: 5,
          padding: "5px 8px",
          borderRadius: 8,
          background: "#1C120B",
          border: `2px solid ${color}`,
          borderLeft: `8px solid ${color}`,
          opacity: on ? 1 : 0.72,
        }}
      >
        <span style={{ ...pill(`M${n}`, color, "#FFFFFF"), fontSize: 13, padding: "2px 10px" }}>M{n}</span>
        <span style={pill(`${slotRootOf(n)} ${t.label.split(" (")[0]}`, "#F5E6CF", "#2A1A0E")}>
          {slotRootOf(n)} {t.label.split(" (")[0]}
          {reg === -1 ? " −1oct" : reg === 1 ? " +1oct" : ""}
        </span>
        <span style={{ ...pill(slotRoleOf(n), "transparent", color), border: `1px solid ${color}` }}>{slotRoleOf(n)}</span>
        <span style={pill(sMeta?.label ?? slotSongOf(n), "#3A2718", "#FDE68A")}>♪ {sMeta?.label ?? slotSongOf(n)}</span>
        <span style={{ fontSize: 10, fontWeight: 700, color: "#D6C3A8" }}>Pan {panLabel(pans[n])}</span>
        <button
          type="button"
          role="switch"
          aria-checked={on}
          aria-label={`${on ? "Mute" : "Unmute"} Mbira ${n}`}
          onClick={() => toggleSlotOn(n)}
          style={{
            marginLeft: "auto",
            display: "inline-flex",
            alignItems: "center",
            gap: 5,
            padding: "1px 6px 1px 2px",
            borderRadius: 999,
            border: `1px solid ${color}`,
            background: "transparent",
            color: "#FFFFFF",
            fontSize: 10,
            fontWeight: 800,
            cursor: "pointer",
          }}
        >
          <span
            style={{
              position: "relative",
              display: "inline-block",
              width: 34,
              height: 18,
              borderRadius: 999,
              background: on ? SLOT_COLORS_DARK[n] : "#44403C",
            }}
          >
            <span
              style={{
                position: "absolute",
                top: 2,
                left: on ? 18 : 2,
                width: 14,
                height: 14,
                borderRadius: "50%",
                background: "#FFFFFF",
              }}
            />
          </span>
          {on ? "On" : "Muted"}
        </button>
      </div>
    );
  };

  const focusColor = SLOT_COLORS[focusMbira];
  const focusName = `M${focusMbira} · ${slotRoleOf(focusMbira)}`;
  const focusTuning = slotTuningOf(focusMbira);
  const focusRoot = slotRootOf(focusMbira);
  const focusVoice = slotVoiceOf(focusMbira);
  const mbiraSwitcher = (
    <div
      style={{
        display: "flex",
        flexWrap: "wrap",
        alignItems: "center",
        gap: 6,
        marginBottom: 8,
        padding: "6px 8px",
        borderRadius: 10,
        background: theme.bg.elevated,
        border: `1px solid ${focusColor}`,
      }}
    >
      <span style={{ fontSize: 11, fontWeight: 800, color: theme.text.secondary }}>Play mbira:</span>
      {(
        [
          { n: 1, label: "M1", sub: "Kushaura", color: "#F59E0B", added: true },
          { n: 2, label: "M2", sub: "Kutsinhira", color: "#A855F7", added: true },
          { n: 3, label: "M3", sub: "Duriro", color: "#0EA5E9", added: m3Added },
          { n: 4, label: "M4", sub: "Dongonda", color: "#F43F5E", added: m4Added },
          { n: 5, label: "M5", sub: slotRoleOf(5), color: SLOT_COLORS[5], added: extras[5].added },
          { n: 6, label: "M6", sub: slotRoleOf(6), color: SLOT_COLORS[6], added: extras[6].added },
          ...([7, 8, 9, 10, 11, 12, 13] as ExtraSlot[]).map((n) => ({ n, label: `M${n}`, sub: slotRoleOf(n), color: SLOT_COLORS[n], added: extras[n].added })),
        ] as Array<{ n: MbiraSlot; label: string; sub: string; color: string; added: boolean }>
      ).map((b) => {
        const active = focusMbira === b.n;
        return (
          <button
            key={b.n}
            type="button"
            aria-pressed={active}
            aria-label={`Focus ${b.label} ${b.sub}`}
            onClick={() => handleFocusMbira(b.n)}
            style={{
              minWidth: 64,
              minHeight: 36,
              padding: "4px 10px",
              borderRadius: 8,
              cursor: "pointer",
              border: `2px solid ${b.color}`,
              background: active ? b.color : theme.bg.subtle,
              color: active ? "#FFFFFF" : b.color,
              fontWeight: 800,
              fontSize: 13,
              lineHeight: 1.1,
              opacity: b.added ? 1 : 0.7,
              borderStyle: b.added ? "solid" : "dashed",
            }}
          >
            {b.label}
            <span style={{ display: "block", fontSize: 9, fontWeight: 600 }}>
              {b.added ? b.sub : "+ add"}
            </span>
          </button>
        );
      })}
      <span style={{ fontSize: 11, fontWeight: 700, color: focusColor, marginLeft: "auto" }}>
        Board plays {focusName} · {focusRoot} {focusTuning.label.split(" (")[0]} ·{" "}
        {INSTRUMENT_OPTIONS.find((o) => o.value === focusVoice)?.label}
      </span>
      <button
        type="button"
        data-testid="show-all-parts-on-board"
        aria-pressed={showAllPartsOnBoard}
        onClick={() => setShowAllPartsOnBoard((on) => !on)}
        style={{
          minHeight: 32,
          padding: "4px 8px",
          borderRadius: 8,
          cursor: "pointer",
          border: `1px solid ${showAllPartsOnBoard ? "#F59E0B" : theme.border.strong}`,
          background: showAllPartsOnBoard ? "#B45309" : theme.bg.subtle,
          color: showAllPartsOnBoard ? "#FFFFFF" : theme.text.secondary,
          fontWeight: 700,
          fontSize: 11,
        }}
      >
        {showAllPartsOnBoard ? "Showing all parts" : "Show all parts on board"}
      </button>
    </div>
  );

  const mbiraSvg = renderMbiraBoard(1);

  useEffect(() => {
    if (!shareOpen) return;
    const onPointer = (event: MouseEvent) => {
      const target = event.target as Node | null;
      if (shareRootRef.current?.contains(target)) return;
      if (target instanceof Element && target.closest('[data-testid="share-mix-qr-fullscreen"]')) return;
      setShareOpen(false);
    };
    document.addEventListener("mousedown", onPointer);
    return () => document.removeEventListener("mousedown", onPointer);
  }, [shareOpen]);

  const buildShareState = (title: string): MixShareState => ({
    title: title.replace(/[\u0000-\u001F\u007F]/g, " ").replace(/\s+/g, " ").trim().slice(0, 80),
    bpm: demoBpm,
    mode: appMode,
    partMode,
    stage: lessonStage,
    phrase: phraseFilter,
    traditionalCents,
    layout,
    extraBass: extraBassPref,
    loudness,
    buzz: buzzOn,
    clarity: Math.round(clarity),
    showLabels,
    octaveColors,
    dualBoards,
    soloVol,
    focus: focusMbira,
    variationOpen,
    referenceHz,
    variation: { ...variation },
    hosho: { on: hoshoOn, volume: hoshoVol, pattern: hoshoPattern, buzz: hoshoBuzzOn },
    ngoma: { on: ngomaOn, volume: ngomaVol, voice: ngomaVoice, pattern: ngomaPattern, pocketMs: ngomaPocketMs },
    goLowHigh: williamGoLowHigh,
    registerBaseline: williamGoLowHigh === 0 ? undefined : [...williamRegisterBaselineRef.current],
    slots: [
      { enabled: kushauraVol > 0, song: songId, linked: true, tuning: tuningId, root: rootPitch, voice: voice1, volume: kushauraVol, pan: pans[1], part: part1, offset: 0 },
      { enabled: kutsinhiraVol > 0, song: song2Id, linked: linkSong2, tuning: tuning2Id, root: rootPitch2, voice: voice2, volume: kutsinhiraVol, pan: pans[2], part: part2, offset: 0 },
      { enabled: m3Added, song: song3Id, linked: linkSong3, tuning: tuning3Id, root: rootPitch3, voice: voice3, volume: m3Vol, pan: pans[3], part: part3, offset: reg3 },
      { enabled: m4Added, song: song4Id, linked: linkSong4, tuning: tuning4Id, root: rootPitch4, voice: voice4, volume: m4Vol, pan: pans[4], part: part4, offset: reg4 },
      {
        enabled: extras[5].added,
        song: extras[5].song,
        linked: extras[5].linked,
        tuning: extras[5].tuningId,
        root: extras[5].root,
        voice: extras[5].voice,
        volume: extras[5].vol,
        pan: pans[5],
        part: extras[5].part,
        offset: extras[5].reg,
      },
      {
        enabled: extras[6].added,
        song: extras[6].song,
        linked: extras[6].linked,
        tuning: extras[6].tuningId,
        root: extras[6].root,
        voice: extras[6].voice,
        volume: extras[6].vol,
        pan: pans[6],
        part: extras[6].part,
        offset: extras[6].reg,
      },
      ...([7, 8, 9, 10, 11, 12, 13] as ExtraSlot[]).map((n) => ({
        enabled: extras[n].added,
        song: extras[n].song,
        linked: extras[n].linked,
        tuning: extras[n].tuningId,
        root: extras[n].root,
        voice: extras[n].voice,
        volume: extras[n].vol,
        pan: pans[n],
        part: extras[n].part,
        offset: extras[n].reg,
      })),
    ] as MixShareState["slots"],
  } satisfies MixShareState);
  buildShareStateRef.current = buildShareState;
  applyWilliamMixRef.current = applyWilliamMix;
  applyWilliamRegisterIfNeededRef.current = applyWilliamRegisterIfNeeded;

  const renderShareMix = () => (
    <div ref={shareRootRef} style={{ position: "static", display: "inline-flex" }}>
      <button
        type="button"
        data-testid="share-mix-button"
        aria-expanded={shareOpen}
        onClick={() => setShareOpen((open) => !open)}
        style={{
          minHeight: 40,
          padding: "8px 14px",
          borderRadius: 9,
          border: shareOpen ? "2px solid #F59E0B" : "1px solid #F59E0B",
          background: shareOpen ? "#B45309" : theme.bg.subtle,
          color: shareOpen ? "#FFFFFF" : theme.text.primary,
          fontSize: 13,
          fontWeight: 800,
          cursor: "pointer",
        }}
      >
        Share Mix
      </button>
      <ShareMixPanel
        open={shareOpen}
        align="right"
        onClose={() => setShareOpen(false)}
        buildState={buildShareState}
        onApply={applySharedMix}
        bpm={demoBpm}
        playing={demoPlaying}
      />
    </div>
  );

  const shareSnapshot = buildShareState("");

  if (sidewaysMode) {
    return (
      <div
        ref={fullRef}
        style={{
          position: "fixed",
          inset: 0,
          width: "100%",
          height: "100dvh",
          maxHeight: "100vh",
          background: "#261208",
          overflow: "hidden",
          touchAction: "none",
          userSelect: "none",
          zIndex: 9999,
        }}
      >
        <div
          style={{
            position: "absolute",
            top: 8,
            left: 8,
            right: 8,
            zIndex: 20,
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            gap: 6,
            pointerEvents: "none",
          }}
        >
          <div
            style={{
              display: appMode === "teacher" ? "flex" : "none",
              alignItems: "center",
              flexWrap: "wrap",
              gap: 6,
              pointerEvents: "auto",
              maxWidth: "calc(100% - 72px)",
            }}
          >
            <audio
              ref={bindSongAudioEl}
              playsInline
              loop
              preload="auto"
              src={preparedSongUrl || undefined}
              onEnded={() => {
                const audio = songAudioElRef.current;
                if (!audio || webAudioSrcRef.current || !demoPlayingRef.current) return;
                htmlLoopRecoveringRef.current = true;
                void restartHtmlAudioLoop(audio).finally(() => {
                  htmlLoopRecoveringRef.current = false;
                });
              }}
              style={{ display: "none" }}
            />
            <button
              type="button"
              onClick={togglePlaySong}
              style={{
                padding: "6px 13px",
                borderRadius: 999,
                border: "1px solid rgba(255,255,255,0.45)",
                background: demoPlaying ? "#DC2626" : "#16A34A",
                color: "#FFFFFF",
                fontSize: 12,
                fontWeight: 800,
                cursor: "pointer",
              }}
            >
              {demoPlaying ? "■ Stop" : "▶ Play Song"}
            </button>
            <BpmControls
              bpm={demoBpm}
              onChange={setDemoBpm}
              compact
              showRange={false}
              testId="bpm-sideways"
              theme={{
                text: "#FFFFFF",
                muted: "rgba(255,255,255,0.75)",
                surface: "rgba(15, 23, 42, 0.85)",
                border: "rgba(255,255,255,0.28)",
              }}
            />
            <button
              type="button"
              onClick={cycleLoudness}
              style={{
                padding: "5px 10px",
                borderRadius: 999,
                border: "1px solid rgba(251,191,36,0.7)",
                background:
                  loudness === "max"
                    ? "#D97706"
                    : loudness === "loud"
                      ? "rgba(180, 83, 9, 0.88)"
                      : "rgba(15, 23, 42, 0.85)",
                color: "#FFFFFF",
                fontSize: 11,
                fontWeight: 700,
                cursor: "pointer",
              }}
            >
              {loudness === "max" ? "Vol: MAX" : loudness === "loud" ? "Vol: Loud" : "Vol: Normal"}
            </button>
            {currentStep && (
              <>
                <button
                  type="button"
                  onClick={toggleHoshoPreservingVolume}
                  style={{
                    padding: "5px 10px",
                    borderRadius: 999,
                    border: "1px solid rgba(34,211,238,0.6)",
                    background: hoshoOn
                      ? "rgba(8, 145, 178, 0.92)"
                      : "rgba(15, 23, 42, 0.85)",
                    color: "#FFFFFF",
                    fontSize: 11,
                    fontWeight: 600,
                    cursor: "pointer",
                  }}
                >
                  {hoshoOn ? "Hosho On" : "6/8 Hosho"}
                </button>
                <HoshoPatternSelector
                  value={hoshoPattern}
                  onChange={selectHoshoPattern}
                  compact
                />
                <button
                  type="button"
                  role="switch"
                  aria-checked={hoshoBuzzOn}
                  aria-label={hoshoBuzzOn ? "Turn shaker buzzer off" : "Turn shaker buzzer on"}
                  onClick={toggleHoshoBuzz}
                  style={{
                    padding: "5px 10px",
                    borderRadius: 999,
                    border: "1px solid rgba(251,191,36,0.7)",
                    background: hoshoBuzzOn
                      ? "rgba(180, 83, 9, 0.92)"
                      : "rgba(15, 23, 42, 0.85)",
                    color: "#FFFFFF",
                    fontSize: 11,
                    fontWeight: 600,
                    cursor: "pointer",
                  }}
                >
                  {hoshoBuzzOn ? "Shaker Buzz: On" : "Shaker Buzz: Off"}
                </button>
                <span
                  style={{
                    padding: "4px 9px",
                    borderRadius: 999,
                    background: "rgba(15, 23, 42, 0.82)",
                    color: "#CFFAFE",
                    fontSize: 11,
                    fontWeight: 600,
                    maxWidth: 180,
                    whiteSpace: "nowrap",
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                  }}
                >
                  {currentStep.chordLabel} · {currentStep.keyIds.join("+")}
                </span>
              </>
            )}
          </div>
          <button
            type="button"
            onClick={() => setSidewaysMode(false)}
            style={{
              pointerEvents: "auto",
              padding: "6px 12px",
              borderRadius: 999,
              border: "1px solid rgba(255,255,255,0.35)",
              background: "rgba(15, 23, 42, 0.85)",
              color: "#FFFFFF",
              fontSize: 12,
              fontWeight: 600,
              cursor: "pointer",
            }}
          >
            Exit
          </button>
        </div>
        <div
          style={
            isPortrait
              ? {
                  position: "absolute",
                  top: "50%",
                  left: "50%",
                  width: safeH,
                  height: safeW,
                  transform: "translate(-50%, -50%) rotate(90deg)",
                  transformOrigin: "center center",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                }
              : {
                  position: "absolute",
                  inset: 6,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                }
          }
        >
          {mbiraSvg}
        </div>
        {appMode === "teacher" ? (
          <div
            style={{
              position: "absolute",
              left: 8,
              right: 8,
              bottom: 8,
              zIndex: 20,
              pointerEvents: "auto",
            }}
          >
            {renderBoardMix(focusMbira, true)}
          </div>
        ) : null}
      </div>
    );
  }

  const canUndoMix = undoCount > 0 || historyPending;
  const canRedoMix = redoCount > 0;
  const undoMixTitle =
    undoCount > 0
      ? `Undo last mix or song change (${undoCount} step${undoCount === 1 ? "" : "s"} available)`
      : historyPending
        ? "Undo last mix or song change"
        : "Nothing to undo";
  const redoMixTitle =
    redoCount > 0
      ? `Redo mix or song change (${redoCount} step${redoCount === 1 ? "" : "s"} available)`
      : "Nothing to redo";
  const historyButtonStyle = (enabled: boolean): CSSProperties => ({
    minHeight: 40,
    padding: "8px 12px",
    borderRadius: 9,
    border: `1px solid ${enabled ? theme.border.strong : theme.border.subtle}`,
    background: enabled ? theme.bg.subtle : theme.bg.elevated,
    color: enabled ? theme.text.primary : theme.text.tertiary,
    fontSize: 13,
    fontWeight: 800,
    cursor: enabled ? "pointer" : "not-allowed",
    opacity: enabled ? 1 : 0.5,
  });
  const renderMixHistoryButtons = (compact = false) => (
    <div
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: 6,
        flexWrap: "wrap",
      }}
    >
      <button
        type="button"
        onClick={undoMixSong}
        disabled={!canUndoMix}
        title={undoMixTitle}
        aria-label={undoMixTitle}
        style={{
          ...historyButtonStyle(canUndoMix),
          minHeight: compact ? 36 : 40,
          padding: compact ? "6px 10px" : "8px 12px",
        }}
      >
        ← Undo
      </button>
      <button
        type="button"
        onClick={redoMixSong}
        disabled={!canRedoMix}
        title={redoMixTitle}
        aria-label={redoMixTitle}
        style={{
          ...historyButtonStyle(canRedoMix),
          minHeight: compact ? 36 : 40,
          padding: compact ? "6px 10px" : "8px 12px",
        }}
      >
        Redo →
      </button>
    </div>
  );

  return (
    <Page title="Mbira Bliss" width="wide">
      <div style={{ width: "100%", maxWidth: "100%", boxSizing: "border-box" }}>
      <div
        hidden
        data-testid="mix-snapshot"
        data-song={shareSnapshot.slots[0].song}
        data-tuning={shareSnapshot.slots[0].tuning}
        data-root={shareSnapshot.slots[0].root}
        data-bpm={shareSnapshot.bpm}
        data-mode={shareSnapshot.mode}
        data-voice1={shareSnapshot.slots[0].voice}
        data-m1-vol={shareSnapshot.slots[0].volume}
        data-m2-on={shareSnapshot.slots[1].enabled ? "1" : "0"}
        data-m2-vol={shareSnapshot.slots[1].volume}
        data-m2-voice={shareSnapshot.slots[1].voice}
        data-m2-song={shareSnapshot.slots[1].linked ? shareSnapshot.slots[0].song : shareSnapshot.slots[1].song}
        data-m3-on={shareSnapshot.slots[2].enabled ? "1" : "0"}
        data-m3-voice={shareSnapshot.slots[2].voice}
        data-m4-on={shareSnapshot.slots[3].enabled ? "1" : "0"}
        data-m4-voice={shareSnapshot.slots[3].voice}
        data-m5-on={shareSnapshot.slots[4].enabled ? "1" : "0"}
        data-m5-voice={shareSnapshot.slots[4].voice}
        data-m6-on={shareSnapshot.slots[5].enabled ? "1" : "0"}
        data-m6-voice={shareSnapshot.slots[5].voice}
        data-hosho={shareSnapshot.hosho.on ? "1" : "0"}
        data-hosho-vol={shareSnapshot.hosho.volume}
        data-hosho-pattern={shareSnapshot.hosho.pattern}
        data-hz={shareSnapshot.referenceHz}
        data-layout={layout}
      />
      {sharedBanner ? (
        <div
          data-testid="shared-mix-banner"
          role="status"
          style={{
            display: "flex",
            alignItems: "center",
            gap: 8,
            minHeight: 44,
            marginBottom: 10,
            padding: "8px 12px",
            borderRadius: 10,
            background: theme.bg.elevated,
            border: "1px solid #F59E0B",
            color: theme.text.primary,
          }}
        >
          <span
            style={{
              flex: 1,
              minWidth: 0,
              fontSize: 13,
              fontWeight: 800,
              whiteSpace: "nowrap",
              overflow: "hidden",
              textOverflow: "ellipsis",
            }}
          >
            Loaded shared mix: {sharedBanner} — Tap Play
          </span>
          <button
            type="button"
            data-testid="shared-mix-play"
            onClick={togglePlaySong}
            style={{
              minHeight: 32,
              padding: "6px 12px",
              borderRadius: 8,
              border: "none",
              background: "#16A34A",
              color: "#FFFFFF",
              fontSize: 12.5,
              fontWeight: 800,
              cursor: "pointer",
            }}
          >
            Play
          </button>
          <button
            type="button"
            aria-label="Dismiss shared mix banner"
            onClick={() => setSharedBanner(null)}
            style={{
              minWidth: 32,
              minHeight: 32,
              borderRadius: 8,
              border: `1px solid ${theme.border.strong}`,
              background: theme.bg.subtle,
              color: theme.text.primary,
              fontWeight: 800,
              cursor: "pointer",
            }}
          >
            ✕
          </button>
        </div>
      ) : null}
      {/* Clean top-level Mode Switcher: Solo Player Mode vs Teacher & Mixing Station */}
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 10,
          position: "relative",
          marginBottom: 12,
          padding: "8px 12px",
          borderRadius: 12,
          background: theme.bg.elevated,
          border: `1px solid ${theme.border.strong}`,
        }}
      >
        <div style={{ display: "inline-flex", gap: 6, flexWrap: "wrap" }}>
          <button
            type="button"
            onClick={() => {
              stopSongAudio();
              setHoshoOn(false);
              setAppMode("player");
            }}
            style={{
              padding: "8px 16px",
              borderRadius: 9,
              border: appMode === "player" ? "2px solid #F59E0B" : `1px solid ${theme.border.strong}`,
              background: appMode === "player" ? "#B45309" : theme.bg.subtle,
              color: appMode === "player" ? "#FFFFFF" : theme.text.primary,
              fontSize: 14,
              fontWeight: 800,
              cursor: "pointer",
            }}
          >
            Solo Player Mode
          </button>
          <button
            type="button"
            onClick={() => setAppMode("teacher")}
            style={{
              padding: "8px 16px",
              borderRadius: 9,
              border: appMode === "teacher" ? "2px solid #06B6D4" : `1px solid ${theme.border.strong}`,
              background: appMode === "teacher" ? "#0891B2" : theme.bg.subtle,
              color: appMode === "teacher" ? "#FFFFFF" : theme.text.primary,
              fontSize: 14,
              fontWeight: 800,
              cursor: "pointer",
            }}
          >
            Teacher &amp; Mixing Station
          </button>
        </div>
        {renderMixHistoryButtons()}
        <div style={{ display: "inline-flex", gap: 6, flexWrap: "wrap", alignItems: "center" }}>
          {renderShareMix()}
          <button
            type="button"
            aria-pressed={midi.open}
            aria-label="MIDI"
            data-midi-connected={midi.snapshot.inputs.length > 0 ? "1" : "0"}
            onClick={() => midi.setOpen((open) => !open)}
            style={{
              padding: "8px 14px",
              borderRadius: 9,
              border: midi.open ? "2px solid #F59E0B" : `1px solid ${theme.border.strong}`,
              background: midi.open ? "#B45309" : theme.bg.subtle,
              color: midi.open ? "#FFFFFF" : theme.text.primary,
              fontSize: 13,
              fontWeight: 800,
              cursor: "pointer",
            }}
          >
            <span
              aria-hidden="true"
              style={{
                display: "inline-block",
                width: 7,
                height: 7,
                marginRight: 6,
                borderRadius: 999,
                verticalAlign: "middle",
                background: midi.snapshot.inputs.length > 0 ? "#22C55E" : "rgba(246, 232, 212, 0.28)",
                boxShadow: midi.snapshot.inputs.length > 0 ? "0 0 0 2px rgba(34, 197, 94, 0.28)" : "none",
              }}
            />
            MIDI
          </button>
          <button
            type="button"
            onClick={handleFactoryReset}
            style={{
              padding: "8px 14px",
              borderRadius: 9,
              border: "1px solid #EF4444",
              background: "rgba(239, 68, 68, 0.14)",
              color: "#EF4444",
              fontSize: 13,
              fontWeight: 700,
              cursor: "pointer",
            }}
          >
            Factory Reset
          </button>
          <button
            type="button"
            onClick={() => setSidewaysMode(true)}
            style={{
              padding: "8px 14px",
              borderRadius: 9,
              border: `1px solid ${theme.border.strong}`,
              background: theme.bg.subtle,
              color: theme.text.primary,
              fontSize: 13,
              fontWeight: 700,
              cursor: "pointer",
            }}
          >
            Play Sideways (Full Screen)
          </button>
        </div>
      </div>

      {midi.open ? (
        <MidiKeyboardPanel
          snapshot={midi.snapshot}
          readout={midi.readout}
          stripNote={midi.stripNote}
          mappingMode={midi.mappingMode}
          midiOut={midi.midiOut}
          inputId={midi.inputId}
          outputId={midi.outputId}
          onConnect={() => {
            void midi.connect();
          }}
          onInput={midi.setInputId}
          onOutput={midi.setOutputId}
          onMappingMode={midi.setMappingMode}
          onMidiOut={midi.setMidiOut}
          onPlay={midi.playStrip}
        />
      ) : null}

      <Section
        heading={appMode === "player" ? "Solo Mbira Dzavadzimu" : "Mbira Teacher & Mixing Station"}
        caption={
          <span
            data-testid="orchestra-root-caption"
            style={{ display: "inline-flex", flexWrap: "wrap", alignItems: "center", gap: 6 }}
          >
            <span>{tuning.label}</span>
            <span aria-hidden="true">·</span>
            <OrchestraRootControl root={rootPitch} defaultRoot={tuning.defaultRoot} onChange={applyOrchestraRoot} />
          </span>
        }
      >
        {/* Last-played readout: fixed height so tapping notes never shifts the layout */}
        <div
          data-testid="last-played"
          style={{
            height: 18,
            lineHeight: "18px",
            marginBottom: 6,
            fontSize: 12,
            color: theme.text.secondary,
            whiteSpace: "nowrap",
            overflow: "hidden",
            textOverflow: "ellipsis",
            fontVariantNumeric: "tabular-nums",
          }}
        >
          {lastPlayed}
        </div>
        {appMode === "player" && (
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(170px, 1fr))",
              gap: 10,
              alignItems: "end",
              marginBottom: 12,
              padding: "10px 12px",
              borderRadius: 10,
              background: theme.bg.elevated,
              border: `1px solid ${theme.border.subtle}`,
            }}
          >
            <div style={{ gridColumn: "1 / -1", display: "flex", justifyContent: "flex-start" }}>
              {renderMixHistoryButtons()}
            </div>
            <Select
              label="Mbira Tuning"
              value={tuningId}
              onChange={handleTuningChange}
              options={TUNINGS.map((t) => ({ value: t.id, label: t.label }))}
            />
            <Select
              label="Root Pitch"
              value={rootPitch}
              onChange={applyOrchestraRoot}
              options={ROOT_OPTIONS}
            />
            <Select
              label="Instrument Sound"
              value={voice1}
              onChange={(val: string) => {
                const next = val as InstrumentVoice;
                setVoice1(next);
                setBuzzOn((b) => buzzAfterVoiceChange(next, b));
              }}
              options={INSTRUMENT_OPTIONS}
            />
            <div
              style={{
                gridColumn: "1 / -1",
                display: "flex",
                flexWrap: "wrap",
                alignItems: "center",
                gap: 8,
                padding: "8px 10px",
                borderRadius: 10,
                background: theme.bg.subtle,
                border: "1px solid #F59E0B",
              }}
            >
              <span style={{ fontSize: 13, fontWeight: 800, color: "#F59E0B", minWidth: 74 }}>
                Volume {soloVol}%
              </span>
              <button
                type="button"
                aria-label="Volume Down"
                onClick={() => setSoloVol((v) => Math.max(0, v - 20))}
                style={{
                  minWidth: 40,
                  minHeight: 38,
                  padding: "6px 12px",
                  borderRadius: 8,
                  border: `1px solid ${theme.border.strong}`,
                  background: theme.bg.elevated,
                  color: theme.text.primary,
                  fontSize: 18,
                  fontWeight: 800,
                  cursor: "pointer",
                }}
              >
                −
              </button>
              <PercentSlider
                aria-label="Solo Volume"
                min={0}
                max={400}
                step={20}
                value={soloVol}
                onChange={setSoloVol}
                accentColor="#F59E0B"
                height={88}
              />
              <button
                type="button"
                aria-label="Volume Up"
                onClick={() => setSoloVol((v) => Math.min(400, v + 25))}
                style={{
                  minWidth: 40,
                  minHeight: 38,
                  padding: "6px 12px",
                  borderRadius: 8,
                  border: "1px solid #F59E0B",
                  background: "#D97706",
                  color: "#FFFFFF",
                  fontSize: 18,
                  fontWeight: 800,
                  cursor: "pointer",
                }}
              >
                +
              </button>
              <button
                type="button"
                onClick={() => setBuzzOn((b) => !b)}
                aria-pressed={buzzOn}
                aria-label={buzzOn ? "Turn mbira buzzer off" : "Turn mbira buzzer on"}
                style={{
                  minHeight: 38,
                  padding: "8px 12px",
                  borderRadius: 8,
                  border: `1px solid ${theme.border.strong}`,
                  background: buzzOn ? "#059669" : theme.bg.elevated,
                  color: buzzOn ? "#FFFFFF" : theme.text.primary,
                  fontSize: 13,
                  fontWeight: 700,
                  cursor: "pointer",
                }}
              >
                {buzzOn ? "Buzz: On" : "Buzz: Off"}
              </button>
              <button
                type="button"
                role="switch"
                aria-checked={hoshoBuzzOn}
                aria-label={hoshoBuzzOn ? "Turn shaker buzzer off" : "Turn shaker buzzer on"}
                onClick={toggleHoshoBuzz}
                style={{
                  minHeight: 38,
                  padding: "8px 12px",
                  borderRadius: 8,
                  border: `1px solid ${theme.border.strong}`,
                  background: hoshoBuzzOn ? "#B45309" : theme.bg.elevated,
                  color: hoshoBuzzOn ? "#FFFFFF" : theme.text.primary,
                  fontSize: 13,
                  fontWeight: 700,
                  cursor: "pointer",
                }}
              >
                {hoshoBuzzOn ? "Shaker Buzz: On" : "Shaker Buzz: Off"}
              </button>
              <label
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 8,
                  minHeight: 38,
                  padding: "4px 10px",
                  borderRadius: 8,
                  border: `1px solid ${theme.border.strong}`,
                  background: theme.bg.elevated,
                  color: theme.text.primary,
                  fontSize: 12,
                  fontWeight: 700,
                }}
              >
                Clarity {Math.round(clarity)}
                <PercentSlider
                  min={0}
                  max={100}
                  step={1}
                  value={Math.round(clarity)}
                  aria-label="Tine clarity and mix crispness"
                  onChange={applyClarity}
                  accentColor="#0891B2"
                  height={88}
                />
              </label>
            </div>
          </div>
        )}

        {/* Impossible-to-miss top Play / Speed / Volume bar (Teacher & Mixing Station mode only) */}
        {appMode === "teacher" && (
        <>
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            alignItems: "center",
            gap: 8,
            marginBottom: 10,
            padding: "10px 12px",
            borderRadius: 12,
            background: demoPlaying ? "rgba(220, 38, 38, 0.14)" : "rgba(22, 163, 74, 0.14)",
            border: demoPlaying ? "2px solid #DC2626" : "2px solid #16A34A",
          }}
        >
          <button
            type="button"
            onClick={togglePlaySong}
            style={{
              flex: "1 1 170px",
              minHeight: 44,
              padding: "10px 20px",
              borderRadius: 10,
              border: "none",
              background: demoPlaying ? "#DC2626" : "#16A34A",
              color: "#FFFFFF",
              fontSize: 16,
              fontWeight: 800,
              letterSpacing: "0.02em",
              cursor: "pointer",
              boxShadow: "0 3px 10px rgba(0,0,0,0.28)",
            }}
          >
            {demoPlaying
              ? `■ STOP SONG${audioStatus ? ` (${audioStatus})` : ""}`
              : `▶ PLAY ${songId.toUpperCase()}`}
          </button>
          {renderMixHistoryButtons(true)}
          <BpmControls
            bpm={demoBpm}
            onChange={setDemoBpm}
            testId="bpm-readout"
            theme={{
              text: theme.text.primary,
              muted: theme.text.secondary,
              surface: theme.bg.elevated,
              border: theme.border.strong,
            }}
          />
          <button
            type="button"
            onClick={cycleLoudness}
            style={{
              minHeight: 40,
              padding: "8px 14px",
              borderRadius: 10,
              border: "1px solid #F59E0B",
              background:
                loudness === "max"
                  ? "#D97706"
                  : loudness === "loud"
                    ? "#B45309"
                    : theme.bg.elevated,
              color: loudness === "normal" ? theme.text.primary : "#FFFFFF",
              fontSize: 13,
              fontWeight: 800,
              cursor: "pointer",
            }}
          >
            {loudness === "max"
              ? "Vol: MAX"
              : loudness === "loud"
                ? "Vol: Loud"
                : "Vol: Normal"}
          </button>
          <button
            type="button"
            role="switch"
            aria-checked={hoshoBuzzOn}
            aria-label={hoshoBuzzOn ? "Turn shaker buzzer off" : "Turn shaker buzzer on"}
            onClick={toggleHoshoBuzz}
            style={{
              minHeight: 40,
              padding: "8px 14px",
              borderRadius: 10,
              border: "1px solid #F59E0B",
              background: hoshoBuzzOn ? "#B45309" : theme.bg.elevated,
              color: hoshoBuzzOn ? "#FFFFFF" : theme.text.primary,
              fontSize: 13,
              fontWeight: 800,
              cursor: "pointer",
            }}
          >
            {hoshoBuzzOn ? "Shaker Buzz: On" : "Shaker Buzz: Off"}
          </button>
          <label
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 8,
              minHeight: 40,
              padding: "4px 10px",
              borderRadius: 10,
              border: `1px solid ${theme.border.strong}`,
              background: theme.bg.elevated,
              color: theme.text.primary,
              fontSize: 12,
              fontWeight: 800,
            }}
          >
            Clarity {Math.round(clarity)}
            <PercentSlider
              min={0}
              max={100}
              step={1}
              value={Math.round(clarity)}
              aria-label="Teacher mix clarity and crispness"
              onChange={applyClarity}
              accentColor="#0891B2"
              height={88}
            />
          </label>
          <audio
            ref={bindSongAudioEl}
            controls
            playsInline
            loop
            preload="auto"
            src={preparedSongUrl || undefined}
            onEnded={() => {
              const audio = songAudioElRef.current;
              if (!audio || webAudioSrcRef.current || !demoPlayingRef.current) return;
              htmlLoopRecoveringRef.current = true;
              void restartHtmlAudioLoop(audio).finally(() => {
                htmlLoopRecoveringRef.current = false;
              });
            }}
            onPlay={() => {
              if (webAudioSrcRef.current) {
                stopWebAudioSource();
              }
              if (preparedSongRef.current && activeSongMetaRef.current.steps.length === 0) {
                const prep = preparedSongRef.current;
                activeSongMetaRef.current = {
                  url: prep.url,
                  pcm: prep.pcm,
                  sampleRate: prep.sampleRate,
                  totalSec: prep.totalSec,
                  stepSec: prep.stepSec,
                  baseBpm: prep.baseBpm,
                  steps: prep.steps,
                  kutsinhiraSteps: prep.kutsinhiraSteps,
                };
              }
              songAudioRef.current = songAudioElRef.current;
              setAudioStatus("Audio playing");
              if (!demoPlaying) {
                const nextStage: LessonStage =
                  lessonStage === "off" || lessonStage === "chords" ? "both" : lessonStage;
                setLayout((current) => traditionalLayoutOr22(current));
                setLessonStage(nextStage);
                setDemoPlaying(true);
              }
            }}
            onPause={() => {
              if (seamlessSwapRef.current || htmlLoopRecoveringRef.current) return;
              const audio = songAudioElRef.current;
              if (
                audio &&
                demoPlaying &&
                !webAudioSrcRef.current &&
                htmlAudioNeedsLoopRestart(audio)
              ) {
                htmlLoopRecoveringRef.current = true;
                void restartHtmlAudioLoop(audio).finally(() => {
                  htmlLoopRecoveringRef.current = false;
                });
                return;
              }
              if (!webAudioSrcRef.current && demoPlaying) {
                setDemoPlaying(false);
                setAudioStatus("");
              }
            }}
            style={{
              flex: "1 1 220px",
              height: 36,
              minWidth: 180,
              borderRadius: 8,
            }}
          />
        </div>

          <div style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
            <button
              type="button"
              onClick={() => setDualBoards((d) => !d)}
              style={{
                padding: "6px 12px",
                borderRadius: 8,
                border: dualBoards ? "1px solid #A855F7" : `1px solid ${theme.border.strong}`,
                background: dualBoards ? "#7C3AED" : theme.bg.subtle,
                color: dualBoards ? "#FFFFFF" : theme.text.primary,
                fontSize: 12,
                fontWeight: 700,
                cursor: "pointer",
              }}
            >
              {dualBoards ? `All Mbira Boards (${addedCount})` : "1 Mbira Board"}
            </button>
            <button
              type="button"
              onClick={() => setSidewaysMode(true)}
              style={{
                padding: "6px 12px",
                borderRadius: 8,
                border: `1px solid ${theme.border.strong}`,
                background: theme.bg.subtle,
                color: theme.text.primary,
                fontSize: 12,
                fontWeight: 600,
                cursor: "pointer",
              }}
            >
              Play Sideways (Full Screen)
            </button>
          </div>
        {currentStep && (
          <div
            style={{
              marginBottom: 8,
              padding: "8px 12px",
              borderRadius: 8,
              background: "rgba(8, 145, 178, 0.14)",
              border: "1px solid rgba(34, 211, 238, 0.45)",
              fontSize: 12,
              fontWeight: 600,
              color: theme.text.primary,
              display: "flex",
              flexDirection: "column",
              gap: 6,
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "nowrap", gap: 8, height: 20, overflow: "hidden" }}>
              <span
                style={{
                  flex: "1 1 auto",
                  minWidth: 0,
                  whiteSpace: "nowrap",
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                  fontVariantNumeric: "tabular-nums",
                }}
              >
                {currentStep.chordLabel} ({lessonStepIdx + 1}/{lessonSteps.length}) —{" "}
                {currentStep.hint}
              </span>
              <span style={{ display: "inline-flex", alignItems: "center", gap: 4, fontSize: 11 }}>
                6/8:
                {[0, 1, 2, 3, 4, 5].map((dot) => (
                  <span
                    key={dot}
                    style={{
                      width: dot % 3 === 0 ? 10 : 7,
                      height: dot % 3 === 0 ? 10 : 7,
                      borderRadius: "50%",
                      background:
                        hoshoOn && hoshoPulse === dot
                          ? "#10B981"
                          : dot % 3 === 0
                            ? "rgba(34, 211, 238, 0.55)"
                            : "rgba(148, 163, 184, 0.35)",
                      display: "inline-block",
                      marginRight: dot === 2 ? 4 : 0,
                    }}
                  />
                ))}
              </span>
            </div>
            <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: 6 }}>
              <div style={{ display: "flex", flexWrap: "wrap", gap: 4 }}>
                {activeChords.map((c, idx) => (
                  <span
                    key={idx}
                    style={{
                      padding: "2px 7px",
                      borderRadius: 6,
                      fontSize: 11,
                      fontWeight: 700,
                      background:
                        idx === activeChordIdx
                          ? "#0891B2"
                          : phraseFilter > 0 && c.phrase !== phraseFilter
                            ? "rgba(148, 163, 184, 0.08)"
                            : "rgba(148, 163, 184, 0.18)",
                      color: idx === activeChordIdx ? "#FFFFFF" : theme.text.secondary,
                      opacity: phraseFilter > 0 && c.phrase !== phraseFilter ? 0.45 : 1,
                      marginRight: idx % 3 === 2 && idx < 11 ? 6 : 0,
                    }}
                  >
                    {c.chord}
                  </span>
                ))}
              </div>
              <div style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
                <span style={{ fontSize: 11, opacity: 0.75 }}>Loop:</span>
                {[0, 1, 2, 3, 4].map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => {
                      setPhraseFilter(p);
                      setLessonStepIdx(0);
                    }}
                    style={{
                      padding: "2px 7px",
                      borderRadius: 6,
                      border:
                        phraseFilter === p
                          ? "1px solid #22D3EE"
                          : `1px solid ${theme.border.strong}`,
                      background: phraseFilter === p ? "#0891B2" : theme.bg.subtle,
                      color: phraseFilter === p ? "#FFFFFF" : theme.text.primary,
                      fontSize: 11,
                      fontWeight: 600,
                      cursor: "pointer",
                    }}
                  >
                    {p === 0 ? "All" : `P${p}`}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}
        </>
        )}
        {mbiraSwitcher}
        {appMode === "teacher" && dualBoards ? (
          <div
            style={{
              width: "100%",
              display: "grid",
              gridTemplateColumns: viewport.w >= 760 ? "repeat(2, minmax(0, 1fr))" : "minmax(0, 1fr)",
              gap: 14,
              touchAction: "pan-y",
              userSelect: "none",
              boxSizing: "border-box",
              paddingLeft: viewport.w < 760 ? 12 : 0,
              paddingRight: viewport.w < 760 ? 12 : 0,
            }}
          >
            {ALL_SLOTS
              .filter((n) => slotAdded(n))
              .map((n) => (
                <div
                  key={`orch-board-${n}`}
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    gap: 6,
                    minWidth: 0,
                    padding: 6,
                    borderRadius: 12,
                    background: "rgba(28, 18, 11, 0.35)",
                    border: `1px solid ${SLOT_COLORS[n]}66`,
                  }}
                >
                  {renderSlotHeader(n)}
                  {renderBoardMix(n, viewport.w < 760)}
                  {renderMbiraBoard(n === 2 ? 2 : 1, n)}
                </div>
              ))}
          </div>
        ) : (
        <div
          style={{
            width: "100%",
            display: "grid",
            gridTemplateColumns: "1fr",
            gap: 14,
            touchAction: "pan-y",
            userSelect: "none",
          }}
        >
          <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
            {appMode === "teacher" && (
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  padding: "4px 10px",
                  borderRadius: 8,
                  background: "rgba(245, 158, 11, 0.14)",
                  border: "1px solid rgba(245, 158, 11, 0.45)",
                  fontSize: 12,
                  fontWeight: 700,
                  color: "#F59E0B",
                }}
              >
                <span style={{ color: focusColor }}>
                  {focusMbira === 1 ? "Mbira 1 · Kushaura (Lead)" : `Board · ${focusName}`}
                </span>
                <span style={{ fontWeight: 600, opacity: 0.9, color: focusColor }}>
                  {focusRoot} {focusTuning.label.split(" (")[0]} ·{" "}
                  {INSTRUMENT_OPTIONS.find((o) => o.value === focusVoice)?.label}
                </span>
              </div>
            )}
            {appMode === "teacher" && renderBoardMix(focusMbira, viewport.w < 760)}
            {renderMbiraBoard(1)}
          </div>
          {appMode === "teacher" && dualBoards && (
            <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  padding: "4px 10px",
                  borderRadius: 8,
                  background: "rgba(168, 85, 247, 0.14)",
                  border: "1px solid rgba(168, 85, 247, 0.45)",
                  fontSize: 12,
                  fontWeight: 700,
                  color: "#A855F7",
                }}
              >
                <span>Mbira 2 · Kutsinhira (Interlock)</span>
                <span style={{ fontWeight: 600, opacity: 0.9 }}>
                  {rootPitch2} {tuning2.label.split(" (")[0]} ·{" "}
                  {INSTRUMENT_OPTIONS.find((o) => o.value === voice2)?.label}
                </span>
              </div>
              {renderMbiraBoard(2)}
            </div>
          )}
        </div>
        )}
        {appMode === "teacher" && (
          <DisclosureTriangle
            testId="mixing-station"
            title="Mixing Station & Variations"
            badge={mixingStationDisclosureBadge(
              goneWithThemBandLabel(williamFlow),
              williamCircle,
              formatMixBpm(demoBpm),
              variation.highLines,
              holdGroove
            )}
            hint="Auto Mixer"
          >
          {/* 2-Mbira Interlocking Mixing Station: Mbira 1 (Kushaura) + Mbira 2 (Kutsinhira) + 6/8 Hosho */}
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(175px, 1fr))",
                gap: 8,
                marginBottom: 10,
                padding: "9px 12px",
                borderRadius: 10,
                background: theme.bg.elevated,
                border: `1px solid ${theme.border.subtle}`,
              }}
            >
              <div
                style={{
                  gridColumn: "1 / -1",
                  display: "flex",
                  flexWrap: "wrap",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: 6,
                }}
              >
                <span style={{ fontSize: 12, fontWeight: 800, color: theme.text.primary }}>
                  Mixing Station · {addedCount} Mbiras + Hosho
                </span>
                {nextAddSlot !== null ? (
                  <button
                    type="button"
                    onClick={handleAddMbira}
                    style={{
                      fontSize: 12,
                      fontWeight: 800,
                      padding: "5px 12px",
                      borderRadius: 8,
                      cursor: "pointer",
                      border: `1px solid ${SLOT_COLORS[nextAddSlot]}`,
                      background: SLOT_COLORS_DARK[nextAddSlot],
                      color: "#FFFFFF",
                    }}
                  >
                    + Add Mbira ({nextAddSlot === 3 ? "M3 · Duriro Mid" : nextAddSlot === 4 ? "M4 · Dongonda Bass" : `M${nextAddSlot} · ${PART_SHORT[EXTRA_DEFAULTS[nextAddSlot as ExtraSlot].part]}`})
                  </button>
                ) : (
                  <span style={{ fontSize: 11, fontWeight: 700, color: theme.text.secondary }}>
                    Full 13-mbira orchestra: M1–M13
                  </span>
                )}
              </div>
              <div
                data-testid="style-listen-voice"
                style={{
                  gridColumn: "1 / -1",
                  display: "flex",
                  flexDirection: "column",
                  gap: 12,
                  padding: "10px 12px",
                  borderRadius: 12,
                  background: theme.bg.subtle,
                  border: `1px solid ${theme.border.subtle}`,
                }}
              >
                <StyleClipPanel
                  artistStyle={artistStyle}
                  density={styleDensity}
                  notes={variationNotes}
                  onStyle={(id) => {
                    setArtistStyle(id);
                    const next = applyArtistStyleDensity(id, styleDensity);
                    setVariation((v) => ({ ...v, ...next, highPlayers: v.highPlayers }));
                    refreshMixIfPlaying();
                  }}
                  onDensity={(id) => {
                    setStyleDensity(id);
                    if (artistStyle) {
                      const next = applyArtistStyleDensity(artistStyle, id);
                      setVariation((v) => ({ ...v, density: next.density }));
                      refreshMixIfPlaying();
                    }
                  }}
                  onLaunchClip={(clip: ClipSetup) => {
                    const keepRoot = rootPitch;
                    handleSongChange(clip.songId as SongId);
                    setTuningId(clip.tuningId);
                    setRootPitch(keepRoot);
                    setArtistStyle(clip.artistStyle as ArtistStyleId);
                    setStyleDensity(clip.density);
                    const next = applyArtistStyleDensity(clip.artistStyle as ArtistStyleId, clip.density);
                    setVariation((v) => ({ ...v, ...next, highLines: clip.highLines }));
                    if (demoPlayingRef.current) refreshMixIfPlaying();
                  }}
                  onSaveNote={(id, note) => setVariationNotes(saveLocalNote(id, note))}
                />
                <LocalListenPanel
                  songs={SONG_LIST.map((song) => ({
                    id: song.id,
                    label: song.label,
                    prog: song.prog,
                    degrees: (SONG_CHORDS[song.id] ?? []).map((chord) => chord.chord),
                  }))}
                  tuningId={tuningId}
                  keyHz={keysForListenLayout(layout).map((spec) => ({
                    id: spec.id,
                    hz: listenFreq(tuning, rootPitch, spec.degree, spec.octave, traditionalCents).freq,
                  }))}
                  onApplyMatch={(match) => {
                    handleSongChange(match.songId as SongId);
                    setTuningId(match.tuningId);
                  }}
                />
                <label style={{ display: "inline-flex", alignItems: "center", gap: 8, fontSize: 12, fontWeight: 800 }}>
                  <input
                    type="checkbox"
                    data-testid="voice-control-toggle"
                    checked={voiceOn}
                    onChange={(event) => {
                      const on = event.target.checked;
                      setVoiceOn(on);
                      voiceRef.current?.stop();
                      voiceRef.current = null;
                      if (!on) return;
                      if (!speechRecognitionAvailable()) return;
                      voiceRef.current = startVoiceControl((action) => voiceActionRef.current(action));
                    }}
                  />
                  Voice control {speechRecognitionAvailable() ? "(play, stop, mute, change song)" : "(not available in this browser)"}
                </label>
                <div data-testid="phrase-variations" style={{ display: "flex", flexDirection: "column", gap: 6 }}>
                  <div style={{ fontSize: 12, fontWeight: 800 }}>One-hand phrase variations · new generated results</div>
                  <div style={{ fontSize: 11, color: theme.text.secondary }}>
                    Documented players often change one hand while the other keeps the song recognizable. These buttons are new generated variations, not transcriptions.
                  </div>
                  <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                    {([
                      ["substitute", "Substitute note"],
                      ["octave", "Octave shift"],
                      ["manual-swap", "Swap manuals"],
                      ["soften-bass", "Soften bass"],
                      ["shift-pulse", "Move one pulse"],
                    ] as Array<[PhraseVariationId, string]>).map(([id, label]) => (
                      <button
                        key={id}
                        type="button"
                        data-testid={`phrase-var-${id}`}
                        onClick={() => {
                          const base = buildSongSteps(songId, lessonStage === "off" ? "both" : lessonStage, "kushaura", phraseFilter);
                          const partner = buildSongSteps(songId, lessonStage === "off" ? "both" : lessonStage, "kutsinhira", phraseFilter);
                          const result = applyPhraseVariation(base, partner, Math.max(1, phraseFilter || 1), id, id === "substitute" || id === "octave" ? "right" : "left");
                          setPhraseVariationNote(result.label);
                          setWilliamLastAction(result.label);
                          phraseOverrideRef.current = result.steps;
                          refreshMixIfPlaying();
                        }}
                        style={{ padding: "5px 8px", borderRadius: 8, border: `1px solid ${theme.border.strong}`, background: theme.bg.elevated, color: theme.text.primary, fontSize: 11, fontWeight: 800, cursor: "pointer" }}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                  {phraseVariationNote ? <div data-testid="phrase-variation-label" style={{ fontSize: 11 }}>{phraseVariationNote}</div> : null}
                </div>
                <div data-testid="gradual-path" style={{ display: "flex", flexWrap: "wrap", gap: 8, alignItems: "center" }}>
                  <button
                    type="button"
                    data-testid="gradual-path-toggle"
                    aria-pressed={gradualOn}
                    onClick={() => {
                      setGradualOn((on) => !on);
                      setGradualStage("basic");
                    }}
                    style={{ padding: "6px 10px", borderRadius: 999, border: "1px solid #F59E0B", background: gradualOn ? "#B45309" : theme.bg.elevated, color: gradualOn ? "#FFFFFF" : theme.text.primary, fontSize: 12, fontWeight: 800, cursor: "pointer" }}
                  >
                    {gradualOn ? "Gradual path on" : "Gradual path"}
                  </button>
                  <span data-testid="gradual-path-stage" style={{ fontSize: 12 }}>{gradualStageLabel(gradualStage)}</span>
                  <label style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: 12, fontWeight: 700 }}>
                    <input type="checkbox" data-testid="touch-dynamics" checked={touchDynamics} onChange={(event) => setTouchDynamics(event.target.checked)} />
                    Subtle accents and softer notes
                  </label>
                </div>
                <div data-testid="variation-teaching-notes" style={{ fontSize: 12, lineHeight: 1.4, color: theme.text.secondary }}>
                  Teaching notes: Forward Kwenda’s public Nhemamusasa teaching keeps a steady left hand while the right hand changes. Mugove wekwa Chigwedere teaches Mahororo high notes gradually, phrase by phrase, and uses R9 only after the basic high keys. Gerd Grupe documents small one-hand changes before larger ones. These notes describe documented teaching examples; generated app variations are new.
                </div>
              </div>
              <div
                data-testid="william-auto-mixer"
                style={{
                  gridColumn: "1 / -1",
                  display: "flex",
                  flexDirection: "column",
                  gap: 10,
                  padding: "10px 12px",
                  borderRadius: 12,
                  background: theme.bg.subtle,
                  border: `1px solid ${williamFlow > 0 ? "#F59E0B" : theme.border.subtle}`,
                }}
              >
                <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
                  <span style={{ fontSize: 12, fontWeight: 800, color: theme.text.primary }}>Auto Mixer · one harmonious move at a time</span>
                  <div data-testid="bira-flow" style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: 6 }}>
                    <div style={{ display: "inline-flex", flexWrap: "wrap", alignItems: "center", justifyContent: "flex-end", gap: 6 }}>
                      <button
                        type="button"
                        data-testid="begin-bira"
                        aria-pressed={activeBiraFlow === "begin"}
                        aria-label="Begin Bira. Opens on M1 near 81 percent of the saved tempo, then M2, hosho, and the saved ensemble, easing to the saved BPM across full cycles. If playback is already running, it keeps the live groove. Click again to turn Begin Bira off."
                        title={activeBiraFlow === "begin" ? "Begin Bira is on. Click again to turn it off and restore the previous mix." : "Open like a bira: M1 solo near 85 BPM for a 105 BPM target, then M2, hosho, and the saved ensemble, with a smooth cycle-based climb to the saved BPM. If playback is already running, the live groove stays. Root stays locked."}
                        onClick={beginBiraFlow}
                        style={{
                          fontSize: 12,
                          fontWeight: 800,
                          padding: "7px 11px",
                          borderRadius: 999,
                          cursor: "pointer",
                          border: `1px solid ${activeBiraFlow === "begin" ? "#D9F99D" : "#8FA37A"}`,
                          background: activeBiraFlow === "begin" ? "#4D7C3A" : "#3F5A3A",
                          color: "#F3F0E4",
                          boxShadow: activeBiraFlow === "begin" ? "0 0 0 2px rgba(217, 249, 157, 0.45)" : "none",
                        }}
                      >
                        Begin Bira
                      </button>
                      <button
                        type="button"
                        data-testid="gently-fade"
                        aria-pressed={activeBiraFlow === "fade"}
                        aria-label="Gently Fade to Core. Playback keeps going and the root stays locked. Click again to turn Gently Fade off."
                        title={activeBiraFlow === "fade" ? "Gently Fade is on. Click again to turn it off and restore the previous mix." : "Fade M3–M13 back to the M1/M2 core, settle the Auto Mixer, and ease BPM back to the saved tempo."}
                        onClick={gentlyFadeToCore}
                        style={{
                          fontSize: 12,
                          fontWeight: 800,
                          padding: "7px 11px",
                          borderRadius: 999,
                          cursor: "pointer",
                          border: `1px solid ${activeBiraFlow === "fade" ? "#F6E8D4" : "#C4A574"}`,
                          background: activeBiraFlow === "fade" ? "#A8743A" : "#8A6232",
                          color: "#F6E8D4",
                          boxShadow: activeBiraFlow === "fade" ? "0 0 0 2px rgba(246, 232, 212, 0.35)" : "none",
                        }}
                      >
                        Gently Fade
                      </button>
                      <button
                        type="button"
                        data-testid="hard-return-to-core"
                        aria-label="Hard Return to Core. Keeps the current song, tuning, root, and BPM."
                        title="Immediately restore M1/M2 core, cancel any Bira Flow transition, and keep song, tuning, root, and saved BPM."
                        onClick={applyWilliamReturnToCore}
                        style={{
                          fontSize: 12,
                          fontWeight: 800,
                          padding: "7px 11px",
                          borderRadius: 999,
                          cursor: "pointer",
                          border: "1px solid #C4A574",
                          background: "#6B4F2A",
                          color: "#F6E8D4",
                        }}
                      >
                        Hard Return to Core
                      </button>
                      <button
                        type="button"
                        data-testid="finish-song"
                        aria-pressed={activeBiraFlow === "finish"}
                        aria-label="Finish Song. Slows and fades the cycle, then restores saved tempo and gains. Click again to turn Finish Song off."
                        title={activeBiraFlow === "finish" ? "Finish Song is on. Click again to turn it off and restore the previous mix." : "Peel back outer voices, ease the tempo down, let M1 ring out, then stop and restore saved BPM and gains."}
                        onClick={finishBiraSong}
                        style={{
                          fontSize: 12,
                          fontWeight: 800,
                          padding: "7px 11px",
                          borderRadius: 999,
                          cursor: "pointer",
                          border: `1px solid ${activeBiraFlow === "finish" ? "#D9F99D" : "#A3B18A"}`,
                          background: activeBiraFlow === "finish" ? "#5F7A4E" : "#4F6344",
                          color: "#F3F0E4",
                          boxShadow: activeBiraFlow === "finish" ? "0 0 0 2px rgba(217, 249, 157, 0.35)" : "none",
                        }}
                      >
                        Finish Song
                      </button>
                      <button
                        type="button"
                        data-testid="one-button-at-a-time"
                        onClick={applyWilliamRandomStep}
                        style={{
                          fontSize: 12,
                          fontWeight: 800,
                          padding: "7px 12px",
                          borderRadius: 999,
                          cursor: "pointer",
                          border: "1px solid #F59E0B",
                          background: "#B45309",
                          color: "#FFFFFF",
                        }}
                      >
                        One Button at a Time
                      </button>
                    </div>
                    {biraFlowLabel ? (
                      <span data-testid="bira-flow-label" style={{ fontSize: 11, fontWeight: 700, color: theme.text.secondary }}>
                        {biraFlowLabel}
                      </span>
                    ) : null}
                  </div>
                </div>
                <label
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 8,
                    fontSize: 12,
                    fontWeight: 800,
                    color: theme.text.primary,
                    cursor: "pointer",
                  }}
                >
                  <input
                    type="checkbox"
                    data-testid="vary-instruments"
                    checked={williamVaryInstruments}
                    onChange={(event) => applyWilliamVaryInstruments(event.target.checked)}
                  />
                  Vary Instruments
                  <span style={{ fontWeight: 600, color: theme.text.secondary }}>
                    {williamVaryInstruments ? "secondary voices may change sound" : "pure Mbira (With Buzzer)"}
                  </span>
                </label>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(132px, 1fr))", gap: 10 }}>
                  <RotaryKnob
                    id="circle-size"
                    label="Circle Size"
                    hint={`${williamCircle} mbira${williamCircle === 1 ? "" : "s"}`}
                    min={1}
                    max={13}
                    value={williamCircle}
                    accent="#F59E0B"
                    valueText={`${williamCircle} mbira${williamCircle === 1 ? "" : "s"}`}
                    onChange={applyWilliamCircle}
                    surface={theme.bg.elevated}
                    track={theme.bg.subtle}
                    text={theme.text.primary}
                    muted={theme.text.secondary}
                    border={theme.border.subtle}
                  />
                  <RotaryKnob
                    id="variation-dial"
                    label="Variation"
                    hint={`${williamVariation} · ${variationBandLabel(williamVariation)}`}
                    min={1}
                    max={100}
                    value={williamVariation}
                    accent="#A855F7"
                    valueText={`Variation ${williamVariation}, ${variationBandLabel(williamVariation)}`}
                    onChange={applyWilliamVariation}
                    surface={theme.bg.elevated}
                    track={theme.bg.subtle}
                    text={theme.text.primary}
                    muted={theme.text.secondary}
                    border={theme.border.subtle}
                  />
                  <RotaryKnob
                    id="go-low-high"
                    label="Go Low · Go High"
                    hint={goLowHighHint(williamGoLowHigh)}
                    min={-100}
                    max={100}
                    value={williamGoLowHigh}
                    accent="#38BDF8"
                    resetValue={0}
                    valueText={goLowHighHint(williamGoLowHigh)}
                    onChange={applyWilliamGoLowHigh}
                    surface={theme.bg.elevated}
                    track={theme.bg.subtle}
                    text={theme.text.primary}
                    muted={theme.text.secondary}
                    border={theme.border.subtle}
                  />
                  <RotaryKnob
                    id="gone-with-them"
                    label="Gone With Them"
                    hint={goneWithThemBandHint(williamFlow)}
                    min={0}
                    max={100}
                    value={williamFlow}
                    accent="#14B8A6"
                    resetValue={0}
                    valueText={`${williamFlow}, ${goneWithThemBandLabel(williamFlow)}`}
                    onChange={applyWilliamFlow}
                    surface={theme.bg.elevated}
                    track={theme.bg.subtle}
                    text={theme.text.primary}
                    muted={theme.text.secondary}
                    border={theme.border.subtle}
                  />
                </div>
                <BpmControls
                  bpm={demoBpm}
                  onChange={setDemoBpm}
                  compact
                  testId="bpm-auto-mixer"
                  theme={{
                    text: theme.text.primary,
                    muted: theme.text.secondary,
                    surface: theme.bg.elevated,
                    border: theme.border.strong,
                  }}
                />
                {williamLastAction ? (
                  <span data-testid="william-last-action" style={{ fontSize: 11, color: theme.text.secondary }}>
                    Last move · {williamLastAction}
                  </span>
                ) : null}
                <div
                  data-testid="combined-variations"
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    gap: 8,
                    paddingTop: 4,
                    borderTop: `1px solid ${theme.border.subtle}`,
                  }}
                >
                  <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 8 }}>
                    <div data-testid="spotlight-focus" style={{ display: "inline-flex", flexWrap: "wrap", alignItems: "center", gap: 4 }}>
                      {SPOTLIGHT_PILLS.map((pill) => {
                        const active = spotlightMode === pill.id;
                        const callTitle =
                          callDirection === "high-first"
                            ? "High calls, then Low answers. Hold freezes the current phase."
                            : "Low calls, then High answers. Hold freezes the current phase.";
                        return (
                          <span key={pill.id} style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
                            <button
                              type="button"
                              data-testid={pill.id === "high-lines" ? "high-lines" : `spotlight-${pill.id}`}
                              aria-pressed={active}
                              aria-label={
                                pill.id === "balanced"
                                  ? "Balanced. Normal mix following the four knobs."
                                  : active
                                    ? `${pill.label} is on. Click again to return to Balanced and restore the mix.`
                                    : pill.id === "call-response"
                                      ? `${pill.label}. ${callTitle}`
                                      : pill.label
                              }
                              title={
                                pill.id === "balanced"
                                  ? "Normal mix following the four knobs."
                                  : active
                                    ? `${pill.label} is on. Click again to return to Balanced and restore the mix.`
                                    : pill.id === "high-lines"
                                      ? "Singing high-line emphasis, capped at 2–3 high voices when 6+ are active."
                                      : pill.id === "bass-speak"
                                        ? "Ease high shimmer back and let a capped bass pair or trio carry the room."
                                        : callTitle
                              }
                              onClick={() => applySpotlightPill(pill.id)}
                              style={{
                                padding: "5px 9px",
                                borderRadius: 999,
                                border: `1px solid ${active ? "#C4A574" : theme.border.strong}`,
                                background: active ? "#6B4F2A" : theme.bg.elevated,
                                color: active ? "#F6E8D4" : theme.text.primary,
                                fontSize: 11,
                                fontWeight: 800,
                                cursor: "pointer",
                              }}
                            >
                              {pill.label}
                            </button>
                            {pill.id === "call-response" ? (
                              <button
                                type="button"
                                data-testid="call-response-direction"
                                aria-pressed={callDirection === "high-first"}
                                aria-label={
                                  callDirection === "high-first"
                                    ? "Call and Response direction: High to Low. Click to swap so Low calls and High answers."
                                    : "Call and Response direction: Low to High. Click to swap so High calls and Low answers."
                                }
                                title={
                                  callDirection === "high-first"
                                    ? "High calls, Low answers. Click to swap Call & Response order."
                                    : "Low calls, High answers. Click to swap Call & Response order."
                                }
                                onClick={toggleCallResponseDirection}
                                style={{
                                  display: "inline-flex",
                                  alignItems: "center",
                                  gap: 5,
                                  minHeight: 35,
                                  padding: "5px 9px",
                                  borderRadius: 999,
                                  border: `1px solid ${callDirection === "high-first" ? "#C4A574" : theme.border.strong}`,
                                  background: callDirection === "high-first" ? "#6B4F2A" : theme.bg.elevated,
                                  color: callDirection === "high-first" ? "#F6E8D4" : theme.text.primary,
                                  fontSize: 11,
                                  fontWeight: 800,
                                  cursor: "pointer",
                                }}
                              >
                                <svg
                                  aria-hidden="true"
                                  width="15"
                                  height="15"
                                  viewBox="0 0 16 16"
                                  style={{
                                    transform: callDirection === "high-first" ? "rotate(180deg)" : "rotate(0deg)",
                                    transition: "transform 0.2s ease",
                                  }}
                                >
                                  <path
                                    d="M3.2 6.1A5 5 0 0 1 12.4 4.4"
                                    fill="none"
                                    stroke="currentColor"
                                    strokeWidth="1.6"
                                    strokeLinecap="round"
                                  />
                                  <path d="M12.7 2.6v2.5H10.2" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
                                  <path
                                    d="M12.8 9.9A5 5 0 0 1 3.6 11.6"
                                    fill="none"
                                    stroke="currentColor"
                                    strokeWidth="1.6"
                                    strokeLinecap="round"
                                  />
                                  <path d="M3.3 13.4v-2.5H5.8" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
                                </svg>
                                {callDirection === "high-first" ? "High → Low" : "Low → High"}
                              </button>
                            ) : null}
                          </span>
                        );
                      })}
                    </div>
                    <button
                      type="button"
                      data-testid="hold-groove"
                      aria-pressed={holdGroove}
                      aria-label={holdGroove ? "Hold Groove on. Tap to resume automatic hopping." : "Hold Groove. Pause automatic Gone With Them hopping."}
                      title="Pause automatic Gone With Them hopping and Call & Response alternation. Playback and the root stay put."
                      onClick={() => {
                        setHoldGroove((on) => {
                          holdGrooveRef.current = !on;
                          return !on;
                        });
                      }}
                      style={{
                        minHeight: 36,
                        padding: "6px 10px",
                        borderRadius: 999,
                        border: holdGroove ? "2px solid #8FA37A" : `1px solid ${theme.border.strong}`,
                        background: holdGroove ? "#3F5A3A" : theme.bg.elevated,
                        color: holdGroove ? "#F3F0E4" : theme.text.primary,
                        fontSize: 12,
                        fontWeight: 800,
                        cursor: "pointer",
                      }}
                    >
                      {holdGroove ? "Holding" : "Hold Groove"}
                    </button>
                    <div data-high-players="true" style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 6 }}>
                      <span style={{ fontSize: 12, fontWeight: 700, color: theme.text.primary }}>High line players</span>
                      {(() => {
                        const order: HighLineSetting[] = ["auto", 1, 2, 3, 4];
                        const cur: HighLineSetting = variation.highPlayers ?? "auto";
                        const idx = Math.max(0, order.indexOf(cur));
                        const set = (next: HighLineSetting) => setVariation((v) => ({ ...v, highPlayers: next }));
                        const list = audibleMbiras();
                        const plan = planRoles(list, cur, variation.bass > 0 || variation.style === "bass", variation.highLines);
                        const shown = cur === "auto" ? "Auto" : String(cur);
                        const eff = plan.capped ? shown + " (" + plan.high + " playing)" : shown;
                        const btn = { width: 36, height: 36, borderRadius: 8, border: "1px solid " + theme.border.strong, background: theme.bg.elevated, color: theme.text.primary, fontSize: 18, fontWeight: 800, cursor: "pointer" } as const;
                        return (
                          <>
                            <button type="button" aria-label="Fewer high line players" disabled={idx === 0} onClick={() => set(order[Math.max(0, idx - 1)])} style={{ ...btn, opacity: idx === 0 ? 0.45 : 1 }}>−</button>
                            <span aria-live="polite" aria-label={"High line players: " + eff} style={{ minWidth: 72, textAlign: "center", fontSize: 12, fontWeight: 800, fontVariantNumeric: "tabular-nums", color: theme.text.primary }}>{eff}</span>
                            <button type="button" aria-label="More high line players" disabled={idx === order.length - 1} onClick={() => set(order[Math.min(order.length - 1, idx + 1)])} style={{ ...btn, opacity: idx === order.length - 1 ? 0.45 : 1 }}>+</button>
                          </>
                        );
                      })()}
                    </div>
                    <button
                      type="button"
                      data-testid="set-beat-core"
                      onClick={setBeatCore}
                      title="Restore the song's written 48-pulse set beat. Tempo stays on the BPM controls."
                      style={{
                        minHeight: 36,
                        padding: "6px 10px",
                        borderRadius: 8,
                        border: `1px solid ${theme.border.strong}`,
                        background: theme.bg.elevated,
                        color: theme.text.primary,
                        fontSize: 12,
                        fontWeight: 700,
                        cursor: "pointer",
                      }}
                    >
                      Set Beat · Core
                    </button>
                  </div>
                  <span style={{ fontSize: 11, color: theme.text.secondary }}>
                    {(() => {
                      const labels = variationIsNeutral(variation)
                        ? ["Core (Standard)"]
                        : variationPlan(variation).map((p) => p.label);
                      const c = demoPlaying ? ((variationCycleNow % labels.length) + labels.length) % labels.length : 0;
                      return `Set beat stays on ${SONG_LIST.find((x) => x.id === songId)?.label ?? "the song"} · Cycle ${c + 1} · ${labels[c]}`;
                    })()}
                  </span>
                  <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                    {VARIATION_STYLE_OPTIONS.map((o) => {
                      const active = variation.style === o.value;
                      return (
                        <button
                          key={o.value}
                          type="button"
                          onClick={() => {
                            setVariationCycleNow(0);
                            setVariation((v) => ({ ...v, style: o.value }));
                          }}
                          style={{
                            padding: "5px 10px",
                            borderRadius: 999,
                            border: `1px solid ${active ? "#0891B2" : theme.border.strong}`,
                            background: active ? "#0891B2" : theme.bg.elevated,
                            color: active ? "#FFFFFF" : theme.text.primary,
                            fontSize: 12,
                            fontWeight: 700,
                            cursor: "pointer",
                          }}
                        >
                          {o.label}
                        </button>
                      );
                    })}
                  </div>
                  <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))", gap: 8 }}>
                    {(
                      [
                        { key: "bass", label: "Bass variation", value: variation.bass },
                        { key: "high", label: "High-line variation", value: variation.high },
                        { key: "density", label: "Interlock density", value: variation.density },
                      ] as Array<{ key: "bass" | "high" | "density"; label: string; value: number }>
                    ).map((sl) => (
                      <label key={sl.key} style={{ display: "flex", flexDirection: "column", gap: 2, fontSize: 12, fontWeight: 700, color: theme.text.primary }}>
                        <span style={{ display: "flex", justifyContent: "space-between" }}>
                          <span>{sl.label}</span>
                          <span>{sl.value}%</span>
                        </span>
                        <PercentSlider
                          min={0}
                          max={100}
                          step={5}
                          value={sl.value}
                          aria-label={sl.label}
                          onChange={(val) => {
                            setVariation((v) => ({ ...v, [sl.key]: val }));
                          }}
                          accentColor="#0891B2"
                          height={88}
                        />
                      </label>
                    ))}
                  </div>
                  <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 10 }}>
                    <Toggle
                      label="Cycle evolution (vary each pass)"
                      value={variation.evolve}
                      onChange={(val: boolean) => {
                        setVariationCycleNow(0);
                        setVariation((v) => ({ ...v, evolve: val }));
                      }}
                    />
                    <label style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: 12, fontWeight: 700, color: theme.text.primary }}>
                      Change every
                      <select
                        value={String(variation.every)}
                        aria-label="Cycles per variation"
                        onChange={(e: { target: { value: string } }) => {
                          const n = Number(e.target.value);
                          setVariationCycleNow(0);
                          setVariation((v) => ({ ...v, every: n === 1 ? 1 : n === 4 ? 4 : 2 }));
                        }}
                        style={{ padding: "4px 6px", borderRadius: 6, border: `1px solid ${theme.border.strong}`, background: theme.bg.elevated, color: theme.text.primary }}
                      >
                        <option value="1">1 cycle</option>
                        <option value="2">2 cycles</option>
                        <option value="4">4 cycles</option>
                      </select>
                    </label>
                  </div>
                  <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                    {TARGETED_ACTIONS.filter((action) => williamVaryInstruments || action.id !== "vary-instrument").map((action) => (
                      <button
                        key={action.id}
                        type="button"
                        data-testid={`william-action-${action.id}`}
                        onClick={() => applyWilliamTargeted(action.id)}
                        title={action.detail}
                        style={{
                          fontSize: 11,
                          fontWeight: 700,
                          padding: "5px 8px",
                          borderRadius: 8,
                          cursor: "pointer",
                          border: `1px solid ${theme.border.strong}`,
                          background: theme.bg.elevated,
                          color: theme.text.primary,
                        }}
                      >
                        {action.label}
                      </button>
                    ))}
                  </div>
                  <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                    {WILLIAM_PRESETS.map((preset) => (
                      <button
                        key={preset.id}
                        type="button"
                        data-testid={`william-preset-${preset.id}`}
                        onClick={() => applyWilliamPreset(preset.id)}
                        title={preset.summary}
                        style={{
                          fontSize: 11,
                          fontWeight: 700,
                          padding: "5px 8px",
                          borderRadius: 8,
                          cursor: "pointer",
                          border: `1px solid ${theme.border.subtle}`,
                          background: "transparent",
                          color: theme.text.secondary,
                        }}
                      >
                        {preset.capturedAt} · {preset.title}
                      </button>
                    ))}
                  </div>
                  <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                    <button
                      type="button"
                      onClick={() => {
                        const live = buildShareState("");
                        setWilliamSnapshots(saveWilliamSnapshot(williamLastAction || "Live snapshot", live));
                      }}
                      style={{
                        fontSize: 11,
                        fontWeight: 700,
                        padding: "5px 8px",
                        borderRadius: 8,
                        cursor: "pointer",
                        border: `1px solid ${theme.border.strong}`,
                        background: theme.bg.elevated,
                        color: theme.text.primary,
                      }}
                    >
                      Save live snapshot
                    </button>
                    {williamSnapshots.map((snap) => (
                      <span key={snap.id} style={{ display: "inline-flex", gap: 4 }}>
                        <button
                          type="button"
                          onClick={() => {
                            const live = buildShareState("");
                            applyWilliamMix({ ...rebaseMixOntoLiveAnchor(snapshotState(snap), live), referenceHz: live.referenceHz }, snap.title);
                          }}
                          style={{
                            fontSize: 11,
                            padding: "5px 8px",
                            borderRadius: 8,
                            cursor: "pointer",
                            border: `1px solid ${theme.border.subtle}`,
                            background: theme.bg.elevated,
                            color: theme.text.primary,
                          }}
                        >
                          {snap.title}
                        </button>
                        <button
                          type="button"
                          aria-label={`Delete ${snap.title}`}
                          onClick={() => setWilliamSnapshots(deleteWilliamSnapshot(snap.id))}
                          style={{
                            fontSize: 11,
                            padding: "5px 7px",
                            borderRadius: 8,
                            cursor: "pointer",
                            border: `1px solid ${theme.border.subtle}`,
                            background: "transparent",
                            color: theme.text.secondary,
                          }}
                        >
                          ×
                        </button>
                      </span>
                    ))}
                  </div>
                </div>
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: 12, fontWeight: 700, gap: 6 }}>
                  <span style={{ color: "#F59E0B" }}>M1 · Kushaura</span>{roleLabels()[1] && <span data-role-label="1" style={{ marginLeft: 6, fontSize: 9, fontWeight: 800, padding: "1px 5px", borderRadius: 6, border: "1px solid " + theme.border.subtle, color: theme.text.secondary, whiteSpace: "nowrap" }}>{roleLabels()[1]}</span>}
                  <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                    <span style={{ fontSize: 11, color: theme.text.secondary, minWidth: 32, textAlign: "right" }}>
                      {kushauraVol > 0 ? `${kushauraVol}%` : "Off"}
                    </span>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={kushauraVol > 0}
                      aria-label="Toggle M1 Kushaura"
                      onClick={() =>
                        applyMixerUpdate(kushauraVol > 0 ? 0 : 100, kutsinhiraVol, hoshoVol)
                      }
                      style={{
                        position: "relative",
                        width: 42,
                        height: 22,
                        borderRadius: 999,
                        border: "1px solid #F59E0B",
                        background: kushauraVol > 0 ? "#D97706" : theme.bg.subtle,
                        cursor: "pointer",
                        padding: 0,
                        transition: "background 0.15s ease",
                      }}
                    >
                      <span
                        style={{
                          position: "absolute",
                          top: 2,
                          left: kushauraVol > 0 ? 22 : 2,
                          width: 16,
                          height: 16,
                          borderRadius: "50%",
                          background: "#FFFFFF",
                          boxShadow: "0 1px 3px rgba(0,0,0,0.35)",
                          transition: "left 0.15s ease",
                        }}
                      />
                    </button>
                  </div>
                </div>
                <PercentSlider
                  aria-label="M1 Kushaura volume"
                  min={0}
                  max={100}
                  step={5}
                  value={kushauraVol}
                  onChange={(next) => applyMixerUpdate(next, kutsinhiraVol, hoshoVol)}
                  accentColor="#F59E0B"
                />
                <div
                  style={{
                    fontSize: 10,
                    fontWeight: 700,
                    color: theme.text.secondary,
                    padding: "3px 6px",
                    borderRadius: 6,
                    background: theme.bg.subtle,
                    border: `1px solid ${theme.border.subtle}`,
                  }}
                >
                  {rootPitch} {tuning.label.split(" (")[0]} ·{" "}
                  {SONG_LIST.find((x) => x.id === songId)?.label ?? songId} ({SONG_LIST.find((x) => x.id === songId)?.prog ?? ""})
                </div>
                <select
                  aria-label="Mbira 1 Part / Role"
                  value={part1}
                  onChange={(e) => {
                    setPart1(e.target.value as OrchestraPart);
                  }}
                  style={{
                    width: "100%",
                    fontSize: 11,
                    padding: "3px 5px",
                    borderRadius: 6,
                    background: theme.bg.subtle,
                    color: theme.text.primary,
                    border: `1px solid ${theme.border.strong}`,
                  }}
                >
                  {ORCHESTRA_PART_OPTIONS.map((p) => (
                    <option key={p.value} value={p.value}>
                      {p.label}
                    </option>
                  ))}
                </select>
                <select
                  aria-label="Mbira 1 Instrument Sound"
                  value={voice1}
                  onChange={(e) => {
                    const nextV1 = e.target.value as InstrumentVoice;
                    setVoice1(nextV1);
                    setBuzzOn((b) => buzzAfterVoiceChange(nextV1, b));
                    if (demoPlaying) {
                      startSongWav(lessonStage, loudness, kushauraVol, kutsinhiraVol, hoshoVol, tuning2, rootPitch2, nextV1, voice2);
                    }
                  }}
                  style={{
                    width: "100%",
                    fontSize: 11,
                    padding: "3px 5px",
                    borderRadius: 6,
                    background: theme.bg.subtle,
                    color: theme.text.primary,
                    border: `1px solid ${theme.border.strong}`,
                  }}
                >
                  {INSTRUMENT_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      Sound: {opt.label}
                    </option>
                  ))}
                </select>
              </div>

              <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: 12, fontWeight: 700, gap: 6 }}>
                  <span style={{ color: "#A855F7" }}>M2 · Kutsinhira</span>{roleLabels()[2] && <span data-role-label="2" style={{ marginLeft: 6, fontSize: 9, fontWeight: 800, padding: "1px 5px", borderRadius: 6, border: "1px solid " + theme.border.subtle, color: theme.text.secondary, whiteSpace: "nowrap" }}>{roleLabels()[2]}</span>}
                  <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                    <span style={{ fontSize: 11, color: theme.text.secondary, minWidth: 32, textAlign: "right" }}>
                      {kutsinhiraVol > 0 ? `${kutsinhiraVol}%` : "Off"}
                    </span>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={kutsinhiraVol > 0}
                      aria-label="Toggle M2 Kutsinhira"
                      onClick={() =>
                        applyMixerUpdate(kushauraVol, kutsinhiraVol > 0 ? 0 : 85, hoshoVol)
                      }
                      style={{
                        position: "relative",
                        width: 42,
                        height: 22,
                        borderRadius: 999,
                        border: "1px solid #A855F7",
                        background: kutsinhiraVol > 0 ? "#7C3AED" : theme.bg.subtle,
                        cursor: "pointer",
                        padding: 0,
                        transition: "background 0.15s ease",
                      }}
                    >
                      <span
                        style={{
                          position: "absolute",
                          top: 2,
                          left: kutsinhiraVol > 0 ? 22 : 2,
                          width: 16,
                          height: 16,
                          borderRadius: "50%",
                          background: "#FFFFFF",
                          boxShadow: "0 1px 3px rgba(0,0,0,0.35)",
                          transition: "left 0.15s ease",
                        }}
                      />
                    </button>
                  </div>
                </div>
                <PercentSlider
                  aria-label="M2 Kutsinhira volume"
                  min={0}
                  max={100}
                  step={5}
                  value={kutsinhiraVol}
                  onChange={(next) => applyMixerUpdate(kushauraVol, next, hoshoVol)}
                  accentColor="#A855F7"
                />
                <div style={{ display: "flex", gap: 4, marginTop: 2 }}>
                  <select
                    aria-label="Mbira 2 Tuning"
                    value={tuning2Id}
                    onChange={(e) => setTuning2Id(e.target.value)}
                    style={{
                      flex: 1,
                      minWidth: 0,
                      fontSize: 11,
                      padding: "2px 4px",
                      borderRadius: 6,
                      background: theme.bg.subtle,
                      color: theme.text.primary,
                      border: `1px solid ${theme.border.strong}`,
                    }}
                  >
                    {partnerTuningOptions(tuning, rootPitch).map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.label.split(" (")[0]}
                      </option>
                    ))}
                  </select>
                  <select
                    aria-label="Mbira 2 Root Pitch"
                    value={rootPitch2}
                    onChange={(e) => setRootPitch2(e.target.value)}
                    style={{
                      width: 56,
                      fontSize: 11,
                      padding: "2px 4px",
                      borderRadius: 6,
                      background: theme.bg.subtle,
                      color: theme.text.primary,
                      border: `1px solid ${theme.border.strong}`,
                    }}
                  >
                    {ROOT_OPTIONS.filter((r) => compatibleRoots(tuning2, tuning, rootPitch).includes(r.value)).map((r) => (
                      <option key={r.value} value={r.value}>
                        {r.value}
                      </option>
                    ))}
                  </select>
                </div>
                <select
                  aria-label="Mbira 2 Song (Cross-Tuning Interlock)"
                  value={linkSong2 ? songId : song2Id}
                  onChange={(e) => {
                    const nextS2 = e.target.value as SongId;
                    setLinkSong2(false);
                    setSong2Id(nextS2);
                    if (demoPlaying) {
                      startSongWav(
                        lessonStage,
                        loudness,
                        kushauraVol,
                        kutsinhiraVol,
                        hoshoVol,
                        tuning2,
                        rootPitch2,
                        voice1,
                        voice2,
                        nextS2
                      );
                    }
                  }}
                  style={{
                    width: "100%",
                    fontSize: 11,
                    padding: "3px 5px",
                    borderRadius: 6,
                    background: theme.bg.subtle,
                    color: theme.text.primary,
                    border: `1px solid ${theme.border.strong}`,
                  }}
                >
                  {compatibleSongsForPartner(songId, tuning, rootPitch, tuning2, rootPitch2).map((s) => (
                    <option key={s.id} value={s.id}>
                      M2 Song: {s.label} ({s.prog})
                    </option>
                  ))}
                </select>
                <select
                  aria-label="Mbira 2 Part / Role"
                  value={part2}
                  onChange={(e) => {
                    setPart2(e.target.value as OrchestraPart);
                  }}
                  style={{
                    width: "100%",
                    fontSize: 11,
                    padding: "3px 5px",
                    borderRadius: 6,
                    background: theme.bg.subtle,
                    color: theme.text.primary,
                    border: `1px solid ${theme.border.strong}`,
                  }}
                >
                  {ORCHESTRA_PART_OPTIONS.map((p) => (
                    <option key={p.value} value={p.value}>
                      {p.label}
                    </option>
                  ))}
                </select>
                <select
                  aria-label="Mbira 2 Instrument Sound"
                  value={voice2}
                  onChange={(e) => {
                    const nextV2 = e.target.value as InstrumentVoice;
                    setVoice2(nextV2);
                    setBuzzOn((b) => buzzAfterVoiceChange(nextV2, b));
                    if (demoPlaying) {
                      startSongWav(lessonStage, loudness, kushauraVol, kutsinhiraVol, hoshoVol, tuning2, rootPitch2, voice1, nextV2);
                    }
                  }}
                  style={{
                    width: "100%",
                    fontSize: 11,
                    padding: "3px 5px",
                    borderRadius: 6,
                    background: theme.bg.subtle,
                    color: theme.text.primary,
                    border: `1px solid ${theme.border.strong}`,
                  }}
                >
                  {INSTRUMENT_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      Sound: {opt.label}
                    </option>
                  ))}
                </select>
              </div>

              {m3Added && (
              <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: 12, fontWeight: 700, gap: 6 }}>
                  <span style={{ color: "#0EA5E9" }}>M3 · Duriro (Mid)</span>{roleLabels()[3] && <span data-role-label="3" style={{ marginLeft: 6, fontSize: 9, fontWeight: 800, padding: "1px 5px", borderRadius: 6, border: "1px solid " + theme.border.subtle, color: theme.text.secondary, whiteSpace: "nowrap" }}>{roleLabels()[3]}</span>}
                  <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                    <span style={{ fontSize: 11, color: theme.text.secondary, minWidth: 32, textAlign: "right" }}>
                      {m3Vol > 0 ? `${m3Vol}%` : "Off"}
                    </span>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={m3Vol > 0}
                      aria-label="Toggle M3 · Duriro (Mid)"
                      onClick={() => updateOrchVol(3, m3Vol > 0 ? 0 : 80)}
                      style={{
                        position: "relative",
                        width: 42,
                        height: 22,
                        borderRadius: 999,
                        border: "1px solid #0EA5E9",
                        background: m3Vol > 0 ? "#0284C7" : theme.bg.subtle,
                        cursor: "pointer",
                        padding: 0,
                        transition: "background 0.15s ease",
                      }}
                    >
                      <span
                        style={{
                          position: "absolute",
                          top: 2,
                          left: m3Vol > 0 ? 22 : 2,
                          width: 16,
                          height: 16,
                          borderRadius: "50%",
                          background: "#FFFFFF",
                          boxShadow: "0 1px 3px rgba(0,0,0,0.35)",
                          transition: "left 0.15s ease",
                        }}
                      />
                    </button>
                  </div>
                </div>
                <PercentSlider
                  aria-label="M3 volume"
                  min={0}
                  max={100}
                  step={5}
                  value={m3Vol}
                  onChange={(next) => updateOrchVol(3, next)}
                  accentColor="#0EA5E9"
                />
                <div style={{ display: "flex", gap: 4, marginTop: 2 }}>
                  <select
                    aria-label="Mbira 3 Tuning"
                    value={tuning3Id}
                    onChange={(e) => {
                      const id = e.target.value;
                      setTuning3Id(id);
                      orchRef.current = { ...orchRef.current, t3: findTuning(id) };
                      refreshMixIfPlaying();
                    }}
                    style={{
                      flex: 1,
                      minWidth: 0,
                      fontSize: 11,
                      padding: "2px 4px",
                      borderRadius: 6,
                      background: theme.bg.subtle,
                      color: theme.text.primary,
                      border: `1px solid ${theme.border.strong}`,
                    }}
                  >
                    {partnerTuningOptions(tuning, rootPitch).map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.label.split(" (")[0]}
                      </option>
                    ))}
                  </select>
                  <select
                    aria-label="Mbira 3 Root Pitch"
                    value={rootPitch3}
                    onChange={(e) => {
                      const r = e.target.value;
                      setRootPitch3(r);
                      orchRef.current = { ...orchRef.current, r3: r };
                      refreshMixIfPlaying();
                    }}
                    style={{
                      width: 56,
                      fontSize: 11,
                      padding: "2px 4px",
                      borderRadius: 6,
                      background: theme.bg.subtle,
                      color: theme.text.primary,
                      border: `1px solid ${theme.border.strong}`,
                    }}
                  >
                    {ROOT_OPTIONS.filter((r) => compatibleRoots(tuning3, tuning, rootPitch).includes(r.value)).map((r) => (
                      <option key={r.value} value={r.value}>
                        {r.value}
                      </option>
                    ))}
                  </select>
                  <select
                    aria-label="Mbira 3 Register"
                    value={reg3}
                    onChange={(e) => {
                      const g = Number(e.target.value);
                      setReg3(g);
                      orchRef.current = { ...orchRef.current, reg3: g };
                      refreshMixIfPlaying();
                    }}
                    style={{
                      width: 92,
                      fontSize: 11,
                      padding: "2px 4px",
                      borderRadius: 6,
                      background: theme.bg.subtle,
                      color: theme.text.primary,
                      border: `1px solid ${theme.border.strong}`,
                    }}
                  >
                    {REGISTER_OPTIONS.map((g) => (
                      <option key={g.value} value={g.value}>
                        {g.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div style={{ display: "flex", gap: 4 }}>
                  <select
                    aria-label="Mbira 3 Song"
                    value={linkSong3 ? songId : song3Id}
                    onChange={(e) => {
                      const s = e.target.value as SongId;
                      setLinkSong3(false);
                      setSong3Id(s);
                      orchRef.current = { ...orchRef.current, link3: false, s3: s };
                      refreshMixIfPlaying();
                    }}
                    style={{
                      flex: 1,
                      minWidth: 0,
                      fontSize: 11,
                      padding: "2px 4px",
                      borderRadius: 6,
                      background: theme.bg.subtle,
                      color: theme.text.primary,
                      border: `1px solid ${theme.border.strong}`,
                    }}
                  >
                    {compatibleSongsForPartner(songId, tuning, rootPitch, tuning3, rootPitch3).map((s) => (
                      <option key={s.id} value={s.id}>
                        M3 Song: {s.label} ({s.prog})
                      </option>
                    ))}
                  </select>
                  <select
                    aria-label="Mbira 3 Part"
                    value={part3}
                    onChange={(e) => {
                      const p = e.target.value as OrchestraPart;
                      setPart3(p);
                      orchRef.current = { ...orchRef.current, p3: p };
                      refreshMixIfPlaying();
                    }}
                    style={{
                      flex: 1,
                      minWidth: 0,
                      fontSize: 11,
                      padding: "2px 4px",
                      borderRadius: 6,
                      background: theme.bg.subtle,
                      color: theme.text.primary,
                      border: `1px solid ${theme.border.strong}`,
                    }}
                  >
                    {ORCHESTRA_PART_OPTIONS.map((p) => (
                      <option key={p.value} value={p.value}>
                        {p.label}
                      </option>
                    ))}
                  </select>
                </div>
                <select
                  aria-label="Mbira 3 Instrument Sound"
                  value={voice3}
                  onChange={(e) => {
                    const v = e.target.value as InstrumentVoice;
                    setVoice3(v);
                    setBuzzOn((b) => buzzAfterVoiceChange(v, b));
                    orchRef.current = { ...orchRef.current, v3: v };
                    refreshMixIfPlaying();
                  }}
                  style={{
                    width: "100%",
                    fontSize: 11,
                    padding: "3px 5px",
                    borderRadius: 6,
                    background: theme.bg.subtle,
                    color: theme.text.primary,
                    border: `1px solid ${theme.border.strong}`,
                  }}
                >
                  {INSTRUMENT_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      Sound: {opt.label}
                    </option>
                  ))}
                </select>
                <div style={{ display: "flex", gap: 4 }}>
                  <button
                    type="button"
                    onClick={() => handleFocusMbira(3)}
                    style={{
                      flex: 1,
                      fontSize: 11,
                      fontWeight: 700,
                      padding: "3px 6px",
                      borderRadius: 6,
                      cursor: "pointer",
                      border: "1px solid #0EA5E9",
                      background: focusMbira === 3 ? "#0EA5E9" : theme.bg.subtle,
                      color: focusMbira === 3 ? "#FFFFFF" : "#0EA5E9",
                    }}
                  >
                    {focusMbira === 3 ? "Playing on board" : "Play on board"}
                  </button>
                  <button
                    type="button"
                    aria-label="Remove Mbira 3"
                    onClick={() => handleRemoveMbira(3)}
                    style={{
                      fontSize: 11,
                      padding: "3px 8px",
                      borderRadius: 6,
                      cursor: "pointer",
                      border: `1px solid ${theme.border.strong}`,
                      background: "transparent",
                      color: theme.text.secondary,
                    }}
                  >
                    Remove
                  </button>
                </div>
              </div>
              )}
              {m4Added && (
              <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: 12, fontWeight: 700, gap: 6 }}>
                  <span style={{ color: "#F43F5E" }}>M4 · Dongonda (Bass)</span>{roleLabels()[4] && <span data-role-label="4" style={{ marginLeft: 6, fontSize: 9, fontWeight: 800, padding: "1px 5px", borderRadius: 6, border: "1px solid " + theme.border.subtle, color: theme.text.secondary, whiteSpace: "nowrap" }}>{roleLabels()[4]}</span>}
                  <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                    <span style={{ fontSize: 11, color: theme.text.secondary, minWidth: 32, textAlign: "right" }}>
                      {m4Vol > 0 ? `${m4Vol}%` : "Off"}
                    </span>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={m4Vol > 0}
                      aria-label="Toggle M4 · Dongonda (Bass)"
                      onClick={() => updateOrchVol(4, m4Vol > 0 ? 0 : 75)}
                      style={{
                        position: "relative",
                        width: 42,
                        height: 22,
                        borderRadius: 999,
                        border: "1px solid #F43F5E",
                        background: m4Vol > 0 ? "#E11D48" : theme.bg.subtle,
                        cursor: "pointer",
                        padding: 0,
                        transition: "background 0.15s ease",
                      }}
                    >
                      <span
                        style={{
                          position: "absolute",
                          top: 2,
                          left: m4Vol > 0 ? 22 : 2,
                          width: 16,
                          height: 16,
                          borderRadius: "50%",
                          background: "#FFFFFF",
                          boxShadow: "0 1px 3px rgba(0,0,0,0.35)",
                          transition: "left 0.15s ease",
                        }}
                      />
                    </button>
                  </div>
                </div>
                <PercentSlider
                  aria-label="M4 volume"
                  min={0}
                  max={100}
                  step={5}
                  value={m4Vol}
                  onChange={(next) => updateOrchVol(4, next)}
                  accentColor="#F43F5E"
                />
                <div style={{ display: "flex", gap: 4, marginTop: 2 }}>
                  <select
                    aria-label="Mbira 4 Tuning"
                    value={tuning4Id}
                    onChange={(e) => {
                      const id = e.target.value;
                      setTuning4Id(id);
                      orchRef.current = { ...orchRef.current, t4: findTuning(id) };
                      refreshMixIfPlaying();
                    }}
                    style={{
                      flex: 1,
                      minWidth: 0,
                      fontSize: 11,
                      padding: "2px 4px",
                      borderRadius: 6,
                      background: theme.bg.subtle,
                      color: theme.text.primary,
                      border: `1px solid ${theme.border.strong}`,
                    }}
                  >
                    {partnerTuningOptions(tuning, rootPitch).map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.label.split(" (")[0]}
                      </option>
                    ))}
                  </select>
                  <select
                    aria-label="Mbira 4 Root Pitch"
                    value={rootPitch4}
                    onChange={(e) => {
                      const r = e.target.value;
                      setRootPitch4(r);
                      orchRef.current = { ...orchRef.current, r4: r };
                      refreshMixIfPlaying();
                    }}
                    style={{
                      width: 56,
                      fontSize: 11,
                      padding: "2px 4px",
                      borderRadius: 6,
                      background: theme.bg.subtle,
                      color: theme.text.primary,
                      border: `1px solid ${theme.border.strong}`,
                    }}
                  >
                    {ROOT_OPTIONS.filter((r) => compatibleRoots(tuning4, tuning, rootPitch).includes(r.value)).map((r) => (
                      <option key={r.value} value={r.value}>
                        {r.value}
                      </option>
                    ))}
                  </select>
                  <select
                    aria-label="Mbira 4 Register"
                    value={reg4}
                    onChange={(e) => {
                      const g = Number(e.target.value);
                      setReg4(g);
                      orchRef.current = { ...orchRef.current, reg4: g };
                      refreshMixIfPlaying();
                    }}
                    style={{
                      width: 92,
                      fontSize: 11,
                      padding: "2px 4px",
                      borderRadius: 6,
                      background: theme.bg.subtle,
                      color: theme.text.primary,
                      border: `1px solid ${theme.border.strong}`,
                    }}
                  >
                    {REGISTER_OPTIONS.map((g) => (
                      <option key={g.value} value={g.value}>
                        {g.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div style={{ display: "flex", gap: 4 }}>
                  <select
                    aria-label="Mbira 4 Song"
                    value={linkSong4 ? songId : song4Id}
                    onChange={(e) => {
                      const s = e.target.value as SongId;
                      setLinkSong4(false);
                      setSong4Id(s);
                      orchRef.current = { ...orchRef.current, link4: false, s4: s };
                      refreshMixIfPlaying();
                    }}
                    style={{
                      flex: 1,
                      minWidth: 0,
                      fontSize: 11,
                      padding: "2px 4px",
                      borderRadius: 6,
                      background: theme.bg.subtle,
                      color: theme.text.primary,
                      border: `1px solid ${theme.border.strong}`,
                    }}
                  >
                    {compatibleSongsForPartner(songId, tuning, rootPitch, tuning4, rootPitch4).map((s) => (
                      <option key={s.id} value={s.id}>
                        M4 Song: {s.label} ({s.prog})
                      </option>
                    ))}
                  </select>
                  <select
                    aria-label="Mbira 4 Part"
                    value={part4}
                    onChange={(e) => {
                      const p = e.target.value as OrchestraPart;
                      setPart4(p);
                      orchRef.current = { ...orchRef.current, p4: p };
                      refreshMixIfPlaying();
                    }}
                    style={{
                      flex: 1,
                      minWidth: 0,
                      fontSize: 11,
                      padding: "2px 4px",
                      borderRadius: 6,
                      background: theme.bg.subtle,
                      color: theme.text.primary,
                      border: `1px solid ${theme.border.strong}`,
                    }}
                  >
                    {ORCHESTRA_PART_OPTIONS.map((p) => (
                      <option key={p.value} value={p.value}>
                        {p.label}
                      </option>
                    ))}
                  </select>
                </div>
                <select
                  aria-label="Mbira 4 Instrument Sound"
                  value={voice4}
                  onChange={(e) => {
                    const v = e.target.value as InstrumentVoice;
                    setVoice4(v);
                    setBuzzOn((b) => buzzAfterVoiceChange(v, b));
                    orchRef.current = { ...orchRef.current, v4: v };
                    refreshMixIfPlaying();
                  }}
                  style={{
                    width: "100%",
                    fontSize: 11,
                    padding: "3px 5px",
                    borderRadius: 6,
                    background: theme.bg.subtle,
                    color: theme.text.primary,
                    border: `1px solid ${theme.border.strong}`,
                  }}
                >
                  {INSTRUMENT_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      Sound: {opt.label}
                    </option>
                  ))}
                </select>
                <div style={{ display: "flex", gap: 4 }}>
                  <button
                    type="button"
                    onClick={() => handleFocusMbira(4)}
                    style={{
                      flex: 1,
                      fontSize: 11,
                      fontWeight: 700,
                      padding: "3px 6px",
                      borderRadius: 6,
                      cursor: "pointer",
                      border: "1px solid #F43F5E",
                      background: focusMbira === 4 ? "#F43F5E" : theme.bg.subtle,
                      color: focusMbira === 4 ? "#FFFFFF" : "#F43F5E",
                    }}
                  >
                    {focusMbira === 4 ? "Playing on board" : "Play on board"}
                  </button>
                  <button
                    type="button"
                    aria-label="Remove Mbira 4"
                    onClick={() => handleRemoveMbira(4)}
                    style={{
                      fontSize: 11,
                      padding: "3px 8px",
                      borderRadius: 6,
                      cursor: "pointer",
                      border: `1px solid ${theme.border.strong}`,
                      background: "transparent",
                      color: theme.text.secondary,
                    }}
                  >
                    Remove
                  </button>
                </div>
              </div>
              )}
              {EXTRA_SLOTS.map((n) => {
                const c = extras[n];
                if (!c.added) return null;
                const col = SLOT_COLORS[n];
                const tN = TUNINGS.find((x) => x.id === c.tuningId) ?? TUNINGS[0];
                return (
                  <div key={`mix-${n}`} style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: 12, fontWeight: 700, gap: 6 }}>
                      <span style={{ color: col }}>M{n} · {PART_SHORT[c.part]}</span>{roleLabels()[n] && <span data-role-label={n} style={{ marginLeft: 6, fontSize: 9, fontWeight: 800, padding: "1px 5px", borderRadius: 6, border: "1px solid " + theme.border.subtle, color: theme.text.secondary, whiteSpace: "nowrap" }}>{roleLabels()[n]}</span>}
                      <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                        <span style={{ fontSize: 11, color: theme.text.secondary, minWidth: 32, textAlign: "right" }}>
                          {c.vol > 0 ? `${c.vol}%` : "Off"}
                        </span>
                        <button
                          type="button"
                          role="switch"
                          aria-checked={c.vol > 0}
                          aria-label={`Toggle M${n}`}
                          onClick={() => toggleSlotOn(n)}
                          style={{
                            position: "relative",
                            width: 42,
                            height: 22,
                            borderRadius: 999,
                            border: `1px solid ${col}`,
                            background: c.vol > 0 ? SLOT_COLORS_DARK[n] : theme.bg.subtle,
                            cursor: "pointer",
                            padding: 0,
                          }}
                        >
                          <span
                            style={{
                              position: "absolute",
                              top: 2,
                              left: c.vol > 0 ? 22 : 2,
                              width: 16,
                              height: 16,
                              borderRadius: "50%",
                              background: "#FFFFFF",
                              boxShadow: "0 1px 3px rgba(0,0,0,0.35)",
                            }}
                          />
                        </button>
                      </div>
                    </div>
                    <PercentSlider
                      aria-label={`M${n} volume`}
                      min={0}
                      max={100}
                      step={5}
                      value={c.vol}
                      onChange={(next) => {
                        updateExtra(n, { vol: Math.max(0, Math.min(100, next)) });
                        refreshMixIfPlaying();
                      }}
                      accentColor={col}
                    />
                    <div style={{ display: "flex", gap: 4, marginTop: 2 }}>
                      <select
                        aria-label={`Mbira ${n} Tuning`}
                        value={c.tuningId}
                        onChange={(e) => {
                          updateExtra(n, { tuningId: e.target.value });
                          refreshMixIfPlaying();
                        }}
                        style={{ flex: 1, minWidth: 0, fontSize: 11, padding: "2px 4px", borderRadius: 6, background: theme.bg.subtle, color: theme.text.primary, border: `1px solid ${theme.border.strong}` }}
                      >
                        {partnerTuningOptions(tuning, rootPitch).map((t) => (
                          <option key={t.id} value={t.id}>
                            {t.label.split(" (")[0]}
                          </option>
                        ))}
                      </select>
                      <select
                        aria-label={`Mbira ${n} Root Pitch`}
                        value={c.root}
                        onChange={(e) => {
                          updateExtra(n, { root: e.target.value });
                          refreshMixIfPlaying();
                        }}
                        style={{ width: 56, fontSize: 11, padding: "2px 4px", borderRadius: 6, background: theme.bg.subtle, color: theme.text.primary, border: `1px solid ${theme.border.strong}` }}
                      >
                        {ROOT_OPTIONS.filter((r) => compatibleRoots(tN, tuning, rootPitch).includes(r.value)).map((r) => (
                          <option key={r.value} value={r.value}>
                            {r.value}
                          </option>
                        ))}
                      </select>
                      <select
                        aria-label={`Mbira ${n} Register`}
                        value={c.reg}
                        onChange={(e) => {
                          updateExtra(n, { reg: Number(e.target.value) });
                          refreshMixIfPlaying();
                        }}
                        style={{ width: 92, fontSize: 11, padding: "2px 4px", borderRadius: 6, background: theme.bg.subtle, color: theme.text.primary, border: `1px solid ${theme.border.strong}` }}
                      >
                        {REGISTER_OPTIONS.map((g) => (
                          <option key={g.value} value={g.value}>
                            {g.label}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div style={{ display: "flex", gap: 4 }}>
                      <select
                        aria-label={`Mbira ${n} Song`}
                        value={c.linked ? songId : c.song}
                        onChange={(e) => {
                          updateExtra(n, { linked: false, song: e.target.value as SongId });
                          refreshMixIfPlaying();
                        }}
                        style={{ flex: 1, minWidth: 0, fontSize: 11, padding: "3px 5px", borderRadius: 6, background: theme.bg.subtle, color: theme.text.primary, border: `1px solid ${theme.border.strong}` }}
                      >
                        {compatibleSongsForPartner(songId, tuning, rootPitch, tN, c.root).map((s) => (
                          <option key={s.id} value={s.id}>
                            M{n} Song: {s.label} ({s.prog})
                          </option>
                        ))}
                      </select>
                      <select
                        aria-label={`Mbira ${n} Part`}
                        value={c.part}
                        onChange={(e) => {
                          updateExtra(n, { part: e.target.value as OrchestraPart });
                          refreshMixIfPlaying();
                        }}
                        style={{ flex: 1, minWidth: 0, fontSize: 11, padding: "3px 5px", borderRadius: 6, background: theme.bg.subtle, color: theme.text.primary, border: `1px solid ${theme.border.strong}` }}
                      >
                        {ORCHESTRA_PART_OPTIONS.map((p) => (
                          <option key={p.value} value={p.value}>
                            {p.label}
                          </option>
                        ))}
                      </select>
                    </div>
                    <select
                      aria-label={`Mbira ${n} Instrument Sound`}
                      value={c.voice}
                      onChange={(e) => {
                        const nextVoice = e.target.value as InstrumentVoice;
                        updateExtra(n, { voice: nextVoice });
                        setBuzzOn((b) => buzzAfterVoiceChange(nextVoice, b));
                        refreshMixIfPlaying();
                      }}
                      style={{ width: "100%", fontSize: 11, padding: "3px 5px", borderRadius: 6, background: theme.bg.subtle, color: theme.text.primary, border: `1px solid ${theme.border.strong}` }}
                    >
                      {INSTRUMENT_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          Sound: {opt.label}
                        </option>
                      ))}
                    </select>
                    <div style={{ display: "flex", gap: 4 }}>
                      <button
                        type="button"
                        onClick={() => handleFocusMbira(n)}
                        style={{
                          flex: 1,
                          fontSize: 11,
                          fontWeight: 700,
                          padding: "3px 6px",
                          borderRadius: 6,
                          cursor: "pointer",
                          border: `1px solid ${col}`,
                          background: focusMbira === n ? col : theme.bg.subtle,
                          color: focusMbira === n ? "#FFFFFF" : col,
                        }}
                      >
                        {focusMbira === n ? "Playing on board" : "Play on board"}
                      </button>
                      <button
                        type="button"
                        aria-label={`Remove Mbira ${n}`}
                        onClick={() => handleRemoveMbira(n)}
                        style={{
                          fontSize: 11,
                          padding: "3px 8px",
                          borderRadius: 6,
                          cursor: "pointer",
                          border: `1px solid ${theme.border.strong}`,
                          background: "transparent",
                          color: theme.text.secondary,
                        }}
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                );
              })}
              {/* Stereo placement for every added mbira (M1–M13) */}
              <DisclosureTriangle testId="stereo-pan" title="Stereo pan" hint="core and bass stay near centre">
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))",
                  gap: 8,
                  padding: "2px 0 0",
                }}
              >
                <span style={{ gridColumn: "1 / -1", fontSize: 11, fontWeight: 800, color: theme.text.primary }}>
                  Stereo Pan · core and bass stay near centre, interlocking parts spread (L ◀ ▶ R)
                </span>
                <label
                  style={{
                    gridColumn: "1 / -1",
                    display: "flex",
                    alignItems: "center",
                    gap: 8,
                    minHeight: 28,
                    fontSize: 11,
                    fontWeight: 800,
                    color: theme.text.primary,
                  }}
                >
                  Clarity · crisp tines &amp; orchestra mix
                  <PercentSlider
                    min={0}
                    max={100}
                    step={1}
                    value={Math.round(clarity)}
                    aria-label="Orchestra clarity and crispness"
                    onChange={applyClarity}
                    accentColor="#0891B2"
                    height={88}
                  />
                  <span style={{ minWidth: 28, textAlign: "right", color: theme.text.secondary }}>{Math.round(clarity)}</span>
                </label>
                {ALL_SLOTS.filter((n) => slotAdded(n)).map((n) => (
                  <label key={`pan-${n}`} style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 11, fontWeight: 700, color: SLOT_COLORS[n] }}>
                    M{n}
                    <input
                      type="range"
                      min={-100}
                      max={100}
                      step={5}
                      value={Math.round(pans[n] * 100)}
                      aria-label={`M${n} stereo pan`}
                      onChange={(e) => setSlotPan(n, Number(e.target.value) / 100)}
                      style={{ flex: 1, minWidth: 60 }}
                    />
                    <span style={{ minWidth: 30, textAlign: "right", color: theme.text.secondary }}>{panLabel(pans[n])}</span>
                  </label>
                ))}
              </div>
              </DisclosureTriangle>
              <DisclosureTriangle
                testId="hosho-patterns"
                title="Hosho patterns"
                badge={hoshoPatternDisclosureBadge(hoshoPatternById(hoshoPattern).label, hoshoPattern, hoshoOn, hoshoVol)}
                activeDot={hoshoOn || hoshoPattern !== DEFAULT_HOSHO_PATTERN}
              >
                <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: 12, fontWeight: 700, gap: 6 }}>
                    <span style={{ color: "#10B981" }}>Hosho · 6/8 Shaker</span>
                    <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                      <span style={{ fontSize: 11, color: theme.text.secondary, minWidth: 32, textAlign: "right" }}>
                        {hoshoOn ? `${hoshoVol}%` : "Off"}
                      </span>
                      <button
                        type="button"
                        role="switch"
                        aria-checked={hoshoOn}
                        aria-label="Toggle Hosho Shaker"
                        onClick={toggleHoshoPreservingVolume}
                        style={{
                          position: "relative",
                          width: 42,
                          height: 22,
                          borderRadius: 999,
                          border: "1px solid #10B981",
                          background: hoshoOn ? "#059669" : theme.bg.subtle,
                          cursor: "pointer",
                          padding: 0,
                          transition: "background 0.15s ease",
                        }}
                      >
                        <span
                          style={{
                            position: "absolute",
                            top: 2,
                            left: hoshoOn ? 22 : 2,
                            width: 16,
                            height: 16,
                            borderRadius: "50%",
                            background: "#FFFFFF",
                            boxShadow: "0 1px 3px rgba(0,0,0,0.35)",
                            transition: "left 0.15s ease",
                          }}
                        />
                      </button>
                    </div>
                  </div>
                  <PercentSlider
                    aria-label="Hosho volume"
                    min={0}
                    max={100}
                    step={5}
                    value={hoshoVol}
                    onChange={(next) => applyMixerUpdate(kushauraVol, kutsinhiraVol, next)}
                    accentColor="#10B981"
                  />
                  <HoshoPatternSelector value={hoshoPattern} onChange={selectHoshoPattern} />
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: 12, fontWeight: 700, gap: 6 }}>
                    <span style={{ color: "#F59E0B" }}>Shaker Buzz</span>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={hoshoBuzzOn}
                      aria-label="Toggle Shaker Buzzer"
                      onClick={toggleHoshoBuzz}
                      style={{
                        position: "relative",
                        width: 42,
                        height: 22,
                        borderRadius: 999,
                        border: "1px solid #F59E0B",
                        background: hoshoBuzzOn ? "#B45309" : theme.bg.subtle,
                        cursor: "pointer",
                        padding: 0,
                        transition: "background 0.15s ease",
                      }}
                    >
                      <span
                        style={{
                          position: "absolute",
                          top: 2,
                          left: hoshoBuzzOn ? 22 : 2,
                          width: 16,
                          height: 16,
                          borderRadius: "50%",
                          background: "#FFFFFF",
                          boxShadow: "0 1px 3px rgba(0,0,0,0.35)",
                          transition: "left 0.15s ease",
                        }}
                      />
                    </button>
                  </div>
                </div>
              </DisclosureTriangle>
              <DisclosureTriangle
                testId="ngoma"
                title="Ngoma"
                badge={ngomaDisclosureBadge({ on: ngomaOn, volume: ngomaVol, voice: ngomaVoice, pattern: ngomaPattern, pocketMs: ngomaPocketMs }).badge}
                activeDot={ngomaDisclosureBadge({ on: ngomaOn, volume: ngomaVol, voice: ngomaVoice, pattern: ngomaPattern, pocketMs: ngomaPocketMs }).active}
                hint="Synthesized drum · placeholder pulse"
              >
                <div
                  data-ngoma-station="true"
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    gap: 8,
                    maxWidth: "100%",
                    overflowX: "hidden",
                  }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: 12, fontWeight: 700, gap: 6 }}>
                    <span style={{ color: "#D97706" }}>Ngoma drum</span>
                    <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                      <span style={{ fontSize: 11, color: theme.text.secondary, minWidth: 32, textAlign: "right" }}>
                        {ngomaOn && ngomaVol > 0 ? `${Math.round(ngomaVol * 100)}%` : "Off"}
                      </span>
                      <button
                        type="button"
                        role="switch"
                        aria-checked={ngomaOn}
                        aria-label="Ngoma drum"
                        onClick={() =>
                          updateNgoma({
                            on: !ngomaOn,
                            ...(!ngomaOn && ngomaVol <= 0 ? { volume: NGOMA_FACTORY.volume } : {}),
                          })
                        }
                        style={{
                          position: "relative",
                          width: 42,
                          height: 22,
                          borderRadius: 999,
                          border: "1px solid #D97706",
                          background: ngomaOn ? "#B45309" : theme.bg.subtle,
                          cursor: "pointer",
                          padding: 0,
                          transition: "background 0.15s ease",
                        }}
                      >
                        <span
                          style={{
                            position: "absolute",
                            top: 2,
                            left: ngomaOn ? 22 : 2,
                            width: 16,
                            height: 16,
                            borderRadius: "50%",
                            background: "#FFFFFF",
                            boxShadow: "0 1px 3px rgba(0,0,0,0.35)",
                            transition: "left 0.15s ease",
                          }}
                        />
                      </button>
                    </div>
                  </div>
                  <label style={{ display: "flex", flexDirection: "column", gap: 4, fontSize: 11, fontWeight: 700, color: theme.text.secondary }}>
                    Level
                    <PercentSlider
                      aria-label="Ngoma level"
                      min={0}
                      max={100}
                      step={5}
                      value={Math.round(ngomaVol * 100)}
                      onChange={(next) => updateNgoma({ volume: next / 100 })}
                      accentColor="#D97706"
                    />
                  </label>
                  <div
                    role="radiogroup"
                    aria-label="Ngoma voice"
                    data-ngoma-voice={ngomaVoice}
                    style={{ display: "flex", flexWrap: "wrap", gap: 4, maxWidth: "100%" }}
                  >
                    {(["low", "mid", "low_high"] as const).map((voice) => {
                      const active = ngomaVoice === voice;
                      return (
                        <button
                          key={voice}
                          type="button"
                          role="radio"
                          aria-checked={active}
                          aria-label={NGOMA_VOICE_LABELS[voice]}
                          title={NGOMA_VOICE_LABELS[voice]}
                          data-ngoma-voice-option={voice}
                          onClick={() => updateNgoma({ voice })}
                          style={{
                            padding: "5px 8px",
                            minHeight: 30,
                            borderRadius: 8,
                            border: active ? "1px solid #D97706" : "1px solid rgba(217,119,6,0.55)",
                            background: active ? "#B45309" : "rgba(120, 53, 15, 0.35)",
                            color: "#FFFBEB",
                            fontSize: 11,
                            fontWeight: 700,
                            cursor: "pointer",
                            lineHeight: 1.15,
                            whiteSpace: "normal",
                            maxWidth: "100%",
                          }}
                        >
                          {NGOMA_VOICE_LABELS[voice]}
                        </button>
                      );
                    })}
                  </div>
                  <label style={{ display: "flex", flexDirection: "column", gap: 4, fontSize: 11, fontWeight: 700, color: theme.text.secondary }}>
                    Pattern
                    <select
                      aria-label="Ngoma pattern"
                      data-ngoma-pattern="soft_pulse"
                      value={ngomaPattern}
                      onChange={() => undefined}
                      title="Placeholder guide pulse — not a transcription from a master drummer"
                      style={{
                        width: "100%",
                        maxWidth: "100%",
                        minHeight: 32,
                        borderRadius: 8,
                        border: `1px solid ${theme.border.strong}`,
                        background: theme.bg.elevated,
                        color: theme.text.primary,
                        fontSize: 12,
                        padding: "4px 8px",
                      }}
                    >
                      <option value="soft_pulse">{NGOMA_PATTERN_LABEL}</option>
                    </select>
                  </label>
                  <label style={{ display: "flex", flexDirection: "column", gap: 4, fontSize: 11, fontWeight: 700, color: theme.text.secondary }}>
                    Pocket {ngomaPocketMs > 0 ? `+${ngomaPocketMs}` : ngomaPocketMs} ms
                    <input
                      type="range"
                      min={-15}
                      max={25}
                      step={1}
                      value={ngomaPocketMs}
                      aria-label="Ngoma pocket"
                      onChange={(e) => updateNgoma({ pocketMs: Number(e.target.value) })}
                      style={{ width: "100%", maxWidth: "100%" }}
                    />
                  </label>
                  <div
                    data-ngoma-honest-note="true"
                    title="Placeholder guide pulse — not a transcription from a master drummer"
                    style={{ fontSize: 10, lineHeight: 1.4, color: theme.text.secondary, overflowWrap: "anywhere" }}
                  >
                    {NGOMA_HONEST_NOTE}
                  </div>
                </div>
              </DisclosureTriangle>
              {/* Chimurenga guitars (v5.3 candidate): original parts for Karigamombe, off by default */}
              <DisclosureTriangle
                testId="guitars"
                title="Guitars"
                badge={guitarDisclosureNow.badge}
                activeDot={guitarDisclosureNow.active}
                hint="Sungura / electric lead and acoustic"
              >
              <div
                data-guitar-station="true"
                data-guitar-locked={guitarAvailabilityNow.available ? "0" : "1"}
                title={!guitarAvailabilityNow.available ? guitarAvailabilityNow.reason || GUITAR_LOCK_LABEL : undefined}
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fit, minmax(175px, 1fr))",
                  gap: 8,
                }}
              >
                <div style={{ gridColumn: "1 / -1", fontSize: 11, fontWeight: 800, color: theme.text.primary }}>
                  Chimurenga electric and Tuku-style acoustic (Karigamombe)
                </div>
                {!guitarAvailabilityNow.available && (
                  <div data-guitar-unavailable="true" data-guitar-lock-label="true" style={{ gridColumn: "1 / -1", fontSize: 11, fontWeight: 800, color: theme.text.secondary }}>
                    {guitarAvailabilityNow.reason || GUITAR_LOCK_LABEL}
                  </div>
                )}
              <div
                data-guitar-part="electric"
                data-guitar-available={guitarAvailabilityNow.available ? "1" : "0"}
                style={{ display: "flex", flexDirection: "column", gap: 4, opacity: guitarAvailabilityNow.available ? 1 : 0.62 }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: 12, fontWeight: 700, gap: 6 }}>
                  <span style={{ color: "#F472B6" }}>Electric Guitar · chimurenga</span>
                  <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                    <span style={{ fontSize: 11, color: theme.text.secondary, minWidth: 32, textAlign: "right" }}>
                      {!guitarAvailabilityNow.available ? "Locked" : guitarElectricOn && guitarElectricVol > 0 ? guitarElectricVol + "%" : "Off"}
                    </span>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={guitarElectricOn && guitarAvailabilityNow.available}
                      aria-label="Toggle Electric Guitar · chimurenga"
                      disabled={!guitarAvailabilityNow.available}
                      title={!guitarAvailabilityNow.available ? guitarAvailabilityNow.reason || GUITAR_LOCK_LABEL : undefined}
                      onClick={() => updateGuitars({ electricOn: !guitarElectricOn, ...(!guitarElectricOn && guitarElectricVol === 0 ? { electricVol: GUITAR_DEFAULT_VOLUME } : {}) })}
                      style={{
                        position: "relative",
                        width: 42,
                        height: 22,
                        borderRadius: 999,
                        border: "1px solid #F472B6",
                        background: guitarElectricOn && guitarAvailabilityNow.available ? "#BE185D" : theme.bg.subtle,
                        cursor: guitarAvailabilityNow.available ? "pointer" : "not-allowed",
                        padding: 0,
                        transition: "background 0.15s ease",
                      }}
                    >
                      <span
                        style={{
                          position: "absolute",
                          top: 2,
                          left: guitarElectricOn && guitarAvailabilityNow.available ? 22 : 2,
                          width: 16,
                          height: 16,
                          borderRadius: "50%",
                          background: "#FFFFFF",
                          boxShadow: "0 1px 3px rgba(0,0,0,0.35)",
                          transition: "left 0.15s ease",
                        }}
                      />
                    </button>
                  </div>
                </div>
                <PercentSlider
                  aria-label="Electric Guitar · chimurenga volume"
                  min={0}
                  max={100}
                  step={5}
                  value={guitarElectricVol}
                  disabled={!guitarAvailabilityNow.available}
                  onChange={(next) => updateGuitars({ electricVol: next })}
                  accentColor="#F472B6"
                />
              </div>
              <div
                data-guitar-part="acoustic"
                data-guitar-available={guitarAvailabilityNow.available ? "1" : "0"}
                style={{ display: "flex", flexDirection: "column", gap: 4, opacity: guitarAvailabilityNow.available ? 1 : 0.62 }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: 12, fontWeight: 700, gap: 6 }}>
                  <span style={{ color: "#FBBF24" }}>Acoustic Guitar · Tuku style</span>
                  <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                    <span style={{ fontSize: 11, color: theme.text.secondary, minWidth: 32, textAlign: "right" }}>
                      {!guitarAvailabilityNow.available ? "Locked" : guitarAcousticOn && guitarAcousticVol > 0 ? guitarAcousticVol + "%" : "Off"}
                    </span>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={guitarAcousticOn && guitarAvailabilityNow.available}
                      aria-label="Toggle Acoustic Guitar · Tuku style"
                      disabled={!guitarAvailabilityNow.available}
                      title={!guitarAvailabilityNow.available ? guitarAvailabilityNow.reason || GUITAR_LOCK_LABEL : undefined}
                      onClick={() => updateGuitars({ acousticOn: !guitarAcousticOn, ...(!guitarAcousticOn && guitarAcousticVol === 0 ? { acousticVol: GUITAR_DEFAULT_VOLUME } : {}) })}
                      style={{
                        position: "relative",
                        width: 42,
                        height: 22,
                        borderRadius: 999,
                        border: "1px solid #FBBF24",
                        background: guitarAcousticOn && guitarAvailabilityNow.available ? "#B45309" : theme.bg.subtle,
                        cursor: guitarAvailabilityNow.available ? "pointer" : "not-allowed",
                        padding: 0,
                        transition: "background 0.15s ease",
                      }}
                    >
                      <span
                        style={{
                          position: "absolute",
                          top: 2,
                          left: guitarAcousticOn && guitarAvailabilityNow.available ? 22 : 2,
                          width: 16,
                          height: 16,
                          borderRadius: "50%",
                          background: "#FFFFFF",
                          boxShadow: "0 1px 3px rgba(0,0,0,0.35)",
                          transition: "left 0.15s ease",
                        }}
                      />
                    </button>
                  </div>
                </div>
                <PercentSlider
                  aria-label="Acoustic Guitar · Tuku style volume"
                  min={0}
                  max={100}
                  step={5}
                  value={guitarAcousticVol}
                  disabled={!guitarAvailabilityNow.available}
                  onChange={(next) => updateGuitars({ acousticVol: next })}
                  accentColor="#FBBF24"
                />
              </div>
                {guitarLoadError && (
                  <div style={{ gridColumn: "1 / -1", fontSize: 11, color: theme.text.secondary }}>
                    Guitar sounds could not be rendered. The mbira plays without them.
                  </div>
                )}
                <div style={{ gridColumn: "1 / -1", fontSize: 10, color: theme.text.secondary }}>
                  Chimurenga electric: two original guitars (right palm-muted ostinato, left answering line), written for Karigamombe. Acoustic: Tuku style. Guitar sounds: synthesized.
                </div>
              </div>
              </DisclosureTriangle>
              {/* Tuning Mix: per-tuning counts on M1–M13, with pairing presets tucked underneath */}
              <DisclosureTriangle
                testId="cross-tuning"
                title="Tuning Mix"
                badge={tuningMixDisclosureBadge(
                  tuningMixTotal(readTuningMixSlots()),
                  tuningMixTuningCount(readTuningMixSlots()),
                  songsHarmonicallyMatch(
                    songId,
                    tuning,
                    rootPitch,
                    linkSong2 ? songId : song2Id,
                    tuning2,
                    rootPitch2
                  )
                )}
                hint="how many of each tuning"
              >
              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  gap: 8,
                }}
              >
                <div
                  style={{
                    display: "flex",
                    flexWrap: "wrap",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: 6,
                  }}
                >
                  <span style={{ fontSize: 12, fontWeight: 800, color: theme.text.primary }}>
                    Tuning Mix · {tuningMixTotal(readTuningMixSlots())} / 13 mbiras
                  </span>
                  <span
                    style={{
                      fontSize: 10,
                      fontWeight: 700,
                      padding: "2px 7px",
                      borderRadius: 999,
                      background: songsHarmonicallyMatch(
                        songId,
                        tuning,
                        rootPitch,
                        linkSong2 ? songId : song2Id,
                        tuning2,
                        rootPitch2
                      )
                        ? "rgba(34,197,94,0.16)"
                        : "rgba(245,158,11,0.16)",
                      color: songsHarmonicallyMatch(
                        songId,
                        tuning,
                        rootPitch,
                        linkSong2 ? songId : song2Id,
                        tuning2,
                        rootPitch2
                      )
                        ? "#16A34A"
                        : "#D97706",
                      border: "1px solid currentColor",
                    }}
                  >
                    {songsHarmonicallyMatch(
                      songId,
                      tuning,
                      rootPitch,
                      linkSong2 ? songId : song2Id,
                      tuning2,
                      rootPitch2
                    )
                      ? "✓ 12-chord harmonic lock · Shared 7-note scale"
                      : "Auto-aligned pitches"}
                  </span>
                </div>

                <div data-tuning-mix="true" style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                  {TUNING_MIX_IDS.map((id) => {
                    const mixSlots = readTuningMixSlots();
                    const count = tuningMixCounts(mixSlots)[id] ?? 0;
                    const def = TUNINGS.find((item) => item.id === id);
                    const label = id === "magaya" ? "Magaya Standard Nyamaropa (Bb)" : (def?.label.split(" (")[0] ?? id);
                    const aligned = def ? alignedRootFor(def, tuning, rootPitch) : null;
                    const plusDisabled = !aligned || !canAddTuning(mixSlots);
                    const minusDisabled = !canRemoveTuning(mixSlots, id);
                    return (
                      <div
                        key={id}
                        data-tuning-mix-row={id}
                        data-tuning-count={count}
                        style={{
                          display: "grid",
                          gridTemplateColumns: "minmax(0, 1fr) auto",
                          alignItems: "center",
                          gap: 8,
                          padding: "4px 6px",
                          borderRadius: 8,
                          border: `1px solid ${count > 0 ? "#F59E0B" : theme.border.subtle}`,
                          background: count > 0 ? "rgba(245, 158, 11, 0.12)" : theme.bg.elevated,
                          opacity: count > 0 ? 1 : 0.62,
                        }}
                      >
                        <span style={{ fontSize: 12, fontWeight: 700, color: theme.text.primary, minWidth: 0 }}>
                          {label}
                          {aligned ? <span style={{ marginLeft: 6, fontWeight: 600, color: theme.text.secondary }}>{aligned}</span> : null}
                        </span>
                        <span style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
                          <button
                            type="button"
                            aria-label={`Remove one ${label} mbira`}
                            disabled={minusDisabled}
                            onClick={() => changeTuningMixCount(id, -1)}
                            style={{
                              width: 28,
                              height: 28,
                              borderRadius: 6,
                              border: `1px solid ${theme.border.strong}`,
                              background: theme.bg.subtle,
                              color: theme.text.primary,
                              fontWeight: 800,
                              cursor: minusDisabled ? "default" : "pointer",
                              opacity: minusDisabled ? 0.45 : 1,
                            }}
                          >
                            −
                          </button>
                          <span data-tuning-mix-count={id} style={{ minWidth: 16, textAlign: "center", fontSize: 13, fontWeight: 800 }}>
                            {count}
                          </span>
                          <button
                            type="button"
                            aria-label={`Add one ${label} mbira`}
                            disabled={plusDisabled}
                            onClick={() => changeTuningMixCount(id, 1)}
                            style={{
                              width: 28,
                              height: 28,
                              borderRadius: 6,
                              border: `1px solid ${theme.border.strong}`,
                              background: theme.bg.subtle,
                              color: theme.text.primary,
                              fontWeight: 800,
                              cursor: plusDisabled ? "default" : "pointer",
                              opacity: plusDisabled ? 0.45 : 1,
                            }}
                          >
                            +
                          </button>
                        </span>
                      </div>
                    );
                  })}
                </div>

                {/* Live M1–M13 Ensemble Strip: clearly displays each mbira's own tuning, root, AND song */}
                <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                  {(
                    [
                      {
                        slot: "M1",
                        color: "#F59E0B",
                        role: "Lead",
                        t: tuning,
                        r: rootPitch,
                        sid: songId,
                        reg: 0,
                      },
                      ...(kutsinhiraVol > 0
                        ? [
                            {
                              slot: "M2",
                              color: "#A855F7",
                              role: "Kutsinhira",
                              t: tuning2,
                              r: rootPitch2,
                              sid: linkSong2 ? songId : song2Id,
                              reg: 0,
                            },
                          ]
                        : []),
                      ...(m3Added
                        ? [
                            {
                              slot: "M3",
                              color: "#0EA5E9",
                              role: part3 === "duriro" ? "Duriro" : part3,
                              t: tuning3,
                              r: rootPitch3,
                              sid: linkSong3 ? songId : song3Id,
                              reg: reg3,
                            },
                          ]
                        : []),
                      ...(m4Added
                        ? [
                            {
                              slot: "M4",
                              color: "#F43F5E",
                              role: part4 === "dongonda" ? "Bass" : part4,
                              t: tuning4,
                              r: rootPitch4,
                              sid: linkSong4 ? songId : song4Id,
                              reg: reg4,
                            },
                          ]
                        : []),
                      ...EXTRA_SLOTS
                        .filter((n) => extras[n].added)
                        .map((n) => ({
                          slot: `M${n}`,
                          color: SLOT_COLORS[n],
                          role: PART_SHORT[extras[n].part],
                          t: TUNINGS.find((x) => x.id === extras[n].tuningId) ?? TUNINGS[0],
                          r: extras[n].root,
                          sid: extras[n].linked ? songId : extras[n].song,
                          reg: extras[n].reg,
                        })),
                    ] as Array<{
                      slot: string;
                      color: string;
                      role: string;
                      t: TuningDef;
                      r: string;
                      sid: SongId;
                      reg: number;
                    }>
                  ).map((ch) => {
                    const sMeta = SONG_LIST.find((x) => x.id === ch.sid);
                    const regTag = ch.reg === -1 ? " −1oct" : ch.reg === 1 ? " +1oct" : "";
                    return (
                      <div
                        key={ch.slot}
                        style={{
                          fontSize: 11,
                          padding: "3px 8px",
                          borderRadius: 6,
                          background: theme.bg.elevated,
                          border: `1px solid ${ch.color}`,
                          color: theme.text.primary,
                          fontWeight: 600,
                        }}
                      >
                        <span style={{ color: ch.color, fontWeight: 800 }}>{ch.slot}</span>{" "}
                        ({ch.role}): {ch.r} {ch.t.label.split(" (")[0]}
                        {regTag} ·{" "}
                        <strong>
                          {sMeta?.label ?? ch.sid} ({sMeta?.prog ?? ""})
                        </strong>
                      </div>
                    );
                  })}
                </div>

                <details data-quick-pairing-presets="true" style={{ border: `1px solid ${theme.border.subtle}`, borderRadius: 8, padding: "4px 8px" }}>
                  <summary style={{ cursor: "pointer", fontSize: 12, fontWeight: 800, color: theme.text.primary }}>
                    Quick pairing presets
                  </summary>
                {/* Grouped Cross-Tuning Song Pairing Presets */}
                {(
                  [
                    {
                      group: "Garikayi Tirikoti Cross-Tuning Pairings",
                      presets: [
                        {
                          label: "★ Nhemamusasa (Nyamaropa) + Karigamombe (Mahororo)",
                          note: "P4 on Nyamaropa = P1 on Mahororo (exact 12-chord lock)",
                          m2: "mahororo",
                          s1: "nhemamusasa" as SongId,
                          s2: "karigamombe" as SongId,
                          hide34: true,
                        },
                        {
                          label: "★ Nhemamusasa (Nyamaropa) + Mahororo (High Mahororo)",
                          note: "Tirikoti documented lesson pairing A (P4 + P1)",
                          m2: "mahororo",
                          s1: "nhemamusasa" as SongId,
                          s2: "mahororo" as SongId,
                          hide34: true,
                        },
                        {
                          label: "★ Nhemamusasa (Nyamaropa) + Marenje / Nemakonde (Mavembe)",
                          note: "Tirikoti documented lesson pairing B (P4 + P6)",
                          m2: "gandanga",
                          s1: "nhemamusasa" as SongId,
                          s2: "marenje" as SongId,
                          hide34: true,
                        },
                        {
                          label: "★ Nhemamusasa Exact + Bukatiende Exact (Mavembe)",
                          note: "Dual exact 48-pulse transcription interlock (P4 + P6)",
                          m2: "gandanga",
                          s1: "nhemamusasa" as SongId,
                          s2: "bukatiende" as SongId,
                          hide34: true,
                        },
                        {
                          label: "Tirikoti Trio: Nhemamusasa + Marenje (Mavembe) + Nyabango Bass",
                          note: "3-mbira Tirikoti Big Deze lineup (P4 + P6 + P5)",
                          m2: "gandanga",
                          m3: "nyabango",
                          s1: "nhemamusasa" as SongId,
                          s2: "marenje" as SongId,
                          s3: "nyamamusango" as SongId,
                          p3: "dongonda" as OrchestraPart,
                          reg3: -1,
                          hide4: true,
                        },
                        {
                          label: "Tirikoti 4-Mbira Orchestra: Mahororo + Mavembe + Nyabango",
                          note: "4-mbira Seven Mbira Orchestra core (P4 + P1 + P6 + P5)",
                          m2: "mahororo",
                          m3: "gandanga",
                          m4: "nyabango",
                          s1: "nhemamusasa" as SongId,
                          s2: "mahororo" as SongId,
                          s3: "marenje" as SongId,
                          s4: "nyamamusango" as SongId,
                          p3: "duriro" as OrchestraPart,
                          p4: "dongonda" as OrchestraPart,
                          reg3: 0,
                          reg4: -1,
                        },
                      ],
                    },
                    {
                      group: "Bangiza & Traditional Cross-Tuning Pairings",
                      presets: [
                        {
                          label: "Bangiza (Nyamaropa) + Mbavarira (Mavembe)",
                          note: "Progression-matched: P7 on Nyamaropa = P2 on Mavembe",
                          m2: "gandanga",
                          s1: "bangiza" as SongId,
                          s2: "mbavarira" as SongId,
                          hide34: true,
                        },
                        {
                          label: "Bangiza (Nyamaropa) + Nhemamusasa (Dambatsoko)",
                          note: "Progression-matched: P7 on Nyamaropa = P4 on Mujuru Dambatsoko",
                          m2: "dambatsoko",
                          s1: "bangiza" as SongId,
                          s2: "nhemamusasa" as SongId,
                          hide34: true,
                        },
                        {
                          label: "Nyamaropa + Karigamombe + Mahororo (Matiure 2013 Trio)",
                          note: "Documented 3-mbira Progression-1 combination",
                          m2: "same",
                          m3: "dongonda",
                          s1: "nyamaropa" as SongId,
                          s2: "karigamombe" as SongId,
                          s3: "mahororo" as SongId,
                          p3: "duriro" as OrchestraPart,
                          reg3: 0,
                          hide4: true,
                        },
                        {
                          label: "Katsanzaira + Mazingizi (Octave Pair)",
                          note: "mbira.org documented Dorian octave pair",
                          m1: "katsanzaira",
                          m2: "mazingizi",
                          s1: "nyamaropa" as SongId,
                          s2: "nyamaropa" as SongId,
                          hide34: true,
                        },
                      ],
                    },
                    {
                      group: "Mbira dzeNharira / Mawungira eNharira (4-Mbira Orchestra) & Twin",
                      presets: [
                        {
                          label: "Mbira dzeNharira 4-Mbira (Nheketo · Duriro · Dongonda · Nhovapasi)",
                          note: "Gahamadze 4-register orchestra (same tonal order across registers)",
                          m2: "same",
                          m3: "dongonda",
                          m4: "same",
                          s1: "nyamaropa" as SongId,
                          s2: "karigamombe" as SongId,
                          s3: "mahororo" as SongId,
                          s4: "nyamaropa" as SongId,
                          p3: "duriro" as OrchestraPart,
                          p4: "dongonda" as OrchestraPart,
                          reg3: 0,
                          reg4: -1,
                        },
                        {
                          label: "Kakomo Keruninga Style (Nharira / Mawungira 4-Mbira Cross-Tune)",
                          note: "Reconstructed from documented 4-mbira Nharira/Mawungira lineup (Nheketo · Duriro · Dongonda · Nhovapasi bass)",
                          m2: "mahororo",
                          m3: "nemakonde",
                          m4: "nyabango",
                          s1: "nhemamusasa" as SongId,
                          s2: "karigamombe" as SongId,
                          s3: "marenje" as SongId,
                          s4: "nyamamusango" as SongId,
                          p3: "duriro" as OrchestraPart,
                          p4: "dongonda" as OrchestraPart,
                          reg3: 0,
                          reg4: -1,
                        },
                        {
                          label: "Twin Nyamaropa (Same Song · Kushaura + Kutsinhira)",
                          note: "Traditional 2-mbira ceremony pairing",
                          m2: "same",
                          hide34: true,
                        },
                      ],
                    },
                  ] as Array<{
                    group: string;
                    presets: Array<{
                      label: string;
                      note: string;
                      m1?: string;
                      m2: string;
                      m3?: string;
                      m4?: string;
                      s1?: SongId;
                      s2?: SongId;
                      s3?: SongId;
                      s4?: SongId;
                      p3?: OrchestraPart;
                      p4?: OrchestraPart;
                      reg3?: number;
                      reg4?: number;
                      hide34?: boolean;
                      hide4?: boolean;
                    }>;
                  }>
                ).map((grp) => (
                  <div key={grp.group} style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 5 }}>
                    <span style={{ fontSize: 10, fontWeight: 700, color: theme.text.secondary, marginRight: 2 }}>
                      {grp.group}:
                    </span>
                    {grp.presets.map((preset) => {
                      const baseT =
                        preset.m1 !== undefined
                          ? TUNINGS.find((t) => t.id === preset.m1) ?? tuning
                          : tuning;
                      const baseR = preset.m1 !== undefined ? baseT.defaultRoot : rootPitch;
                      const resolve = (id: string | undefined): { t: string; r: string } | null => {
                        if (!id) return null;
                        const tid = id === "same" ? baseT.id : id;
                        const t = TUNINGS.find((x) => x.id === tid) ?? baseT;
                        return { t: t.id, r: alignedRootFor(t, baseT, baseR) ?? baseR };
                      };
                      const p2 = resolve(preset.m2)!;
                      const p3 = resolve(preset.m3);
                      const p4 = resolve(preset.m4);
                      const active =
                        tuningId === baseT.id &&
                        rootPitch === baseR &&
                        tuning2Id === p2.t &&
                        rootPitch2 === p2.r &&
                        (preset.s1 === undefined || songId === preset.s1) &&
                        (preset.s2 === undefined || (linkSong2 ? songId : song2Id) === preset.s2) &&
                        (!p3 ? !preset.hide34 || !m3Added : m3Added && tuning3Id === p3.t && rootPitch3 === p3.r) &&
                        (!p4 ? (!preset.hide34 && !preset.hide4) || !m4Added : m4Added && tuning4Id === p4.t && rootPitch4 === p4.r);
                      return (
                        <button
                          key={preset.label}
                          type="button"
                          title={preset.note}
                          data-cross-tuning-preset={preset.label}
                          onClick={() => {
                            if (!demoPlayingRef.current) stopSongAudio();
                            setTuningId(baseT.id);
                            setRootPitch(baseR);
                            setTuning2Id(p2.t);
                            setRootPitch2(p2.r);
                            const nextS1 = preset.s1 ?? songId;
                            if (preset.s1 !== undefined) setSongId(preset.s1);
                            if (preset.s2 !== undefined) {
                              setSong2Id(preset.s2);
                              setLinkSong2(preset.s2 === nextS1 && p2.t === baseT.id);
                            } else {
                              setSong2Id(nextS1);
                              setLinkSong2(true);
                            }
                            let nextOrch = { ...orchRef.current };
                            if (p3) {
                              const s3Val = preset.s3 ?? nextS1;
                              const p3Part = preset.p3 ?? "duriro";
                              const r3Reg = preset.reg3 ?? 0;
                              setM3Added(true);
                              setTuning3Id(p3.t);
                              setRootPitch3(p3.r);
                              setSong3Id(s3Val);
                              setLinkSong3(false);
                              setPart3(p3Part);
                              setReg3(r3Reg);
                              nextOrch = {
                                ...nextOrch,
                                m3Added: true,
                                t3: TUNINGS.find((x) => x.id === p3.t) ?? nextOrch.t3,
                                r3: p3.r,
                                s3: s3Val,
                                link3: false,
                                p3: p3Part,
                                reg3: r3Reg,
                              };
                            } else if (preset.hide34) {
                              setM3Added(false);
                              nextOrch = { ...nextOrch, m3Added: false };
                            }
                            if (p4) {
                              const s4Val = preset.s4 ?? nextS1;
                              const p4Part = preset.p4 ?? "dongonda";
                              const r4Reg = preset.reg4 ?? -1;
                              setM4Added(true);
                              setTuning4Id(p4.t);
                              setRootPitch4(p4.r);
                              setSong4Id(s4Val);
                              setLinkSong4(false);
                              setPart4(p4Part);
                              setReg4(r4Reg);
                              nextOrch = {
                                ...nextOrch,
                                m4Added: true,
                                t4: TUNINGS.find((x) => x.id === p4.t) ?? nextOrch.t4,
                                r4: p4.r,
                                s4: s4Val,
                                link4: false,
                                p4: p4Part,
                                reg4: r4Reg,
                              };
                            } else if (preset.hide34 || preset.hide4) {
                              setM4Added(false);
                              nextOrch = { ...nextOrch, m4Added: false };
                            }
                            orchRef.current = nextOrch;
                          }}
                          style={{
                            padding: "3px 8px",
                            borderRadius: 6,
                            border: active ? "1px solid #A855F7" : `1px solid ${theme.border.strong}`,
                            background: active ? "#7C3AED" : theme.bg.elevated,
                            color: active ? "#FFFFFF" : theme.text.primary,
                            fontSize: 11,
                            fontWeight: 600,
                            cursor: "pointer",
                          }}
                        >
                          {preset.label}
                        </button>
                      );
                    })}
                  </div>
                ))}

                <span style={{ fontSize: 10, color: theme.text.secondary }}>
                  When cross-tuned, M2–M6 automatically switch to their real native companion song on that
                  tuning (e.g. Nhemamusasa on Nyamaropa + Karigamombe/Mahororo on Mahororo, or + Marenje on
                  Mavembe; Bangiza on Nyamaropa + Mbavarira on Mavembe) so every mbira plays its own song
                  in true 12-chord harmonic lock.
                </span>
                </details>
              </div>
              </DisclosureTriangle>
            </div>

            <div
              style={{
                display: "flex",
                flexWrap: "wrap",
                alignItems: "center",
                justifyContent: "space-between",
                gap: 8,
                marginBottom: 10,
                padding: "8px 12px",
                borderRadius: 10,
                background: theme.bg.elevated,
                border: `1px solid ${theme.border.subtle}`,
              }}
            >
              <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 6 }}>
                {SONG_LIST.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    data-song-id={s.id}
                    aria-pressed={songId === s.id}
                    onClick={() => handleSongChange(s.id)}
                    style={{
                      padding: "5px 9px",
                      borderRadius: 8,
                      border:
                        songId === s.id
                          ? "1px solid #F59E0B"
                          : `1px solid ${theme.border.strong}`,
                      background: songId === s.id ? "#B45309" : theme.bg.subtle,
                      color: songId === s.id ? "#FFFFFF" : theme.text.primary,
                      fontSize: 12,
                      fontWeight: 700,
                      cursor: "pointer",
                    }}
                  >
                    {s.label} ({s.prog})
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => {
                    const next = partMode === "kushaura" ? "kutsinhira" : "kushaura";
                    setPartMode(next);
                    setFocusMbira(next === "kutsinhira" ? 2 : 1);
                    setLessonStepIdx(0);
                  }}
                  style={{
                    padding: "5px 9px",
                    borderRadius: 8,
                    border: "1px solid #8B5CF6",
                    background: partMode === "kutsinhira" ? "#7C3AED" : theme.bg.subtle,
                    color: partMode === "kutsinhira" ? "#FFFFFF" : theme.text.primary,
                    fontSize: 12,
                    fontWeight: 600,
                    cursor: "pointer",
                  }}
                >
                  {partMode === "kushaura" ? "Part: Kushaura" : "Part: Kutsinhira"}
                </button>
                {(
                  [
                    { id: "off", label: "Free Play" },
                    { id: "chords", label: "1. Chords" },
                    { id: "left", label: "2. Left Hand" },
                    { id: "right", label: "3. Right Hand" },
                    { id: "both", label: "4. Both Hands" },
                  ] as Array<{ id: LessonStage; label: string }>
                ).map((btn) => (
                  <button
                    key={btn.id}
                    type="button"
                    onClick={() => handleStageChange(btn.id)}
                    style={{
                      padding: "5px 10px",
                      borderRadius: 8,
                      border:
                        lessonStage === btn.id
                          ? "1px solid #06B6D4"
                          : `1px solid ${theme.border.strong}`,
                      background:
                        lessonStage === btn.id ? "#0891B2" : theme.bg.subtle,
                      color: lessonStage === btn.id ? "#FFFFFF" : theme.text.primary,
                      fontSize: 12,
                      fontWeight: 600,
                      cursor: "pointer",
                    }}
                  >
                    {btn.label}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={cycleLoudness}
                  style={{
                    padding: "5px 10px",
                    borderRadius: 8,
                    border: "1px solid #F59E0B",
                    background:
                      loudness === "max"
                        ? "#D97706"
                        : loudness === "loud"
                          ? "#B45309"
                          : theme.bg.subtle,
                    color: loudness === "normal" ? theme.text.primary : "#FFFFFF",
                    fontSize: 12,
                    fontWeight: 700,
                    cursor: "pointer",
                  }}
                >
                  {loudness === "max"
                    ? "Vol: MAX Boost"
                    : loudness === "loud"
                      ? "Vol: Loud"
                      : "Vol: Normal"}
                </button>
                <DisclosureTriangle
                  testId="hosho-patterns-songbar"
                  title="Hosho patterns"
                  badge={hoshoPatternDisclosureBadge(hoshoPatternById(hoshoPattern).label, hoshoPattern, hoshoOn, hoshoVol)}
                  activeDot={hoshoOn || hoshoPattern !== DEFAULT_HOSHO_PATTERN}
                  style={{ flex: "1 1 180px", minWidth: 160 }}
                >
                  <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                    <button
                      type="button"
                      data-testid="hosho-toggle"
                      role="switch"
                      aria-checked={hoshoOn}
                      aria-label="Toggle Hosho Shaker"
                      onClick={toggleHoshoPreservingVolume}
                      style={{
                        padding: "5px 10px",
                        borderRadius: 8,
                        border: "1px solid #10B981",
                        background: hoshoOn ? "#059669" : theme.bg.subtle,
                        color: hoshoOn ? "#FFFFFF" : theme.text.primary,
                        fontSize: 12,
                        fontWeight: 600,
                        cursor: "pointer",
                      }}
                    >
                      {hoshoOn ? "Hosho 6/8 On" : "Hosho 6/8"}
                    </button>
                    <HoshoPatternSelector
                      value={hoshoPattern}
                      onChange={selectHoshoPattern}
                      compact
                    />
                    <button
                      type="button"
                      role="switch"
                      aria-checked={hoshoBuzzOn}
                      aria-label={hoshoBuzzOn ? "Turn shaker buzzer off" : "Turn shaker buzzer on"}
                      onClick={toggleHoshoBuzz}
                      style={{
                        padding: "5px 10px",
                        borderRadius: 8,
                        border: "1px solid #F59E0B",
                        background: hoshoBuzzOn ? "#B45309" : theme.bg.subtle,
                        color: hoshoBuzzOn ? "#FFFFFF" : theme.text.primary,
                        fontSize: 12,
                        fontWeight: 600,
                        cursor: "pointer",
                      }}
                    >
                      {hoshoBuzzOn ? "Shaker Buzz: On" : "Shaker Buzz: Off"}
                    </button>
                  </div>
                </DisclosureTriangle>
              </div>
              {SONG_STUDY_NOTES[songId] && (
                <DisclosureTriangle
                  testId="study-notes"
                  title="Credits & Study Notes"
                  hint={SONG_LIST.find((x) => x.id === songId)?.label ?? songId}
                  style={{ flex: "1 1 100%" }}
                >
              {SONG_STUDY_NOTES[songId] && (
                <div
                  style={{
                    fontSize: 11,
                    color: theme.text.secondary,
                    margin: "0 0 8px 2px",
                    lineHeight: 1.4,
                  }}
                >
                  Study reference (personal): {SONG_LIST.find((x) => x.id === songId)?.label ?? songId} ·{" "}
                  {SONG_LIST.find((x) => x.id === songId)?.prog ?? ""} · lesson tuning{" "}
                  {SONG_STUDY_NOTES[songId]?.tuning} · masters: {SONG_STUDY_NOTES[songId]?.masters}
                  {SONG_STUDY_NOTES[songId]?.note ? " · " + SONG_STUDY_NOTES[songId]?.note : ""}
                </div>
              )}
              <SongStudySourceLinks songId={songId} />
              {songId === CHEMUTENGURE_SONG_ID && EXACT_SONGS.chemutengure && (
                <div
                  data-chemutengure-credits="true"
                  style={{
                    fontSize: 11,
                    color: theme.text.secondary,
                    margin: "0 0 8px 2px",
                    lineHeight: 1.4,
                  }}
                >
                  {EXACT_SONGS.chemutengure.credit}{" "}
                  <a href={EXACT_SONGS.chemutengure.source} target="_blank" rel="noreferrer">
                    Kushaura 2
                  </a>
                  {" · "}
                  <a href="https://www.youtube.com/watch?v=GQfHAgLi8w4" target="_blank" rel="noreferrer">
                    Kutsinhira 1 Basics
                  </a>
                </div>
              )}
                </DisclosureTriangle>
              )}
            </div>
          </DisclosureTriangle>
        )}

      </Section>

      <DisclosureTriangle testId="tuning-settings" title="Tuning & Settings" hint={tuning.note}>
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
            gap: 16,
            alignItems: "end",
          }}
        >
          <Segmented
            value={layout}
            onChange={(val: MbiraLayout) => setLayout(val)}
            options={[
              { value: "9", label: "9-Key" },
              { value: "22", label: "22-Key" },
              { value: "23", label: "23-Key" },
              { value: "24", label: "24-Key" },
              { value: "26", label: "26-Key" },
              { value: "28", label: "28-Key provisional" },
            ]}
          />
          <Segmented
            value={extraBassPref}
            onChange={(val: "auto" | "on" | "off") => setExtraBassPref(val)}
            options={[
              { value: "auto", label: "Extra bass B2x: Auto" },
              { value: "on", label: "B2x On" },
              { value: "off", label: "B2x Off" },
            ]}
          />
          <Select
            label="Shona Tuning"
            value={tuningId}
            onChange={handleTuningChange}
            options={TUNINGS.map((t) => ({ value: t.id, label: t.label }))}
          />
          <Select
            label="Root Pitch"
            value={rootPitch}
            onChange={applyOrchestraRoot}
            options={ROOT_OPTIONS}
          />
        </div>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 20, marginTop: 14 }}>
          <Toggle
            label="Historical microtonal cents (Tracey/Chigamba)"
            value={traditionalCents}
            onChange={(val: boolean) => setTraditionalCents(val)}
          />
          <Toggle
            label="Machachara buzz shimmer"
            value={buzzOn}
            onChange={(val: boolean) => setBuzzOn(val)}
          />
          <label style={{ display: "flex", flexDirection: "column", gap: 6, minWidth: 180, fontSize: 13, fontWeight: 700 }}>
            Clarity · {Math.round(clarity)}
            <PercentSlider
              min={0}
              max={100}
              step={1}
              value={Math.round(clarity)}
              aria-label="Clarity and crispness"
              onChange={applyClarity}
              accentColor="#0891B2"
              height={88}
            />
          </label>
          <Toggle
            label="Show note labels"
            value={showLabels}
            onChange={(val: boolean) => setShowLabels(val)}
          />
          <Toggle
            label="7-Note Color-Me Octaves"
            value={octaveColors}
            onChange={(val: boolean) => setOctaveColors(val)}
          />
        </div>
        <Text>
          22-Key is the standard board (R1–R8). 23-Key adds R9, the high octave of R2. 24-Key adds R10, the high octave of R3. 26-Key adds R11 and R12. 28-Key adds L8 and R13. Factory reset and existing ?mix= links stay on 22 keys.
        </Text>
        <Text>
          On desktop, use Q/W, A/S/D, and J/K/L/; in 9-key mode (or 1–7, Q–T/A–S, Y–P/H–K in 22-key mode; L for R9, M for R10, N for R11, B for R12, comma for R13, and 8 for L8 when those tines are on the board). On mobile, tap multiple tines at once with both thumbs.
        </Text>
        <Text>
          High nhetete keys R9 and R10 follow Mugove wekwa Chigwedere / Gwenyambira (mwana) wa Chigwedere, Zimbabwe Mbira (Dr. P. Chigwedere). Older traditional boards, including Cosmas Magaya’s 23-key mbira, end at R9 (https://www.youtube.com/watch?v=coNnSWdusiY, 09:54–10:45).
        </Text>
        <Text>
          The 26-key and 28-key boards are playable learning variations modeled on William’s mbira photograph (the app icon). The repo has no measured tuning chart for that instrument. Extra keys continue the existing octave rule used for R9/R10 and are not a documented transcription of his layout or pitches. High Lines and high variations can reach those extra keys when the matching board is selected. Each board also has compact mix controls that stay in sync with the Mixing Station below.
        </Text>
      </DisclosureTriangle>
      <SourcesCredits />
      </div>
    </Page>
  );
}

