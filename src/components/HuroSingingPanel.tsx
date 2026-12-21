import { PercentSlider } from "./PercentSlider";
import {
  HURO_STYLES,
  type HuroStyleId,
} from "../audio/huroSingingEngine";

type ThemeLike = {
  bg: { subtle: string; elevated: string };
  text: { primary: string; secondary: string };
  border: { subtle: string; strong: string };
};

export type HuroSingingPanelProps = {
  theme: ThemeLike;
  singingOn: boolean;
  huroVol: number;
  mahoneraVol: number;
  style: HuroStyleId;
  brightness: number;
  onToggle: (next: boolean) => void;
  onHuroVol: (next: number) => void;
  onMahoneraVol: (next: number) => void;
  onStyle: (next: HuroStyleId) => void;
  onBrightness: (next: number) => void;
  compact?: boolean;
};

function MixToggle({
  checked,
  onChange,
  label,
  accent,
  theme,
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  label: string;
  accent: string;
  theme: ThemeLike;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      data-singing-toggle="true"
      onClick={() => onChange(!checked)}
      style={{
        position: "relative",
        width: 42,
        height: 22,
        borderRadius: 999,
        border: `1px solid ${accent}`,
        background: checked ? accent : theme.bg.subtle,
        cursor: "pointer",
        padding: 0,
        flex: "0 0 auto",
        transition: "background 0.15s ease",
      }}
    >
      <span
        style={{
          position: "absolute",
          top: 2,
          left: checked ? 22 : 2,
          width: 16,
          height: 16,
          borderRadius: "50%",
          background: "#FFFFFF",
          boxShadow: "0 1px 3px rgba(0,0,0,0.35)",
          transition: "left 0.15s ease",
        }}
      />
    </button>
  );
}

export function HuroSingingPanel({
  theme,
  singingOn,
  huroVol,
  mahoneraVol,
  style,
  brightness,
  onToggle,
  onHuroVol,
  onMahoneraVol,
  onStyle,
  onBrightness,
  compact = false,
}: HuroSingingPanelProps) {
  return (
    <div
      data-huro-singing-panel="true"
      data-singing-on={singingOn ? "1" : "0"}
      data-singing-style={style}
      style={{
        gridColumn: "1 / -1",
        display: "flex",
        flexDirection: "column",
        gap: compact ? 6 : 8,
        padding: compact ? "8px 10px" : "8px 12px",
        marginTop: 4,
        borderRadius: 10,
        background: theme.bg.subtle,
        border: `1px solid ${singingOn ? "rgba(244,114,182,0.7)" : theme.border.subtle}`,
        minHeight: compact ? 168 : 184,
      }}
    >
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 8,
        }}
      >
        <div style={{ display: "flex", flexDirection: "column", gap: 2, minWidth: 0 }}>
          <span style={{ fontSize: 12, fontWeight: 800, color: "#F9A8D4" }}>
            Huro Singing · African vocal layer
          </span>
          <span style={{ fontSize: 11, fontWeight: 600, color: theme.text.secondary }}>
            High Huro yodel and deep Mahon&apos;era chant, locked to the song key and pulse
          </span>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <span
            style={{
              fontSize: 11,
              fontWeight: 800,
              color: singingOn ? "#F9A8D4" : theme.text.secondary,
              minWidth: 72,
              textAlign: "right",
              fontVariantNumeric: "tabular-nums",
            }}
          >
            {singingOn ? "Singing On" : "Singing Off"}
          </span>
          <MixToggle
            checked={singingOn}
            onChange={onToggle}
            label={singingOn ? "Turn Huro singing off" : "Turn Huro singing on"}
            accent="#DB2777"
            theme={theme}
          />
        </div>
      </div>

      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          alignItems: "flex-end",
          gap: 12,
        }}
      >
        <label
          style={{
            display: "flex",
            alignItems: "center",
            gap: 6,
            fontSize: 11,
            fontWeight: 800,
            color: "#F9A8D4",
          }}
        >
          Huro
          <PercentSlider
            aria-label="Huro high voice level"
            min={0}
            max={100}
            step={1}
            value={huroVol}
            onChange={onHuroVol}
            accentColor="#DB2777"
            height={compact ? 76 : 88}
          />
          <span style={{ minWidth: 32, textAlign: "right", color: theme.text.secondary, fontVariantNumeric: "tabular-nums" }}>
            {huroVol}%
          </span>
        </label>
        <label
          style={{
            display: "flex",
            alignItems: "center",
            gap: 6,
            fontSize: 11,
            fontWeight: 800,
            color: "#C4B5FD",
          }}
        >
          Mahon&apos;era
          <PercentSlider
            aria-label="Mahon'era low voice level"
            min={0}
            max={100}
            step={1}
            value={mahoneraVol}
            onChange={onMahoneraVol}
            accentColor="#7C3AED"
            height={compact ? 76 : 88}
          />
          <span style={{ minWidth: 32, textAlign: "right", color: theme.text.secondary, fontVariantNumeric: "tabular-nums" }}>
            {mahoneraVol}%
          </span>
        </label>
        <label
          style={{
            display: "flex",
            alignItems: "center",
            gap: 6,
            fontSize: 11,
            fontWeight: 800,
            color: "#FDE68A",
          }}
        >
          Brightness
          <PercentSlider
            aria-label="Vocal vowel brightness"
            min={0}
            max={100}
            step={1}
            value={brightness}
            onChange={onBrightness}
            accentColor="#D97706"
            height={compact ? 76 : 88}
          />
          <span style={{ minWidth: 32, textAlign: "right", color: theme.text.secondary, fontVariantNumeric: "tabular-nums" }}>
            {brightness}%
          </span>
        </label>
      </div>

      <div
        role="radiogroup"
        aria-label="Huro singing style"
        data-singing-style-selector="true"
        style={{
          display: "flex",
          flexWrap: "wrap",
          alignItems: "center",
          gap: 4,
          minHeight: 32,
        }}
      >
        {HURO_STYLES.map((pattern) => {
          const active = pattern.id === style;
          return (
            <button
              key={pattern.id}
              type="button"
              role="radio"
              aria-checked={active}
              aria-label={`${pattern.label}: ${pattern.hint}`}
              title={`${pattern.label} — ${pattern.hint}`}
              data-singing-style-option={pattern.id}
              onClick={() => onStyle(pattern.id)}
              style={{
                padding: compact ? "4px 8px" : "5px 9px",
                minHeight: compact ? 26 : 30,
                minWidth: compact ? 62 : 78,
                borderRadius: 8,
                border: active ? "1px solid #F9A8D4" : "1px solid rgba(219,39,119,0.55)",
                background: active ? "#BE185D" : "rgba(131, 24, 67, 0.45)",
                color: "#FDF2F8",
                fontSize: compact ? 10 : 11,
                fontWeight: 700,
                cursor: "pointer",
                lineHeight: 1.15,
                whiteSpace: "nowrap",
              }}
            >
              {compact ? pattern.shortLabel : pattern.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}
