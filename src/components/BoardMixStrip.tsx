import type { CSSProperties } from "react";

export type BoardMixStripProps = {
  slot: number;
  volume: number;
  pan: number;
  color: string;
  compact?: boolean;
  onVolume: (volume: number) => void;
  onPan: (pan: number) => void;
  onToggle: () => void;
};

function panLabel(pan: number): string {
  if (Math.abs(pan) < 0.05) return "C";
  return pan < 0 ? `L${Math.round(-pan * 100)}` : `R${Math.round(pan * 100)}`;
}

export function BoardMixStrip({
  slot,
  volume,
  pan,
  color,
  compact = false,
  onVolume,
  onPan,
  onToggle,
}: BoardMixStripProps) {
  const on = volume > 0;
  const row: CSSProperties = compact
    ? {
        display: "grid",
        gridTemplateColumns: "minmax(0, 1fr) minmax(0, 1fr) auto",
        gridTemplateAreas: `"name name toggle" "vol pan toggle"`,
        alignItems: "center",
        columnGap: 8,
        rowGap: 6,
        padding: "6px 8px",
        borderRadius: 8,
        background: "rgba(28, 18, 11, 0.88)",
        border: `1px solid ${color}99`,
        touchAction: "manipulation",
      }
    : {
        display: "flex",
        flexWrap: "wrap",
        alignItems: "center",
        gap: 8,
        padding: "6px 8px",
        borderRadius: 8,
        background: "rgba(28, 18, 11, 0.88)",
        border: `1px solid ${color}99`,
        touchAction: "manipulation",
      };
  const label: CSSProperties = {
    fontSize: compact ? 10 : 11,
    fontWeight: 800,
    color: "#F6E8D4",
    whiteSpace: "nowrap",
  };
  const range: CSSProperties = {
    flex: "1 1 88px",
    minWidth: compact ? 48 : 96,
    maxWidth: compact ? "100%" : 220,
    width: compact ? "100%" : undefined,
    height: 28,
    accentColor: color,
    cursor: "pointer",
  };
  const readout: CSSProperties = {
    ...label,
    minWidth: 36,
    textAlign: "right",
    fontVariantNumeric: "tabular-nums",
    paddingRight: 2,
  };

  return (
    <div
      data-testid={`board-mix-${slot}`}
      data-board-mix-slot={slot}
      data-board-mix-vol={volume}
      data-board-mix-pan={Math.round(pan * 100)}
      data-board-mix-on={on ? "1" : "0"}
      data-board-mix-compact={compact ? "1" : "0"}
      style={row}
      onPointerDown={(event) => event.stopPropagation()}
      onTouchStart={(event) => event.stopPropagation()}
    >
      <span style={{ ...label, color, gridArea: compact ? "name" : undefined }}>{`M${slot} mix`}</span>
      <label
        style={{
          display: "inline-flex",
          alignItems: "center",
          gap: 6,
          flex: compact ? undefined : "1 1 140px",
          minWidth: 0,
          gridArea: compact ? "vol" : undefined,
        }}
      >
        <span style={label}>Vol</span>
        <input
          type="range"
          min={0}
          max={100}
          step={5}
          value={volume}
          aria-label={`M${slot} board volume`}
          data-testid={`board-mix-vol-${slot}`}
          onChange={(event) => onVolume(Number(event.target.value))}
          style={range}
        />
        <span style={readout}>{on ? `${volume}%` : "Off"}</span>
      </label>
      <label
        style={{
          display: "inline-flex",
          alignItems: "center",
          gap: 6,
          flex: compact ? undefined : "1 1 120px",
          minWidth: 0,
          gridArea: compact ? "pan" : undefined,
        }}
      >
        <span style={label}>Pan</span>
        <input
          type="range"
          min={-100}
          max={100}
          step={5}
          value={Math.round(pan * 100)}
          aria-label={`M${slot} board stereo pan`}
          data-testid={`board-mix-pan-${slot}`}
          onChange={(event) => onPan(Number(event.target.value) / 100)}
          style={range}
        />
        <span style={readout}>{panLabel(pan)}</span>
      </label>
      <button
        type="button"
        role="switch"
        aria-checked={on}
        aria-label={`${on ? "Mute" : "Unmute"} Mbira ${slot} from the board`}
        data-testid={`board-mix-toggle-${slot}`}
        onClick={onToggle}
        style={{
          minHeight: 32,
          padding: "4px 10px",
          borderRadius: 999,
          border: `1px solid ${color}`,
          background: on ? color : "#44403C",
          color: "#FFFFFF",
          fontSize: 11,
          fontWeight: 800,
          cursor: "pointer",
          gridArea: compact ? "toggle" : undefined,
          justifySelf: compact ? "end" : undefined,
          alignSelf: compact ? "center" : undefined,
        }}
      >
        {on ? "On" : "Muted"}
      </button>
    </div>
  );
}
