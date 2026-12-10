#!/usr/bin/env python3
"""Combine rendered verification or shot stills into a labeled contact sheet PNG/JPG."""
import glob
import math
import os
import sys
from PIL import Image, ImageDraw


def main() -> None:
    if len(sys.argv) < 3:
        raise SystemExit("Usage: python3 scripts/make_review_grid.py <stills_dir> <out_grid.jpg> [cols]")
    stills_dir = sys.argv[1]
    out_path = sys.argv[2]
    cols = int(sys.argv[3]) if len(sys.argv) > 3 else 4

    files = sorted(glob.glob(os.path.join(stills_dir, "*.jpg")) + glob.glob(os.path.join(stills_dir, "*.png")))
    if not files:
        raise SystemExit(f"No images found in {stills_dir}")

    tw, th = 270, 480
    rows = math.ceil(len(files) / cols)
    grid = Image.new("RGB", (cols * tw, rows * th), (14, 16, 22))
    draw = ImageDraw.Draw(grid)

    for idx, fp in enumerate(files):
        im = Image.open(fp).convert("RGB").resize((tw, th), Image.Resampling.LANCZOS)
        x = (idx % cols) * tw
        y = (idx // cols) * th
        grid.paste(im, (x, y))
        label = os.path.basename(fp)
        draw.rectangle([x, y, x + tw, y + 24], fill=(10, 12, 18))
        draw.text((x + 8, y + 5), label[:32], fill=(255, 210, 63))

    os.makedirs(os.path.dirname(os.path.abspath(out_path)), exist_ok=True)
    grid.save(out_path, quality=92)
    print(f"[make_review_grid] Built {cols}x{rows} sheet ({len(files)} stills) -> {out_path}")


if __name__ == "__main__":
    main()
