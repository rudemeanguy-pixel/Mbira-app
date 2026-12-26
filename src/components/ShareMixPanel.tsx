import { useEffect, useState } from "react";
import { useGrokTheme, type CSSProperties } from "../lib/canvasShim";
import { ShareQrCode } from "./ShareQrCode";
import {
  buildShareUrl,
  decodeMixShare,
  deleteSavedBeat,
  encodeMixShare,
  extractMixPayload,
  loadSavedBeats,
  saveBeat,
  shareOrCopyLink,
  type MixShareState,
  type SavedBeat,
} from "../lib/mixShare";

export function ShareMixPanel({
  open,
  onClose,
  buildState,
  onApply,
  align = "left",
  bpm = 105,
  playing = false,
}: {
  open: boolean;
  onClose: () => void;
  buildState: (title: string) => MixShareState;
  onApply: (state: MixShareState) => void;
  align?: "left" | "right";
  bpm?: number;
  playing?: boolean;
}) {
  const theme = useGrokTheme();
  const [title, setTitle] = useState("");
  const [friendLink, setFriendLink] = useState("");
  const [status, setStatus] = useState("");
  const [beats, setBeats] = useState<SavedBeat[]>(() => loadSavedBeats());

  useEffect(() => {
    if (!open) return;
    setBeats(loadSavedBeats());
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      if (document.querySelector('[data-testid="share-mix-qr-fullscreen"]')) return;
      onClose();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  if (!open) return null;

  const state = buildState(title);
  const shareUrl = typeof window === "undefined" ? "" : buildShareUrl(encodeMixShare(state), window.location.href);

  const fieldStyle: CSSProperties = {
    width: "100%",
    boxSizing: "border-box",
    minHeight: 36,
    padding: "6px 8px",
    borderRadius: 8,
    border: `1px solid ${theme.border.strong}`,
    background: theme.bg.subtle,
    color: theme.text.primary,
    fontSize: 13,
  };

  const copyLink = () => {
    const next = buildState(title);
    const url = buildShareUrl(encodeMixShare(next), window.location.href);
    void shareOrCopyLink(url, next.title).then((result) => {
      if (result === "copied") setStatus("Link copied!");
      else if (result === "shared") setStatus("Share sheet opened");
      else if (result === "aborted") setStatus("");
      else setStatus("Could not copy the link");
    });
  };

  const saveCurrent = () => {
    const next = buildState(title);
    setBeats(saveBeat(next.title || "Saved beat", encodeMixShare(next)));
    setStatus("Saved to My Beats");
  };

  const loadFriend = () => {
    const payload = extractMixPayload(friendLink);
    if (!payload) {
      setStatus("Paste a full shared link");
      return;
    }
    const decoded = decodeMixShare(payload);
    if (!decoded.ok) {
      setStatus("That link could not be read");
      return;
    }
    onApply(decoded.state);
  };

  return (
    <div
      role="dialog"
      aria-label="Share Mix"
      data-testid="share-mix-panel"
      onMouseDown={(event) => event.stopPropagation()}
      style={{
        position: "absolute",
        top: "calc(100% + 6px)",
        left: align === "right" ? "auto" : 0,
        right: align === "right" ? 0 : "auto",
        zIndex: 60,
        width: "min(360px, calc(100vw - 16px))",
        maxWidth: "calc(100vw - 16px)",
        boxSizing: "border-box",
        maxHeight: "min(82vh, 720px)",
        overflow: "auto",
        WebkitOverflowScrolling: "touch",
        padding: 10,
        borderRadius: 12,
        background: theme.bg.elevated,
        border: "1px solid #F59E0B",
        boxShadow: "0 12px 32px rgba(0,0,0,0.35)",
        display: "flex",
        flexDirection: "column",
        gap: 8,
      }}
    >
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
        <strong style={{ fontSize: 13, letterSpacing: 0.2 }}>Share Mix</strong>
        <button
          type="button"
          aria-label="Close share mix"
          onClick={onClose}
          style={{
            border: "none",
            background: "transparent",
            color: theme.text.secondary,
            fontWeight: 800,
            cursor: "pointer",
            minWidth: 28,
            minHeight: 28,
          }}
        >
          ✕
        </button>
      </div>
      <label style={{ display: "flex", flexDirection: "column", gap: 4, fontSize: 11, fontWeight: 700, color: theme.text.secondary }}>
        Beat title
        <input
          data-testid="share-mix-title"
          value={title}
          placeholder="Midnight Mbavarira Groove"
          maxLength={80}
          onChange={(event) => setTitle(event.target.value)}
          style={fieldStyle}
        />
      </label>
      <input
        data-testid="share-mix-url"
        readOnly
        aria-label="Share link"
        value={shareUrl}
        onFocus={(event) => event.currentTarget.select()}
        style={{ ...fieldStyle, fontSize: 11, color: theme.text.secondary }}
      />
      <ShareQrCode url={shareUrl} songId={state.slots[0]?.song} bpm={bpm} playing={playing} />
      <div style={{ display: "flex", gap: 6 }}>
        <button type="button" data-testid="share-mix-copy" onClick={copyLink} style={primaryButton}>
          Share / Copy Link
        </button>
        <button type="button" data-testid="share-mix-save" onClick={saveCurrent} style={quietButton(theme)}>
          Save to My Beats
        </button>
      </div>
      <div data-testid="share-mix-status" style={{ minHeight: 18, fontSize: 12, fontWeight: 800, color: "#F59E0B" }}>
        {status}
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
        <span style={{ fontSize: 11, fontWeight: 800, color: theme.text.secondary }}>My Beats</span>
        {beats.length === 0 ? (
          <span style={{ fontSize: 12, color: theme.text.tertiary }}>No saved beats yet.</span>
        ) : (
          beats.map((beat) => (
            <div key={beat.id} style={{ display: "flex", alignItems: "center", gap: 6, minHeight: 32 }}>
              <span
                style={{
                  flex: 1,
                  minWidth: 0,
                  fontSize: 12,
                  fontWeight: 700,
                  whiteSpace: "nowrap",
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                }}
              >
                {beat.title}
              </span>
              <button
                type="button"
                onClick={() => {
                  const decoded = decodeMixShare(beat.payload);
                  if (decoded.ok) onApply(decoded.state);
                }}
                style={quietButton(theme)}
              >
                Load
              </button>
              <button
                type="button"
                aria-label={`Delete ${beat.title}`}
                onClick={() => setBeats(deleteSavedBeat(beat.id))}
                style={quietButton(theme)}
              >
                Delete
              </button>
            </div>
          ))
        )}
      </div>
      <label style={{ display: "flex", flexDirection: "column", gap: 4, fontSize: 11, fontWeight: 700, color: theme.text.secondary }}>
        Open Friend's Link
        <input
          data-testid="share-mix-paste"
          value={friendLink}
          placeholder="Paste a shared mbira link"
          onChange={(event) => setFriendLink(event.target.value)}
          style={fieldStyle}
        />
      </label>
      <button type="button" data-testid="share-mix-load" onClick={loadFriend} style={primaryButton}>
        Load Link
      </button>
    </div>
  );
}

const primaryButton: CSSProperties = {
  flex: 1,
  minHeight: 36,
  padding: "7px 10px",
  borderRadius: 8,
  border: "1px solid #F59E0B",
  background: "#B45309",
  color: "#FFFFFF",
  fontSize: 12.5,
  fontWeight: 800,
  cursor: "pointer",
};

function quietButton(theme: { bg: { subtle: string }; text: { primary: string }; border: { strong: string } }): CSSProperties {
  return {
    minHeight: 32,
    padding: "6px 8px",
    borderRadius: 8,
    border: `1px solid ${theme.border.strong}`,
    background: theme.bg.subtle,
    color: theme.text.primary,
    fontSize: 12,
    fontWeight: 800,
    cursor: "pointer",
  };
}
