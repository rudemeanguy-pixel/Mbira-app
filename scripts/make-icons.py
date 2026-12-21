#!/usr/bin/env python3
"""Generate web, PWA, favicon, and Android launcher icons from the real mbira photo."""
from __future__ import annotations

from pathlib import Path

from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / "resources" / "mbira-icon-source.jpg"
MASTER = ROOT / "resources" / "icon-1024.png"
WEB_ICONS = ROOT / "public" / "icons"
ANDROID_RES = ROOT / "resources" / "android-launcher" / "res"

# Square crop around the photographed instrument: full soundboard, keys, and buzzers.
CROP_BOX = (30, 68, 1130, 1168)
MASTER_SIZE = 1024
# Warm dark wood tone sampled from the board, used behind maskable/adaptive icons.
BACKGROUND_RGB = (58, 34, 24)  # #3A2218
BACKGROUND_HEX = "#3A2218"

LAUNCHER_SIZES = {
    "mipmap-mdpi": 48,
    "mipmap-hdpi": 72,
    "mipmap-xhdpi": 96,
    "mipmap-xxhdpi": 144,
    "mipmap-xxxhdpi": 192,
}
# Capacitor 8 adaptive foregrounds are 108dp, not the 48dp launcher size.
FOREGROUND_SIZES = {
    "mipmap-mdpi": 108,
    "mipmap-hdpi": 162,
    "mipmap-xhdpi": 216,
    "mipmap-xxhdpi": 324,
    "mipmap-xxxhdpi": 432,
}


def load_master() -> Image.Image:
    source = Image.open(SOURCE).convert("RGB")
    cropped = source.crop(CROP_BOX)
    if cropped.size[0] != cropped.size[1]:
        raise SystemExit(f"Crop is not square: {cropped.size}")
    master = cropped.resize((MASTER_SIZE, MASTER_SIZE), Image.Resampling.LANCZOS)
    MASTER.parent.mkdir(parents=True, exist_ok=True)
    master.save(MASTER, format="PNG", optimize=True)
    return master


def resize(image: Image.Image, size: int) -> Image.Image:
    return image.resize((size, size), Image.Resampling.LANCZOS)


def fit_on_canvas(
    image: Image.Image,
    size: int,
    scale: float,
    background: tuple[int, ...] | None,
) -> Image.Image:
    mode = "RGBA" if background is None else "RGB"
    fill = (0, 0, 0, 0) if background is None else background
    canvas = Image.new(mode, (size, size), fill)
    inner = max(1, int(round(size * scale)))
    fitted = resize(image.convert(mode), inner)
    offset = ((size - inner) // 2, (size - inner) // 2)
    canvas.paste(fitted, offset)
    return canvas


def circle_mask(image: Image.Image) -> Image.Image:
    rgba = image.convert("RGBA")
    mask = Image.new("L", rgba.size, 0)
    draw = ImageDraw.Draw(mask)
    draw.ellipse((0, 0, rgba.size[0] - 1, rgba.size[1] - 1), fill=255)
    rgba.putalpha(mask)
    return rgba


def write_png(path: Path, image: Image.Image) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    image.save(path, format="PNG", optimize=True)


def write_web_icons(master: Image.Image) -> None:
    WEB_ICONS.mkdir(parents=True, exist_ok=True)
    write_png(WEB_ICONS / "icon-192.png", resize(master, 192))
    write_png(WEB_ICONS / "icon-512.png", resize(master, 512))
    write_png(WEB_ICONS / "icon-192-maskable.png", fit_on_canvas(master, 192, 0.80, BACKGROUND_RGB))
    write_png(WEB_ICONS / "icon-512-maskable.png", fit_on_canvas(master, 512, 0.80, BACKGROUND_RGB))
    write_png(WEB_ICONS / "apple-touch-icon.png", resize(master, 180))
    write_png(WEB_ICONS / "favicon-32.png", resize(master, 32))
    write_png(WEB_ICONS / "favicon-16.png", resize(master, 16))

    ico_path = ROOT / "public" / "favicon.ico"
    master.save(ico_path, format="ICO", sizes=[(16, 16), (32, 32), (48, 48)])


def write_android_icons(master: Image.Image) -> None:
    for folder, size in LAUNCHER_SIZES.items():
        dest = ANDROID_RES / folder
        launcher = resize(master, size)
        write_png(dest / "ic_launcher.png", launcher)
        # Round launchers keep the full instrument inside the circular mask.
        round_icon = circle_mask(fit_on_canvas(master, size, 0.86, BACKGROUND_RGB))
        write_png(dest / "ic_launcher_round.png", round_icon)

    for folder, size in FOREGROUND_SIZES.items():
        dest = ANDROID_RES / folder
        foreground = fit_on_canvas(master, size, 0.72, None)
        write_png(dest / "ic_launcher_foreground.png", foreground)

    background_xml = ANDROID_RES / "values" / "ic_launcher_background.xml"
    background_xml.parent.mkdir(parents=True, exist_ok=True)
    background_xml.write_text(
        '<?xml version="1.0" encoding="utf-8"?>\n'
        "<resources>\n"
        f'    <color name="ic_launcher_background">{BACKGROUND_HEX}</color>\n'
        "</resources>\n",
        encoding="utf-8",
    )


def main() -> None:
    if not SOURCE.exists():
        raise SystemExit(f"Missing source photo: {SOURCE}")
    master = load_master()
    write_web_icons(master)
    write_android_icons(master)
    print(f"wrote master {MASTER} ({MASTER_SIZE}x{MASTER_SIZE})")
    print(f"wrote web icons in {WEB_ICONS}")
    print(f"wrote Android icons in {ANDROID_RES}")


if __name__ == "__main__":
    main()
