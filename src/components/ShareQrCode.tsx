import { createPortal } from "react-dom";
import { useEffect, useMemo, useRef, useState } from "react";
import { useGrokTheme, type CSSProperties } from "../lib/canvasShim";
import { encodeQrMatrix, type QrMatrix } from "../lib/qrCode";
import { detectQrOutlineFigures, type QrOutlineFigure } from "../lib/qrOutlines";
import { songFullscreenCredit } from "../lib/songCredits";
import {
  ARTWORK_STYLE_IDS,
  formatMeaningSources,
  artworkSlugFor,
  songMeaningFor,
  type ArtworkStyleId,
} from "../lib/songMeanings";
import {
  cymaticModeFromSignature,
  cymaticPulse,
  paintCymaticCanvas,
  prefersReducedMotion,
} from "../lib/cymaticWaves";
import { rasterCymaticPoster, rasterPlainQr } from "../lib/qrPoster";
import { cropQrRegion, rasterInsideQr } from "../lib/insideQrHalftone";
import { bitmapAssetPath, grayFromRgba, type GrayImage } from "../lib/woodcutArt";
import { BiraSceneLayer } from "./BiraSceneLayer";

const FULLSCREEN_QR_SIZE = "100%";
const OUTLINE_STROKE = 0.18;
const OUTLINE_GLOW = 0.34;

type FullscreenElement = HTMLElement & {
  webkitRequestFullscreen?: () => Promise<void> | void;
};

type FullscreenDocument = Document & {
  webkitExitFullscreen?: () => Promise<void> | void;
  webkitFullscreenElement?: Element | null;
};

function nativeFullscreenElement(): Element | null {
  const doc = document as FullscreenDocument;
  return document.fullscreenElement ?? doc.webkitFullscreenElement ?? null;
}

async function requestNativeFullscreen(element: HTMLElement): Promise<boolean> {
  const target = element as FullscreenElement;
  const request = target.requestFullscreen?.bind(target) ?? target.webkitRequestFullscreen?.bind(target);
  if (!request) return false;
  try {
    await request();
    return nativeFullscreenElement() === element;
  } catch {
    return false;
  }
}

async function exitNativeFullscreen(): Promise<void> {
  if (!nativeFullscreenElement()) return;
  const doc = document as FullscreenDocument;
  const exit = document.exitFullscreen?.bind(document) ?? doc.webkitExitFullscreen?.bind(doc);
  if (!exit) return;
  try {
    await exit();
  } catch {
    // The fixed overlay still covers the viewport if native exit is unavailable.
  }
}

export type QrViewMode = "inside" | "cymatic" | "classic";

const QR_MORPH_MS = 520;

type QrStoryFrame = {
  key: string;
  url: string;
  songId?: string;
  artworkStyle: ArtworkStyleId;
  art: GrayImage | null;
  viewMode: QrViewMode;
  outlinesOn: boolean;
};

function storyFrameKey(
  url: string,
  songId: string | undefined,
  artworkStyle: ArtworkStyleId,
  viewMode: QrViewMode,
  outlinesOn: boolean,
  artSlug: string | null
): string {
  return `${url}|${songId ?? ""}|${artworkStyle}|${viewMode}|${outlinesOn ? "1" : "0"}|${artSlug ?? "none"}`;
}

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

async function shareOrDownloadPng(filename: string, href: string): Promise<void> {
  try {
    const blob = await (await fetch(href)).blob();
    const file = new File([blob], filename, { type: "image/png" });
    if (navigator.canShare?.({ files: [file] })) {
      await navigator.share({ files: [file], title: "Mbira Bliss QR" });
      return;
    }
  } catch {
    // Fall through to download.
  }
  downloadBlob(filename, href);
}

function paintInsideQrCanvas(
  canvas: HTMLCanvasElement,
  options: {
    url: string;
    songId?: string;
    artworkStyle: ArtworkStyleId;
    art: GrayImage | null;
    pulse: number;
  }
): boolean {
  const rendered = rasterInsideQr({
    url: options.url,
    songId: options.songId,
    artworkStyle: options.artworkStyle,
    art: options.art,
    modulePixels: 9,
    pulse: options.pulse,
  });
  if (canvas.width !== rendered.image.width) canvas.width = rendered.image.width;
  if (canvas.height !== rendered.image.height) canvas.height = rendered.image.height;
  const ctx = canvas.getContext("2d");
  if (!ctx) return false;
  const pixels = ctx.createImageData(rendered.image.width, rendered.image.height);
  pixels.data.set(rendered.image.data);
  ctx.putImageData(pixels, 0, 0);
  canvas.dataset.qrMotif = rendered.motif;
  canvas.dataset.qrVersion = String(rendered.matrix.version);
  canvas.dataset.qrMask = String(rendered.matrix.maskPattern);
  return true;
}

function loadGrayArt(slug: string): Promise<GrayImage | null> {
  return new Promise((resolve) => {
    const href = `${import.meta.env.BASE_URL}${bitmapAssetPath(slug)}`;
    const image = new Image();
    image.onload = () => {
      try {
        const canvas = document.createElement("canvas");
        canvas.width = image.naturalWidth || image.width;
        canvas.height = image.naturalHeight || image.height;
        const ctx = canvas.getContext("2d");
        if (!ctx || !canvas.width || !canvas.height) {
          resolve(null);
          return;
        }
        ctx.drawImage(image, 0, 0);
        const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height);
        resolve(grayFromRgba(pixels.data, canvas.width, canvas.height));
      } catch {
        resolve(null);
      }
    };
    image.onerror = () => resolve(null);
    image.src = href;
  });
}

function InsideQrCanvas({
  url,
  songId,
  artworkStyle,
  art,
  bpm,
  playing,
  cssSize,
  testId,
  animate = true,
}: {
  url: string;
  songId?: string;
  artworkStyle: ArtworkStyleId;
  art: GrayImage | null;
  bpm: number;
  playing: boolean;
  cssSize?: string;
  testId?: string;
  animate?: boolean;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    paintInsideQrCanvas(canvas, { url, songId, artworkStyle, art, pulse: 0 });
  }, [url, songId, artworkStyle, art, bpm, playing, animate]);

  return (
    <canvas
      ref={canvasRef}
      data-testid={testId}
      role="img"
      aria-label="Inside-QR song-meaning artwork for this mix link"
      style={{
        display: "block",
        width: cssSize ?? "min(100%, 280px)",
        height: "auto",
        maxWidth: "100%",
        aspectRatio: "1 / 1",
        background: "#FFFFFF",
        imageRendering: "pixelated",
      }}
    />
  );
}

function MeaningBlock({
  songId,
  artworkStyle,
  compact = false,
}: {
  songId?: string;
  artworkStyle: ArtworkStyleId;
  compact?: boolean;
}) {
  const meaning = songMeaningFor(songId, artworkStyle);
  return (
    <div
      data-testid={compact ? "share-mix-song-meaning" : "share-mix-qr-fullscreen-meaning"}
      className={compact ? "share-qr-meaning is-compact" : "share-qr-meaning"}
    >
      <strong data-testid={compact ? "share-mix-song-meaning-title" : "share-mix-qr-fullscreen-meaning-title"}>{meaning.title}</strong>
      <span data-testid={compact ? "share-mix-song-meaning-text" : "share-mix-qr-fullscreen-meaning-text"}>{meaning.meaning}</span>
      <span data-testid={compact ? "share-mix-song-meaning-motif" : "share-mix-qr-fullscreen-meaning-motif"}>{meaning.motifDescription}</span>
      <span data-testid={compact ? "share-mix-song-meaning-source" : "share-mix-qr-fullscreen-meaning-source"}>
        Sources: {formatMeaningSources(meaning)}
      </span>
    </div>
  );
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
  const [viewMode, setViewMode] = useState<QrViewMode>("inside");
  const [artworkStyle, setArtworkStyle] = useState<ArtworkStyleId>("auto");
  const [outlinesOn, setOutlinesOn] = useState(false);
  const [artState, setArtState] = useState<{ slug: string | null; art: GrayImage | null; ready: boolean }>({
    slug: null,
    art: null,
    ready: false,
  });
  const [shownFrame, setShownFrame] = useState<QrStoryFrame | null>(null);
  const [outgoingFrame, setOutgoingFrame] = useState<QrStoryFrame | null>(null);
  const [morphing, setMorphing] = useState(false);
  const openButtonRef = useRef<HTMLButtonElement | null>(null);
  const qrButtonRef = useRef<HTMLButtonElement | null>(null);
  const closeButtonRef = useRef<HTMLButtonElement | null>(null);
  const overlayRef = useRef<HTMLDivElement | null>(null);
  const restoreFocusRef = useRef<HTMLElement | null>(null);
  const nativeFullscreenRef = useRef(false);
  const artLoadGen = useRef(0);
  const morphGen = useRef(0);
  const morphTimer = useRef(0);
  const shownFrameRef = useRef<QrStoryFrame | null>(null);
  shownFrameRef.current = shownFrame;
  const matrix = useMemo(() => {
    if (!url) return null;
    try {
      return encodeQrMatrix(url);
    } catch {
      return null;
    }
  }, [url]);
  const mode = useMemo(() => cymaticModeFromSignature(songId, url), [songId, url]);

  const requestedSlug = artworkSlugFor(songId, artworkStyle);
  const artReady = artState.ready && artState.slug === requestedSlug;
  const bitmapArt = artReady ? artState.art : shownFrame?.art ?? null;

  useEffect(() => {
    const slug = requestedSlug;
    const gen = ++artLoadGen.current;
    if (!slug) {
      setArtState({ slug: null, art: null, ready: true });
      return;
    }
    let cancelled = false;
    void loadGrayArt(slug).then((art) => {
      if (cancelled || gen !== artLoadGen.current) return;
      setArtState({ slug, art, ready: true });
    });
    return () => {
      cancelled = true;
    };
  }, [requestedSlug]);

  useEffect(() => {
    if (!url) return;
    const currentShown = shownFrameRef.current;
    const waitingForNewArt =
      !!currentShown &&
      (currentShown.songId !== songId || currentShown.artworkStyle !== artworkStyle) &&
      !artReady;
    if (waitingForNewArt) return;
    const next: QrStoryFrame = {
      key: storyFrameKey(url, songId, artworkStyle, viewMode, outlinesOn, artReady ? requestedSlug : "pending"),
      url,
      songId,
      artworkStyle,
      art: artReady ? artState.art : null,
      viewMode,
      outlinesOn,
    };
    try {
      if (next.viewMode === "inside") {
        rasterInsideQr({
          url: next.url,
          songId: next.songId,
          artworkStyle: next.artworkStyle,
          art: next.art,
          modulePixels: 9,
          pulse: 0,
        });
      } else {
        encodeQrMatrix(next.url);
      }
    } catch {
      return;
    }
    const current = shownFrameRef.current;
    if (current?.key === next.key) return;
    if (!current || prefersReducedMotion()) {
      setOutgoingFrame(null);
      setShownFrame(next);
      setMorphing(false);
      return;
    }
    const gen = ++morphGen.current;
    window.clearTimeout(morphTimer.current);
    setOutgoingFrame(current);
    setShownFrame(next);
    setMorphing(true);
    morphTimer.current = window.setTimeout(() => {
      if (gen !== morphGen.current) return;
      setOutgoingFrame(null);
      setMorphing(false);
    }, QR_MORPH_MS);
  }, [url, songId, artworkStyle, viewMode, outlinesOn, artReady, artState.art, requestedSlug]);

  useEffect(() => {
    return () => window.clearTimeout(morphTimer.current);
  }, []);

  const openFullscreen = (from?: HTMLElement | null) => {
    if (!matrix) return;
    restoreFocusRef.current = from ?? (document.activeElement instanceof HTMLElement ? document.activeElement : openButtonRef.current);
    setFullscreen(true);
  };

  const closeFullscreen = () => {
    nativeFullscreenRef.current = false;
    void exitNativeFullscreen();
    setFullscreen(false);
  };

  useEffect(() => {
    if (!fullscreen) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeButtonRef.current?.focus({ preventScroll: true });
    const overlay = overlayRef.current;
    if (overlay) {
      void requestNativeFullscreen(overlay).then((entered) => {
        nativeFullscreenRef.current = entered;
      });
    }
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      event.preventDefault();
      event.stopPropagation();
      closeFullscreen();
    };
    const onNativeFullscreenChange = () => {
      if (!nativeFullscreenRef.current) return;
      if (nativeFullscreenElement()) return;
      nativeFullscreenRef.current = false;
      setFullscreen(false);
    };
    document.addEventListener("keydown", onKey, true);
    document.addEventListener("fullscreenchange", onNativeFullscreenChange);
    document.addEventListener("webkitfullscreenchange", onNativeFullscreenChange);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", onKey, true);
      document.removeEventListener("fullscreenchange", onNativeFullscreenChange);
      document.removeEventListener("webkitfullscreenchange", onNativeFullscreenChange);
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

  const savePng = (share: boolean) => {
    if (!matrix) return;
    let image;
    let filename = "mbira-mix-qr.png";
    const saveFrame = shownFrame;
    const saveUrl = saveFrame?.url ?? url;
    const saveSong = saveFrame?.songId ?? songId;
    const saveStyle = saveFrame?.artworkStyle ?? artworkStyle;
    const saveArt = saveFrame?.art ?? bitmapArt;
    const saveMode = saveFrame?.viewMode ?? viewMode;
    const saveOutlines = saveFrame?.outlinesOn ?? outlinesOn;
    if (saveMode === "inside") {
      image = rasterInsideQr({ url: saveUrl, songId: saveSong, artworkStyle: saveStyle, art: saveArt, modulePixels: 12, pulse: 0.6 }).image;
      filename = "mbira-inside-qr.png";
    } else if (saveMode === "cymatic") {
      image = rasterCymaticPoster({
        matrix: encodeQrMatrix(saveUrl),
        figures: null,
        framed: true,
        cymatic: true,
        songId: saveSong,
        mixKey: saveUrl,
        scale: 8,
      });
      filename = "mbira-cymatic-qr.png";
    } else {
      const saveMatrix = encodeQrMatrix(saveUrl);
      image = rasterPlainQr(saveMatrix, 8, saveOutlines ? detectQrOutlineFigures(saveMatrix) : null);
    }
    const href = rasterToPngUrl(image);
    if (!href) return;
    if (share) void shareOrDownloadPng(filename, href);
    else downloadBlob(filename, href);
  };

  const modeButtons = (prefix: string) => (
    <>
      {(
        [
          ["inside", "Inside-QR Art"],
          ["cymatic", "Cymatic Bira"],
          ["classic", "Clean Classic QR"],
        ] as const
      ).map(([id, label]) => (
        <button
          key={id}
          type="button"
          data-testid={`${prefix}-${id}`}
          aria-pressed={viewMode === id}
          onClick={() => setViewMode(id)}
          style={{ ...actionStyle, background: viewMode === id ? "rgba(245, 158, 11, 0.16)" : "transparent" }}
        >
          {label}
        </button>
      ))}
    </>
  );

  const artworkButtons = (
    <div className="share-qr-style-row" data-testid="share-mix-artwork-style">
      {ARTWORK_STYLE_IDS.map((id) => (
        <button
          key={id}
          type="button"
          data-testid={`share-mix-artwork-${id}`}
          aria-pressed={artworkStyle === id}
          onClick={() => setArtworkStyle(id)}
          style={{ ...actionStyle, background: artworkStyle === id ? "rgba(245, 158, 11, 0.16)" : "transparent" }}
        >
          {id === "auto" ? "Song Motif" : id === "builders" ? "Mbira Builders" : id === "jesus" ? "Jesus Healing" : "Todzungaira"}
        </button>
      ))}
    </div>
  );

  const qrVisual = (frame: QrStoryFrame, fullscreenView: boolean, live: boolean) => {
    if (frame.viewMode === "inside") {
      return (
        <InsideQrCanvas
          url={frame.url}
          songId={frame.songId}
          artworkStyle={frame.artworkStyle}
          art={frame.art}
          bpm={bpm}
          playing={playing}
          cssSize={fullscreenView ? FULLSCREEN_QR_SIZE : undefined}
          testId={live ? (fullscreenView ? "share-mix-qr-fullscreen-art" : "share-mix-qr-art") : undefined}
          animate={live && !morphing}
        />
      );
    }
    let frameMatrix: QrMatrix | null = null;
    try {
      frameMatrix = encodeQrMatrix(frame.url);
    } catch {
      frameMatrix = matrix;
    }
    if (!frameMatrix) return null;
    const frameFigures = frame.viewMode === "classic" && frame.outlinesOn ? detectQrOutlineFigures(frameMatrix) : undefined;
    return (
      <QrSvg
        matrix={frameMatrix}
        cssSize={fullscreenView ? FULLSCREEN_QR_SIZE : undefined}
        testId={live ? (fullscreenView ? "share-mix-qr-fullscreen-svg" : undefined) : undefined}
        figures={frameFigures}
      />
    );
  };

  const morphStage = (fullscreenView: boolean) => {
    const live = shownFrame;
    if (!live) return matrix ? qrVisual({
      key: "live",
      url,
      songId,
      artworkStyle,
      art: bitmapArt,
      viewMode,
      outlinesOn,
    }, fullscreenView, true) : null;
    return (
      <div
        className={`share-qr-morph${morphing ? " is-morphing" : ""}`}
        data-testid={fullscreenView ? "share-mix-qr-fullscreen-morph" : "share-mix-qr-morph"}
        data-morphing={morphing ? "on" : "off"}
      >
        {outgoingFrame ? (
          <div className="share-qr-morph-layer is-outgoing" aria-hidden="true">
            {qrVisual(outgoingFrame, fullscreenView, false)}
          </div>
        ) : null}
        <div className={`share-qr-morph-layer is-incoming${morphing ? " is-entering" : ""}`}>
          {qrVisual(live, fullscreenView, true)}
        </div>
      </div>
    );
  };

  const captionSongId = shownFrame?.songId ?? songId;
  const captionStyle = shownFrame?.artworkStyle ?? artworkStyle;
  const captionMeaning = songMeaningFor(captionSongId, captionStyle);
  const captionCredit = songFullscreenCredit(captionSongId);
  const displayMode = shownFrame?.viewMode ?? viewMode;
  const displayCymatic = displayMode === "cymatic";

  const overlay =
    fullscreen && matrix && typeof document !== "undefined"
      ? createPortal(
          <div
            ref={overlayRef}
            className={`share-qr-fullscreen${displayCymatic ? " is-cymatic" : ""}${displayMode === "inside" ? " is-inside" : ""}`}
            data-testid="share-mix-qr-fullscreen"
            data-cymatic={displayCymatic ? "on" : "off"}
            data-qr-mode={displayMode}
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
            {displayCymatic ? (
              <CymaticBackdrop songId={captionSongId} mixKey={shownFrame?.url ?? url} bpm={bpm} playing={playing} />
            ) : null}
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
            <div
              className="share-qr-fullscreen-stage"
              data-testid="share-mix-qr-fullscreen-stage"
              onClick={(event) => event.stopPropagation()}
            >
              <div
                className="share-qr-fullscreen-card"
                data-testid="share-mix-qr-fullscreen-card"
              >
                {morphStage(true)}
              </div>
              <div
                className={`share-qr-fullscreen-caption${morphing ? " is-morphing" : ""}`}
                data-testid="share-mix-qr-fullscreen-credits"
              >
                <strong data-testid="share-mix-qr-fullscreen-song">
                  {captionStyle === "auto" ? captionCredit.title : `${captionCredit.title} · ${captionMeaning.title}`}
                </strong>
                <span data-testid="share-mix-qr-fullscreen-meaning-text">{captionMeaning.meaning}</span>
              </div>
            </div>
          </div>,
          document.body
        )
      : null;

  return (
    <div
      data-testid="share-mix-qr"
      data-share-url={url}
      data-qr-mode={viewMode}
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
          {morphStage(false)}
        </button>
      ) : (
        <span style={{ fontSize: 12, color: theme.text.secondary }}>This link is too long for a QR code.</span>
      )}
      <div className="share-qr-inline-actions">
        <button
          ref={openButtonRef}
          type="button"
          className="share-qr-fullscreen-open"
          data-testid="share-mix-qr-fullscreen-open"
          aria-label="Full Screen"
          onClick={() => openFullscreen(openButtonRef.current)}
          disabled={!matrix}
        >
          Full Screen
        </button>
        {viewMode === "classic" ? (
          <button
            type="button"
            data-testid="share-mix-qr-outlines-toggle"
            aria-pressed={outlinesOn}
            aria-label={outlinesOn ? "Hide Outlines" : "Outline Figures"}
            onClick={() => setOutlinesOn((on) => !on)}
            disabled={!matrix}
            style={{ ...actionStyle, background: outlinesOn ? "rgba(245, 158, 11, 0.16)" : "transparent" }}
          >
            {outlinesOn ? "Hide Outlines" : "Outline Figures"}
          </button>
        ) : null}
        <button
          type="button"
          data-testid="share-mix-save-qr"
          onClick={() => savePng(false)}
          disabled={!matrix}
          style={actionStyle}
        >
          Save QR
        </button>
      </div>
      <div className="share-qr-mode-row">{modeButtons("share-mix-qr-mode")}</div>
      {viewMode === "inside" ? artworkButtons : null}
      <div className={`share-qr-caption-morph${morphing ? " is-morphing" : ""}`}>
        <MeaningBlock songId={captionSongId} artworkStyle={captionStyle} compact />
      </div>
      {overlay}
    </div>
  );
}

export function insideQrPreviewCrop(url: string, songId?: string) {
  return cropQrRegion(rasterInsideQr({ url, songId, modulePixels: 9, glowPad: 0, pulse: 0 }));
}
