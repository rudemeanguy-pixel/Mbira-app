#!/usr/bin/env python3
"""Write simple PNG icons without third-party image libraries."""
from __future__ import annotations

import struct
import zlib
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1] / "public" / "icons"


def chunk(tag: bytes, data: bytes) -> bytes:
    return struct.pack(">I", len(data)) + tag + data + struct.pack(">I", zlib.crc32(tag + data) & 0xFFFFFFFF)


def write_png(path: Path, size: int) -> None:
    rows = []
    for y in range(size):
        row = bytearray([0])
        for x in range(size):
            nx = x / (size - 1)
            ny = y / (size - 1)
            # Warm studio background
            r, g, b = 26, 18, 12
            # Rounded-ish board
            if 0.16 < nx < 0.84 and 0.22 < ny < 0.78:
                r, g, b = 42, 26, 16
            # Tines
            tine_xs = [0.26, 0.31, 0.36, 0.41, 0.46, 0.54, 0.59, 0.64, 0.69, 0.74]
            for i, tx in enumerate(tine_xs):
                top = 0.30 + (0.03 if i in (0, 4, 5, 9) else 0.0)
                if abs(nx - tx) < 0.016 and top < ny < 0.68:
                    r, g, b = 215, 176, 122
            # Bridge
            if 0.24 < nx < 0.76 and 0.64 < ny < 0.69:
                r, g, b = 138, 90, 50
            row.extend((r, g, b, 255))
        rows.append(bytes(row))
    raw = b"".join(rows)
    ihdr = struct.pack(">IIBBBBB", size, size, 8, 6, 0, 0, 0)
    png = b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", ihdr) + chunk(b"IDAT", zlib.compress(raw, 9)) + chunk(b"IEND", b"")
    path.write_bytes(png)


def main() -> None:
    ROOT.mkdir(parents=True, exist_ok=True)
    write_png(ROOT / "icon-192.png", 192)
    write_png(ROOT / "icon-512.png", 512)
    write_png(ROOT / "apple-touch-icon.png", 180)
    print("wrote icons")


if __name__ == "__main__":
    main()
