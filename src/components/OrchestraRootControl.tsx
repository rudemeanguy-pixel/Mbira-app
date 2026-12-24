import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { useGrokTheme } from "../lib/canvasShim";
import { ORCHESTRA_ROOTS } from "../lib/orchestraRoot";

export function OrchestraRootControl({
  root,
  defaultRoot,
  onChange,
}: {
  root: string;
  defaultRoot: string;
  onChange: (nextRoot: string) => void;
}) {
  const theme = useGrokTheme();
  const [open, setOpen] = useState(false);
  const wrapRef = useRef<HTMLSpanElement | null>(null);
  const panelRef = useRef<HTMLSpanElement | null>(null);
  const listId = useId();
  const shifted = root !== defaultRoot;
  const [shiftX, setShiftX] = useState(0);
  const [panelMaxWidth, setPanelMaxWidth] = useState<number | undefined>(undefined);

  useLayoutEffect(() => {
    if (!open) {
      setShiftX(0);
      setPanelMaxWidth(undefined);
      return;
    }
    const place = () => {
      const wrap = wrapRef.current;
      const panel = panelRef.current;
      if (!wrap || !panel) return;
      // clientWidth stays at the layout viewport even if overflowing content
      // temporarily widens window.innerWidth on mobile browsers.
      const viewportWidth = document.documentElement.clientWidth;
      const pad = 8;
      const maxWidth = Math.max(160, viewportWidth - pad * 2);
      setPanelMaxWidth(maxWidth);
      const wrapRect = wrap.getBoundingClientRect();
      const width = Math.min(panel.offsetWidth, maxWidth);
      let left = wrapRect.left;
      if (left + width > viewportWidth - pad) left = viewportWidth - pad - width;
      if (left < pad) left = pad;
      setShiftX(left - wrapRect.left);
    };
    place();
    window.addEventListener("resize", place);
    window.visualViewport?.addEventListener("resize", place);
    return () => {
      window.removeEventListener("resize", place);
      window.visualViewport?.removeEventListener("resize", place);
    };
  }, [open, panelMaxWidth]);

  useEffect(() => {
    if (!open) return;
    const onPointer = (event: PointerEvent) => {
      if (!wrapRef.current?.contains(event.target as Node)) setOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    window.addEventListener("pointerdown", onPointer);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("pointerdown", onPointer);
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const pick = (next: string) => {
    onChange(next);
    setOpen(false);
  };

  return (
    <span
      ref={wrapRef}
      style={{ position: "relative", display: "inline-flex", alignItems: "center", verticalAlign: "middle" }}
    >
      <button
        type="button"
        data-testid="orchestra-root-button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listId}
        aria-label={`Orchestra root ${root}. Change the key of every mbira together.`}
        title="Change the orchestra key"
        onClick={() => setOpen((value) => !value)}
        style={{
          display: "inline-flex",
          alignItems: "center",
          gap: 4,
          margin: 0,
          padding: "1px 8px 1px 7px",
          borderRadius: 999,
          border: shifted ? "1.5px solid #F59E0B" : `1px solid ${theme.border.strong}`,
          background: shifted ? "#B45309" : theme.bg.elevated,
          color: shifted ? "#FFFFFF" : theme.text.primary,
          fontSize: 12,
          fontWeight: 800,
          lineHeight: 1.35,
          cursor: "pointer",
          fontFamily: "inherit",
        }}
      >
        Root {root}
        <span aria-hidden="true" style={{ fontSize: 9, opacity: 0.85 }}>
          ▾
        </span>
      </button>
      {open ? (
        <span
          ref={panelRef}
          id={listId}
          role="listbox"
          aria-label="Orchestra root"
          data-testid="orchestra-root-selector"
          style={{
            position: "absolute",
            top: "calc(100% + 6px)",
            left: shiftX,
            zIndex: 50,
            display: "flex",
            flexDirection: "column",
            gap: 8,
            minWidth: 196,
            maxWidth: panelMaxWidth ?? "min(240px, calc(100% - 16px))",
            width: "max-content",
            padding: 8,
            borderRadius: 12,
            border: `1px solid ${theme.border.strong}`,
            background: theme.bg.elevated,
            boxShadow: "0 10px 28px rgba(26, 18, 12, 0.28)",
            color: theme.text.primary,
          }}
        >
          <span style={{ fontSize: 11, fontWeight: 800, color: theme.text.secondary, padding: "0 2px" }}>
            Orchestra key
          </span>
          <span
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(4, minmax(0, 1fr))",
              gap: 4,
            }}
          >
            {ORCHESTRA_ROOTS.map((note) => {
              const selected = note === root;
              return (
                <button
                  key={note}
                  type="button"
                  role="option"
                  aria-selected={selected}
                  data-testid={`orchestra-root-option-${note}`}
                  onClick={() => pick(note)}
                  style={{
                    minHeight: 32,
                    borderRadius: 8,
                    border: selected ? "2px solid #F59E0B" : `1px solid ${theme.border.strong}`,
                    background: selected ? "#B45309" : theme.bg.subtle,
                    color: selected ? "#FFFFFF" : theme.text.primary,
                    fontSize: 12,
                    fontWeight: 800,
                    cursor: "pointer",
                    fontFamily: "inherit",
                  }}
                >
                  {note}
                </button>
              );
            })}
          </span>
          {shifted ? (
            <button
              type="button"
              data-testid="orchestra-root-reset"
              onClick={() => pick(defaultRoot)}
              style={{
                minHeight: 30,
                borderRadius: 8,
                border: `1px solid ${theme.border.strong}`,
                background: theme.bg.subtle,
                color: theme.text.primary,
                fontSize: 12,
                fontWeight: 800,
                cursor: "pointer",
                fontFamily: "inherit",
              }}
            >
              Reset to {defaultRoot}
            </button>
          ) : (
            <span style={{ fontSize: 11, color: theme.text.tertiary, padding: "0 2px" }}>
              Default for this tuning: {defaultRoot}
            </span>
          )}
        </span>
      ) : null}
    </span>
  );
}
