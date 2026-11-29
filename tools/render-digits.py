#!/usr/bin/env python3
"""Render the flip-clock digits 0-9 as PNGs at their on-screen size.

PocketJS bakes glyphs at 200 px at most, and scaling them at run time costs
~50 ms per frame on the Alcatel. Pre-rendered images draw unscaled and carry
the HTC gloss: a vertical ramp that restarts at the card crease.

Usage: python3 tools/render-digits.py   (writes digits/0.png .. digits/9.png, ink centred on 256x256)
"""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parent.parent
U = 540 / 566                      # reference 996x566 -> 960x540
TILE_W, GLYPH_TOP, GLYPH_BOTTOM, CREASE_Y = 160, 71, 341, 202
FONT_PIXEL = 371.9                 # Style.js: GLYPH_H / FONT_INK_RATIO
CONDENSE = 1.0574                  # Style.js: horizontal stretch to the measured aspect
# Gloss anchors (card-local ref units): grey at the glyph top easing to black,
# then the same ramp again from the crease.
UPPER = (GLYPH_TOP, 172)
LOWER = (CREASE_Y, 337)
TOP_GREY, BLACK = 0x4A, 0x00

W = round(TILE_W * U)               # ink box: 153 px wide
H = 256                              # ink height (258 measured; 256 fits the texture)
TEX = 256                            # PocketJS images must be power-of-two squares <= 512


def gloss(y_ref: float) -> int:
    lo, hi = UPPER if y_ref < CREASE_Y else LOWER
    t = min(1.0, max(0.0, (y_ref - lo) / (hi - lo)))
    return round(TOP_GREY + (BLACK - TOP_GREY) * t)


def masks(font: ImageFont.FreeTypeFont) -> dict[str, Image.Image]:
    """All digits drawn from one origin, cropped to their shared ink rows so
    round digits keep their overshoot relative to flat ones."""
    raw = {}
    for d in "0123456789":
        m = Image.new("L", (W * 3, H * 3), 0)
        ImageDraw.Draw(m).text((W // 2, 0), d, font=font, fill=255)
        raw[d] = m
    boxes = [m.getbbox() for m in raw.values()]
    top, bottom = min(b[1] for b in boxes), max(b[3] for b in boxes)
    return {d: m.crop((m.getbbox()[0], top, m.getbbox()[2], bottom)) for d, m in raw.items()}


def render(mask: Image.Image) -> Image.Image:
    ink_w = round(mask.width * CONDENSE * H / mask.height)
    mask = mask.resize((ink_w, H), Image.LANCZOS)
    alpha = Image.new("L", (TEX, TEX), 0)
    alpha.paste(mask, ((TEX - ink_w) // 2, 0))
    ramp = Image.new("L", (TEX, TEX))
    ramp.putdata([gloss(GLYPH_TOP + y / U) for y in range(TEX) for _ in range(TEX)])
    return Image.merge("RGBA", (ramp, ramp, ramp, alpha))


def main() -> None:
    font = ImageFont.truetype(str(ROOT / "RobotoCondensed-Variable.ttf"), round(FONT_PIXEL * U * 2))
    font.set_variation_by_axes([400])
    out = ROOT / "digits"
    out.mkdir(exist_ok=True)
    for d, mask in masks(font).items():
        render(mask).save(out / f"{d}.png", optimize=True)
    print(f"wrote 10 digits ({W}x{H} ink on {TEX}x{TEX}) to {out}")


if __name__ == "__main__":
    main()
