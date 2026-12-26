import {
  useCallback,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type PointerEvent as ReactPointerEvent,
} from "react";
import { isSliderNudgeKey, nextSliderValueFromKey } from "../lib/sliderKeyboard";
import { useSliderHoldRepeat } from "../lib/useSliderHoldRepeat";

const DRAG_THRESHOLD_PX = 3;
const DOUBLE_TAP_MS = 320;

export type RotaryKnobProps = {
  id: string;
  label: string;
  hint: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  accent: string;
  valueText?: string;
  resetValue?: number;
  onChange: (value: number) => void;
  surface: string;
  track: string;
  text: string;
  muted: string;
  border: string;
};

function clamp(n: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, n));
}

function snap(value: number, min: number, max: number, step: number): number {
  const safeStep = step > 0 ? step : 1;
  const snapped = min + Math.round((value - min) / safeStep) * safeStep;
  return clamp(Number(snapped.toFixed(6)), min, max);
}

export function RotaryKnob({
  id,
  label,
  hint,
  value,
  min,
  max,
  step = 1,
  accent,
  valueText,
  resetValue,
  onChange,
  surface,
  track,
  text,
  muted,
  border,
}: RotaryKnobProps) {
  const knobRef = useRef<HTMLDivElement | null>(null);
  const activePointerRef = useRef<number | null>(null);
  const startXRef = useRef(0);
  const startYRef = useRef(0);
  const startValueRef = useRef(value);
  const draggingRef = useRef(false);
  const lastTapAtRef = useRef(0);
  const [dragValue, setDragValue] = useState<number | null>(null);

  const shown = dragValue ?? value;
  const shownRef = useRef(shown);
  shownRef.current = shown;
  const span = Math.max(1, max - min);
  const ratio = clamp((shown - min) / span, 0, 1);
  const bipolar = min < 0 && max > 0;
  const centerRatio = bipolar ? clamp((0 - min) / span, 0, 1) : 0;
  const fillStart = bipolar ? Math.min(centerRatio, ratio) * 100 : 0;
  const fillEnd = bipolar ? Math.max(centerRatio, ratio) * 100 : ratio * 100;
  const needleDeg = -135 + ratio * 270;
  const pixelsPerStep = Math.max(1.15, 140 / span);

  const commit = useCallback(
    (next: number) => {
      const snapped = snap(next, min, max, step);
      setDragValue(snapped);
      if (snapped !== value) onChange(snapped);
    },
    [max, min, onChange, step, value]
  );

  const valueFromDelta = useCallback(
    (clientX: number, clientY: number) => {
      const dy = startYRef.current - clientY;
      const dx = clientX - startXRef.current;
      const travel = dy + dx * 0.45;
      return snap(startValueRef.current + travel / pixelsPerStep, min, max, step);
    },
    [max, min, pixelsPerStep, step]
  );

  const maybeReset = () => {
    if (resetValue === undefined) return;
    const now = Date.now();
    if (now - lastTapAtRef.current <= DOUBLE_TAP_MS) {
      lastTapAtRef.current = 0;
      commit(resetValue);
      return;
    }
    lastTapAtRef.current = now;
  };

  const onPointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.button !== 0 && event.pointerType === "mouse") return;
    event.preventDefault();
    knobRef.current?.focus();
    activePointerRef.current = event.pointerId;
    startXRef.current = event.clientX;
    startYRef.current = event.clientY;
    startValueRef.current = shown;
    draggingRef.current = false;
    event.currentTarget.setPointerCapture(event.pointerId);
  };

  const onPointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (activePointerRef.current !== event.pointerId) return;
    const dist = Math.hypot(event.clientX - startXRef.current, event.clientY - startYRef.current);
    if (!draggingRef.current && dist < DRAG_THRESHOLD_PX) return;
    draggingRef.current = true;
    commit(valueFromDelta(event.clientX, event.clientY));
  };

  const endPointer = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (activePointerRef.current !== event.pointerId) return;
    const wasDrag = draggingRef.current;
    activePointerRef.current = null;
    draggingRef.current = false;
    setDragValue(null);
    try {
      event.currentTarget.releasePointerCapture(event.pointerId);
    } catch {
      // Capture may already be released.
    }
    if (!wasDrag) maybeReset();
  };

  const applyKey = (key: string, shiftKey: boolean) => {
    const next = nextSliderValueFromKey(shownRef.current, min, max, step, { key, shiftKey });
    if (next === null) return false;
    shownRef.current = next;
    commit(next);
    setDragValue(null);
    return true;
  };

  const hold = useSliderHoldRepeat((key, shiftKey) => {
    applyKey(key, shiftKey);
  });

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if ((event.key === "0" || event.key === "Delete") && resetValue !== undefined) {
      event.preventDefault();
      commit(resetValue);
      setDragValue(null);
      return;
    }
    if (!applyKey(event.key, event.shiftKey)) return;
    event.preventDefault();
    event.stopPropagation();
    if (!event.repeat && isSliderNudgeKey(event.key)) hold.startHold(event.key, event.shiftKey);
  };

  const onKeyUp = (event: KeyboardEvent<HTMLDivElement>) => {
    if (isSliderNudgeKey(event.key)) hold.stopHold();
  };

  const wrapStyle: CSSProperties = {
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    gap: 6,
    padding: "8px 6px",
    borderRadius: 12,
    background: surface,
    border: `1px solid ${border}`,
  };

  return (
    <div style={wrapStyle}>
      <div
        ref={knobRef}
        className="rotary-knob"
        role="slider"
        tabIndex={0}
        aria-label={label}
        aria-valuemin={min}
        aria-valuemax={max}
        aria-valuenow={shown}
        aria-valuetext={valueText ?? `${shown}`}
        data-testid={`${id}-knob`}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={endPointer}
        onPointerCancel={endPointer}
        onDoubleClick={() => {
          if (resetValue !== undefined) commit(resetValue);
        }}
        onKeyDown={onKeyDown}
        onKeyUp={onKeyUp}
        onBlur={() => hold.stopHold()}
        style={{
          width: 76,
          height: 76,
          borderRadius: "50%",
          background: bipolar
            ? `conic-gradient(${track} 0 ${fillStart}%, ${accent} ${fillStart}% ${fillEnd}%, ${track} ${fillEnd}% 100%)`
            : `conic-gradient(${accent} ${ratio * 100}%, ${track} 0)`,
          display: "grid",
          placeItems: "center",
          boxShadow: "inset 0 0 0 8px rgba(0,0,0,0.08)",
          touchAction: "none",
          userSelect: "none",
          cursor: "ns-resize",
          outline: "none",
        }}
      >
        <span
          aria-hidden="true"
          style={{
            width: 50,
            height: 50,
            borderRadius: "50%",
            background: surface,
            display: "grid",
            placeItems: "center",
            position: "relative",
            fontSize: 15,
            fontWeight: 800,
            color: text,
            fontVariantNumeric: "tabular-nums",
          }}
        >
          <span
            style={{
              position: "absolute",
              width: 3,
              height: 16,
              borderRadius: 99,
              background: accent,
              top: 4,
              transform: `rotate(${needleDeg}deg)`,
              transformOrigin: "50% 21px",
            }}
          />
          {shown}
        </span>
      </div>
      <span style={{ fontSize: 11, fontWeight: 800, color: text, textAlign: "center" }}>{label}</span>
      <span style={{ fontSize: 10, color: muted, textAlign: "center", minHeight: 24 }}>{hint}</span>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={shown}
        aria-label={`${label} slider`}
        data-testid={id}
        onChange={(event) => onChange(Number(event.target.value))}
        style={{ width: "100%", accentColor: accent, height: 18 }}
      />
    </div>
  );
}
