import { useGrokTheme } from "../lib/canvasShim";
import {
  DEFAULT_REFERENCE_HZ,
  MAX_REFERENCE_HZ,
  MIN_REFERENCE_HZ,
  setReferenceHz,
  useReferenceHz,
} from "../lib/referencePitch";

function formatHz(hz: number): string {
  return Number.isInteger(hz) ? String(hz) : hz.toFixed(1);
}

export function ReferencePitchControl() {
  const theme = useGrokTheme();
  const referenceHz = useReferenceHz();
  const is432 = Math.abs(referenceHz - 432) < 0.05;
  const is440 = Math.abs(referenceHz - DEFAULT_REFERENCE_HZ) < 0.05;

  const pill = (active: boolean) => ({
    borderRadius: 999,
    border: active ? "2px solid #F59E0B" : `1px solid ${theme.border.strong}`,
    background: active ? "#B45309" : theme.bg.subtle,
    color: active ? "#FFFFFF" : theme.text.primary,
    padding: "5px 9px",
    fontSize: 12,
    fontWeight: 800,
    cursor: "pointer",
    lineHeight: 1.2,
  });

  return (
    <div
      data-testid="reference-pitch-control"
      role="group"
      aria-label="Reference pitch"
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: 6,
        flexWrap: "wrap",
        padding: "3px 6px",
        borderRadius: 999,
        border: `1px solid ${theme.border.strong}`,
        background: theme.bg.subtle,
      }}
    >
      <span
        style={{
          fontSize: 11,
          fontWeight: 800,
          letterSpacing: 0.2,
          color: theme.text.secondary,
          paddingLeft: 4,
        }}
      >
        Pitch
      </span>
      <button
        type="button"
        data-testid="reference-pitch-432"
        aria-pressed={is432}
        title="Tune the suite to A = 432 Hz"
        onClick={() => setReferenceHz(432)}
        style={pill(is432)}
      >
        432
      </button>
      <button
        type="button"
        data-testid="reference-pitch-440"
        aria-pressed={is440}
        title="Tune the suite to A = 440 Hz"
        onClick={() => setReferenceHz(440)}
        style={pill(is440)}
      >
        440
      </button>
      <label
        style={{
          display: "inline-flex",
          alignItems: "center",
          gap: 6,
          minWidth: 0,
        }}
      >
        <input
          data-testid="reference-pitch-slider"
          type="range"
          min={MIN_REFERENCE_HZ}
          max={MAX_REFERENCE_HZ}
          step={0.5}
          value={referenceHz}
          aria-label={`Fine reference pitch, ${formatHz(referenceHz)} hertz`}
          onChange={(event) => setReferenceHz(Number(event.target.value))}
          style={{
            width: 88,
            accentColor: "#F59E0B",
            cursor: "pointer",
          }}
        />
        <span
          data-testid="reference-pitch-readout"
          style={{
            minWidth: 52,
            fontSize: 12,
            fontWeight: 800,
            fontVariantNumeric: "tabular-nums",
            color: theme.text.primary,
          }}
        >
          {formatHz(referenceHz)} Hz
        </span>
      </label>
    </div>
  );
}
