import { useMemo } from "react";
import { useGrokTheme, type CSSProperties } from "../lib/canvasShim";
import { encodeQrMatrix, type QrMatrix } from "../lib/qrCode";

function modulePixels(size: number): number {
  if (size <= 53) return 6;
  if (size <= 69) return 4;
  return 3;
}

function QrSvg({ matrix }: { matrix: QrMatrix }) {
  const modulePx = modulePixels(matrix.size);
  const px = matrix.size * modulePx;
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
      width={px}
      height={px}
      role="img"
      aria-label="QR code for this mix link"
      shapeRendering="crispEdges"
      style={{ display: "block", width: px, height: px, maxWidth: "100%", background: "#FFFFFF" }}
    >
      <rect width={matrix.size} height={matrix.size} fill="#FFFFFF" />
      {runs.map((run) => (
        <rect key={`${run.y}-${run.x}`} x={run.x} y={run.y} width={run.w} height={1} fill="#000000" />
      ))}
    </svg>
  );
}

function downloadQrPng(matrix: QrMatrix): void {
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
  const link = document.createElement("a");
  link.href = canvas.toDataURL("image/png");
  link.download = "mbira-mix-qr.png";
  link.rel = "noopener";
  document.body.appendChild(link);
  link.click();
  link.remove();
}

export function ShareQrCode({ url }: { url: string }) {
  const theme = useGrokTheme();
  const matrix = useMemo(() => {
    if (!url) return null;
    try {
      return encodeQrMatrix(url);
    } catch {
      return null;
    }
  }, [url]);

  if (!url) return null;

  const saveStyle: CSSProperties = {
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

  return (
    <div
      data-testid="share-mix-qr"
      data-share-url={url}
      style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 6, maxWidth: "100%" }}
    >
      <span style={{ fontSize: 11, fontWeight: 800, color: theme.text.secondary }}>Scan to open this mix</span>
      {matrix ? (
        <div
          style={{
            background: "#FFFFFF",
            padding: 10,
            borderRadius: 10,
            lineHeight: 0,
            maxWidth: "100%",
            boxSizing: "border-box",
          }}
        >
          <QrSvg matrix={matrix} />
        </div>
      ) : (
        <span style={{ fontSize: 12, color: theme.text.secondary }}>This link is too long for a QR code.</span>
      )}
      <button type="button" data-testid="share-mix-save-qr" onClick={() => matrix && downloadQrPng(matrix)} disabled={!matrix} style={saveStyle}>
        Save QR
      </button>
    </div>
  );
}
