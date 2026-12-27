import QRCode from "qrcode";

/** Four light modules on every side — the quiet zone phone cameras need. */
export const QR_MARGIN = 4;
export const QR_ERROR_CORRECTION = "H" as const;
export const QR_ERROR_CORRECTION_FALLBACK = "M" as const;
/** Prefer the smallest symbol that fits so phone cameras see larger modules. */
export const QR_PREFERRED_MIN_VERSION = 1;
export const QR_PREFERRED_MAX_VERSION = 40;

export interface QrMatrix {
  size: number;
  margin: number;
  version: number;
  maskPattern: number;
  errorCorrection: "H" | "M";
  /** Row-major. `true` is a dark module. Includes the white quiet zone. */
  cells: boolean[];
}

export interface EncodeQrOptions {
  maskPattern?: number;
  version?: number;
  errorCorrectionLevel?: "H" | "M";
}

function createSymbol(text: string, options: EncodeQrOptions, errorCorrectionLevel: "H" | "M") {
  return QRCode.create(text, {
    errorCorrectionLevel,
    version: options.version,
    maskPattern: options.maskPattern,
  });
}

function pickSymbol(text: string, options: EncodeQrOptions) {
  const requestedEc = options.errorCorrectionLevel ?? QR_ERROR_CORRECTION;
  if (options.version) {
    try {
      return { qr: createSymbol(text, options, requestedEc), errorCorrection: requestedEc };
    } catch {
      if (requestedEc === "H") {
        return { qr: createSymbol(text, options, QR_ERROR_CORRECTION_FALLBACK), errorCorrection: "M" as const };
      }
      throw new Error("QR encode failed");
    }
  }

  const tryEc = (ec: "H" | "M") => {
    for (let version = QR_PREFERRED_MIN_VERSION; version <= QR_PREFERRED_MAX_VERSION; version++) {
      try {
        return { qr: createSymbol(text, { ...options, version }, ec), errorCorrection: ec };
      } catch {
        // Payload needs a larger symbol.
      }
    }
    return { qr: createSymbol(text, options, ec), errorCorrection: ec };
  };

  try {
    return tryEc(requestedEc);
  } catch {
    if (requestedEc === "H") return tryEc(QR_ERROR_CORRECTION_FALLBACK);
    throw new Error("QR encode failed");
  }
}

/**
 * Build a QR symbol for `text` entirely in-process. No image API.
 * Dark modules are true; the margin cells stay false (white).
 * Uses the smallest version that fits, with error correction H when possible.
 */
export function encodeQrMatrix(text: string, options: EncodeQrOptions = {}): QrMatrix {
  const { qr, errorCorrection } = pickSymbol(text, options);
  const count = qr.modules.size;
  const margin = QR_MARGIN;
  const size = count + margin * 2;
  const cells = new Array<boolean>(size * size).fill(false);
  for (let y = 0; y < count; y++) {
    for (let x = 0; x < count; x++) {
      if (qr.modules.get(x, y)) cells[(y + margin) * size + (x + margin)] = true;
    }
  }
  return {
    size,
    margin,
    version: qr.version,
    maskPattern: qr.maskPattern,
    errorCorrection,
    cells,
  };
}

export function encodeQrMatrixWithBestArtMask(
  text: string,
  scoreMask: (matrix: QrMatrix) => number
): QrMatrix {
  let best: QrMatrix | null = null;
  let bestScore = -Infinity;
  for (let maskPattern = 0; maskPattern < 8; maskPattern++) {
    const matrix = encodeQrMatrix(text, { maskPattern });
    const score = scoreMask(matrix);
    if (score > bestScore) {
      best = matrix;
      bestScore = score;
    }
  }
  return best ?? encodeQrMatrix(text);
}
