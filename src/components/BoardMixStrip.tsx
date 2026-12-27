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
  const row: CSSProperties = {
    display: "flex",
    flexWrap: "wrap",
    alignItems: "center",
    gap: compact ? 6 : 8,
    padding: compact ? "4px 6px" : "6px 8px",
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
    minWidth: compact ? 72 : 96,
    maxWidth: compact ? 160 : 220,
    height: 28,
    accentColor: color,
    cursor: "pointer",
  };

  return (
    <div
      data-testid={`board-mix-${slot}`}
      data-board-mix-slot={slot}
      data-board-mix-vol={volume}
      data-board-mix-pan={Math.round(pan * 100)}
      data-board-mix-on={on ? "1" : "0"}
      style={row}
      onPointerDown={(event) => event.stopPropagation()}
      onTouchStart={(event) => event.stopPropagation()}
    >
      <span style={{ ...label, color }}>{`M${slot} mix`}</span>
      <label style={{ display: "inline-flex", alignItems: "center", gap: 6, flex: "1 1 140px", minWidth: 0 }}>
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
        <span style={{ ...label, minWidth: 32, textAlign: "right", fontVariantNumeric: "tabular-nums" }}>
          {on ? `${volume}%` : "Off"}
        </span>
      </label>
      <label style={{ display: "inline-flex", alignItems: "center", gap: 6, flex: "1 1 120px", minWidth: 0 }}>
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
        <span style={{ ...label, minWidth: 28, textAlign: "right" }}>{panLabel(pan)}</span>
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
        }}
      >
        {on ? "On" : "Muted"}
      </button>
    </div>
  );
}
