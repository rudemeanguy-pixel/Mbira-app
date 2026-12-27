import type { CSSProperties } from "react";
import { clampMixBpm, formatMixBpm, MIX_BPM_MAX, MIX_BPM_MIN, MIX_BPM_STEP, stepMixBpm } from "../lib/mixShare";

type ThemeBits = {
  text: string;
  muted: string;
  surface: string;
  border: string;
};

export function BpmControls({
  bpm,
  onChange,
  theme,
  showRange = true,
  compact = false,
  testId = "bpm-controls",
}: {
  bpm: number;
  onChange: (next: number) => void;
  theme: ThemeBits;
  showRange?: boolean;
  compact?: boolean;
  testId?: string;
}) {
  const shown = formatMixBpm(bpm);
  const nudge = (delta: number) => onChange(stepMixBpm(bpm, delta));
  const buttonStyle: CSSProperties = {
    padding: compact ? "4px 7px" : "6px 8px",
    borderRadius: 7,
    border: `1px solid ${theme.border}`,
    background: theme.surface,
    color: theme.text,
    fontSize: compact ? 11 : 12,
    fontWeight: 800,
    cursor: "pointer",
    whiteSpace: "nowrap",
  };

  return (
    <div
      data-testid={testId}
      style={{
        display: "inline-flex",
        flexWrap: "wrap",
        alignItems: "center",
        gap: 4,
        padding: compact ? "3px 6px" : "5px 8px",
        borderRadius: 10,
        background: theme.surface,
        border: `1px solid ${theme.border}`,
        fontSize: compact ? 11 : 13,
        fontWeight: 700,
        color: theme.text,
      }}
    >
      <button type="button" data-testid={`${testId}-minus-1`} aria-label="Slow down 1 BPM" onClick={() => nudge(-1)} style={buttonStyle}>
        −1 BPM
      </button>
      <button type="button" data-testid={`${testId}-minus-tenth`} aria-label="Slow down 0.1 BPM" onClick={() => nudge(-0.1)} style={buttonStyle}>
        −0.1
      </button>
      <label style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
        <input
          type="number"
          data-testid={`${testId}-input`}
          min={MIX_BPM_MIN}
          max={MIX_BPM_MAX}
          step={MIX_BPM_STEP}
          value={shown}
          aria-label="Tempo in BPM"
          onChange={(event) => onChange(clampMixBpm(Number(event.target.value)))}
          style={{
            width: compact ? 52 : 58,
            textAlign: "center",
            fontWeight: 800,
            fontVariantNumeric: "tabular-nums",
            borderRadius: 6,
            border: `1px solid ${theme.border}`,
            background: "transparent",
            color: theme.text,
            padding: "3px 2px",
          }}
        />
        <span data-testid={`${testId}-readout`} style={{ minWidth: 28 }}>
          BPM
        </span>
      </label>
      {showRange ? (
        <input
          type="range"
          data-testid={`${testId}-range`}
          min={MIX_BPM_MIN}
          max={MIX_BPM_MAX}
          step={MIX_BPM_STEP}
          value={clampMixBpm(bpm)}
          aria-label="Tempo slider"
          onChange={(event) => onChange(clampMixBpm(Number(event.target.value)))}
          style={{ width: compact ? 72 : 96 }}
        />
      ) : null}
      <button type="button" data-testid={`${testId}-plus-tenth`} aria-label="Speed up 0.1 BPM" onClick={() => nudge(0.1)} style={buttonStyle}>
        +0.1
      </button>
      <button type="button" data-testid={`${testId}-plus-1`} aria-label="Speed up 1 BPM" onClick={() => nudge(1)} style={buttonStyle}>
        +1 BPM
      </button>
    </div>
  );
}
