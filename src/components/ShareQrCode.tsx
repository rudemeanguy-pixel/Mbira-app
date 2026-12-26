import { createPortal } from "react-dom";
import { useEffect, useMemo, useRef, useState } from "react";
import { useGrokTheme, type CSSProperties } from "../lib/canvasShim";
import { encodeQrMatrix, type QrMatrix } from "../lib/qrCode";
import { detectQrOutlineFigures, type QrOutlineFigure } from "../lib/qrOutlines";
import { songFullscreenCredit } from "../lib/songCredits";
import {
  cymaticModeFromSignature,
  cymaticPulse,
  paintCymaticCanvas,
  prefersReducedMotion,
} from "../lib/cymaticWaves";
import { rasterCymaticPoster, rasterPlainQr } from "../lib/qrPoster";
import { BiraSceneLayer } from "./BiraSceneLayer";

const FULLSCREEN_QR_SIZE = "min(72vw, calc(100dvh - 360px))";
const OUTLINE_STROKE = 0.18;
const OUTLINE_GLOW = 0.34;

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
        height: "auto",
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

function CymaticBackdrop({
  songId,
  mixKey,
  bpm,
  playing,
}: {
  songId?: string;
  mixKey: string;
  bpm: number;
  playing: boolean;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const mode = useMemo(() => cymaticModeFromSignature(songId, mixKey), [songId, mixKey]);
  const liveMode = useRef(mode);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const reduced = prefersReducedMotion();
    let frame = 0;
    let last = 0;
    const resize = () => {
      const parent = canvas.parentElement;
      const width = Math.max(2, Math.floor(parent?.clientWidth || window.innerWidth || 640));
      const height = Math.max(2, Math.floor(parent?.clientHeight || window.innerHeight || 640));
      const scale = Math.min(1, 420 / Math.max(width, height));
      canvas.width = Math.max(2, Math.round(width * scale));
      canvas.height = Math.max(2, Math.round(height * scale));
    };
    const draw = (time: number) => {
      if (!reduced && time - last < 40) {
        frame = window.requestAnimationFrame(draw);
        return;
      }
      last = time;
      resize();
      if (reduced) {
        liveMode.current = mode;
      } else {
        liveMode.current = {
          n: liveMode.current.n + (mode.n - liveMode.current.n) * 0.12,
          m: liveMode.current.m + (mode.m - liveMode.current.m) * 0.12,
          seed: mode.seed,
        };
      }
      const pulse = cymaticPulse(time, bpm, playing, reduced);
      paintCymaticCanvas(canvas, { mode: liveMode.current, pulse, hole: null });
      canvas.dataset.cymaticN = String(mode.n);
      canvas.dataset.cymaticM = String(mode.m);
      if (!reduced) frame = window.requestAnimationFrame(draw);
    };
    resize();
    frame = window.requestAnimationFrame(draw);
    const onResize = () => resize();
    window.addEventListener("resize", onResize);
    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener("resize", onResize);
    };
  }, [mode, bpm, playing]);

  return (
    <>
      <canvas
        ref={canvasRef}
        className="share-qr-cymatic-canvas"
        data-testid="share-mix-qr-cymatic-canvas"
        data-cymatic-n={mode.n}
        data-cymatic-m={mode.m}
        aria-hidden="true"
      />
      <BiraSceneLayer songId={songId} mixKey={mixKey} />
    </>
  );
}

function downloadBlob(filename: string, href: string): void {
  const link = document.createElement("a");
  link.href = href;
  link.download = filename;
  link.rel = "noopener";
  document.body.appendChild(link);
  link.click();
  link.remove();
}

function rasterToPngUrl(image: { data: Uint8ClampedArray; width: number; height: number }): string | null {
  const canvas = document.createElement("canvas");
  canvas.width = image.width;
  canvas.height = image.height;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  const pixels = ctx.createImageData(image.width, image.height);
  pixels.data.set(image.data);
  ctx.putImageData(pixels, 0, 0);
  return canvas.toDataURL("image/png");
}

function downloadQrPng(
  matrix: QrMatrix,
  figures: QrOutlineFigure[] | null,
  options: { framed: boolean; cymatic: boolean; songId?: string; mixKey: string }
): void {
  const image =
    options.framed || options.cymatic
      ? rasterCymaticPoster({
          matrix,
          figures,
          framed: true,
          cymatic: options.cymatic,
          songId: options.songId,
          mixKey: options.mixKey,
          scale: 8,
        })
      : rasterPlainQr(matrix, 8, figures);
  const href = rasterToPngUrl(image);
  if (href) {
    downloadBlob(options.framed || options.cymatic ? "mbira-cymatic-qr.png" : "mbira-mix-qr.png", href);
    return;
  }
  const fallback = document.createElement("canvas");
  fallback.width = image.width;
  fallback.height = image.height;
  downloadBlob("mbira-mix-qr.png", fallback.toDataURL("image/png"));
}

export function ShareQrCode({
  url,
  songId,
  bpm = 105,
  playing = false,
}: {
  url: string;
  songId?: string;
  bpm?: number;
  playing?: boolean;
}) {
  const theme = useGrokTheme();
  const [fullscreen, setFullscreen] = useState(false);
  const [outlinesOn, setOutlinesOn] = useState(false);
  const [cymaticOn, setCymaticOn] = useState(false);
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
  const mode = useMemo(() => cymaticModeFromSignature(songId, url), [songId, url]);

  const openFullscreen = (from?: HTMLElement | null) => {
    if (!matrix) return;
    restoreFocusRef.current = from ?? (document.activeElement instanceof HTMLElement ? document.activeElement : openButtonRef.current);
    setCymaticOn(true);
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
    background: "transparent",
    color: "#F59E0B",
    fontSize: 12,
    fontWeight: 800,
    cursor: matrix ? "pointer" : "default",
    opacity: matrix ? 1 : 0.55,
  };

  const outlineLabel = outlinesOn ? "Hide Outlines" : "Outline Figures";
  const cymaticLabel = cymaticOn ? "Hide Cymatic Waves" : "Cymatic Waves";

  const renderOutlineButton = (testId: string) => (
    <button
      type="button"
      data-testid={testId}
      aria-pressed={outlinesOn}
      aria-label={outlineLabel}
      onClick={() => setOutlinesOn((on) => !on)}
      disabled={!matrix}
      style={{ ...actionStyle, background: outlinesOn ? "rgba(245, 158, 11, 0.16)" : "transparent" }}
    >
      {outlineLabel}
    </button>
  );

  const savePng = (framed: boolean) => {
    if (!matrix) return;
    downloadQrPng(matrix, outlinesOn ? figures : null, {
      framed,
      cymatic: framed ? cymaticOn : false,
      songId,
      mixKey: url,
    });
  };

  const overlay =
    fullscreen && matrix && typeof document !== "undefined"
      ? createPortal(
          <div
            className={`share-qr-fullscreen${cymaticOn ? " is-cymatic" : ""}`}
            data-testid="share-mix-qr-fullscreen"
            data-cymatic={cymaticOn ? "on" : "off"}
            data-cymatic-n={mode.n}
            data-cymatic-m={mode.m}
            role="dialog"
            aria-modal="true"
            aria-label="Full screen QR code"
            onMouseDown={(event) => event.stopPropagation()}
            onClick={(event) => {
              if (event.target === event.currentTarget) closeFullscreen();
            }}
          >
            {cymaticOn ? <CymaticBackdrop songId={songId} mixKey={url} bpm={bpm} playing={playing} /> : null}
            <div className="share-qr-fullscreen-brand" data-testid="share-mix-qr-fullscreen-brand">
              <span>Mbira Bliss</span>
              <small>Honoring the Ancestors</small>
            </div>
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
              <button
                type="button"
                data-testid="share-mix-qr-fullscreen-outlines-toggle"
                aria-pressed={outlinesOn}
                aria-label={outlineLabel}
                onClick={() => setOutlinesOn((on) => !on)}
                className="share-qr-fullscreen-cymatic"
              >
                {outlineLabel}
              </button>
              <button
                type="button"
                data-testid="share-mix-qr-fullscreen-cymatic-toggle"
                aria-pressed={cymaticOn}
                aria-label={cymaticLabel}
                onClick={() => setCymaticOn((on) => !on)}
                className="share-qr-fullscreen-cymatic"
              >
                {cymaticOn ? "Cymatic Waves" : "Cymatic Waves"}
              </button>
              <button
                type="button"
                data-testid="share-mix-qr-fullscreen-download"
                onClick={() => savePng(true)}
                className="share-qr-fullscreen-download"
              >
                Download PNG
              </button>
              <button
                ref={closeButtonRef}
                type="button"
                data-testid="share-mix-qr-fullscreen-close"
                aria-label="Exit Full Screen"
                onClick={closeFullscreen}
                className="share-qr-fullscreen-close"
              >
                Close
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
      data-cymatic-n={mode.n}
      data-cymatic-m={mode.m}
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
          style={actionStyle}
        >
          Full Screen
        </button>
        {renderOutlineButton("share-mix-qr-outlines-toggle")}
        <button
          type="button"
          data-testid="share-mix-save-qr"
          onClick={() => savePng(fullscreen || cymaticOn)}
          disabled={!matrix}
          style={actionStyle}
        >
          Save QR
        </button>
      </div>
      {overlay}
    </div>
  );
}
