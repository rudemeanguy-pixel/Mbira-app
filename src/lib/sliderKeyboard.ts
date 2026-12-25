/**
 * Shared Left/Right (and Up/Down) keyboard math for Mixing Station sliders,
 * rotary knobs, and Hosho level. Pointer drag and arrow keys share the same
 * min/max/step clamps.
 */

export type SliderKeyIntent = {
  key: string;
  shiftKey?: boolean;
};

export function isSliderNudgeKey(key: string): boolean {
  return key === "ArrowLeft" || key === "ArrowRight" || key === "ArrowUp" || key === "ArrowDown";
}

export function sliderFineStep(step: number): number {
  const safe = step > 0 ? step : 1;
  if (safe <= 1) return safe;
  return Math.max(1, Math.round(safe / 5) || 1);
}

export function snapSliderValue(value: number, min: number, max: number, step: number): number {
  const safeStep = step > 0 ? step : 1;
  const snapped = min + Math.round((value - min) / safeStep) * safeStep;
  const rounded = Number(snapped.toFixed(6));
  return Math.min(max, Math.max(min, rounded));
}

export function sliderKeyStep(step: number, shiftKey = false): number {
  const safe = step > 0 ? step : 1;
  return shiftKey ? sliderFineStep(safe) : safe;
}

/** Next value for a focused slider/knob. Returns null when the key is not a nudge. */
export function nextSliderValueFromKey(
  current: number,
  min: number,
  max: number,
  step: number,
  intent: SliderKeyIntent
): number | null {
  const deltaStep = sliderKeyStep(step, intent.shiftKey === true);
  let next = current;
  if (intent.key === "ArrowRight" || intent.key === "ArrowUp") next = current + deltaStep;
  else if (intent.key === "ArrowLeft" || intent.key === "ArrowDown") next = current - deltaStep;
  else if (intent.key === "Home") next = min;
  else if (intent.key === "End") next = max;
  else if (intent.key === "PageUp") next = current + deltaStep * 10;
  else if (intent.key === "PageDown") next = current - deltaStep * 10;
  else return null;
  const snapStep = intent.shiftKey ? sliderFineStep(step) : step;
  return snapSliderValue(next, min, max, snapStep > 0 ? snapStep : 1);
}

export const SLIDER_HOLD_DELAY_MS = 280;
export const SLIDER_HOLD_REPEAT_MS = 70;
