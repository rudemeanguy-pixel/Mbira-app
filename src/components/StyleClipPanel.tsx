import { ARTIST_STYLES, ARTIST_STYLE_IDS, type ArtistStyleId, type VariationDensityId } from "../lib/artistStyles";
import { FACTORY_CLIPS, type ClipSetup } from "../lib/clipSetups";

export function StyleClipPanel({
  artistStyle,
  density,
  notes,
  onStyle,
  onDensity,
  onLaunchClip,
  onSaveNote,
}: {
  artistStyle: ArtistStyleId | "";
  density: VariationDensityId;
  notes: Record<string, string>;
  onStyle: (id: ArtistStyleId) => void;
  onDensity: (id: VariationDensityId) => void;
  onLaunchClip: (clip: ClipSetup) => void;
  onSaveNote: (id: string, note: string) => void;
}) {
  const profile = artistStyle ? ARTIST_STYLES[artistStyle] : null;
  return (
    <div data-testid="style-clip-panel" style={{ display: "flex", flexDirection: "column", gap: 10 }}>
      <div>
        <div style={{ fontSize: 12, fontWeight: 800, marginBottom: 6 }}>Master style · inspired approximations</div>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
          {ARTIST_STYLE_IDS.map((id) => {
            const style = ARTIST_STYLES[id];
            const active = artistStyle === id;
            return (
              <button
                key={id}
                type="button"
                data-testid={`style-${id}`}
                aria-pressed={active}
                onClick={() => onStyle(id)}
                style={{
                  padding: "6px 10px",
                  borderRadius: 999,
                  border: `1px solid ${active ? "#F59E0B" : "rgba(246,232,212,0.28)"}`,
                  background: active ? "#B45309" : "transparent",
                  color: "inherit",
                  fontSize: 12,
                  fontWeight: 800,
                  cursor: "pointer",
                }}
              >
                {style.shortName}
              </button>
            );
          })}
        </div>
      </div>
      <div>
        <div style={{ fontSize: 12, fontWeight: 800, marginBottom: 6 }}>Variation density</div>
        <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
          {(["sparse", "medium", "dense"] as VariationDensityId[]).map((id) => (
            <button
              key={id}
              type="button"
              data-testid={`density-${id}`}
              aria-pressed={density === id}
              onClick={() => onDensity(id)}
              style={{
                padding: "5px 10px",
                borderRadius: 999,
                border: `1px solid ${density === id ? "#F59E0B" : "rgba(246,232,212,0.28)"}`,
                background: density === id ? "#92400E" : "transparent",
                color: "inherit",
                fontSize: 11,
                fontWeight: 800,
                cursor: "pointer",
                textTransform: "capitalize",
              }}
            >
              {id}
            </button>
          ))}
        </div>
      </div>
      {profile ? (
        <div data-testid="style-teaching-note" style={{ fontSize: 12, lineHeight: 1.4, color: "inherit" }}>
          <strong>{profile.displayName}</strong>
          <div>{profile.inspiredBy}</div>
          <div>{profile.teachingNote}</div>
          <label style={{ display: "flex", flexDirection: "column", gap: 4, marginTop: 6 }}>
            Your local note
            <textarea
              data-testid="style-local-note"
              value={notes[profile.id] ?? ""}
              onChange={(event) => onSaveNote(profile.id, event.target.value)}
              rows={2}
              style={{ width: "100%", borderRadius: 8, padding: 6, background: "transparent", color: "inherit", border: "1px solid rgba(120,90,60,0.45)" }}
            />
          </label>
        </div>
      ) : (
        <div style={{ fontSize: 12, opacity: 0.8 }}>Choose a master style to shape variations. These are inspired approximations, not transcriptions.</div>
      )}
      <div>
        <div style={{ fontSize: 12, fontWeight: 800, marginBottom: 6 }}>Clip launcher · one tap, groove stays</div>
        <div data-testid="clip-launcher" style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(120px, 1fr))", gap: 6 }}>
          {FACTORY_CLIPS.map((clip) => (
            <button
              key={clip.id}
              type="button"
              data-testid={`clip-${clip.id}`}
              onClick={() => onLaunchClip(clip)}
              style={{
                textAlign: "left",
                padding: "8px 10px",
                borderRadius: 10,
                border: `1px solid ${clip.color}`,
                background: "rgba(28,18,11,0.7)",
                color: "#F6E8D4",
                cursor: "pointer",
              }}
            >
              <div style={{ fontWeight: 800, fontSize: 12 }}>{clip.label}</div>
              <div style={{ fontSize: 10, opacity: 0.75 }}>{clip.tuningId} · {clip.density}</div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
