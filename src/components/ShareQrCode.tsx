import { createPortal } from "react-dom";
import { useEffect, useMemo, useRef, useState } from "react";
import { useGrokTheme, type CSSProperties } from "../lib/canvasShim";
import { encodeQrMatrix, type QrMatrix } from "../lib/qrCode";
import { detectQrOutlineFigures, type QrOutlineFigure } from "../lib/qrOutlines";
import { songFullscreenCredit } from "../lib/songCredits";

const FULLSCREEN_QR_SIZE = "min(88vw, calc(100dvh - 260px))";
const OUTLINE_STROKE = 0.2;
const OUTLINE_GLOW = 0.38;

function modulePixels(size: number): number {
  if (size <= 53) return 6;
  if (size <= 69) return 4;
  return 3;
}

function QrSvg({
  matrix,
  cssSize,
  testId,
  figures,
}: {
  matrix: QrMatrix;
  cssSize?: string;
  testId?: string;
  figures?: QrOutlineFigure[];
}) {
  const modulePx = modulePixels(matrix.size);
  const px = matrix.size * modulePx;
  const dim = cssSize ?? px;
  const runs: Array<{ x: number; y: number; w: number }> = [];
  for (let y = 0; y < matrix.size; y++) {
    let x = 0;
    while (x < matrix.size) {
      if (!matrix.cells[y * matrix.size + x]) {
        x += 1;
        continue;
      }
      const start = x;
      while (x < matrix.size && matrix.cells[y * matrix.size + x]) x += 1;
      runs.push({ x: start, y, w: x - start });
    }
  }
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox={`0 0 ${matrix.size} ${matrix.size}`}
      width={cssSize ? undefined : px}
      height={cssSize ? undefined : px}
      role="img"
      aria-label="QR code for this mix link"
      data-testid={testId}
      shapeRendering="crispEdges"
      style={{
        display: "block",
        width: dim,
        height: cssSize ? "auto" : dim,
        maxWidth: "100%",
        aspectRatio: "1 / 1",
        background: "#FFFFFF",
      }}
    >
      <rect width={matrix.size} height={matrix.size} fill="#FFFFFF" />
      {runs.map((run) => (
        <rect key={`${run.y}-${run.x}`} x={run.x} y={run.y} width={run.w} height={1} fill="#000000" />
      ))}
      {figures && figures.length > 0 ? (
        <g data-testid="share-mix-qr-outlines" fill="none" strokeLinecap="round" strokeLinejoin="round" shapeRendering="geometricPrecision">
          {figures.map((figure) => (
            <path key={`glow-${figure.x}-${figure.y}-${figure.size}`} d={figure.path} stroke="#FBBF24" strokeWidth={OUTLINE_GLOW} opacity={0.45} />
          ))}
          {figures.map((figure) => (
            <path key={`line-${figure.x}-${figure.y}-${figure.size}`} d={figure.path} stroke="#F59E0B" strokeWidth={OUTLINE_STROKE} />
          ))}
        </g>
      ) : null}
    </svg>
  );
}

function drawOutlineFigures(ctx: CanvasRenderingContext2D, figures: QrOutlineFigure[], scale: number): void {
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  for (const figure of figures) {
    ctx.beginPath();
    for (const edge of figure.edges) {
      ctx.moveTo(edge.x1 * scale, edge.y1 * scale);
      ctx.lineTo(edge.x2 * scale, edge.y2 * scale);
    }
    ctx.strokeStyle = "rgba(251, 191, 36, 0.45)";
    ctx.lineWidth = Math.max(1, OUTLINE_GLOW * scale);
    ctx.stroke();
    ctx.strokeStyle = "#F59E0B";
    ctx.lineWidth = Math.max(1, OUTLINE_STROKE * scale);
    ctx.stroke();
  }
}

function downloadQrPng(matrix: QrMatrix, figures: QrOutlineFigure[] | null): void {
  const scale = 8;
  const canvas = document.createElement("canvas");
  canvas.width = matrix.size * scale;
  canvas.height = matrix.size * scale;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  ctx.imageSmoothingEnabled = false;
  ctx.fillStyle = "#FFFFFF";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = "#000000";
  for (let y = 0; y < matrix.size; y++) {
    for (let x = 0; x < matrix.size; x++) {
      if (!matrix.cells[y * matrix.size + x]) continue;
      ctx.fillRect(x * scale, y * scale, scale, scale);
    }
  }
  if (figures && figures.length > 0) drawOutlineFigures(ctx, figures, scale);
  const link = document.createElement("a");
  link.href = canvas.toDataURL("image/png");
  link.download = "mbira-mix-qr.png";
  link.rel = "noopener";
  document.body.appendChild(link);
  link.click();
  link.remove();
}

export function ShareQrCode({ url, songId }: { url: string; songId?: string }) {
  const theme = useGrokTheme();
  const [fullscreen, setFullscreen] = useState(false);
  const [outlinesOn, setOutlinesOn] = useState(false);
  const openButtonRef = useRef<HTMLButtonElement | null>(null);
  const qrButtonRef = useRef<HTMLButtonElement | null>(null);
  const closeButtonRef = useRef<HTMLButtonElement | null>(null);
  const restoreFocusRef = useRef<HTMLElement | null>(null);
  const matrix = useMemo(() => {
    if (!url) return null;
    try {
      return encodeQrMatrix(url);
    } catch {
      return null;
    }
  }, [url]);
  const figures = useMemo(() => (matrix ? detectQrOutlineFigures(matrix) : []), [matrix]);
  const credit = useMemo(() => songFullscreenCredit(songId), [songId]);
  const visibleFigures = outlinesOn ? figures : undefined;

  const openFullscreen = (from?: HTMLElement | null) => {
    if (!matrix) return;
    restoreFocusRef.current = from ?? (document.activeElement instanceof HTMLElement ? document.activeElement : openButtonRef.current);
    setFullscreen(true);
  };

  const closeFullscreen = () => {
    setFullscreen(false);
  };

  useEffect(() => {
    if (!fullscreen) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeButtonRef.current?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      event.preventDefault();
      event.stopPropagation();
      closeFullscreen();
    };
    document.addEventListener("keydown", onKey, true);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", onKey, true);
      const restore = restoreFocusRef.current;
      restoreFocusRef.current = null;
      if (restore && document.contains(restore)) restore.focus();
    };
  }, [fullscreen]);

  if (!url) return null;

  const actionStyle: CSSProperties = {
    minHeight: 32,
    padding: "6px 12px",
    borderRadius: 8,
    border: "1px solid #F59E0B",
    background: outlinesOn ? "rgba(245, 158, 11, 0.16)" : "transparent",
    color: "#F59E0B",
    fontSize: 12,
    fontWeight: 800,
    cursor: matrix ? "pointer" : "default",
    opacity: matrix ? 1 : 0.55,
  };

  const outlineLabel = outlinesOn ? "Hide Outlines" : "Outline Figures";

  const renderOutlineButton = (testId: string) => (
    <button
      type="button"
      data-testid={testId}
      aria-pressed={outlinesOn}
      aria-label={outlineLabel}
      onClick={() => setOutlinesOn((on) => !on)}
      disabled={!matrix}
      style={actionStyle}
    >
      {outlineLabel}
    </button>
  );

  const overlay =
    fullscreen && matrix && typeof document !== "undefined"
      ? createPortal(
          <div
            className="share-qr-fullscreen"
            data-testid="share-mix-qr-fullscreen"
            role="dialog"
            aria-modal="true"
            aria-label="Full screen QR code"
            onMouseDown={(event) => event.stopPropagation()}
            onClick={(event) => {
              if (event.target === event.currentTarget) closeFullscreen();
            }}
          >
            <div
              className="share-qr-fullscreen-card"
              data-testid="share-mix-qr-fullscreen-card"
              onClick={(event) => event.stopPropagation()}
            >
              <QrSvg matrix={matrix} cssSize={FULLSCREEN_QR_SIZE} testId="share-mix-qr-fullscreen-svg" figures={visibleFigures} />
            </div>
            <div
              className="share-qr-fullscreen-credits"
              data-testid="share-mix-qr-fullscreen-credits"
              onClick={(event) => event.stopPropagation()}
            >
              <strong data-testid="share-mix-qr-fullscreen-song">{credit.title}</strong>
              {credit.people ? <span data-testid="share-mix-qr-fullscreen-people">{credit.people}</span> : null}
              {credit.note ? <span data-testid="share-mix-qr-fullscreen-note">{credit.note}</span> : null}
              <span data-testid="share-mix-qr-fullscreen-tradition">{credit.tradition}</span>
            </div>
            <div className="share-qr-fullscreen-actions" onClick={(event) => event.stopPropagation()}>
              {renderOutlineButton("share-mix-qr-fullscreen-outlines-toggle")}
              <button
                ref={closeButtonRef}
                type="button"
                data-testid="share-mix-qr-fullscreen-close"
                aria-label="Exit Full Screen"
                onClick={closeFullscreen}
                className="share-qr-fullscreen-close"
              >
                Exit Full Screen
              </button>
            </div>
          </div>,
          document.body
        )
      : null;

  return (
    <div
      data-testid="share-mix-qr"
      data-share-url={url}
      style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 6, maxWidth: "100%" }}
    >
      <span style={{ fontSize: 11, fontWeight: 800, color: theme.text.secondary }}>Scan to open this mix</span>
      {matrix ? (
        <button
          ref={qrButtonRef}
          type="button"
          data-testid="share-mix-qr-open"
          aria-label="Show QR code full screen"
          onClick={() => openFullscreen(qrButtonRef.current)}
          style={{
            background: "#FFFFFF",
            padding: 10,
            borderRadius: 10,
            lineHeight: 0,
            maxWidth: "100%",
            boxSizing: "border-box",
            border: "none",
            cursor: "pointer",
          }}
        >
          <QrSvg matrix={matrix} figures={visibleFigures} />
        </button>
      ) : (
        <span style={{ fontSize: 12, color: theme.text.secondary }}>This link is too long for a QR code.</span>
      )}
      <div style={{ display: "flex", gap: 6, flexWrap: "wrap", justifyContent: "center" }}>
        <button
          ref={openButtonRef}
          type="button"
          data-testid="share-mix-qr-fullscreen-open"
          aria-label="Full Screen"
          onClick={() => openFullscreen(openButtonRef.current)}
          disabled={!matrix}
          style={{ ...actionStyle, background: "transparent" }}
        >
          Full Screen
        </button>
        {renderOutlineButton("share-mix-qr-outlines-toggle")}
        <button
          type="button"
          data-testid="share-mix-save-qr"
          onClick={() => matrix && downloadQrPng(matrix, outlinesOn ? figures : null)}
          disabled={!matrix}
          style={{ ...actionStyle, background: "transparent" }}
        >
          Save QR
        </button>
      </div>
      {overlay}
    </div>
  );
}
