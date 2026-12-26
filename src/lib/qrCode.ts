import QRCode from "qrcode";

/** Four light modules on every side — the quiet zone phone cameras need. */
export const QR_MARGIN = 4;
export const QR_ERROR_CORRECTION = "H" as const;
export const QR_ERROR_CORRECTION_FALLBACK = "M" as const;

export interface QrMatrix {
  size: number;
  margin: number;
  /** Row-major. `true` is a dark module. Includes the white quiet zone. */
  cells: boolean[];
}

/**
 * Build a QR symbol for `text` entirely in-process. No image API.
 * Dark modules are true; the margin cells stay false (white).
 */
export function encodeQrMatrix(text: string): QrMatrix {
  let qr;
  try {
    qr = QRCode.create(text, { errorCorrectionLevel: QR_ERROR_CORRECTION });
  } catch {
    qr = QRCode.create(text, { errorCorrectionLevel: QR_ERROR_CORRECTION_FALLBACK });
  }
  const count = qr.modules.size;
  const margin = QR_MARGIN;
  const size = count + margin * 2;
  const cells = new Array<boolean>(size * size).fill(false);
  for (let y = 0; y < count; y++) {
    for (let x = 0; x < count; x++) {
      if (qr.modules.get(x, y)) cells[(y + margin) * size + (x + margin)] = true;
    }
  }
  return { size, margin, cells };
}
