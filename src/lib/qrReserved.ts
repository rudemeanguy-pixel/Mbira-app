/** ISO/IEC 18004 reserved QR regions that must stay crisp black/white. */

export function qrSymbolSize(version: number): number {
  return 17 + 4 * version;
}

export function alignmentCenters(version: number): number[] {
  if (version < 2) return [];
  const size = qrSymbolSize(version);
  const posCount = Math.floor(version / 7) + 2;
  const intervals = size === 145 ? 26 : Math.ceil((size - 13) / (2 * posCount - 2)) * 2;
  const positions = [size - 7];
  for (let i = 1; i < posCount - 1; i++) {
    positions[i] = positions[i - 1] - intervals;
  }
  positions.push(6);
  return positions.reverse();
}

function inFinderOrSeparator(x: number, y: number, n: number): boolean {
  const inBox = (x0: number, y0: number) => x >= x0 && x < x0 + 8 && y >= y0 && y < y0 + 8;
  return inBox(0, 0) || inBox(n - 8, 0) || inBox(0, n - 8);
}

function inAlignment(x: number, y: number, version: number, n: number): boolean {
  const centers = alignmentCenters(version);
  for (const cy of centers) {
    for (const cx of centers) {
      const overlapsFinder =
        (cx <= 8 && cy <= 8) || (cx >= n - 9 && cy <= 8) || (cx <= 8 && cy >= n - 9);
      if (overlapsFinder) continue;
      if (Math.abs(x - cx) <= 2 && Math.abs(y - cy) <= 2) return true;
    }
  }
  return false;
}

function inFormatInfo(x: number, y: number, n: number): boolean {
  if (y === 8 && (x <= 8 || x >= n - 8)) return true;
  if (x === 8 && (y <= 8 || y >= n - 8)) return true;
  return false;
}

function inVersionInfo(x: number, y: number, version: number, n: number): boolean {
  if (version < 7) return false;
  if (y < 6 && x >= n - 11 && x < n - 8) return true;
  if (x < 6 && y >= n - 11 && y < n - 8) return true;
  return false;
}

/** True when module (x, y) is a function/reserved pattern, not data or EC. */
export function isReservedQrModule(version: number, x: number, y: number): boolean {
  const n = qrSymbolSize(version);
  if (x < 0 || y < 0 || x >= n || y >= n) return true;
  if (inFinderOrSeparator(x, y, n)) return true;
  if (x === 6 || y === 6) return true;
  if (inAlignment(x, y, version, n)) return true;
  if (inFormatInfo(x, y, n)) return true;
  if (inVersionInfo(x, y, version, n)) return true;
  if (x === 8 && y === n - 8) return true;
  return false;
}

export function reservedModuleMask(version: number): boolean[] {
  const n = qrSymbolSize(version);
  const mask = new Array<boolean>(n * n);
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      mask[y * n + x] = isReservedQrModule(version, x, y);
    }
  }
  return mask;
}
