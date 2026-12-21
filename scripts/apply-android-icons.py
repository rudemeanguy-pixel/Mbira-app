#!/usr/bin/env python3
"""Copy committed real-photo launcher icons into a generated Capacitor Android project."""
from __future__ import annotations

import shutil
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SOURCE_RES = ROOT / "resources" / "android-launcher" / "res"
TARGET_RES = ROOT / "android" / "app" / "src" / "main" / "res"

REQUIRED = [
    "mipmap-mdpi/ic_launcher.png",
    "mipmap-mdpi/ic_launcher_round.png",
    "mipmap-mdpi/ic_launcher_foreground.png",
    "mipmap-hdpi/ic_launcher.png",
    "mipmap-hdpi/ic_launcher_round.png",
    "mipmap-hdpi/ic_launcher_foreground.png",
    "mipmap-xhdpi/ic_launcher.png",
    "mipmap-xhdpi/ic_launcher_round.png",
    "mipmap-xhdpi/ic_launcher_foreground.png",
    "mipmap-xxhdpi/ic_launcher.png",
    "mipmap-xxhdpi/ic_launcher_round.png",
    "mipmap-xxhdpi/ic_launcher_foreground.png",
    "mipmap-xxxhdpi/ic_launcher.png",
    "mipmap-xxxhdpi/ic_launcher_round.png",
    "mipmap-xxxhdpi/ic_launcher_foreground.png",
    "values/ic_launcher_background.xml",
]


def main() -> None:
    if not TARGET_RES.exists():
        raise SystemExit(f"Android resources not found: {TARGET_RES}")
    missing = [rel for rel in REQUIRED if not (SOURCE_RES / rel).exists()]
    if missing:
        raise SystemExit("Missing generated Android icons:\n" + "\n".join(missing))

    copied = 0
    for rel in REQUIRED:
        src = SOURCE_RES / rel
        dest = TARGET_RES / rel
        dest.parent.mkdir(parents=True, exist_ok=True)
        shutil.copy2(src, dest)
        copied += 1
        print(f"copied {rel}")
    print(f"applied {copied} Android icon files")


if __name__ == "__main__":
    main()
