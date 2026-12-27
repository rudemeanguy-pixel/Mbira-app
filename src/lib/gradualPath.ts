/** Gradual performance path. Cycle counts are a starting point, not a fixed traditional sequence. */

export const GRADUAL_PATH_STAGES = [
  "basic",
  "high-one-phrase",
  "high-extend",
  "bass",
  "return",
] as const;

export type GradualPathStage = (typeof GRADUAL_PATH_STAGES)[number];

export const GRADUAL_PATH_CYCLES: Record<GradualPathStage, number> = {
  basic: 3,
  "high-one-phrase": 2,
  "high-extend": 3,
  bass: 2,
  return: 2,
};

export function nextGradualStage(stage: GradualPathStage): GradualPathStage {
  const index = GRADUAL_PATH_STAGES.indexOf(stage);
  return GRADUAL_PATH_STAGES[(index + 1) % GRADUAL_PATH_STAGES.length];
}

export function gradualStageLabel(stage: GradualPathStage): string {
  if (stage === "basic") return "Basic pair";
  if (stage === "high-one-phrase") return "High line in one phrase";
  if (stage === "high-extend") return "High line extended";
  if (stage === "bass") return "Bass variation on one player";
  return "Return to basic";
}

export function applyGradualHighPhrase<T extends { keyIds: string[]; hint: string }>(
  steps: T[],
  stage: GradualPathStage,
  phraseLimit: number
): T[] {
  if (stage === "basic" || stage === "return" || stage === "bass") return steps;
  const phraseSize = Math.max(1, Math.round(steps.length / 4));
  const maxPhrase = stage === "high-one-phrase" ? 1 : Math.max(1, phraseLimit);
  return steps.map((step, i) => {
    const phrase = Math.floor(i / phraseSize) + 1;
    if (phrase <= maxPhrase) return step;
    return { ...step, keyIds: step.keyIds.filter((id) => !/^R(9|1[0-3])$/.test(id) && id !== "L8") };
  });
}
