import type { QrMatrix } from "./qrCode.ts";

export interface QrOutlineEdge {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}

export interface QrOutlineFigure {
  x: number;
  y: number;
  size: number;
  score: number;
  path: string;
  edges: QrOutlineEdge[];
}

const SCALES = [9, 7, 5] as const;
const FINDER = 7;
const SEPARATOR = 1;
const MAX_FIGURES = 3;
const MIN_SCORE = 0.7;

function cell(matrix: QrMatrix, x: number, y: number): boolean {
  if (x < 0 || y < 0 || x >= matrix.size || y >= matrix.size) return false;
  return matrix.cells[y * matrix.size + x] === true;
}

function inFinderOrQuiet(matrix: QrMatrix, x: number, y: number): boolean {
  const margin = matrix.margin;
  const n = matrix.size - margin * 2;
  if (x < margin || y < margin || x >= margin + n || y >= margin + n) return true;
  const sx = x - margin;
  const sy = y - margin;
  const band = FINDER + SEPARATOR;
  const topLeft = sx < band && sy < band;
  const topRight = sx >= n - band && sy < band;
  const bottomLeft = sx < band && sy >= n - band;
  return topLeft || topRight || bottomLeft;
}

function windowClear(matrix: QrMatrix, x0: number, y0: number, size: number): boolean {
  for (let y = y0; y < y0 + size; y++) {
    for (let x = x0; x < x0 + size; x++) {
      if (inFinderOrQuiet(matrix, x, y)) return false;
    }
  }
  return true;
}

function isAlignmentPattern(matrix: QrMatrix, x0: number, y0: number): boolean {
  const rows = ["#####", "#...#", "#.#.#", "#...#", "#####"];
  for (let y = 0; y < 5; y++) {
    let row = "";
    for (let x = 0; x < 5; x++) row += cell(matrix, x0 + x, y0 + y) ? "#" : ".";
    if (row !== rows[y]) return false;
  }
  return true;
}

function windowTouchesAlignment(matrix: QrMatrix, x0: number, y0: number, size: number): boolean {
  for (let y = y0 - 4; y <= y0 + size - 1; y++) {
    for (let x = x0 - 4; x <= x0 + size - 1; x++) {
      if (isAlignmentPattern(matrix, x, y)) {
        const overlap = !(x + 5 <= x0 || x0 + size <= x || y + 5 <= y0 || y0 + size <= y);
        if (overlap) return true;
      }
    }
  }
  return false;
}

function overlaps(a: QrOutlineFigure, x: number, y: number, size: number): boolean {
  return !(x + size + 1 <= a.x || a.x + a.size + 1 <= x || y + size + 1 <= a.y || a.y + a.size + 1 <= y);
}

function scoreWindow(matrix: QrMatrix, x0: number, y0: number, size: number): number {
  let dark = 0;
  let mirrored = 0;
  let pairs = 0;
  const mid = (size - 1) / 2;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const on = cell(matrix, x0 + x, y0 + y);
      if (on) dark += 1;
      if (on === cell(matrix, x0 + (size - 1 - x), y0 + y)) mirrored += 1;
      if (x < mid) pairs += 1;
    }
  }
  const total = size * size;
  const density = dark / total;
  if (density < 0.22 || density > 0.78) return 0;

  const symmetry = mirrored / total;
  if (symmetry < 0.72) return 0;

  let upperLeft = 0;
  let upperRight = 0;
  let upperMid = 0;
  const upperRows = Math.max(2, Math.floor(size / 3));
  const leftBand = Math.max(1, Math.floor(size / 3));
  const rightBand = size - leftBand;
  for (let y = 0; y < upperRows; y++) {
    for (let x = 0; x < size; x++) {
      if (!cell(matrix, x0 + x, y0 + y)) continue;
      if (x < leftBand) upperLeft += 1;
      else if (x >= rightBand) upperRight += 1;
      else upperMid += 1;
    }
  }
  const pairedUpper = upperLeft > 0 && upperRight > 0 && upperLeft + upperRight > upperMid ? 1 : 0;
  if (!pairedUpper) return 0;

  let lowerSym = 0;
  let lowerCount = 0;
  let centerDark = 0;
  let centerTotal = 0;
  let sideDark = 0;
  let sideTotal = 0;
  const centerLeft = Math.floor(size / 3);
  const centerRight = size - centerLeft;
  for (let y = Math.floor(size / 2); y < size; y++) {
    for (let x = 0; x < size; x++) {
      const on = cell(matrix, x0 + x, y0 + y);
      lowerCount += 1;
      if (on === cell(matrix, x0 + (size - 1 - x), y0 + y)) lowerSym += 1;
      if (x >= centerLeft && x < centerRight) {
        centerTotal += 1;
        if (on) centerDark += 1;
      } else {
        sideTotal += 1;
        if (on) sideDark += 1;
      }
    }
  }
  const lowerSymmetry = lowerCount ? lowerSym / lowerCount : 0;
  if (lowerSymmetry < 0.7) return 0;
  const centerDensity = centerTotal ? centerDark / centerTotal : 0;
  const sideDensity = sideTotal ? sideDark / sideTotal : 0;
  if (centerDensity < sideDensity) return 0;

  let verticalRun = 0;
  let bestRun = 0;
  const midX = x0 + Math.floor(size / 2);
  for (let y = 0; y < size; y++) {
    if (cell(matrix, midX, y0 + y) || cell(matrix, midX - 1, y0 + y) || cell(matrix, midX + 1, y0 + y)) {
      verticalRun += 1;
      if (verticalRun > bestRun) bestRun = verticalRun;
    } else {
      verticalRun = 0;
    }
  }
  if (bestRun < Math.ceil(size * 0.45)) return 0;

  const connected = largestComponent(matrix, x0, y0, size);
  const connectedRatio = dark ? connected / dark : 0;
  if (connected < Math.max(5, size) || connectedRatio < 0.55) return 0;

  return symmetry * 0.3 + lowerSymmetry * 0.2 + connectedRatio * 0.18 + pairedUpper * 0.14 + Math.min(1, centerDensity + 0.2) * 0.1 + (bestRun / size) * 0.08;
}

function largestComponent(matrix: QrMatrix, x0: number, y0: number, size: number): number {
  const seen = new Uint8Array(size * size);
  let best = 0;
  const stack: number[] = [];
  for (let i = 0; i < size * size; i++) {
    if (seen[i]) continue;
    const x = i % size;
    const y = Math.floor(i / size);
    if (!cell(matrix, x0 + x, y0 + y)) {
      seen[i] = 1;
      continue;
    }
    let count = 0;
    stack.push(i);
    seen[i] = 1;
    while (stack.length) {
      const cur = stack.pop()!;
      count += 1;
      const cx = cur % size;
      const cy = Math.floor(cur / size);
      for (const [dx, dy] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ] as const) {
        const nx = cx + dx;
        const ny = cy + dy;
        if (nx < 0 || ny < 0 || nx >= size || ny >= size) continue;
        const ni = ny * size + nx;
        if (seen[ni]) continue;
        seen[ni] = 1;
        if (cell(matrix, x0 + nx, y0 + ny)) stack.push(ni);
      }
    }
    if (count > best) best = count;
  }
  return best;
}

function silhouetteMask(matrix: QrMatrix, x0: number, y0: number, size: number): boolean[] {
  const mask = new Array<boolean>(size * size).fill(false);
  const seen = new Uint8Array(size * size);
  let bestCells: number[] = [];
  const stack: number[] = [];
  for (let i = 0; i < size * size; i++) {
    if (seen[i]) continue;
    const x = i % size;
    const y = Math.floor(i / size);
    if (!cell(matrix, x0 + x, y0 + y)) {
      seen[i] = 1;
      continue;
    }
    const cells: number[] = [];
    stack.push(i);
    seen[i] = 1;
    while (stack.length) {
      const cur = stack.pop()!;
      cells.push(cur);
      const cx = cur % size;
      const cy = Math.floor(cur / size);
      for (const [dx, dy] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ] as const) {
        const nx = cx + dx;
        const ny = cy + dy;
        if (nx < 0 || ny < 0 || nx >= size || ny >= size) continue;
        const ni = ny * size + nx;
        if (seen[ni]) continue;
        seen[ni] = 1;
        if (cell(matrix, x0 + nx, y0 + ny)) stack.push(ni);
      }
    }
    if (cells.length > bestCells.length) bestCells = cells;
  }
  for (const i of bestCells) mask[i] = true;
  return mask;
}

function maskOn(mask: boolean[], size: number, x: number, y: number): boolean {
  if (x < 0 || y < 0 || x >= size || y >= size) return false;
  return mask[y * size + x] === true;
}

function contourFromMask(mask: boolean[], x0: number, y0: number, size: number): { path: string; edges: QrOutlineEdge[] } {
  const edges: QrOutlineEdge[] = [];
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      if (!mask[y * size + x]) continue;
      const gx = x0 + x;
      const gy = y0 + y;
      if (!maskOn(mask, size, x, y - 1)) edges.push({ x1: gx, y1: gy, x2: gx + 1, y2: gy });
      if (!maskOn(mask, size, x + 1, y)) edges.push({ x1: gx + 1, y1: gy, x2: gx + 1, y2: gy + 1 });
      if (!maskOn(mask, size, x, y + 1)) edges.push({ x1: gx + 1, y1: gy + 1, x2: gx, y2: gy + 1 });
      if (!maskOn(mask, size, x - 1, y)) edges.push({ x1: gx, y1: gy + 1, x2: gx, y2: gy });
    }
  }
  return { path: roundedPath(edges), edges };
}

function roundedPath(edges: QrOutlineEdge[]): string {
  if (!edges.length) return "";
  const unused = edges.map((edge) => ({ ...edge, used: false }));
  const parts: string[] = [];
  const radius = 0.18;

  const takeFrom = (x: number, y: number): QrOutlineEdge | null => {
    for (const edge of unused) {
      if (edge.used) continue;
      if (edge.x1 === x && edge.y1 === y) {
        edge.used = true;
        return edge;
      }
      if (edge.x2 === x && edge.y2 === y) {
        edge.used = true;
        return { x1: edge.x2, y1: edge.y2, x2: edge.x1, y2: edge.y1 };
      }
    }
    return null;
  };

  for (const start of unused) {
    if (start.used) continue;
    start.used = true;
    const points: Array<{ x: number; y: number }> = [
      { x: start.x1, y: start.y1 },
      { x: start.x2, y: start.y2 },
    ];
    let guard = 0;
    while (guard++ < unused.length + 2) {
      const last = points[points.length - 1];
      const next = takeFrom(last.x, last.y);
      if (!next) break;
      points.push({ x: next.x2, y: next.y2 });
      if (next.x2 === points[0].x && next.y2 === points[0].y) break;
    }
    if (points.length < 3) continue;
    parts.push(smoothLoop(points, radius));
  }
  return parts.join(" ");
}

function smoothLoop(points: Array<{ x: number; y: number }>, radius: number): string {
  const pts = points[0].x === points[points.length - 1].x && points[0].y === points[points.length - 1].y ? points.slice(0, -1) : points;
  if (pts.length < 3) return "";
  const cmds: string[] = [];
  for (let i = 0; i < pts.length; i++) {
    const prev = pts[(i - 1 + pts.length) % pts.length];
    const cur = pts[i];
    const next = pts[(i + 1) % pts.length];
    const inDx = Math.sign(cur.x - prev.x);
    const inDy = Math.sign(cur.y - prev.y);
    const outDx = Math.sign(next.x - cur.x);
    const outDy = Math.sign(next.y - cur.y);
    const start = { x: cur.x - inDx * radius, y: cur.y - inDy * radius };
    const end = { x: cur.x + outDx * radius, y: cur.y + outDy * radius };
    if (i === 0) cmds.push(`M ${start.x} ${start.y}`);
    else cmds.push(`L ${start.x} ${start.y}`);
    if (inDx !== outDx || inDy !== outDy) cmds.push(`Q ${cur.x} ${cur.y} ${end.x} ${end.y}`);
    else cmds.push(`L ${end.x} ${end.y}`);
  }
  cmds.push("Z");
  return cmds.join(" ");
}

/** Deterministic interior figure outlines. Finder patterns and the quiet zone stay untouched. */
export function detectQrOutlineFigures(matrix: QrMatrix): QrOutlineFigure[] {
  const candidates: QrOutlineFigure[] = [];
  for (const size of SCALES) {
    for (let y = 0; y <= matrix.size - size; y++) {
      for (let x = 0; x <= matrix.size - size; x++) {
        if (!windowClear(matrix, x, y, size)) continue;
        if (windowTouchesAlignment(matrix, x, y, size)) continue;
        const score = scoreWindow(matrix, x, y, size);
        if (score < MIN_SCORE) continue;
        const mask = silhouetteMask(matrix, x, y, size);
        const contour = contourFromMask(mask, x, y, size);
        const edges = contour.edges.filter((edge) => edgeStaysReservedSafe(matrix, edge));
        if (!edges.length) continue;
        candidates.push({ x, y, size, score, path: contour.path, edges });
      }
    }
  }
  candidates.sort((a, b) => b.size - a.size || b.score - a.score || a.y - b.y || a.x - b.x);
  const chosen: QrOutlineFigure[] = [];
  for (const candidate of candidates) {
    if (chosen.some((figure) => overlaps(figure, candidate.x, candidate.y, candidate.size))) continue;
    chosen.push(candidate);
    if (chosen.length >= MAX_FIGURES) break;
  }
  return chosen;
}

function edgeStaysReservedSafe(matrix: QrMatrix, edge: QrOutlineEdge): boolean {
  const samples = [
    [edge.x1, edge.y1],
    [edge.x2, edge.y2],
    [(edge.x1 + edge.x2) / 2, (edge.y1 + edge.y2) / 2],
  ] as const;
  for (const [x, y] of samples) {
    const cx = Math.min(matrix.size - 1, Math.max(0, Math.floor(x === matrix.size ? x - 1 : x)));
    const cy = Math.min(matrix.size - 1, Math.max(0, Math.floor(y === matrix.size ? y - 1 : y)));
    if (inFinderOrQuiet(matrix, cx, cy) && (x < matrix.margin || y < matrix.margin || x > matrix.size - matrix.margin || y > matrix.size - matrix.margin)) {
      return false;
    }
    if (x < matrix.margin || y < matrix.margin || x > matrix.size - matrix.margin || y > matrix.size - matrix.margin) return false;
  }
  return true;
}

export function outlineStrokeIsEdgeSafe(strokeModules: number): boolean {
  return strokeModules > 0 && strokeModules < 0.5;
}

/** True when a stroke stays on module borders and never covers a sampling center. */
export function outlineLeavesModuleCenters(strokeModules: number): boolean {
  return outlineStrokeIsEdgeSafe(strokeModules) && strokeModules <= 0.38;
}
