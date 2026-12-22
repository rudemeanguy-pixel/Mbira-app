import { PercentSlider } from "./PercentSlider";
import {
  STUDIED_GUITAR_DEFAULT_VOLUME,
  STUDIED_SONGS,
  type StudiedGuitarSettings,
  type StudiedSong,
} from "../audio/studiedSongs";

type ThemeLike = {
  bg: { subtle: string; elevated: string };
  border: { subtle: string; strong: string };
  text: { primary: string; secondary: string };
};

export function StudiedSongBox({
  theme,
  song,
  playing,
  loading,
  guitars,
  loadError,
  onSelect,
  onPlay,
  onStop,
  onGuitars,
}: {
  theme: ThemeLike;
  song: StudiedSong;
  playing: boolean;
  loading: boolean;
  guitars: StudiedGuitarSettings;
  loadError: boolean;
  onSelect: (id: string) => void;
  onPlay: () => void;
  onStop: () => void;
  onGuitars: (next: Partial<StudiedGuitarSettings>) => void;
}) {
  const switchBtn = (on: boolean, color: string, border: string) =>
    ({
      position: "relative" as const,
      width: 42,
      height: 22,
      borderRadius: 999,
      border: "1px solid " + border,
      background: on ? color : theme.bg.subtle,
      cursor: "pointer",
      padding: 0,
    });

  return (
    <div
      data-studied-song-box="true"
      data-studied-song-id={song.id}
      style={{
        gridColumn: "1 / -1",
        display: "grid",
        gridTemplateColumns: "repeat(auto-fit, minmax(175px, 1fr))",
        gap: 8,
        marginTop: 4,
        padding: "8px 10px",
        borderRadius: 8,
        background: theme.bg.subtle,
        border: "1px solid " + theme.border.subtle,
      }}
    >
      <div style={{ gridColumn: "1 / -1", fontSize: 11, fontWeight: 800, color: theme.text.primary }}>
        Studied song · original part in the style of a recording
      </div>
      <div style={{ gridColumn: "1 / -1", display: "flex", flexWrap: "wrap", gap: 8, alignItems: "center" }}>
        <label style={{ display: "flex", flexDirection: "column", gap: 4, fontSize: 12, fontWeight: 700, color: theme.text.primary, flex: 1, minWidth: 180 }}>
          Song
          <select
            aria-label="Studied song"
            data-studied-song-pick="true"
            value={song.id}
            onChange={(e) => onSelect(e.target.value)}
            style={{
              padding: "6px 8px",
              borderRadius: 6,
              border: "1px solid " + theme.border.strong,
              background: theme.bg.elevated,
              color: theme.text.primary,
              fontSize: 13,
              fontWeight: 700,
            }}
          >
            {STUDIED_SONGS.map((s) => (
              <option key={s.id} value={s.id}>
                {s.pickLabel}
              </option>
            ))}
          </select>
        </label>
        <button
          type="button"
          data-studied-song-play="true"
          aria-label={playing ? "Stop studied song" : "Play studied song"}
          onClick={() => (playing ? onStop() : onPlay())}
          style={{
            minHeight: 44,
            padding: "8px 14px",
            borderRadius: 8,
            border: "1px solid " + theme.border.strong,
            background: playing ? "#B45309" : theme.bg.elevated,
            color: playing ? "#FFFFFF" : theme.text.primary,
            fontWeight: 800,
            cursor: "pointer",
          }}
        >
          {loading ? "Preparing…" : playing ? "Stop" : "Play mbira + hosho"}
        </button>
      </div>
      <div style={{ gridColumn: "1 / -1", fontSize: 13, fontWeight: 800, color: theme.text.primary }}>{song.title}</div>
      <div data-studied-song-honesty="true" style={{ gridColumn: "1 / -1", fontSize: 12, color: theme.text.secondary }}>
        {song.honesty}{" "}
        {song.guitars
          ? "The mbira is the focus: mbira and hosho play first. Both guitars stay off until you switch them on."
          : "Two mbira parts and hosho. This entry has no guitar parts."}
      </div>
      {song.guitars && (
      <>
      <div
        data-guitar-part="studied-electric"
        style={{ display: "flex", flexDirection: "column", gap: 4 }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: 12, fontWeight: 700, gap: 6 }}>
          <span style={{ color: "#F472B6" }}>Electric Guitar · chimurenga</span>
          <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
            <span style={{ fontSize: 11, color: theme.text.secondary, minWidth: 32, textAlign: "right" }}>
              {guitars.electricOn && guitars.electricVol > 0 ? guitars.electricVol + "%" : "Off"}
            </span>
            <button
              type="button"
              role="switch"
              aria-checked={guitars.electricOn}
              aria-label="Toggle studied song Electric Guitar · chimurenga"
              onClick={() =>
                onGuitars({
                  electricOn: !guitars.electricOn,
                  ...(!guitars.electricOn && guitars.electricVol === 0 ? { electricVol: STUDIED_GUITAR_DEFAULT_VOLUME } : {}),
                })
              }
              style={switchBtn(guitars.electricOn, "#BE185D", "#F472B6")}
            >
              <span
                style={{
                  position: "absolute",
                  top: 2,
                  left: guitars.electricOn ? 22 : 2,
                  width: 16,
                  height: 16,
                  borderRadius: "50%",
                  background: "#FFFFFF",
                  boxShadow: "0 1px 3px rgba(0,0,0,0.35)",
                }}
              />
            </button>
          </div>
        </div>
        <PercentSlider
          aria-label="Studied song Electric Guitar · chimurenga volume"
          min={0}
          max={100}
          step={5}
          value={guitars.electricVol}
          onChange={(next) => onGuitars({ electricVol: next })}
          accentColor="#F472B6"
        />
      </div>
      <div data-guitar-part="studied-acoustic" style={{ display: "flex", flexDirection: "column", gap: 4 }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: 12, fontWeight: 700, gap: 6 }}>
          <span style={{ color: "#FBBF24" }}>Acoustic Guitar · Tuku style</span>
          <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
            <span style={{ fontSize: 11, color: theme.text.secondary, minWidth: 32, textAlign: "right" }}>
              {guitars.acousticOn && guitars.acousticVol > 0 ? guitars.acousticVol + "%" : "Off"}
            </span>
            <button
              type="button"
              role="switch"
              aria-checked={guitars.acousticOn}
              aria-label="Toggle studied song Acoustic Guitar · Tuku style"
              onClick={() =>
                onGuitars({
                  acousticOn: !guitars.acousticOn,
                  ...(!guitars.acousticOn && guitars.acousticVol === 0 ? { acousticVol: STUDIED_GUITAR_DEFAULT_VOLUME } : {}),
                })
              }
              style={switchBtn(guitars.acousticOn, "#B45309", "#FBBF24")}
            >
              <span
                style={{
                  position: "absolute",
                  top: 2,
                  left: guitars.acousticOn ? 22 : 2,
                  width: 16,
                  height: 16,
                  borderRadius: "50%",
                  background: "#FFFFFF",
                  boxShadow: "0 1px 3px rgba(0,0,0,0.35)",
                }}
              />
            </button>
          </div>
        </div>
        <PercentSlider
          aria-label="Studied song Acoustic Guitar · Tuku style volume"
          min={0}
          max={100}
          step={5}
          value={guitars.acousticVol}
          onChange={(next) => onGuitars({ acousticVol: next })}
          accentColor="#FBBF24"
        />
      </div>
      </>
      )}
      {loadError && (
        <div style={{ gridColumn: "1 / -1", fontSize: 11, color: theme.text.secondary }}>
          Guitar sounds could not be loaded. The mbira plays without them.
        </div>
      )}
      <div data-studied-song-credit="true" style={{ gridColumn: "1 / -1", fontSize: 10, color: theme.text.secondary }}>
        {song.credit.text}{" "}
        <a href={song.credit.url} target="_blank" rel="noreferrer">
          {song.credit.linkLabel}
        </a>
        .
      </div>
    </div>
  );
}
