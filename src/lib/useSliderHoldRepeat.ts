import { useEffect, useRef } from "react";
import { SLIDER_HOLD_DELAY_MS, SLIDER_HOLD_REPEAT_MS } from "./sliderKeyboard";

/** Hold-to-repeat for focused slider/knob arrow keys. */
export function useSliderHoldRepeat(nudge: (key: string, shiftKey: boolean) => void) {
  const nudgeRef = useRef(nudge);
  nudgeRef.current = nudge;
  const heldRef = useRef<{ key: string; shiftKey: boolean } | null>(null);
  const delayRef = useRef<number | null>(null);
  const repeatRef = useRef<number | null>(null);

  const stop = () => {
    heldRef.current = null;
    if (delayRef.current !== null) window.clearTimeout(delayRef.current);
    if (repeatRef.current !== null) window.clearInterval(repeatRef.current);
    delayRef.current = null;
    repeatRef.current = null;
  };

  useEffect(() => stop, []);

  const start = (key: string, shiftKey: boolean) => {
    stop();
    heldRef.current = { key, shiftKey };
    delayRef.current = window.setTimeout(() => {
      delayRef.current = null;
      repeatRef.current = window.setInterval(() => {
        const held = heldRef.current;
        if (!held) return;
        nudgeRef.current(held.key, held.shiftKey);
      }, SLIDER_HOLD_REPEAT_MS);
    }, SLIDER_HOLD_DELAY_MS);
  };

  return { startHold: start, stopHold: stop };
}
