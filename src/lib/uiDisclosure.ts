/** Summary-line helpers for the collapsed extra-control triangles. */

export const CROSS_TUNING_PRESET_COUNT = 13;

export type GuitarDisclosureInput = {
  available: boolean;
  reason: string;
  electricOn: boolean;
  electricVol: number;
  acousticOn: boolean;
  acousticVol: number;
};

export type GuitarDisclosureStatus = {
  badge: string;
  active: boolean;
};

export function guitarDisclosureStatus(input: GuitarDisclosureInput): GuitarDisclosureStatus {
  if (!input.available) {
    return {
      badge: input.reason.trim() || "Locked · Karigamombe only",
      active: false,
    };
  }
  const electricLive = input.electricOn && input.electricVol > 0;
  const acousticLive = input.acousticOn && input.acousticVol > 0;
  if (electricLive && acousticLive) return { badge: "Electric + Acoustic on", active: true };
  if (electricLive) return { badge: "Electric on", active: true };
  if (acousticLive) return { badge: "Acoustic on", active: true };
  return { badge: "Off", active: false };
}

export function crossTuningDisclosureBadge(
  harmonicallyLocked: boolean,
  presetCount = CROSS_TUNING_PRESET_COUNT
): string {
  const lock = harmonicallyLocked ? "12-chord lock" : "Auto-aligned pitches";
  return `${lock} · ${presetCount} pairings`;
}

export function tuningMixDisclosureBadge(
  mbiraCount: number,
  tuningCount: number,
  harmonicallyLocked: boolean
): string {
  const tuningWord = tuningCount === 1 ? "tuning" : "tunings";
  const lock = harmonicallyLocked ? " · 12-chord lock" : "";
  return `${mbiraCount} mbiras · ${tuningCount} ${tuningWord}${lock}`;
}

export function hoshoPatternDisclosureBadge(label: string, patternId: string, hoshoOn = true, volume = 0): string {
  const state = hoshoOn && volume > 0 ? `${volume}%` : "Off";
  const pattern = patternId === "classic" ? "Classic" : label;
  return `${state} · ${pattern}`;
}

export function mixingStationDisclosureBadge(
  stage: string,
  circleSize: number,
  bpmLabel: string,
  highLines: boolean,
  holding = false
): string {
  const voices = `${circleSize} mbira${circleSize === 1 ? "" : "s"}`;
  const high = highLines ? " · High Lines" : "";
  const hold = holding ? " · Holding" : "";
  return `${stage} · ${voices} · ${bpmLabel} BPM${high}${hold}`;
}
