import {
  STUDIED_SONGS,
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
  loadError,
  onSelect,
  onPlay,
  onStop,
}: {
  theme: ThemeLike;
  song: StudiedSong;
  playing: boolean;
  loading: boolean;
  loadError: boolean;
  onSelect: (id: string) => void;
  onPlay: () => void;
  onStop: () => void;
}) {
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
        {song.honesty} Two mbira parts and hosho. This entry has no guitar parts.
      </div>
      {loadError && (
        <div style={{ gridColumn: "1 / -1", fontSize: 11, color: theme.text.secondary }}>
          The studied song could not be prepared. Try Play again.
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
