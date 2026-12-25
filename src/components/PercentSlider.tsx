import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type PointerEvent as ReactPointerEvent,
} from "react";
import { isSliderNudgeKey, nextSliderValueFromKey } from "../lib/sliderKeyboard";
import { useSliderHoldRepeat } from "../lib/useSliderHoldRepeat";

const DRAG_THRESHOLD_PX = 3;

export type PercentSliderProps = {
  value: number;
  min?: number;
  max?: number;
  step?: number;
  onChange: (value: number) => void;
  "aria-label"?: string;
  disabled?: boolean;
  accentColor?: string;
  height?: number;
  style?: CSSProperties;
};

function clamp(n: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, n));
}

function snap(value: number, min: number, max: number, step: number): number {
  const safeStep = step > 0 ? step : 1;
  const snapped = min + Math.round((value - min) / safeStep) * safeStep;
  const rounded = Number(snapped.toFixed(6));
  return clamp(rounded, min, max);
}

export function PercentSlider({
  value,
  min = 0,
  max = 100,
  step = 1,
  onChange,
  "aria-label": ariaLabel,
  disabled = false,
  accentColor = "#3B82F6",
  height = 112,
  style,
}: PercentSliderProps) {
  const trackRef = useRef<HTMLDivElement | null>(null);
  const activePointerRef = useRef<number | null>(null);
  const startYRef = useRef(0);
  const startXRef = useRef(0);
  const draggingRef = useRef(false);
  const [dragValue, setDragValue] = useState<number | null>(null);

  const shown = dragValue ?? value;
  const shownRef = useRef(shown);
  shownRef.current = shown;
  const span = Math.max(1e-6, max - min);
  const ratio = clamp((shown - min) / span, 0, 1);
  const thumbTop = 8 + (1 - ratio) * Math.max(0, height - 16);

  const valueFromClientY = useCallback(
    (clientY: number) => {
      const el = trackRef.current;
      if (!el) return shown;
      const rect = el.getBoundingClientRect();
      const trackSpan = Math.max(1, rect.height);
      const nextRatio = 1 - (clientY - rect.top) / trackSpan;
      return snap(min + clamp(nextRatio, 0, 1) * (max - min), min, max, step);
    },
    [max, min, shown, step]
  );

  const commit = useCallback(
    (next: number) => {
      setDragValue(next);
      if (next !== value) onChange(next);
    },
    [onChange, value]
  );

  const releasePointer = useCallback((pointerId: number | null) => {
    const el = trackRef.current;
    if (el && pointerId !== null) {
      try {
        if (el.hasPointerCapture(pointerId)) el.releasePointerCapture(pointerId);
      } catch {
        // Capture may already be gone after pointercancel / lostpointercapture.
      }
    }
    activePointerRef.current = null;
    draggingRef.current = false;
  }, []);

  useEffect(() => {
    if (dragValue !== null && activePointerRef.current === null && dragValue === value) {
      setDragValue(null);
    }
  }, [dragValue, value]);

  useEffect(() => {
    return () => {
      const pointerId = activePointerRef.current;
      const el = trackRef.current;
      if (el && pointerId !== null) {
        try {
          if (el.hasPointerCapture(pointerId)) el.releasePointerCapture(pointerId);
        } catch {
          // Unmounting while a drag is active.
        }
      }
    };
  }, []);

  const onPointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (disabled || e.button !== 0) return;
    e.preventDefault();
    e.stopPropagation();
    const el = e.currentTarget;
    try {
      el.setPointerCapture(e.pointerId);
    } catch {
      // Some environments reject capture; tracking still uses the element handlers.
    }
    activePointerRef.current = e.pointerId;
    startXRef.current = e.clientX;
    startYRef.current = e.clientY;
    draggingRef.current = false;
    el.focus();
  };

  const onPointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (disabled || activePointerRef.current !== e.pointerId) return;
    const dx = e.clientX - startXRef.current;
    const dy = e.clientY - startYRef.current;
    if (!draggingRef.current) {
      if (Math.hypot(dx, dy) < DRAG_THRESHOLD_PX) return;
      draggingRef.current = true;
    }
    e.preventDefault();
    commit(valueFromClientY(e.clientY));
  };

  const finishPointer = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (activePointerRef.current !== e.pointerId) return;
    commit(valueFromClientY(e.clientY));
    releasePointer(e.pointerId);
  };

  const onLostPointerCapture = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (activePointerRef.current !== e.pointerId) return;
    activePointerRef.current = null;
    draggingRef.current = false;
  };

  const applyKey = (key: string, shiftKey: boolean) => {
    const next = nextSliderValueFromKey(shownRef.current, min, max, step, { key, shiftKey });
    if (next === null) return false;
    shownRef.current = next;
    if (next !== value) onChange(next);
    return true;
  };

  const hold = useSliderHoldRepeat((key, shiftKey) => {
    applyKey(key, shiftKey);
  });

  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (disabled) return;
    if (!applyKey(e.key, e.shiftKey)) return;
    e.preventDefault();
    e.stopPropagation();
    if (!e.repeat && isSliderNudgeKey(e.key)) hold.startHold(e.key, e.shiftKey);
  };

  const onKeyUp = (e: KeyboardEvent<HTMLDivElement>) => {
    if (isSliderNudgeKey(e.key)) hold.stopHold();
  };

  return (
    <div
      ref={trackRef}
      role="slider"
      tabIndex={disabled ? -1 : 0}
      aria-label={ariaLabel}
      aria-valuemin={min}
      aria-valuemax={max}
      aria-valuenow={shown}
      aria-disabled={disabled || undefined}
      aria-orientation="vertical"
      className="percent-slider"
      data-percent-slider="vertical"
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={finishPointer}
      onPointerCancel={finishPointer}
      onLostPointerCapture={onLostPointerCapture}
      onKeyDown={onKeyDown}
      onKeyUp={onKeyUp}
      onBlur={() => hold.stopHold()}
      style={{
        position: "relative",
        width: 40,
        height,
        flex: "0 0 auto",
        touchAction: "none",
        userSelect: "none",
        WebkitUserSelect: "none",
        cursor: disabled ? "default" : "pointer",
        opacity: disabled ? 0.45 : 1,
        outline: "none",
        ...style,
      }}
    >
      <div
        style={{
          position: "absolute",
          left: "50%",
          top: 8,
          bottom: 8,
          width: 8,
          marginLeft: -4,
          borderRadius: 999,
          background: "rgba(148, 163, 184, 0.35)",
          overflow: "hidden",
        }}
      >
        <div
          style={{
            position: "absolute",
            left: 0,
            right: 0,
            bottom: 0,
            height: `${ratio * 100}%`,
            background: accentColor,
          }}
        />
      </div>
      <div
        style={{
          position: "absolute",
          left: "50%",
          top: thumbTop,
          width: 18,
          height: 18,
          marginLeft: -9,
          marginTop: -9,
          borderRadius: "50%",
          background: "#FFFFFF",
          border: `2px solid ${accentColor}`,
          boxShadow: "0 1px 4px rgba(0,0,0,0.35)",
          pointerEvents: "none",
        }}
      />
    </div>
  );
}
